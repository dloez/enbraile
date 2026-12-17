import { and, asc, eq, inArray, isNull, sql } from "drizzle-orm";
import { type CupMatch, GAMES_TO_WIN, cupDraw, type CupProblem, cupProblem, cupRules, isStrong, type LeagueMode, type StrongLimit } from "../../shared/league.js";
import { emptySlots } from "../../shared/team.js";
import { type Reader, type Tx, write } from "./db.js";
import { seriesPool } from "./series-pool.js";
import { type CupMilestone, cupMilestone } from "./milestones.js";
import { heldIn } from "./settings.js";
import { insertTeam, strongLimitOf } from "./teams.js";
import { cup, cupEntrant, gameSide, leagueGame, leagueMatch, leagueRound, save, series, snapshot, team, teamSource } from "./schema.js";
import { chargeTeam } from "./team-changes.js";

export type CupRefusal = "exists" | "started" | "noCup" | "roundsOpen" | "noSheet" | CupProblem;

export type CupMove = { done: true } | { done: false; refused: CupRefusal };

export type CupStart = CupMove | { done: false; refused: "unsubmitted"; players: string[] } | { done: false; refused: "strong"; limit: StrongLimit; players: string[] } | { done: false; refused: "banned"; limit: StrongLimit; teams: { player: string; species: string[] }[] };

export class CupConflict extends Error {}

export function cupState(tx: Reader, cupId: string) {
  const entrants = tx.select({ player: cupEntrant.playerId }).from(cupEntrant).where(eq(cupEntrant.cupId, cupId)).orderBy(asc(cupEntrant.seed)).all();
  const rows = tx.select().from(leagueMatch).where(eq(leagueMatch.cupId, cupId)).orderBy(asc(leagueMatch.position)).all();
  const seeds = entrants.map((e) => e.player);
  const played = new Map<string, CupMatch>(
    rows.map((row) => [row.slot!, { a: row.playerA, b: row.playerB, gamesA: row.gamesA, gamesB: row.gamesB, faintedA: row.faintedA, faintedB: row.faintedB }]),
  );
  return { seeds, rows, draw: cupDraw(seeds, played) };
}

export function settleCup(tx: Tx, cupId: string): void {
  const { rows, draw } = cupState(tx, cupId);
  const ids = rows.map((row) => row.id);
  const withGames = new Set(ids.length ? tx.selectDistinct({ matchId: leagueGame.matchId }).from(leagueGame).where(inArray(leagueGame.matchId, ids)).all().map((g) => g.matchId) : []);
  const busy = (row: (typeof rows)[number]) => row.gamesA !== null || withGames.has(row.id);
  for (const [position, slot] of draw.slots.entries()) {
    const row = rows.find((r) => r.slot === slot.key);
    if (slot.a && slot.b) {
      if (!row) {
        tx.insert(leagueMatch).values({ id: crypto.randomUUID(), cupId, slot: slot.key, position, playerA: slot.a, playerB: slot.b }).run();
      } else if (row.playerA !== slot.a || row.playerB !== slot.b) {
        if (busy(row)) throw new CupConflict();
        tx.update(leagueMatch).set({ playerA: slot.a, playerB: slot.b }).where(eq(leagueMatch.id, row.id)).run();
        tx.delete(gameSide).where(eq(gameSide.matchId, row.id)).run();
      }
    } else if (row) {
      if (busy(row)) throw new CupConflict();
      tx.delete(leagueMatch).where(eq(leagueMatch.id, row.id)).run();
    }
  }
  const home = tx.select({ seriesId: cup.seriesId, state: cup.state }).from(cup).where(eq(cup.id, cupId)).get();
  if (!home) return;
  giveCupTeams(tx, home.seriesId);
  if (home.state === "started" && walkOvers(tx, cupId)) settleCup(tx, cupId);
}

function walkOvers(tx: Tx, cupId: string): boolean {
  const { seeds, rows } = cupState(tx, cupId);
  const open = rows.filter((row) => row.gamesA === null);
  if (open.length === 0) return false;
  const played = new Set(tx.selectDistinct({ matchId: leagueGame.matchId }).from(leagueGame).where(inArray(leagueGame.matchId, open.map((row) => row.id))).all().map((g) => g.matchId));
  const teams = tx.select({ ownerId: team.ownerId, slots: team.slots, lockedAt: team.lockedAt }).from(team).where(eq(team.cupId, cupId)).all();
  const empty = (player: string) => {
    const held = teams.find((one) => one.ownerId === player);
    return held !== undefined && held.lockedAt !== null && held.slots.every((member) => member === null);
  };
  let walked = false;
  for (const row of open) {
    if (played.has(row.id)) continue;
    const [aEmpty, bEmpty] = [empty(row.playerA), empty(row.playerB)];
    if (!aEmpty && !bEmpty) continue;
    const aWins = aEmpty && bEmpty ? seeds.indexOf(row.playerA) < seeds.indexOf(row.playerB) : bEmpty;
    tx.update(leagueMatch)
      .set({ gamesA: aWins ? GAMES_TO_WIN : 0, gamesB: aWins ? 0 : GAMES_TO_WIN, faintedA: 0, faintedB: 0 })
      .where(eq(leagueMatch.id, row.id))
      .run();
    walked = true;
  }
  return walked;
}

export function cupSheets(tx: Reader, seriesId: string, at: CupMilestone): Map<string, string> {
  const rows = tx
    .select({ player: save.userId, id: snapshot.id })
    .from(snapshot)
    .innerJoin(save, eq(save.id, snapshot.saveId))
    .where(and(eq(save.seriesId, seriesId), eq(snapshot.milestoneId, at.id)))
    .all();
  return new Map(rows.map(({ player, id }) => [player, id]));
}

export function giveCupTeams(tx: Tx, seriesId: string): void {
  const held = tx.select({ id: cup.id, state: cup.state, mode: cup.mode }).from(cup).where(eq(cup.seriesId, seriesId)).get();
  if (!held) return;
  const entrants = tx.select({ player: cupEntrant.playerId }).from(cupEntrant).where(eq(cupEntrant.cupId, held.id)).all().map((one) => one.player);
  const made = tx
    .select({
      id: team.id,
      ownerId: team.ownerId,
      sources: sql<number>`(select count(*) from ${teamSource} where ${teamSource.teamId} = ${team.id})`.mapWith(Number),
    })
    .from(team)
    .where(eq(team.cupId, held.id))
    .all();
  const stale = made.filter((one) => !entrants.includes(one.ownerId));
  if (stale.length > 0) tx.delete(team).where(inArray(team.id, stale.map((one) => one.id))).run();
  const at = cupMilestone(tx, seriesId);
  if (!at) return;
  const sheets = cupSheets(tx, seriesId, at);
  const row = tx.select({ number: series.number }).from(series).where(eq(series.id, seriesId)).get();
  const size = cupRules(held.mode, heldIn(tx, seriesId)?.settings ?? null).team;
  for (const owner of entrants) {
    const have = made.find((one) => one.ownerId === owner);
    if (have && have.sources > 0 && held.state === "started") continue;
    const sheet = sheets.get(owner);
    if (!sheet) continue;
    if (have) {
      if (have.sources === 0) tx.insert(teamSource).values({ teamId: have.id, snapshotId: sheet, position: 0 }).run();
      continue;
    }
    insertTeam(tx, {
      id: crypto.randomUUID(),
      ownerId: owner,
      name: `Series ${row!.number} cup`,
      anyPokemon: false,
      slots: emptySlots(size),
      pool: heldIn(tx, seriesId) ? { ...seriesPool(tx, seriesId), moves: "any" } : seriesPool(tx, seriesId),
      sources: [sheet],
      cupId: held.id,
    });
  }
}

function unsubmitted(tx: Reader, seriesId: string, at: CupMilestone, entrants: readonly string[]): string[] {
  const sheets = cupSheets(tx, seriesId, at);
  return entrants.filter((player) => !sheets.has(player));
}

export function openCup(seriesId: string, standings: readonly string[], entrants: readonly string[], mode: LeagueMode, by: string | null): CupMove {
  return write((tx): CupMove => {
    const held = tx.select({ id: cup.id }).from(cup).where(eq(cup.seriesId, seriesId)).get();
    if (held) return { done: false, refused: "exists" };
    const problem = cupProblem(standings, entrants);
    if (problem) return { done: false, refused: problem };
    const unplayed = tx
      .select({ id: leagueMatch.id })
      .from(leagueMatch)
      .innerJoin(leagueRound, eq(leagueRound.id, leagueMatch.roundId))
      .where(and(eq(leagueRound.seriesId, seriesId), isNull(leagueMatch.gamesA)))
      .limit(1)
      .get();
    if (unplayed) return { done: false, refused: "roundsOpen" };
    const at = cupMilestone(tx, seriesId);
    if (!at || (!at.scored && unsubmitted(tx, seriesId, at, entrants).length > 0)) return { done: false, refused: "noSheet" };
    const seeds = standings.filter((player) => entrants.includes(player));
    const id = crypto.randomUUID();
    tx.insert(cup).values({ id, seriesId, mode, state: "building", openedBy: by }).run();
    tx.insert(cupEntrant).values(seeds.map((playerId, at) => ({ cupId: id, playerId, seed: at + 1 }))).run();
    settleCup(tx, id);
    return { done: true };
  });
}

export async function startCup(seriesId: string, by: string | null): Promise<CupStart> {
  const { bannedSpecies, baseTotal } = await import("../../shared/dex.js");
  return write((tx): CupStart => {
    const held = tx.select({ id: cup.id, state: cup.state }).from(cup).where(eq(cup.seriesId, seriesId)).get();
    if (!held) return { done: false, refused: "noCup" };
    if (held.state !== "building") return { done: false, refused: "started" };
    const at = cupMilestone(tx, seriesId);
    const missing = at?.scored ? unsubmitted(tx, seriesId, at, cupState(tx, held.id).seeds) : [];
    if (missing.length > 0) return { done: false, refused: "unsubmitted", players: missing };
    giveCupTeams(tx, seriesId);
    const limit = strongLimitOf(heldIn(tx, seriesId));
    if (limit) {
      const teams = tx.select({ ownerId: team.ownerId, slots: team.slots }).from(team).where(eq(team.cupId, held.id)).all();
      const banned = teams.flatMap((one) => {
        const species = bannedSpecies(one.slots, limit);
        return species.length > 0 ? [{ player: one.ownerId, species }] : [];
      });
      if (banned.length > 0) return { done: false, refused: "banned", limit, teams: banned };
      const players = teams.filter((one) => one.slots.filter((member) => member !== null && isStrong(baseTotal(member.species), limit)).length > limit.most).map((one) => one.ownerId);
      if (players.length > 0) return { done: false, refused: "strong", limit, players };
    }
    const now = new Date();
    tx.update(cup).set({ state: "started", startedBy: by, startedAt: now }).where(eq(cup.id, held.id)).run();
    const locked = tx.update(team).set({ lockedAt: now }).where(and(eq(team.cupId, held.id), isNull(team.lockedAt))).returning({ id: team.id }).all();
    for (const { id } of locked) chargeTeam(tx, id);
    settleCup(tx, held.id);
    return { done: true };
  });
}

export function cancelCup(seriesId: string): CupMove {
  return write((tx): CupMove => {
    const held = tx.select({ id: cup.id, state: cup.state }).from(cup).where(eq(cup.seriesId, seriesId)).get();
    if (!held) return { done: false, refused: "noCup" };
    if (held.state !== "building") return { done: false, refused: "started" };
    tx.delete(cup).where(eq(cup.id, held.id)).run();
    return { done: true };
  });
}

export function cupStarted(tx: Reader, seriesId: string): boolean {
  return tx.select({ state: cup.state }).from(cup).where(eq(cup.seriesId, seriesId)).get()?.state === "started";
}

export function cupBuilding(tx: Reader, cupId: string | null): boolean {
  if (!cupId) return false;
  const held = tx.select({ state: cup.state }).from(cup).where(eq(cup.id, cupId)).get();
  return held?.state === "building";
}
