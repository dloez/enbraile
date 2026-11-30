import { and, asc, desc, eq, inArray, isNull, sql } from "drizzle-orm";
import { CUP_TEAM_SIZE, type CupMatch, GAMES_TO_WIN, cupDraw, type CupProblem, cupProblem, type LeagueMode } from "../../shared/league.js";
import { emptySlots } from "../../shared/team.js";
import { db } from "./db.js";
import { cup, cupEntrant, gameSide, leagueGame, leagueMatch, leagueRound, milestone, save, series, snapshot, team, teamSource } from "./schema.js";
import { insertTeam } from "./teams.js";

export type CupRefusal = "exists" | "started" | "noCup" | "roundsOpen" | "noSheet" | CupProblem;

export type CupMove = { done: true } | { done: false; refused: CupRefusal };

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

export class CupConflict extends Error {}

export async function cupState(tx: Tx | typeof db, cupId: string) {
  const entrants = await tx.select({ player: cupEntrant.playerId }).from(cupEntrant).where(eq(cupEntrant.cupId, cupId)).orderBy(asc(cupEntrant.seed));
  const rows = await tx.select().from(leagueMatch).where(eq(leagueMatch.cupId, cupId)).orderBy(asc(leagueMatch.position));
  const seeds = entrants.map((e) => e.player);
  const played = new Map<string, CupMatch>(
    rows.map((row) => [row.slot!, { a: row.playerA, b: row.playerB, gamesA: row.gamesA, gamesB: row.gamesB, faintedA: row.faintedA, faintedB: row.faintedB }]),
  );
  return { seeds, rows, draw: cupDraw(seeds, played) };
}

export async function settleCup(tx: Tx, cupId: string): Promise<void> {
  const { rows, draw } = await cupState(tx, cupId);
  const ids = rows.map((row) => row.id);
  const withGames = new Set(ids.length ? (await tx.selectDistinct({ matchId: leagueGame.matchId }).from(leagueGame).where(inArray(leagueGame.matchId, ids))).map((g) => g.matchId) : []);
  const busy = (row: (typeof rows)[number]) => row.gamesA !== null || withGames.has(row.id);
  for (const [position, slot] of draw.slots.entries()) {
    const row = rows.find((r) => r.slot === slot.key);
    if (slot.a && slot.b) {
      if (!row) {
        await tx.insert(leagueMatch).values({ id: crypto.randomUUID(), cupId, slot: slot.key, position, playerA: slot.a, playerB: slot.b });
      } else if (row.playerA !== slot.a || row.playerB !== slot.b) {
        if (busy(row)) throw new CupConflict();
        await tx.update(leagueMatch).set({ playerA: slot.a, playerB: slot.b }).where(eq(leagueMatch.id, row.id));
        await tx.delete(gameSide).where(eq(gameSide.matchId, row.id));
      }
    } else if (row) {
      if (busy(row)) throw new CupConflict();
      await tx.delete(leagueMatch).where(eq(leagueMatch.id, row.id));
    }
  }
  const [home] = await tx.select({ seriesId: cup.seriesId, state: cup.state }).from(cup).where(eq(cup.id, cupId));
  if (!home) return;
  await giveCupTeams(tx, home.seriesId);
  if (home.state === "started" && (await walkOvers(tx, cupId))) await settleCup(tx, cupId);
}

async function walkOvers(tx: Tx, cupId: string): Promise<boolean> {
  const { seeds, rows } = await cupState(tx, cupId);
  const open = rows.filter((row) => row.gamesA === null);
  if (open.length === 0) return false;
  const played = new Set((await tx.selectDistinct({ matchId: leagueGame.matchId }).from(leagueGame).where(inArray(leagueGame.matchId, open.map((row) => row.id)))).map((g) => g.matchId));
  const teams = await tx.select({ ownerId: team.ownerId, slots: team.slots, lockedAt: team.lockedAt }).from(team).where(eq(team.cupId, cupId));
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
    await tx
      .update(leagueMatch)
      .set({ gamesA: aWins ? GAMES_TO_WIN : 0, gamesB: aWins ? 0 : GAMES_TO_WIN, faintedA: 0, faintedB: 0 })
      .where(eq(leagueMatch.id, row.id));
    walked = true;
  }
  return walked;
}

export async function tournamentSheets(tx: Tx | typeof db, seriesId: string): Promise<Map<string, string>> {
  const [at] = await tx
    .select({ id: milestone.id })
    .from(milestone)
    .where(and(eq(milestone.seriesId, seriesId), eq(milestone.mark, "tournament")))
    .orderBy(desc(milestone.position))
    .limit(1);
  if (!at) return new Map();
  const rows = await tx
    .select({ player: save.userId, id: snapshot.id })
    .from(snapshot)
    .innerJoin(save, eq(save.id, snapshot.saveId))
    .where(and(eq(save.seriesId, seriesId), eq(snapshot.milestoneId, at.id)));
  return new Map(rows.map((row) => [row.player, row.id]));
}

export async function giveCupTeams(tx: Tx, seriesId: string): Promise<void> {
  const [held] = await tx.select({ id: cup.id }).from(cup).where(eq(cup.seriesId, seriesId)).for("update");
  if (!held) return;
  const entrants = (await tx.select({ player: cupEntrant.playerId }).from(cupEntrant).where(eq(cupEntrant.cupId, held.id))).map((one) => one.player);
  const made = await tx
    .select({
      id: team.id,
      ownerId: team.ownerId,
      sources: sql<number>`(select count(*) from ${teamSource} where ${teamSource.teamId} = ${team.id})`.mapWith(Number),
    })
    .from(team)
    .where(eq(team.cupId, held.id));
  const stale = made.filter((one) => !entrants.includes(one.ownerId));
  if (stale.length > 0) await tx.delete(team).where(inArray(team.id, stale.map((one) => one.id)));
  const sheets = await tournamentSheets(tx, seriesId);
  if (sheets.size === 0) return;
  const [row] = await tx.select({ pool: series.pool, number: series.number }).from(series).where(eq(series.id, seriesId));
  for (const owner of entrants) {
    const sheet = sheets.get(owner);
    if (!sheet) continue;
    const have = made.find((one) => one.ownerId === owner);
    if (have) {
      if (have.sources === 0) await tx.insert(teamSource).values({ teamId: have.id, snapshotId: sheet, position: 0 });
      continue;
    }
    await insertTeam(tx, {
      id: crypto.randomUUID(),
      ownerId: owner,
      name: `Series ${row!.number} cup`,
      anyPokemon: false,
      slots: emptySlots(CUP_TEAM_SIZE),
      pool: row!.pool,
      sources: [sheet],
      cupId: held.id,
    });
  }
}

export async function lockCup(tx: Tx, cupId: string): Promise<void> {
  await tx.select({ id: cup.id }).from(cup).where(eq(cup.id, cupId)).for("update");
}

export function openCup(seriesId: string, standings: readonly string[], entrants: readonly string[], mode: LeagueMode, by: string | null): Promise<CupMove> {
  return db.transaction(async (tx) => {
    await tx.select({ id: series.id }).from(series).where(eq(series.id, seriesId)).for("update");
    const [held] = await tx.select({ id: cup.id }).from(cup).where(eq(cup.seriesId, seriesId));
    if (held) return { done: false, refused: "exists" };
    const problem = cupProblem(standings, entrants);
    if (problem) return { done: false, refused: problem };
    const [unplayed] = await tx
      .select({ id: leagueMatch.id })
      .from(leagueMatch)
      .innerJoin(leagueRound, eq(leagueRound.id, leagueMatch.roundId))
      .where(and(eq(leagueRound.seriesId, seriesId), isNull(leagueMatch.gamesA)))
      .limit(1);
    if (unplayed) return { done: false, refused: "roundsOpen" };
    const sheets = await tournamentSheets(tx, seriesId);
    if (entrants.some((player) => !sheets.has(player))) return { done: false, refused: "noSheet" };
    const seeds = standings.filter((player) => entrants.includes(player));
    const id = crypto.randomUUID();
    await tx.insert(cup).values({ id, seriesId, mode, state: "building", openedBy: by });
    await tx.insert(cupEntrant).values(seeds.map((playerId, at) => ({ cupId: id, playerId, seed: at + 1 })));
    await settleCup(tx, id);
    return { done: true };
  });
}

export function startCup(seriesId: string, by: string | null): Promise<CupMove> {
  return db.transaction(async (tx) => {
    await tx.select({ id: series.id }).from(series).where(eq(series.id, seriesId)).for("update");
    const [held] = await tx.select({ id: cup.id, state: cup.state }).from(cup).where(eq(cup.seriesId, seriesId)).for("update");
    if (!held) return { done: false, refused: "noCup" };
    if (held.state !== "building") return { done: false, refused: "started" };
    const now = new Date();
    await tx.update(cup).set({ state: "started", startedBy: by, startedAt: now }).where(eq(cup.id, held.id));
    await tx.update(team).set({ lockedAt: now }).where(and(eq(team.cupId, held.id), isNull(team.lockedAt)));
    await settleCup(tx, held.id);
    return { done: true };
  });
}

export function cancelCup(seriesId: string): Promise<CupMove> {
  return db.transaction(async (tx) => {
    await tx.select({ id: series.id }).from(series).where(eq(series.id, seriesId)).for("update");
    const [held] = await tx.select({ id: cup.id, state: cup.state }).from(cup).where(eq(cup.seriesId, seriesId)).for("update");
    if (!held) return { done: false, refused: "noCup" };
    if (held.state !== "building") return { done: false, refused: "started" };
    await tx.delete(cup).where(eq(cup.id, held.id));
    return { done: true };
  });
}

export async function cupBuilding(tx: Tx | typeof db, cupId: string | null): Promise<boolean> {
  if (!cupId) return false;
  const [held] = await tx.select({ state: cup.state }).from(cup).where(eq(cup.id, cupId));
  return held?.state === "building";
}
