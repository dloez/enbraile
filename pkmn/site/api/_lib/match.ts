import { and, asc, eq, gt, inArray, isNull, type SQL } from "drizzle-orm";
import {
  barredBan,
  bringCount,
  canBan,
  covers,
  type TournamentRules,
  tournamentRules,
  decided,
  fits,
  type GameInput,
  gamesProblem,
  type LeagueMode,
  MATCH_GAMES,
  nextGame,
  pickProblem,
  tally,
} from "../../shared/league.js";
import { TournamentConflict, tournamentBuilding, settleTournament } from "./tournament.js";
import { type Reader, type Tx, write } from "./db.js";
import { revealed } from "./series-data.js";
import { heldIn } from "./settings.js";
import { tournamentKindOf, tournamentShowdown, type SeriesShowdown, showdownBattleRoom, showdownFormatName, type ShowdownGameKind } from "../../shared/showdown.js";
import { tournament, gameSide, leagueGame, leagueMatch, leagueRound, series, team } from "./schema.js";
import { chargeTeam } from "./team-changes.js";

export type Refusal =
  | "noMatch"
  | "winner"
  | "order"
  | "closed"
  | "noGame"
  | "past"
  | "score"
  | "later"
  | "notSide"
  | "noDraft"
  | "noBans"
  | "notOpen"
  | "unbannable"
  | "building"
  | "banned"
  | "barred"
  | "slot"
  | "bansFirst"
  | "picked"
  | "pick";

export type Move = { done: true } | { done: false; refused: Refusal };

export const members = (slots: readonly (unknown | null)[]): number => slots.filter((member) => member !== null).length;

type MatchRow = typeof leagueMatch.$inferSelect;

type GameRow = Pick<typeof leagueGame.$inferSelect, "number" | "winnerId" | "faintedA" | "faintedB">;

const played = (g: GameRow) => ({ number: g.number, winner: g.winnerId, faintedA: g.faintedA, faintedB: g.faintedB });

function refusalOf(match: Pick<MatchRow, "playerA" | "playerB" | "gamesA" | "gamesB">, games: GameRow[]): Refusal | null {
  const sides = { a: match.playerA, b: match.playerB };
  const problem = gamesProblem(sides, games.map(played));
  if (problem) return problem;
  return fits({ ...sides, gamesA: match.gamesA, gamesB: match.gamesB }, games.map(played)) ? null : "score";
}

function move(matchId: string, input: GameInput, by: string | null, place: (match: MatchRow, games: GameRow[]) => number | Refusal): Move {
  try {
    return write((tx): Move => {
      const match = tx.select().from(leagueMatch).where(eq(leagueMatch.id, matchId)).get();
      if (!match) return { done: false, refused: "noMatch" };
      if (tournamentBuilding(tx, match.tournamentId)) return { done: false, refused: "building" };
      if (input.winner !== match.playerA && input.winner !== match.playerB) return { done: false, refused: "winner" };
      const games = tx.select().from(leagueGame).where(eq(leagueGame.matchId, matchId)).orderBy(asc(leagueGame.number)).all();
      const number = place(match, games);
      if (typeof number !== "number") return { done: false, refused: number };
      const written = { winnerId: input.winner, faintedA: input.faintedA, faintedB: input.faintedB, replay: input.replay, recordedBy: by, recordedAt: new Date() };
      const after = [...games.filter((g) => g.number !== number), { number, ...written }];
      const sides = { a: match.playerA, b: match.playerB };
      const whole = covers({ ...sides, gamesA: match.gamesA, gamesB: match.gamesB }, games.map(played));
      const refused = refusalOf(whole ? { ...match, gamesA: null, gamesB: null } : match, after);
      if (refused) return { done: false, refused };
      const held = games.find((g) => g.number === number);
      if (held) tx.update(leagueGame).set(written).where(eq(leagueGame.id, held.id)).run();
      else tx.insert(leagueGame).values({ id: crypto.randomUUID(), matchId, number, ...written }).run();
      if (held && held.winnerId !== input.winner) tx.delete(gameSide).where(and(eq(gameSide.matchId, matchId), gt(gameSide.number, after.length))).run();
      if (whole) {
        const sum = tally(sides, after.map(played));
        const result = decided(sum.gamesA, sum.gamesB) ? sum : { gamesA: null, gamesB: null, faintedA: null, faintedB: null };
        tx.update(leagueMatch).set(result).where(eq(leagueMatch.id, matchId)).run();
        if (match.gamesA === null && result.gamesA !== null) {
          const locked = tx.update(team).set({ lockedAt: new Date() }).where(and(teamsOn(match), isNull(team.lockedAt))).returning({ id: team.id }).all();
          for (const { id } of locked) chargeTeam(tx, id);
        }
      }
      if (match.tournamentId) settleTournament(tx, match.tournamentId);
      return { done: true };
    });
  } catch (error) {
    if (error instanceof TournamentConflict) return { done: false, refused: "later" };
    throw error;
  }
}

export function recordGame(matchId: string, input: GameInput, by: string | null): Move {
  return move(matchId, input, by, (match, games) => nextGame({ a: match.playerA, b: match.playerB, gamesA: match.gamesA, gamesB: match.gamesB }, games.map(played)) ?? "closed");
}

export function fixGame(matchId: string, number: number, input: GameInput, by: string | null): Move {
  return move(matchId, input, by, (_, games) => (games.some((g) => g.number === number) ? number : "noGame"));
}

export function importMatch(tx: Tx, match: typeof leagueMatch.$inferInsert, games: (typeof leagueGame.$inferInsert)[]): Move {
  const row = { gamesA: null, gamesB: null, faintedA: null, faintedB: null, ...match };
  if (games.some((g) => g.matchId !== row.id)) return { done: false, refused: "noMatch" };
  if (games.some((g) => g.winnerId !== row.playerA && g.winnerId !== row.playerB)) return { done: false, refused: "winner" };
  const refused = refusalOf(row, games);
  if (refused) return { done: false, refused };
  tx.insert(leagueMatch).values(row).run();
  if (games.length > 0) tx.insert(leagueGame).values(games).run();
  return { done: true };
}

export type SideRow = typeof gameSide.$inferSelect;

function tournamentPlayed(tx: Reader, match: Pick<MatchRow, "tournamentId">): { mode: LeagueMode; rules: TournamentRules } | null {
  if (!match.tournamentId) return null;
  const held = tx.select({ mode: tournament.mode, seriesId: tournament.seriesId }).from(tournament).where(eq(tournament.id, match.tournamentId)).get();
  return held ? { mode: held.mode, rules: tournamentRules(held.mode, heldIn(tx, held.seriesId)?.settings ?? null) } : null;
}

export function teamsOn(match: Pick<MatchRow, "id" | "tournamentId" | "playerA" | "playerB">): SQL {
  return match.tournamentId ? and(eq(team.tournamentId, match.tournamentId), inArray(team.ownerId, [match.playerA, match.playerB]))! : eq(team.matchId, match.id);
}

export function matchTeamsOf(tx: Reader, match: Pick<MatchRow, "id" | "tournamentId" | "playerA" | "playerB">) {
  return tx.select({ id: team.id, ownerId: team.ownerId, slots: team.slots, lockedAt: team.lockedAt, revealed: revealed() }).from(team).where(teamsOn(match)).all();
}

export function started(match: Pick<MatchRow, "playerA" | "playerB">, mode: LeagueMode, teams: ReturnType<typeof matchTeamsOf>): boolean {
  const both = [match.playerA, match.playerB].map((player) => teams.find((one) => one.ownerId === player));
  return both.every((one) => one?.lockedAt) && (mode !== "open" || both.every((one) => one?.revealed));
}

export function sidesOf(tx: Reader, matchId: string): SideRow[] {
  return tx.select().from(gameSide).where(eq(gameSide.matchId, matchId)).all();
}

export type ReadySix = { player: string; team: string; slots: number[] };

export type ReadyFormat = { series: number; showdown: SeriesShowdown };

export type ReadyGame = { number: number; kind: ShowdownGameKind; format: ReadyFormat; sixes: [ReadySix, ReadySix] };

export const readyRoom = (matchId: string, ready: ReadyGame) => showdownBattleRoom(matchId, ready.number, ready.format.series, ready.format.showdown, ready.kind);

export const readyFormatName = (ready: ReadyGame) => showdownFormatName(ready.format.series, ready.format.showdown, ready.kind);

function roundModeOf(tx: Reader, matchId: string): { mode: LeagueMode; format: ReadyFormat } | null {
  const held = tx
    .select({ mode: leagueRound.mode, series: series.number, showdown: series.showdown })
    .from(leagueMatch)
    .innerJoin(leagueRound, eq(leagueRound.id, leagueMatch.roundId))
    .innerJoin(series, eq(series.id, leagueRound.seriesId))
    .where(eq(leagueMatch.id, matchId))
    .get();
  return held ? { mode: held.mode, format: { series: held.series, showdown: held.showdown } } : null;
}

function tournamentFormatOf(tx: Reader, tournamentId: string): ReadyFormat | null {
  return tx.select({ series: series.number, showdown: series.showdown }).from(tournament).innerJoin(series, eq(series.id, tournament.seriesId)).where(eq(tournament.id, tournamentId)).get() ?? null;
}

const filled = (slots: readonly (unknown | null)[]) => slots.flatMap((member, at) => (member === null ? [] : [at]));

export function readyGame(tx: Reader, match: Pick<MatchRow, "id" | "tournamentId" | "playerA" | "playerB" | "gamesA" | "gamesB">): ReadyGame | null {
  const games = tx.select().from(leagueGame).where(eq(leagueGame.matchId, match.id)).orderBy(asc(leagueGame.number)).all();
  const number = nextGame({ a: match.playerA, b: match.playerB, gamesA: match.gamesA, gamesB: match.gamesB }, games.map(played));
  if (number === null) return null;
  const teams = matchTeamsOf(tx, match);
  const own = (player: string) => teams.find((one) => one.ownerId === player && one.lockedAt !== null);
  const [a, b] = [own(match.playerA), own(match.playerB)];
  if (!a || !b) return null;
  const whole: ReadyGame["sixes"] = [{ player: match.playerA, team: a.id, slots: filled(a.slots) }, { player: match.playerB, team: b.id, slots: filled(b.slots) }];
  if (!match.tournamentId) {
    const round = roundModeOf(tx, match.id);
    return round && { number, kind: round.mode, format: round.format, sixes: whole };
  }
  const inTournament = tournamentPlayed(tx, match);
  if (!inTournament || tournamentBuilding(tx, match.tournamentId) || !started(match, inTournament.mode, teams)) return null;
  const format = tournamentFormatOf(tx, match.tournamentId);
  if (!format) return null;
  const { mode, rules } = inTournament;
  if (!rules.draft) return { number, kind: tournamentKindOf(mode), format: { ...format, showdown: tournamentShowdown(format.showdown, rules.brought) }, sixes: whole };
  const sides = sidesOf(tx, match.id).filter((side) => side.number === number);
  const picks = (player: string) => sides.find((side) => side.playerId === player)?.picks ?? null;
  const [picksA, picksB] = [picks(match.playerA), picks(match.playerB)];
  if (!picksA || !picksB) return null;
  return { number, kind: mode, format, sixes: [{ player: match.playerA, team: a.id, slots: [...picksA] }, { player: match.playerB, team: b.id, slots: [...picksB] }] };
}

type Draft = { match: MatchRow; games: GameRow[]; rules: TournamentRules; teams: ReturnType<typeof matchTeamsOf>; sides: SideRow[]; other: string };

function draftMove(matchId: string, number: number, player: string, by: string, make: (tx: Tx, draft: Draft) => Refusal | null): Move {
  if (!Number.isInteger(number) || number < 1 || number > MATCH_GAMES) return { done: false, refused: "noGame" };
  return write((tx): Move => {
    const match = tx.select().from(leagueMatch).where(eq(leagueMatch.id, matchId)).get();
    if (!match) return { done: false, refused: "noMatch" };
    if (player !== by || (player !== match.playerA && player !== match.playerB)) return { done: false, refused: "notSide" };
    const held = tournamentPlayed(tx, match);
    if (!held?.rules.draft) return { done: false, refused: "noDraft" };
    if (tournamentBuilding(tx, match.tournamentId)) return { done: false, refused: "building" };
    const games = tx.select().from(leagueGame).where(eq(leagueGame.matchId, matchId)).orderBy(asc(leagueGame.number)).all();
    const next = nextGame({ a: match.playerA, b: match.playerB, gamesA: match.gamesA, gamesB: match.gamesB }, games.map(played));
    const teams = matchTeamsOf(tx, match);
    if (next !== number || !started(match, held.mode, teams)) return { done: false, refused: "notOpen" };
    const sides = sidesOf(tx, matchId).filter((side) => side.number === number);
    const refused = make(tx, { match, games, rules: held.rules, teams, sides, other: player === match.playerA ? match.playerB : match.playerA });
    return refused ? { done: false, refused } : { done: true };
  });
}

function writeSide(tx: Tx, matchId: string, number: number, player: string, set: Partial<Pick<SideRow, "ban" | "bannedAt" | "picks" | "pickedAt">>): void {
  tx.insert(gameSide)
    .values({ matchId, number, playerId: player, ...set })
    .onConflictDoUpdate({ target: [gameSide.matchId, gameSide.number, gameSide.playerId], set })
    .run();
}

export function banIn(matchId: string, number: number, player: string, slot: number, by: string): Move {
  return draftMove(matchId, number, player, by, (tx, { games, rules, teams, sides, other }) => {
    if (!rules.bans) return "noBans";
    const mine = sides.find((side) => side.playerId === player);
    if (mine?.ban !== null && mine?.ban !== undefined) return "banned";
    const theirs = teams.find((one) => one.ownerId === other);
    if (!theirs || !canBan(members(theirs.slots))) return "unbannable";
    if (slot >= theirs.slots.length || theirs.slots[slot] === null) return "slot";
    const before = tx
      .select({ ban: gameSide.ban })
      .from(gameSide)
      .where(and(eq(gameSide.matchId, matchId), eq(gameSide.number, number - 1), eq(gameSide.playerId, player)))
      .all();
    if (barredBan(player, number, games.map(played), () => before[0]?.ban ?? null) === slot) return "barred";
    writeSide(tx, matchId, number, player, { ban: slot, bannedAt: new Date() });
    return null;
  });
}

export function pickSix(matchId: string, number: number, player: string, slots: readonly number[], by: string): Move {
  return draftMove(matchId, number, player, by, (tx, { rules, teams, sides, other }) => {
    const mine = sides.find((side) => side.playerId === player);
    const theirs = sides.find((side) => side.playerId === other);
    const own = teams.find((one) => one.ownerId === player);
    const against = teams.find((one) => one.ownerId === other);
    const mineOwes = rules.bans && canBan(members(against?.slots ?? []));
    const theirsOwe = rules.bans && canBan(members(own?.slots ?? []));
    if ((mineOwes && mine?.ban == null) || (theirsOwe && theirs?.ban == null)) return "bansFirst";
    if (mine?.picks) return "picked";
    const banned = theirsOwe ? (theirs?.ban ?? null) : null;
    if (!own || pickProblem(own.slots.length, slots, banned, bringCount(rules.brought, members(own.slots), banned !== null)) || slots.some((at) => own.slots[at] === null)) return "pick";
    writeSide(tx, matchId, number, player, { picks: [...slots], pickedAt: new Date() });
    return null;
  });
}
