import { and, asc, eq, inArray, isNull, sql } from "drizzle-orm";
import { type TournamentMatch, GAMES_TO_WIN, tournamentDraw, type TournamentProblem, tournamentProblem, tournamentRules, isStrong, type LeagueMode, type StrongLimit } from "../../shared/league.js";
import { emptySlots } from "../../shared/team.js";
import { type Reader, type Tx, write } from "./db.js";
import { seriesPool } from "./series-pool.js";
import { type TournamentMilestone, tournamentMilestone } from "./milestones.js";
import { heldIn } from "./settings.js";
import { insertTeam, strongLimitOf } from "./teams.js";
import { tournament, tournamentEntrant, gameSide, leagueGame, leagueMatch, leagueRound, save, series, snapshot, team, teamSource } from "./schema.js";
import { chargeTeam } from "./team-changes.js";

export type TournamentRefusal = "exists" | "started" | "noTournament" | "roundsOpen" | "noSheet" | TournamentProblem;

export type TournamentMove = { done: true } | { done: false; refused: TournamentRefusal };

export type TournamentStart = TournamentMove | { done: false; refused: "unsubmitted"; players: string[] } | { done: false; refused: "strong"; limit: StrongLimit; players: string[] } | { done: false; refused: "banned"; limit: StrongLimit; teams: { player: string; species: string[] }[] };

export class TournamentConflict extends Error {}

export function tournamentState(tx: Reader, tournamentId: string) {
  const entrants = tx.select({ player: tournamentEntrant.playerId }).from(tournamentEntrant).where(eq(tournamentEntrant.tournamentId, tournamentId)).orderBy(asc(tournamentEntrant.seed)).all();
  const rows = tx.select().from(leagueMatch).where(eq(leagueMatch.tournamentId, tournamentId)).orderBy(asc(leagueMatch.position)).all();
  const seeds = entrants.map((e) => e.player);
  const played = new Map<string, TournamentMatch>(
    rows.map((row) => [row.slot!, { a: row.playerA, b: row.playerB, gamesA: row.gamesA, gamesB: row.gamesB, faintedA: row.faintedA, faintedB: row.faintedB }]),
  );
  return { seeds, rows, draw: tournamentDraw(seeds, played) };
}

export function settleTournament(tx: Tx, tournamentId: string): void {
  const { rows, draw } = tournamentState(tx, tournamentId);
  const ids = rows.map((row) => row.id);
  const withGames = new Set(ids.length ? tx.selectDistinct({ matchId: leagueGame.matchId }).from(leagueGame).where(inArray(leagueGame.matchId, ids)).all().map((g) => g.matchId) : []);
  const busy = (row: (typeof rows)[number]) => row.gamesA !== null || withGames.has(row.id);
  for (const [position, slot] of draw.slots.entries()) {
    const row = rows.find((r) => r.slot === slot.key);
    if (slot.a && slot.b) {
      if (!row) {
        tx.insert(leagueMatch).values({ id: crypto.randomUUID(), tournamentId, slot: slot.key, position, playerA: slot.a, playerB: slot.b }).run();
      } else if (row.playerA !== slot.a || row.playerB !== slot.b) {
        if (busy(row)) throw new TournamentConflict();
        tx.update(leagueMatch).set({ playerA: slot.a, playerB: slot.b }).where(eq(leagueMatch.id, row.id)).run();
        tx.delete(gameSide).where(eq(gameSide.matchId, row.id)).run();
      }
    } else if (row) {
      if (busy(row)) throw new TournamentConflict();
      tx.delete(leagueMatch).where(eq(leagueMatch.id, row.id)).run();
    }
  }
  const home = tx.select({ seriesId: tournament.seriesId, state: tournament.state }).from(tournament).where(eq(tournament.id, tournamentId)).get();
  if (!home) return;
  giveTournamentTeams(tx, home.seriesId);
  if (home.state === "started" && walkOvers(tx, tournamentId)) settleTournament(tx, tournamentId);
}

function walkOvers(tx: Tx, tournamentId: string): boolean {
  const { seeds, rows } = tournamentState(tx, tournamentId);
  const open = rows.filter((row) => row.gamesA === null);
  if (open.length === 0) return false;
  const played = new Set(tx.selectDistinct({ matchId: leagueGame.matchId }).from(leagueGame).where(inArray(leagueGame.matchId, open.map((row) => row.id))).all().map((g) => g.matchId));
  const teams = tx.select({ ownerId: team.ownerId, slots: team.slots, lockedAt: team.lockedAt }).from(team).where(eq(team.tournamentId, tournamentId)).all();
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

export function tournamentSheets(tx: Reader, seriesId: string, at: TournamentMilestone): Map<string, string> {
  const rows = tx
    .select({ player: save.userId, id: snapshot.id })
    .from(snapshot)
    .innerJoin(save, eq(save.id, snapshot.saveId))
    .where(and(eq(save.seriesId, seriesId), eq(snapshot.milestoneId, at.id)))
    .all();
  return new Map(rows.map(({ player, id }) => [player, id]));
}

export function giveTournamentTeams(tx: Tx, seriesId: string): void {
  const held = tx.select({ id: tournament.id, state: tournament.state, mode: tournament.mode }).from(tournament).where(eq(tournament.seriesId, seriesId)).get();
  if (!held) return;
  const entrants = tx.select({ player: tournamentEntrant.playerId }).from(tournamentEntrant).where(eq(tournamentEntrant.tournamentId, held.id)).all().map((one) => one.player);
  const made = tx
    .select({
      id: team.id,
      ownerId: team.ownerId,
      sources: sql<number>`(select count(*) from ${teamSource} where ${teamSource.teamId} = ${team.id})`.mapWith(Number),
    })
    .from(team)
    .where(eq(team.tournamentId, held.id))
    .all();
  const stale = made.filter((one) => !entrants.includes(one.ownerId));
  if (stale.length > 0) tx.delete(team).where(inArray(team.id, stale.map((one) => one.id))).run();
  const at = tournamentMilestone(tx, seriesId);
  if (!at) return;
  const sheets = tournamentSheets(tx, seriesId, at);
  const row = tx.select({ number: series.number }).from(series).where(eq(series.id, seriesId)).get();
  const size = tournamentRules(held.mode, heldIn(tx, seriesId)?.settings ?? null).team;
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
      name: `Series ${row!.number} tournament`,
      anyPokemon: false,
      slots: emptySlots(size),
      pool: heldIn(tx, seriesId) ? { ...seriesPool(tx, seriesId), moves: "any" } : seriesPool(tx, seriesId),
      sources: [sheet],
      tournamentId: held.id,
    });
  }
}

function unsubmitted(tx: Reader, seriesId: string, at: TournamentMilestone, entrants: readonly string[]): string[] {
  const sheets = tournamentSheets(tx, seriesId, at);
  return entrants.filter((player) => !sheets.has(player));
}

export function openTournament(seriesId: string, standings: readonly string[], entrants: readonly string[], mode: LeagueMode, by: string | null): TournamentMove {
  return write((tx): TournamentMove => {
    const held = tx.select({ id: tournament.id }).from(tournament).where(eq(tournament.seriesId, seriesId)).get();
    if (held) return { done: false, refused: "exists" };
    const problem = tournamentProblem(standings, entrants);
    if (problem) return { done: false, refused: problem };
    const unplayed = tx
      .select({ id: leagueMatch.id })
      .from(leagueMatch)
      .innerJoin(leagueRound, eq(leagueRound.id, leagueMatch.roundId))
      .where(and(eq(leagueRound.seriesId, seriesId), isNull(leagueMatch.gamesA)))
      .limit(1)
      .get();
    if (unplayed) return { done: false, refused: "roundsOpen" };
    const at = tournamentMilestone(tx, seriesId);
    if (!at || (!at.scored && unsubmitted(tx, seriesId, at, entrants).length > 0)) return { done: false, refused: "noSheet" };
    const seeds = standings.filter((player) => entrants.includes(player));
    const id = crypto.randomUUID();
    tx.insert(tournament).values({ id, seriesId, mode, state: "building", openedBy: by }).run();
    tx.insert(tournamentEntrant).values(seeds.map((playerId, at) => ({ tournamentId: id, playerId, seed: at + 1 }))).run();
    settleTournament(tx, id);
    return { done: true };
  });
}

export async function startTournament(seriesId: string, by: string | null): Promise<TournamentStart> {
  const { bannedSpecies, baseTotal } = await import("../../shared/dex.js");
  return write((tx): TournamentStart => {
    const held = tx.select({ id: tournament.id, state: tournament.state }).from(tournament).where(eq(tournament.seriesId, seriesId)).get();
    if (!held) return { done: false, refused: "noTournament" };
    if (held.state !== "building") return { done: false, refused: "started" };
    const at = tournamentMilestone(tx, seriesId);
    const missing = at?.scored ? unsubmitted(tx, seriesId, at, tournamentState(tx, held.id).seeds) : [];
    if (missing.length > 0) return { done: false, refused: "unsubmitted", players: missing };
    giveTournamentTeams(tx, seriesId);
    const limit = strongLimitOf(heldIn(tx, seriesId));
    if (limit) {
      const teams = tx.select({ ownerId: team.ownerId, slots: team.slots }).from(team).where(eq(team.tournamentId, held.id)).all();
      const banned = teams.flatMap((one) => {
        const species = bannedSpecies(one.slots, limit);
        return species.length > 0 ? [{ player: one.ownerId, species }] : [];
      });
      if (banned.length > 0) return { done: false, refused: "banned", limit, teams: banned };
      const players = teams.filter((one) => one.slots.filter((member) => member !== null && isStrong(baseTotal(member.species), limit)).length > limit.most).map((one) => one.ownerId);
      if (players.length > 0) return { done: false, refused: "strong", limit, players };
    }
    const now = new Date();
    tx.update(tournament).set({ state: "started", startedBy: by, startedAt: now }).where(eq(tournament.id, held.id)).run();
    const locked = tx.update(team).set({ lockedAt: now }).where(and(eq(team.tournamentId, held.id), isNull(team.lockedAt))).returning({ id: team.id }).all();
    for (const { id } of locked) chargeTeam(tx, id);
    settleTournament(tx, held.id);
    return { done: true };
  });
}

export function cancelTournament(seriesId: string): TournamentMove {
  return write((tx): TournamentMove => {
    const held = tx.select({ id: tournament.id, state: tournament.state }).from(tournament).where(eq(tournament.seriesId, seriesId)).get();
    if (!held) return { done: false, refused: "noTournament" };
    if (held.state !== "building") return { done: false, refused: "started" };
    tx.delete(tournament).where(eq(tournament.id, held.id)).run();
    return { done: true };
  });
}

export function tournamentStarted(tx: Reader, seriesId: string): boolean {
  return tx.select({ state: tournament.state }).from(tournament).where(eq(tournament.seriesId, seriesId)).get()?.state === "started";
}

export function tournamentBuilding(tx: Reader, tournamentId: string | null): boolean {
  if (!tournamentId) return false;
  const held = tx.select({ state: tournament.state }).from(tournament).where(eq(tournament.id, tournamentId)).get();
  return held?.state === "building";
}
