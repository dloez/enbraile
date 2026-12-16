import { and, asc, desc, eq, inArray, isNull, notExists, sql } from "drizzle-orm";
import { type CupMatch, GAMES_TO_WIN, cupDraw, type CupProblem, cupProblem, cupRules, isStrong, type LeagueMode, type StrongLimit } from "../../shared/league.js";
import type { Snapshot } from "../../shared/snapshot.js";
import { snapshotOfState } from "../../shared/sync.js";
import { emptySlots } from "../../shared/team.js";
import { type Reader, type Tx, write } from "./db.js";
import { seriesPool } from "./series-pool.js";
import { type CupMilestone, cupMilestone } from "./milestones.js";
import { heldIn } from "./settings.js";
import { takenSnapshot } from "./snapshot-parts.js";
import { insertTeam, moveTeams, strongLimitOf, takeStandIn } from "./teams.js";
import { cup, cupEntrant, gameSide, leagueGame, leagueMatch, leagueRound, milestone, playerState, save, series, snapshot, team, teamSource } from "./schema.js";

export type CupRefusal = "exists" | "started" | "noCup" | "roundsOpen" | "noSheet" | CupProblem;

export type CupMove = { done: true } | { done: false; refused: CupRefusal };

export type CupStart = CupMove | { done: false; refused: "strong"; limit: StrongLimit; players: string[] } | { done: false; refused: "banned"; limit: StrongLimit; teams: { player: string; species: string[] }[] };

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

type CupSheet = { id: string; standIn: boolean; takenAt: Date };

function cupSheets(tx: Reader, seriesId: string, at: CupMilestone): Map<string, CupSheet> {
  const rows = tx
    .select({ player: save.userId, id: snapshot.id, standIn: snapshot.standIn, takenAt: snapshot.takenAt })
    .from(snapshot)
    .innerJoin(save, eq(save.id, snapshot.saveId))
    .where(and(eq(save.seriesId, seriesId), eq(snapshot.milestoneId, at.id)))
    .all();
  return new Map(rows.map(({ player, ...sheet }) => [player, sheet]));
}

type LatestPc = { takenAt: Date; read: () => Snapshot };

function latestPc(tx: Reader, seriesId: string, player: string): LatestPc | null {
  const own = and(eq(playerState.seriesId, seriesId), eq(playerState.userId, player));
  const live = tx.select({ takenAt: playerState.stateAt }).from(playerState).where(own).get();
  if (live) return { takenAt: live.takenAt, read: () => snapshotOfState(tx.select({ state: playerState.state }).from(playerState).where(own).get()!.state) };
  const last = tx
    .select({ id: snapshot.id, takenAt: snapshot.takenAt })
    .from(snapshot)
    .innerJoin(save, eq(save.id, snapshot.saveId))
    .innerJoin(milestone, eq(milestone.id, snapshot.milestoneId))
    .where(and(eq(save.seriesId, seriesId), eq(save.userId, player), takenSnapshot()))
    .orderBy(desc(milestone.position))
    .limit(1)
    .get();
  return last ? { takenAt: last.takenAt, read: () => tx.select({ data: snapshot.data }).from(snapshot).where(eq(snapshot.id, last.id)).get()!.data } : null;
}

function withFinaleFallen(data: Snapshot): Snapshot {
  const back = data.fainted.flatMap(({ gameSpecies: _game, fight, species, ...mon }) => (fight !== undefined && species !== null ? [{ ...mon, species }] : []));
  return { ...data, pokemon: [...data.pokemon, ...back], fainted: data.fainted.filter((mon) => mon.fight === undefined || mon.species === null) };
}

function standInFor(tx: Tx, seriesId: string, player: string, at: CupMilestone, held: CupSheet | undefined): string | null {
  const latest = latestPc(tx, seriesId, player);
  if (!latest || held?.takenAt.getTime() === latest.takenAt.getTime()) return held?.id ?? null;
  tx.insert(save).values({ id: crypto.randomUUID(), seriesId, userId: player }).onConflictDoNothing({ target: [save.seriesId, save.userId] }).run();
  const saveId = tx.select({ id: save.id }).from(save).where(and(eq(save.seriesId, seriesId), eq(save.userId, player))).get()!.id;
  const data = withFinaleFallen(latest.read());
  const stood = takeStandIn(tx, saveId, at.id);
  const id = crypto.randomUUID();
  tx.insert(snapshot)
    .values({ id, saveId, milestoneId: at.id, fileKey: "", fileName: "", fileSize: 0, data, pokemon: data.pokemon.length, fainted: data.fainted.length, takenAt: latest.takenAt, standIn: true })
    .run();
  if (stood) moveTeams(tx, stood.resting, stood.from, { id, data });
  return id;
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
  const sheetOf = (owner: string) => {
    const sheet = sheets.get(owner);
    return (sheet && !sheet.standIn) || !at.scored ? sheet?.id : standInFor(tx, seriesId, owner, at, sheet);
  };
  const row = tx.select({ number: series.number }).from(series).where(eq(series.id, seriesId)).get();
  const size = cupRules(held.mode, heldIn(tx, seriesId)?.settings ?? null).team;
  for (const owner of entrants) {
    const have = made.find((one) => one.ownerId === owner);
    if (have && have.sources > 0 && held.state === "started") continue;
    const sheet = sheetOf(owner);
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
      pool: seriesPool(tx, seriesId),
      sources: [sheet],
      cupId: held.id,
    });
  }
}

export function refreshCupTeams(tx: Tx, seriesId: string): void {
  if (tx.select({ state: cup.state }).from(cup).where(eq(cup.seriesId, seriesId)).get()?.state === "building") giveCupTeams(tx, seriesId);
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
    const sheets = at ? cupSheets(tx, seriesId, at) : new Map<string, CupSheet>();
    if (!at || entrants.some((player) => !sheets.has(player) && !(at.scored && latestPc(tx, seriesId, player)))) return { done: false, refused: "noSheet" };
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
    tx.update(team).set({ lockedAt: now }).where(and(eq(team.cupId, held.id), isNull(team.lockedAt))).run();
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
    const saves = tx.select({ id: save.id }).from(save).where(eq(save.seriesId, seriesId));
    const resting = tx.select({ id: teamSource.teamId }).from(teamSource).where(eq(teamSource.snapshotId, snapshot.id));
    tx.delete(snapshot).where(and(eq(snapshot.standIn, true), inArray(snapshot.saveId, saves), notExists(resting))).run();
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
