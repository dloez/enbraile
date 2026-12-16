import { and, asc, eq, inArray, isNull, or, sql } from "drizzle-orm";
import { drawRound, type LeagueMode, metIn, type Pair, type PairsInput, pairsProblem, type PairsProblem, ROUND_TEAM_SIZE } from "../../shared/league.js";
import { emptySlots } from "../../shared/team.js";
import { type Reader, type Tx, write } from "./db.js";
import { seriesPool } from "./series-pool.js";
import { cup, leagueGame, leagueMatch, leagueRound, milestone, save, seriesPlayer, snapshot, team, teamSource } from "./schema.js";
import { insertTeam, type RestingTeam, teamsOn, underWay } from "./teams.js";

export type RoundRefusal = "noRound" | "allOpen" | "cupOpen" | "noDraw" | "notNewest" | "started" | PairsProblem;

export type RoundMove = { done: true } | { done: false; refused: RoundRefusal };

type RoundRow = typeof leagueRound.$inferSelect;

function random(): number {
  return crypto.getRandomValues(new Uint32Array(1))[0]! / 2 ** 32;
}

function leagueOf(tx: Tx, seriesId: string) {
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

function before(league: League, except: RoundRow | null) {
  const others = league.rounds.filter((r) => r.row.id !== except?.id);
  const met = metIn(others);
  const rested = new Set(others.flatMap((r) => (r.row.byeId ? [r.row.byeId] : [])));
  return { met, rested };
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

export function roundPcClosed(tx: Tx, gymId: string, player: string): boolean {
  const match = tx
    .select({ id: leagueMatch.id, gamesA: leagueMatch.gamesA })
    .from(leagueMatch)
    .innerJoin(leagueRound, eq(leagueRound.id, leagueMatch.roundId))
    .where(and(eq(leagueRound.milestoneId, gymId), or(eq(leagueMatch.playerA, player), eq(leagueMatch.playerB, player))))
    .get();
  if (!match) return false;
  if (match.gamesA !== null || underWay(tx, match.id)) return true;
  const held = tx.select({ lockedAt: team.lockedAt }).from(team).where(and(eq(team.matchId, match.id), eq(team.ownerId, player))).get();
  return held !== undefined && held.lockedAt !== null;
}

export function roundTeamsOn(tx: Reader, snapshotId: string, gymId: string): RestingTeam[] {
  const matches = tx
    .select({ id: leagueMatch.id })
    .from(leagueMatch)
    .innerJoin(leagueRound, eq(leagueRound.id, leagueMatch.roundId))
    .where(eq(leagueRound.milestoneId, gymId))
    .all()
    .map((match) => match.id);
  return teamsOn(tx, snapshotId).filter((one) => one.matchId !== null && matches.includes(one.matchId));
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
    .select({ player: save.userId, gymId: sql<string>`coalesce(${milestone.roundGymId}, ${milestone.id})`, submitted: sql<boolean>`${milestone.roundGymId} is not null`.mapWith(Boolean), id: snapshot.id })
    .from(snapshot)
    .innerJoin(save, eq(save.id, snapshot.saveId))
    .innerJoin(milestone, eq(milestone.id, snapshot.milestoneId))
    .where(and(eq(save.seriesId, seriesId), or(inArray(milestone.id, rounds.map((r) => r.milestoneId)), inArray(milestone.roundGymId, rounds.map((r) => r.milestoneId)))))
    .all();
  for (const match of matches) {
    const round = rounds.find((r) => r.id === match.roundId)!;
    for (const owner of [match.a, match.b]) {
      const held = sheets.filter((one) => one.player === owner && one.gymId === round.milestoneId);
      const sheet = held.find((one) => one.submitted) ?? held[0];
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

export function openRound(seriesId: string, mode: LeagueMode): RoundMove {
  return write((tx): RoundMove => {
    const league = leagueOf(tx, seriesId);
    const [next] = league.unopened;
    if (!next) return { done: false, refused: "allOpen" };
    const held = tx.select({ id: cup.id }).from(cup).where(eq(cup.seriesId, seriesId)).get();
    if (held) return { done: false, refused: "cupOpen" };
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
  const matches = tx.select().from(leagueMatch).where(eq(leagueMatch.roundId, round.row.id)).all();
  if (matches.some((m) => m.gamesA !== null)) return "started";
  const ids = matches.map((m) => m.id);
  const game = ids.length ? tx.select({ id: leagueGame.id }).from(leagueGame).where(inArray(leagueGame.matchId, ids)).limit(1).get() : undefined;
  return game ? "started" : round.row;
}

export function redrawRound(seriesId: string, number: number): RoundMove {
  return write((tx): RoundMove => {
    const league = leagueOf(tx, seriesId);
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
