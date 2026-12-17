import { and, asc, eq, inArray, isNull, sql } from "drizzle-orm";
import { type DrawnRound, drawRound, drawSeason, type LeagueMode, metIn, type Pair, pairKey, type PairsInput, pairsProblem, type PairsProblem, ROUND_TEAM_SIZE } from "../../shared/league.js";
import { emptySlots } from "../../shared/team.js";
import { type Reader, type Tx, write } from "./db.js";
import { seriesPool } from "./series-pool.js";
import { tournament, leagueGame, leagueMatch, leagueRound, milestone, save, seriesPlayer, snapshot, team, teamSource } from "./schema.js";
import { heldIn } from "./settings.js";
import { insertTeam } from "./teams.js";

export type RoundRefusal = "noRound" | "allOpen" | "tournamentOpen" | "noDraw" | "notNewest" | "started" | PairsProblem;

export type RoundMove = { done: true } | { done: false; refused: RoundRefusal };

type RoundRow = typeof leagueRound.$inferSelect;

function random(): number {
  return crypto.getRandomValues(new Uint32Array(1))[0]! / 2 ** 32;
}

function leagueOf(tx: Reader, seriesId: string) {
  const milestones = tx
    .select({ id: milestone.id })
    .from(milestone)
    .where(and(eq(milestone.seriesId, seriesId), eq(milestone.mark, "round")))
    .orderBy(asc(milestone.position))
    .all();
  const rows = tx.select().from(leagueRound).where(eq(leagueRound.seriesId, seriesId)).all();
  const matches = rows.length ? tx.select().from(leagueMatch).where(inArray(leagueMatch.roundId, rows.map((r) => r.id))).all() : [];
  const rounds = milestones.flatMap((m, index) => {
    const row = rows.find((r) => r.milestoneId === m.id);
    return row ? [{ number: index + 1, row, matches: matches.filter((match) => match.roundId === row.id).map((match) => ({ a: match.playerA, b: match.playerB })) }] : [];
  });
  const players = tx.select({ id: seriesPlayer.userId }).from(seriesPlayer).where(eq(seriesPlayer.seriesId, seriesId)).all().map((p) => p.id);
  return { milestones, rounds, players: players.sort(), unopened: milestones.filter((m) => !rows.some((r) => r.milestoneId === m.id)) };
}

type League = ReturnType<typeof leagueOf>;

type Round = League["rounds"][number];

function history(rounds: readonly Round[]) {
  return { met: metIn(rounds), rested: new Set(rounds.flatMap((r) => (r.row.byeId ? [r.row.byeId] : []))) };
}

const before = (league: League, except: RoundRow | null) => history(league.rounds.filter((r) => r.row.id !== except?.id));

const tournamentHeld = (tx: Reader, seriesId: string) => tx.select({ id: tournament.id }).from(tournament).where(eq(tournament.seriesId, seriesId)).get() !== undefined;

function hasResults(tx: Reader, roundId: string): boolean {
  const matches = tx.select({ id: leagueMatch.id, gamesA: leagueMatch.gamesA }).from(leagueMatch).where(eq(leagueMatch.roundId, roundId)).all();
  if (matches.some((m) => m.gamesA !== null)) return true;
  const ids = matches.map((m) => m.id);
  return ids.length > 0 && tx.select({ id: leagueGame.id }).from(leagueGame).where(inArray(leagueGame.matchId, ids)).limit(1).get() !== undefined;
}

export function arrivals(tx: Reader, seriesId: string): { milestoneId: string; player: string }[] {
  return tx
    .select({ milestoneId: snapshot.milestoneId, player: save.userId })
    .from(snapshot)
    .innerJoin(save, eq(save.id, snapshot.saveId))
    .innerJoin(milestone, eq(milestone.id, snapshot.milestoneId))
    .where(and(eq(save.seriesId, seriesId), eq(milestone.mark, "round")))
    .all();
}

function begun(tx: Reader, seriesId: string, rounds: readonly Round[]): Round[] {
  const reached = new Set(arrivals(tx, seriesId).map((one) => one.milestoneId));
  return rounds.filter((r) => reached.has(r.row.milestoneId) || hasResults(tx, r.row.id));
}

function writePairs(tx: Tx, roundId: string, pairs: readonly Pair[]): void {
  const old = tx.select({ id: leagueMatch.id }).from(leagueMatch).where(eq(leagueMatch.roundId, roundId)).all();
  const kept = old.length
    ? tx
        .update(team)
        .set({ matchId: null })
        .where(inArray(team.matchId, old.map((m) => m.id)))
        .returning({ id: team.id, ownerId: team.ownerId })
        .all()
    : [];
  tx.delete(leagueMatch).where(eq(leagueMatch.roundId, roundId)).run();
  const made = pairs.map(([a, b], position) => ({ id: crypto.randomUUID(), roundId, position, playerA: a, playerB: b }));
  if (made.length > 0) tx.insert(leagueMatch).values(made).run();
  for (const one of kept) {
    const home = made.find((m) => m.playerA === one.ownerId || m.playerB === one.ownerId);
    if (home) tx.update(team).set({ matchId: home.id }).where(eq(team.id, one.id)).run();
    else tx.delete(team).where(eq(team.id, one.id)).run();
  }
  const held = tx.select({ seriesId: leagueRound.seriesId }).from(leagueRound).where(eq(leagueRound.id, roundId)).get();
  if (held) giveRoundTeams(tx, held.seriesId);
}

export function giveRoundTeams(tx: Tx, seriesId: string): void {
  const pool = seriesPool(tx, seriesId);
  const rounds = tx
    .select({ id: leagueRound.id, milestoneId: leagueRound.milestoneId, milestone: milestone.name })
    .from(leagueRound)
    .innerJoin(milestone, eq(milestone.id, leagueRound.milestoneId))
    .where(eq(leagueRound.seriesId, seriesId))
    .all();
  if (rounds.length === 0) return;
  const matches = tx
    .select({ id: leagueMatch.id, roundId: leagueMatch.roundId, a: leagueMatch.playerA, b: leagueMatch.playerB })
    .from(leagueMatch)
    .where(and(inArray(leagueMatch.roundId, rounds.map((r) => r.id)), isNull(leagueMatch.gamesA)))
    .all();
  if (matches.length === 0) return;
  const made = tx
    .select({
      id: team.id,
      matchId: team.matchId,
      ownerId: team.ownerId,
      anyPokemon: team.anyPokemon,
      sources: sql<number>`(select count(*) from ${teamSource} where ${teamSource.teamId} = ${team.id})`.mapWith(Number),
    })
    .from(team)
    .where(inArray(team.matchId, matches.map((m) => m.id)))
    .all();
  const sheets = tx
    .select({ player: save.userId, milestoneId: snapshot.milestoneId, id: snapshot.id })
    .from(snapshot)
    .innerJoin(save, eq(save.id, snapshot.saveId))
    .where(and(eq(save.seriesId, seriesId), inArray(snapshot.milestoneId, rounds.map((r) => r.milestoneId))))
    .all();
  for (const match of matches) {
    const round = rounds.find((r) => r.id === match.roundId)!;
    for (const owner of [match.a, match.b]) {
      const sheet = sheets.find((one) => one.player === owner && one.milestoneId === round.milestoneId);
      if (!sheet) continue;
      const have = made.find((one) => one.matchId === match.id && one.ownerId === owner);
      if (have) {
        if (have.sources === 0 && !have.anyPokemon) tx.insert(teamSource).values({ teamId: have.id, snapshotId: sheet.id, position: 0 }).run();
        continue;
      }
      insertTeam(tx, {
        id: crypto.randomUUID(),
        ownerId: owner,
        name: `${round.milestone} team`,
        anyPokemon: false,
        slots: emptySlots(ROUND_TEAM_SIZE),
        pool,
        sources: [sheet.id],
        matchId: match.id,
      });
    }
  }
}

function writeRound(tx: Tx, seriesId: string, milestoneId: string, held: RoundRow | undefined, drawn: DrawnRound): void {
  const id = held?.id ?? crypto.randomUUID();
  if (held) tx.update(leagueRound).set({ byeId: drawn.bye }).where(eq(leagueRound.id, id)).run();
  else tx.insert(leagueRound).values({ id, seriesId, milestoneId, mode: "open", byeId: drawn.bye }).run();
  writePairs(tx, id, drawn.pairs);
}

export function unbegunRounds(tx: Reader, seriesId: string): string[] {
  const { rounds } = leagueOf(tx, seriesId);
  const kept = new Set(begun(tx, seriesId, rounds));
  return rounds.filter((r) => !kept.has(r)).map((r) => r.row.milestoneId);
}

export function dropRounds(tx: Tx, milestoneIds: readonly string[]): void {
  if (milestoneIds.length > 0) tx.delete(leagueRound).where(inArray(leagueRound.milestoneId, [...milestoneIds])).run();
}

export function drawRounds(tx: Tx, seriesId: string, more = false): RoundMove {
  if (!heldIn(tx, seriesId) || tournamentHeld(tx, seriesId)) return { done: false, refused: "tournamentOpen" };
  const league = leagueOf(tx, seriesId);
  const kept = begun(tx, seriesId, league.rounds);
  const open = league.milestones.filter((m) => !kept.some((r) => r.row.milestoneId === m.id));
  const { met, rested } = history(kept);
  const drawn = drawSeason(league.players, new Set(met.keys()), rested, open.length, random);
  if (more && kept.length + drawn.length <= league.rounds.length) return { done: false, refused: "noDraw" };
  open.forEach((m, at) => {
    const round = drawn[at];
    if (round) writeRound(tx, seriesId, m.id, league.rounds.find((r) => r.row.milestoneId === m.id)?.row, round);
    else dropRounds(tx, [m.id]);
  });
  return { done: true };
}

export function drawMissing(seriesId: string): RoundMove {
  return write((tx): RoundMove => (leagueOf(tx, seriesId).unopened.length === 0 ? { done: false, refused: "allOpen" } : drawRounds(tx, seriesId, true)));
}

type Around = { round: Round; others: Round[]; movable: Round[] };

function around(tx: Reader, seriesId: string, league: League, number: number): Around | RoundRefusal {
  const round = league.rounds.find((r) => r.number === number);
  if (!round) return "noRound";
  if (hasResults(tx, round.row.id)) return "started";
  const others = league.rounds.filter((r) => r !== round);
  const kept = new Set(begun(tx, seriesId, others));
  return { round, others, movable: others.filter((r) => !kept.has(r)) };
}

const pairsKey = (pairs: readonly Pair[]) => pairs.map(([x, y]) => pairKey(x, y)).sort().join();

const REDRAWS = 40;

function redrawAround(tx: Tx, seriesId: string, league: League, { round, others, movable }: Around): RoundMove {
  const now = pairsKey(round.matches.map(({ a, b }) => [a, b]));
  for (const moving of [[], movable.filter((r) => r.number > round.number), movable]) {
    const { met, rested } = history(others.filter((r) => !moving.includes(r)));
    for (let time = 0; time < REDRAWS; time++) {
      const drawn = drawSeason(league.players, new Set(met.keys()), rested, moving.length + 1, random);
      if (drawn.length < moving.length + 1) break;
      if (pairsKey(drawn[0]!.pairs) === now) continue;
      [round, ...moving].forEach((r, at) => writeRound(tx, seriesId, r.row.milestoneId, r.row, drawn[at]!));
      return { done: true };
    }
  }
  return { done: false, refused: "noDraw" };
}

function pairAround(tx: Tx, seriesId: string, league: League, { round, others, movable }: Around, input: PairsInput): RoundMove {
  const problem = pairsProblem(league.players, input.pairs, input.bye, metIn(others.filter((r) => !movable.includes(r))));
  if (problem) return { done: false, refused: problem };
  const wanted = new Set(input.pairs.map(([x, y]) => pairKey(x, y)));
  const later = movable.filter((r) => r.number > round.number);
  const clashing = later.filter((r) => r.matches.some(({ a, b }) => wanted.has(pairKey(a, b))));
  for (const moving of [clashing, later, movable]) {
    const { met, rested } = history(others.filter((r) => !moving.includes(r)));
    if ([...wanted].some((pair) => met.has(pair))) continue;
    const drawn = drawSeason(league.players, new Set([...met.keys(), ...wanted]), new Set([...rested, ...(input.bye ? [input.bye] : [])]), moving.length, random);
    if (drawn.length < moving.length) continue;
    writeRound(tx, seriesId, round.row.milestoneId, round.row, { pairs: [...input.pairs], bye: input.bye });
    moving.forEach((r, at) => writeRound(tx, seriesId, r.row.milestoneId, r.row, drawn[at]!));
    return { done: true };
  }
  return { done: false, refused: "noDraw" };
}

export function openRound(seriesId: string, mode: LeagueMode): RoundMove {
  return write((tx): RoundMove => {
    const league = leagueOf(tx, seriesId);
    const [next] = league.unopened;
    if (!next) return { done: false, refused: "allOpen" };
    if (tournamentHeld(tx, seriesId)) return { done: false, refused: "tournamentOpen" };
    const { met, rested } = before(league, null);
    const drawn = drawRound(league.players, new Set(met.keys()), rested, league.unopened.length, random);
    if (!drawn) return { done: false, refused: "noDraw" };
    const id = crypto.randomUUID();
    tx.insert(leagueRound).values({ id, seriesId, milestoneId: next.id, mode, byeId: drawn.bye }).run();
    writePairs(tx, id, drawn.pairs);
    return { done: true };
  });
}

function newest(tx: Tx, league: League, number: number): RoundRow | RoundRefusal {
  const round = league.rounds.find((r) => r.number === number);
  if (!round) return "noRound";
  if (round !== league.rounds.at(-1)) return "notNewest";
  return hasResults(tx, round.row.id) ? "started" : round.row;
}

export function redrawRound(seriesId: string, number: number): RoundMove {
  return write((tx): RoundMove => {
    const league = leagueOf(tx, seriesId);
    if (heldIn(tx, seriesId)) {
      const held = around(tx, seriesId, league, number);
      return typeof held === "string" ? { done: false, refused: held } : redrawAround(tx, seriesId, league, held);
    }
    const round = newest(tx, league, number);
    if (typeof round === "string") return { done: false, refused: round };
    const { met, rested } = before(league, round);
    const drawn = drawRound(league.players, new Set(met.keys()), rested, league.unopened.length + 1, random);
    if (!drawn) return { done: false, refused: "noDraw" };
    tx.update(leagueRound).set({ byeId: drawn.bye }).where(eq(leagueRound.id, round.id)).run();
    writePairs(tx, round.id, drawn.pairs);
    return { done: true };
  });
}

export function setPairs(seriesId: string, number: number, input: PairsInput): RoundMove {
  return write((tx): RoundMove => {
    const league = leagueOf(tx, seriesId);
    if (heldIn(tx, seriesId)) {
      const held = around(tx, seriesId, league, number);
      return typeof held === "string" ? { done: false, refused: held } : pairAround(tx, seriesId, league, held, input);
    }
    const round = newest(tx, league, number);
    if (typeof round === "string") return { done: false, refused: round };
    const { met } = before(league, round);
    const problem = pairsProblem(league.players, input.pairs, input.bye, met);
    if (problem) return { done: false, refused: problem };
    tx.update(leagueRound).set({ byeId: input.bye }).where(eq(leagueRound.id, round.id)).run();
    writePairs(tx, round.id, input.pairs);
    return { done: true };
  });
}
