import { and, asc, desc, eq, inArray, isNotNull, isNull, not, or, sql } from "drizzle-orm";
import { type Context, Hono } from "hono";
import { isStrong, LEAGUE_LEVEL, type LivingMon, lockNeeds, type StrongLimit } from "../../shared/league.js";
import type { HeldSettings } from "../../shared/series-settings.js";
import type { Snapshot } from "../../shared/snapshot.js";
import {
  backedBy,
  type DroppedMember,
  emptySlots,
  FREE_LEVEL,
  FREE_NATURE,
  isFree,
  livePcOf,
  liveSourceId,
  MAX_EV,
  MAX_IV,
  MAX_LEVEL,
  newTeamInput,
  nextTeamName,
  onlyRenamed,
  teamInput,
  type TeamInput,
  teamKind,
  type TeamLeague,
  type TeamPage,
  type TeamRival,
  type TeamRow,
  type TeamSlots,
  type TeamSourceRow,
  TEAM_NAME_MAX,
  teamState,
  type TeamWait,
} from "../../shared/team.js";
import { type SyncState, snapshotOfState } from "../../shared/sync.js";
import { DEFAULT_COSTS } from "../../shared/games.js";
import { fightItems, fightPocketsOf } from "../../shared/items.js";
import { rolledAbilities, withForms } from "./forms.js";
import { gymOf } from "../../shared/series.js";
import { DEFAULT_POOL, type FreePool, type MoveRule, type TeamPool } from "../../shared/pool.js";
import { canLearn } from "../../shared/mon.js";
import type { LevelCap } from "../../shared/series-settings.js";
import { gateRefusal } from "./access.js";
import { body } from "./body.js";
import { db, type Reader, type Tx, write, folded } from "./db.js";
import { seriesPool } from "./series-pool.js";
import { requireAdmin } from "./admin.js";
import { tournament, game, gameSide, leagueGame, leagueMatch, leagueRound, leagueTry, milestone, playerState, save, series, seriesSettings, snapshot, team, teamLiveSource, teamSource, user } from "./schema.js";
import { gatesOwed, hiddenPairs, leagueTeam, mainRunning, notInSeries, revealed, seriesShown, teamsSeenBy, type Viewer, viewer } from "./series-data.js";
import { seesSpreads, slotsWithoutSpreads, withoutSpreads } from "./spreads.js";
import { tournamentMilestone } from "./milestones.js";
import { speciesList } from "./snapshot-parts.js";
import { capAt, capsOf, heldOf, strongLimitOf } from "./settings.js";
import { spentSnapshots } from "./spends.js";
import { beforeHidden, chargeLater, chargeTeam, hadAtLock, hadLive, shortfallOf } from "./team-changes.js";
import { startTournamentGames, startWhenReady } from "./showdown-ready.js";
import { says } from "./i18n.js";

const t = says({
  en: {
    signIn: "Sign in first",
    noTeam: "No such team",
    adminNoTeams: "Admins have no teams",
    notTeam: "Not a team",
    noSnapshot: "No such snapshot",
    outsideSources: "A member comes from outside the team's sources",
    offPc: "A member's Pokémon, ability, moves or item are not what its PC holds",
    ruledOut: "A member's move is outside the move rule its series sets for this team",
    ownerChanges: "Only the team's owner changes it",
    needSource: "A team needs a source",
    ownerDeletes: "Only the team's owner deletes it",
    uploadFirst: "Upload a snapshot first",
    team: "Team",
    locked: "This team is locked",
    notLocked: "This team is not locked",
    abilityClosed: "The game did not let you change abilities yet in this PC: put back each Pokémon's own ability",
    fewSetas: "You don't have enough Mini Setas left in the game for this team's abilities",
    noMint: "You don't have a mint left in the game for one of this team's natures",
    leagueSet: "A league team's sources, size and visibility are set by its match",
    settingsSet: "A league or tournament team's sources, size, visibility, moves and filters are set by its series",
    leagueKept: "A league team stays with its match",
    ownerLocks: "Only the team's owner locks it in",
    notLeague: "Only a league team is locked in",
    fillFirst: (need: number, size: number) => (need === size ? `Fill all ${size} slots before locking in` : `Fill ${need} slots before locking in`),
    tooStrong: (most: number, from: number, upTo: number) => `A league or tournament team holds at most ${most} Pokémon of ${from} to ${upTo} base stat total`,
    banned: (names: string, upTo: number) => `No Pokémon above ${upTo} base stat total plays in a league or tournament team: ${names}`,
    ownerClones: "Only the team's owner or an admin clones it",
    drafting: "A game of this team's match without a result has bans or picks in",
    adminFixes: "An admin changes only the members of a locked league team, keeping its size",
    tryCount: "A try's team keeps its number of Pokémon; change the try's team instead",
    copy: "(copy)",
  },
  es: {
    signIn: "Inicia sesión primero",
    noTeam: "Ese equipo no existe",
    adminNoTeams: "Los administradores no tienen equipos",
    notTeam: "No es un equipo",
    noSnapshot: "Esa captura no existe",
    outsideSources: "Un miembro viene de fuera de las fuentes del equipo",
    offPc: "El Pokémon, la habilidad, los movimientos o el objeto de un miembro no son los que guarda su PC",
    ruledOut: "Un movimiento de un miembro queda fuera de la regla de movimientos que su serie fija para este equipo",
    ownerChanges: "Solo el dueño del equipo puede cambiarlo",
    needSource: "Un equipo necesita una fuente",
    ownerDeletes: "Solo el dueño del equipo puede borrarlo",
    uploadFirst: "Sube antes una captura",
    team: "Equipo",
    locked: "Este equipo está bloqueado",
    notLocked: "Este equipo no está bloqueado",
    abilityClosed: "En este PC el juego aún no dejaba cambiar habilidades: devuelve a cada Pokémon la suya",
    fewSetas: "No te quedan Mini Setas suficientes en el juego para las habilidades de este equipo",
    noMint: "No te queda en el juego una menta para alguna de las naturalezas de este equipo",
    leagueSet: "Las fuentes, el tamaño y la visibilidad de un equipo de liga los fija su enfrentamiento",
    settingsSet: "Las fuentes, el tamaño, la visibilidad, los movimientos y los filtros de un equipo de liga o de torneo los fija su serie",
    leagueKept: "Un equipo de liga se queda con su enfrentamiento",
    ownerLocks: "Solo el dueño del equipo puede bloquearlo",
    notLeague: "Solo se bloquea un equipo de liga",
    fillFirst: (need: number, size: number) => (need === size ? `Llena los ${size} huecos antes de bloquearlo` : `Llena ${need} huecos antes de bloquearlo`),
    tooStrong: (most: number, from: number, upTo: number) => `Un equipo de liga o de torneo lleva como mucho ${most} Pokémon con un total de estadísticas base de ${from} a ${upTo}`,
    banned: (names: string, upTo: number) => `Ningún Pokémon con más de ${upTo} de estadísticas base juega en un equipo de liga o de torneo: ${names}`,
    ownerClones: "Solo el dueño del equipo o un administrador lo clona",
    drafting: "Una partida sin resultado del combate de este equipo ya tiene vetos o elecciones",
    adminFixes: "Un administrador solo cambia los miembros de un equipo de liga bloqueado, sin cambiar su tamaño",
    tryCount: "El equipo de un intento conserva su número de Pokémon; cambia el equipo del intento",
    copy: "(copia)",
  },
});

export const teams = new Hono();

export type NewTeam = { id: string; ownerId: string; name: string; anyPokemon: boolean; slots: TeamSlots; pool: TeamPool; freePool?: FreePool; sources: readonly string[]; matchId?: string; tournamentId?: string; locked?: { at: Date; by: string | null }; private?: boolean };

export function insertTeam(tx: Tx, made: NewTeam): void {
  tx.insert(team)
    .values({
      id: made.id,
      ownerId: made.ownerId,
      name: made.name,
      size: made.slots.length,
      anyPokemon: made.anyPokemon,
      slots: made.slots,
      pool: made.pool,
      ...(made.freePool ? { freePool: made.freePool } : {}),
      ...(made.private !== undefined ? { private: made.private } : {}),
      matchId: made.matchId ?? null,
      tournamentId: made.tournamentId ?? null,
      lockedAt: made.locked?.at ?? null,
      lockedBy: made.locked?.by ?? null,
    })
    .run();
  putSources(tx, made.id, made.sources);
}

function putSources(tx: Tx, teamId: string, sources: readonly string[]): void {
  tx.delete(teamSource).where(eq(teamSource.teamId, teamId)).run();
  tx.delete(teamLiveSource).where(eq(teamLiveSource.teamId, teamId)).run();
  sources.forEach((source, position) => {
    const live = livePcOf(source);
    if (live) tx.insert(teamLiveSource).values({ teamId, ...live, position }).run();
    else tx.insert(teamSource).values({ teamId, snapshotId: source, position }).run();
  });
}

const sourceColumns = {
  teamId: teamSource.teamId,
  id: snapshot.id,
  seriesId: series.id,
  playerId: user.id,
  playerName: user.name,
  seriesNumber: series.number,
  seriesName: series.name,
  milestone: milestone.name,
  position: teamSource.position,
};

const liveColumns = {
  teamId: teamLiveSource.teamId,
  seriesId: series.id,
  playerId: user.id,
  playerName: user.name,
  seriesNumber: series.number,
  seriesName: series.name,
  position: teamLiveSource.position,
};

const asLive = <R extends { seriesId: string; playerId: string }>(row: R) => ({ ...row, id: liveSourceId(row.seriesId, row.playerId), milestone: null });

const inOrder = <R extends { position: number }>(rows: R[]): R[] => rows.sort((a, b) => a.position - b.position);

async function sourcesOf(teamIds: string[]) {
  if (teamIds.length === 0) return [];
  const live = await db
    .select(liveColumns)
    .from(teamLiveSource)
    .innerJoin(user, eq(user.id, teamLiveSource.userId))
    .innerJoin(series, eq(series.id, teamLiveSource.seriesId))
    .where(inArray(teamLiveSource.teamId, teamIds));
  return inOrder([...(await sourcesQuery().where(inArray(teamSource.teamId, teamIds))), ...live.map(asLive)]);
}

function sourcesQuery() {
  return db
    .select(sourceColumns)
    .from(teamSource)
    .innerJoin(snapshot, eq(snapshot.id, teamSource.snapshotId))
    .innerJoin(save, eq(save.id, snapshot.saveId))
    .innerJoin(user, eq(user.id, save.userId))
    .innerJoin(series, eq(series.id, save.seriesId))
    .innerJoin(milestone, eq(milestone.id, snapshot.milestoneId));
}

type SourceRow = Omit<Awaited<ReturnType<typeof sourcesOf>>[number], "teamId" | "position">;

function sourceOf(row: SourceRow): TeamSourceRow {
  return {
    id: row.id,
    player: { id: row.playerId, name: row.playerName },
    series: { number: row.seriesNumber, name: row.seriesName },
    milestone: row.milestone,
  };
}

async function owned(id: string, ownerId: string) {
  const [row] = await db
    .select({ matchId: team.matchId, tournamentId: team.tournamentId, lockedAt: team.lockedAt, slots: team.slots })
    .from(team)
    .where(and(eq(team.id, id), eq(team.ownerId, ownerId)));
  return row && { ...row, league: row.matchId !== null || row.tournamentId !== null };
}

export function tournamentMatchesOf(tx: Reader, tournamentId: string, owner: string): string[] {
  const rows = tx
    .select({ id: leagueMatch.id })
    .from(leagueMatch)
    .where(and(eq(leagueMatch.tournamentId, tournamentId), or(eq(leagueMatch.playerA, owner), eq(leagueMatch.playerB, owner))))
    .all();
  return rows.map((one) => one.id);
}

function homeMatches(tx: Tx, id: string): { league: boolean; matches: string[]; ownerId: string } | null {
  const home = tx.select({ matchId: team.matchId, tournamentId: team.tournamentId, ownerId: team.ownerId }).from(team).where(eq(team.id, id)).get();
  if (!home) return null;
  const ids = home.matchId ? [home.matchId] : home.tournamentId ? tournamentMatchesOf(tx, home.tournamentId, home.ownerId) : [];
  return { league: home.matchId !== null || home.tournamentId !== null, matches: ids, ownerId: home.ownerId };
}

function draftingAny(tx: Tx, matchIds: readonly string[]): boolean {
  return matchIds.some((matchId) => drafting(tx, matchId));
}

async function leagueRulesOf(league: TeamLeague | null): Promise<{ battleLevel: number; strongLimit: StrongLimit | null; poolFixed: boolean }> {
  const plain = { battleLevel: LEAGUE_LEVEL, strongLimit: null, poolFixed: false };
  if (!league || league.kind === "try") return plain;
  const [row] = await db.select({ id: series.id, battleLevel: series.battleLevel }).from(series).where(eq(series.number, league.series));
  if (!row) return plain;
  const held = await heldOf(row.id);
  if (!held) return { ...plain, battleLevel: row.battleLevel };
  return {
    battleLevel: row.battleLevel,
    strongLimit: strongLimitOf(held),
    poolFixed: true,
  };
}

async function teamSettings(home: { matchId: string | null; tournamentId: string | null }): Promise<HeldSettings | null> {
  const [row] = home.tournamentId
    ? await db.select({ seriesId: tournament.seriesId }).from(tournament).where(eq(tournament.id, home.tournamentId))
    : await db
        .select({ seriesId: leagueRound.seriesId })
        .from(leagueMatch)
        .innerJoin(leagueRound, eq(leagueRound.id, leagueMatch.roundId))
        .where(eq(leagueMatch.id, home.matchId ?? ""));
  return row ? heldOf(row.seriesId) : null;
}

async function strongIn(slots: TeamSlots, limit: StrongLimit): Promise<number> {
  const { baseTotal } = await import("../../shared/dex.js");
  return slots.filter((member) => member !== null && isStrong(baseTotal(member.species), limit)).length;
}

async function bannedIn(slots: TeamSlots, limit: StrongLimit): Promise<string[]> {
  const { bannedSpecies } = await import("../../shared/dex.js");
  return bannedSpecies(slots, limit);
}

async function livingOn(teamId: string): Promise<LivingMon[] | null> {
  const [row] = await db
    .select({ living: speciesList() })
    .from(teamSource)
    .innerJoin(snapshot, eq(snapshot.id, teamSource.snapshotId))
    .where(eq(teamSource.teamId, teamId))
    .orderBy(asc(teamSource.position))
    .limit(1);
  if (!row) return null;
  const { baseTotal, speciesTags } = await import("../../shared/dex.js");
  return row.living.map((species) => ({ tags: speciesTags(species), total: baseTotal(species) }));
}

export function lockTryTeam(tx: Tx, id: string, by: string): void {
  for (const live of tx.select().from(teamLiveSource).where(eq(teamLiveSource.teamId, id)).all()) freezeLive(tx, [live]);
  tx.update(team)
    .set({ lockedAt: new Date(), lockedBy: by })
    .where(and(eq(team.id, id), isNull(team.lockedAt)))
    .run();
  chargeTeam(tx, id);
  tx.update(team).set({ private: false }).where(eq(team.id, id)).run();
}

function copyName(name: string, suffix: string): string {
  return `${name.slice(0, TEAM_NAME_MAX - suffix.length - 1).trimEnd()} ${suffix}`;
}

export function copySuffix(c: Context): string {
  return t(c).copy;
}

function drafting(tx: Tx, matchId: string): boolean {
  const drafted = tx
    .select({ number: gameSide.number })
    .from(gameSide)
    .where(
      and(
        eq(gameSide.matchId, matchId),
        or(isNotNull(gameSide.ban), isNotNull(gameSide.picks)),
        sql`not exists (select 1 from ${leagueGame} where ${leagueGame.matchId} = ${gameSide.matchId} and ${leagueGame.number} = ${gameSide.number})`,
      ),
    )
    .limit(1)
    .get();
  return drafted !== undefined;
}

export function underWay(tx: Reader, matchId: string): boolean {
  const played = tx.select({ number: leagueGame.number }).from(leagueGame).where(eq(leagueGame.matchId, matchId)).limit(1).get();
  if (played) return true;
  const drafted = tx
    .select({ number: gameSide.number })
    .from(gameSide)
    .where(and(eq(gameSide.matchId, matchId), or(isNotNull(gameSide.ban), isNotNull(gameSide.picks))))
    .limit(1)
    .get();
  return drafted !== undefined;
}

export function standsOn(tx: Reader, snapshotId: string, deleting: boolean): "underWay" | "played" | null {
  const homes = tx
    .selectDistinct({ matchId: team.matchId, tournamentId: team.tournamentId, ownerId: team.ownerId })
    .from(teamSource)
    .innerJoin(team, eq(team.id, teamSource.teamId))
    .where(and(eq(teamSource.snapshotId, snapshotId), leagueTeam()))
    .all();
  const tournamentHomes = homes.map((row) => (row.tournamentId ? tournamentMatchesOf(tx, row.tournamentId, row.ownerId) : []));
  const matchIds = [...new Set([...homes.flatMap((row) => (row.matchId ? [row.matchId] : [])), ...tournamentHomes.flat()])].sort();
  if (matchIds.length === 0) return null;
  const matches = tx
    .select({ id: leagueMatch.id, gamesA: leagueMatch.gamesA })
    .from(leagueMatch)
    .where(inArray(leagueMatch.id, matchIds))
    .orderBy(asc(leagueMatch.id))
    .all();
  let played = false;
  for (const match of matches) {
    if (match.gamesA !== null) played = true;
    else if (underWay(tx, match.id)) return "underWay";
  }
  return deleting && played ? "played" : null;
}

type SnapshotMon = Snapshot["pokemon"][number];

function clamp(value: number, low: number, high: number): number {
  return Math.min(high, Math.max(low, value));
}

function spread(from: SnapshotMon["evs"], fallback: number, max: number) {
  const stat = (key: "hp" | "atk" | "def" | "spa" | "spd" | "spe") => clamp(from?.[key] ?? fallback, 0, max);
  return { hp: stat("hp"), atk: stat("atk"), def: stat("def"), spa: stat("spa"), spd: stat("spd"), spe: stat("spe") };
}

export function freed(slots: TeamSlots, snapshotId: string, pokemon: readonly SnapshotMon[]): TeamSlots {
  return slots.map((member) => {
    if (member === null || isFree(member) || member.source !== snapshotId) return member;
    const mon = pokemon[member.index];
    if (!mon || mon.species !== member.species) return null;
    return {
      free: true as const,
      species: member.species,
      item: member.item,
      ability: member.ability ?? mon.ability,
      level: clamp(mon.level ?? FREE_LEVEL, 1, MAX_LEVEL),
      nature: member.nature ?? mon.nature ?? FREE_NATURE,
      evs: spread(mon.evs, 0, MAX_EV),
      ivs: spread(mon.ivs, MAX_IV, MAX_IV),
      moves: member.moves,
    };
  });
}

export type Sheeted = { id: string; data: Pick<Snapshot, "pokemon" | "items" | "tms"> };

type RestingTeam = Pick<typeof team.$inferSelect, "id" | "tournamentId" | "lockedAt" | "slots" | "dropped"> & { position: number };

export function teamsOn(tx: Reader, snapshotId: string): (RestingTeam & { matchId: string | null })[] {
  return tx
    .select({ id: team.id, matchId: team.matchId, tournamentId: team.tournamentId, lockedAt: team.lockedAt, slots: team.slots, dropped: team.dropped, position: teamSource.position })
    .from(teamSource)
    .innerJoin(team, eq(team.id, teamSource.teamId))
    .where(eq(teamSource.snapshotId, snapshotId))
    .all();
}

const movesOf = (mon: SnapshotMon) => [...(mon.moves?.current ?? []), ...(mon.moves?.relearner ?? []), ...(mon.moves?.tms ?? [])];

const abilitiesOf = (mon: SnapshotMon) => [...(mon.abilities?.base ?? []), ...(mon.abilities?.hidden ?? []), ...(mon.ability ? [mon.ability] : [])];

function stockOf(from: Sheeted): Map<string, number> {
  const stock = new Map<string, number>();
  for (const entry of from.data.items) if (entry.showdown) stock.set(entry.showdown, (stock.get(entry.showdown) ?? 0) + entry.quantity);
  return stock;
}

const gone = (id: string, was: readonly string[], now: readonly string[]) => was.includes(id) && !now.includes(id);

type Pc = { pokemon: readonly SnapshotMon[]; items: Snapshot["items"]; pockets: readonly number[]; badges: readonly boolean[] };

async function pcsOf(ids: readonly string[]): Promise<Map<string, Pc>> {
  if (ids.length === 0) return new Map();
  const snapshotIds = ids.filter((id) => livePcOf(id) === null);
  const pcs = new Map<string, Pc>();
  for (const id of ids) {
    const live = livePcOf(id);
    if (!live) continue;
    const [held] = await db
      .select({ state: playerState.state, baseBuild: game.baseBuild })
      .from(playerState)
      .innerJoin(series, eq(series.id, playerState.seriesId))
      .leftJoin(game, eq(game.id, series.gameId))
      .where(and(eq(playerState.seriesId, live.seriesId), eq(playerState.userId, live.userId)));
    if (held) pcs.set(id, { pokemon: held.state.pokemon, items: held.state.items, pockets: fightPocketsOf(held.baseBuild), badges: held.state.trainer.badges });
  }
  if (snapshotIds.length === 0) return pcs;
  const rows = await db
    .select({ id: snapshot.id, data: snapshot.data, baseBuild: game.baseBuild })
    .from(snapshot)
    .innerJoin(save, eq(save.id, snapshot.saveId))
    .innerJoin(series, eq(series.id, save.seriesId))
    .leftJoin(game, eq(game.id, series.gameId))
    .where(inArray(snapshot.id, snapshotIds));
  for (const row of rows) pcs.set(row.id, { pokemon: row.data.pokemon, items: row.data.items, pockets: fightPocketsOf(row.baseBuild), badges: row.data.trainer.badges });
  return pcs;
}

type MoveRuling = { rule: MoveRule; capOf: (badges: readonly boolean[]) => LevelCap | null };

async function seriesMoveRule(id: string): Promise<MoveRuling | null> {
  const [row] = await db
    .select({ pool: team.pool, matchId: team.matchId, tournamentId: team.tournamentId, seriesId: leagueRound.seriesId, milestone: milestone.name })
    .from(team)
    .leftJoin(leagueMatch, eq(leagueMatch.id, team.matchId))
    .leftJoin(leagueRound, eq(leagueRound.id, leagueMatch.roundId))
    .leftJoin(milestone, eq(milestone.id, leagueRound.milestoneId))
    .where(eq(team.id, id));
  if (!row || (row.matchId === null && row.tournamentId === null) || !(await teamSettings(row))) return null;
  const { seriesId, milestone: name } = row;
  if (row.tournamentId !== null || seriesId === null || name === null) return { rule: row.pool.moves, capOf: () => null };
  const capOf = await capsOf([seriesId]);
  const roundGym = gymOf(name);
  return { rule: row.pool.moves, capOf: (badges) => capOf(seriesId, capAt(roundGym, badges)) };
}

const learnList = (ids: readonly string[]) => ids.map((id) => ({ id }));

function ruledOut(slots: TeamSlots, pcs: ReadonlyMap<string, Pc>, ruling: MoveRuling): boolean {
  for (const member of slots) {
    if (member === null || isFree(member)) continue;
    const pc = pcs.get(member.source);
    const mon = pc?.pokemon[member.index];
    if (!pc || !mon?.moves) continue;
    const learner = {
      level: mon.level,
      levelCap: ruling.capOf(pc.badges),
      learnable: { current: learnList(mon.moves.current), relearner: learnList(mon.moves.relearner), tms: learnList(mon.moves.tms), levels: mon.moves.levels ?? null },
    };
    if (member.moves.some((move) => move !== null && canLearn(learner, move, ruling.rule) === "no")) return true;
  }
  return false;
}

function offPc(slots: TeamSlots, pcs: ReadonlyMap<string, Pc>): boolean {
  const fielded = new Set<string>();
  const held = new Map<string, Map<string, number>>();
  for (const member of slots) {
    if (member === null || isFree(member)) continue;
    const pc = pcs.get(member.source);
    const mon = pc?.pokemon[member.index];
    const place = `${member.source} ${member.index}`;
    if (!mon || mon.species !== member.species || fielded.has(place)) return true;
    fielded.add(place);
    if (member.ability !== null && !abilitiesOf(mon).includes(member.ability)) return true;
    if (mon.moves && member.moves.some((move) => move !== null && !movesOf(mon).includes(move))) return true;
    if (member.item === null) continue;
    const items = held.get(member.source) ?? new Map<string, number>();
    items.set(member.item, (items.get(member.item) ?? 0) + 1);
    held.set(member.source, items);
  }
  for (const [source, items] of held) {
    const pc = pcs.get(source)!;
    const stock = fightItems(pc.items, pc.pockets);
    for (const [item, count] of items) if (count > (stock.find((entry) => entry.item === item)?.quantity ?? 0)) return true;
  }
  return false;
}

export function movedOnto(slots: TeamSlots, from: Sheeted, to: Sheeted): { slots: TeamSlots; dropped: DroppedMember[]; cleared: boolean } {
  const dropped: DroppedMember[] = [];
  let cleared = false;
  const left = stockOf(to);
  const taken = new Set<number>();
  const moved = slots.map((member) => {
    if (member === null || isFree(member) || member.source !== from.id) return member;
    const was = from.data.pokemon[member.index];
    const index = was?.personalId ? to.data.pokemon.findIndex((mon) => mon.personalId === was.personalId) : -1;
    const now = to.data.pokemon[index];
    if (!was || !now || taken.has(index)) {
      dropped.push({ species: member.species, nickname: member.nickname ?? was?.nickname ?? null });
      return null;
    }
    taken.add(index);
    const item = member.item && (left.get(member.item) ?? 0) > 0 ? member.item : null;
    if (item) left.set(item, left.get(item)! - 1);
    const ability = member.ability && gone(member.ability, abilitiesOf(was), abilitiesOf(now)) ? null : member.ability;
    const moves = member.moves.map((move) => (move && gone(move, movesOf(was), movesOf(now)) ? null : move));
    if (item !== member.item || ability !== member.ability || moves.some((move, at) => move !== member.moves[at])) cleared = true;
    return { ...member, source: to.id, index, species: now.species, item, ability, moves };
  });
  return { slots: moved, dropped, cleared };
}

export function moveTeams(tx: Tx, resting: readonly RestingTeam[], from: Sheeted, to: Sheeted): void {
  for (const one of resting) {
    const { slots, dropped, cleared } = movedOnto(one.slots, from, to);
    const reopened = one.tournamentId !== null && one.lockedAt !== null && (dropped.length > 0 || cleared);
    tx.update(team)
      .set({ slots, dropped: [...one.dropped, ...dropped], ...(reopened ? { lockedAt: null, lockedBy: null } : {}) })
      .where(eq(team.id, one.id))
      .run();
    tx.delete(teamSource).where(and(eq(teamSource.teamId, one.id), eq(teamSource.snapshotId, from.id))).run();
    tx.insert(teamSource).values({ teamId: one.id, snapshotId: to.id, position: one.position }).onConflictDoNothing().run();
  }
}

type LiveRow = Pick<typeof teamLiveSource.$inferSelect, "teamId" | "seriesId" | "userId">;

const onLivePc = (seriesId: string, userId: string) => and(eq(teamLiveSource.seriesId, seriesId), eq(teamLiveSource.userId, userId));

function freezeLive(tx: Tx, rows: readonly LiveRow[]): void {
  for (const { teamId, seriesId, userId } of rows) {
    const one = tx.select({ ownerId: team.ownerId, slots: team.slots }).from(team).where(eq(team.id, teamId)).get();
    const held = tx.select({ state: playerState.state, stateAt: playerState.stateAt }).from(playerState).where(and(eq(playerState.seriesId, seriesId), eq(playerState.userId, userId))).get();
    if (!one || !held) continue;
    const whole = snapshotOfState(held.state);
    const data = one.ownerId === userId ? whole : withoutSpreads(beforeHidden(tx, seriesId, userId, held.stateAt, whole, revealed()));
    tx.update(team)
      .set({ slots: freed(one.slots, liveSourceId(seriesId, userId), data.pokemon), anyPokemon: true })
      .where(eq(team.id, teamId))
      .run();
    tx.delete(teamLiveSource).where(and(eq(teamLiveSource.teamId, teamId), onLivePc(seriesId, userId))).run();
  }
}

export function freezeLivePc(tx: Tx, seriesId: string, userId: string): void {
  freezeLive(tx, tx.select().from(teamLiveSource).where(onLivePc(seriesId, userId)).all());
}

export function followLivePc(tx: Tx, seriesId: string, userId: string, was: SyncState, now: SyncState): void {
  const id = liveSourceId(seriesId, userId);
  const resting = tx
    .select({ id: team.id, slots: team.slots, dropped: team.dropped, updatedAt: team.updatedAt })
    .from(teamLiveSource)
    .innerJoin(team, eq(team.id, teamLiveSource.teamId))
    .where(onLivePc(seriesId, userId))
    .all();
  for (const one of resting) {
    const { slots, dropped } = movedOnto(one.slots, { id, data: was }, { id, data: now });
    if (JSON.stringify(slots) === JSON.stringify(one.slots)) continue;
    tx.update(team).set({ slots, dropped: [...one.dropped, ...dropped], updatedAt: one.updatedAt }).where(eq(team.id, one.id)).run();
  }
}

export function startOver(tx: Tx, seriesId: string, snapshotId: string, suffix: string, movedTo: string | null): void {
  const sheet = tx.select({ data: snapshot.data }).from(snapshot).where(eq(snapshot.id, snapshotId)).get();
  if (!sheet) return;
  const tournamentAt = tournamentMilestone(tx, seriesId);
  const resting = tx
    .select({ matchId: leagueMatch.id, round: leagueRound.milestoneId })
    .from(teamSource)
    .innerJoin(team, eq(team.id, teamSource.teamId))
    .innerJoin(leagueMatch, eq(leagueMatch.id, team.matchId))
    .leftJoin(leagueRound, eq(leagueRound.id, leagueMatch.roundId))
    .where(and(eq(teamSource.snapshotId, snapshotId), isNull(leagueMatch.gamesA)))
    .all();
  const matchIds = [...new Set(resting.filter((row) => movedTo === null || (row.round ?? tournamentAt?.id) !== movedTo).map((row) => row.matchId))].sort();
  const restingTournament =
    movedTo !== null && movedTo === tournamentAt?.id
      ? []
      : tx
          .select({ id: team.id })
          .from(teamSource)
          .innerJoin(team, eq(team.id, teamSource.teamId))
          .where(
            and(
              eq(teamSource.snapshotId, snapshotId),
              isNotNull(team.tournamentId),
              sql`not exists (select 1 from ${leagueMatch} where ${leagueMatch.tournamentId} = ${team.tournamentId} and ${leagueMatch.gamesA} is not null and (${leagueMatch.playerA} = ${team.ownerId} or ${leagueMatch.playerB} = ${team.ownerId}))`,
            ),
          )
          .all();
  const homes = [...matchIds.map((matchId) => eq(team.matchId, matchId)), ...(restingTournament.length ? [inArray(team.id, restingTournament.map((one) => one.id))] : [])];
  for (const home of homes) {
    const held = tx
      .select({ id: team.id, ownerId: team.ownerId, name: team.name, slots: team.slots, pool: team.pool, freePool: team.freePool })
      .from(team)
      .innerJoin(teamSource, eq(teamSource.teamId, team.id))
      .where(and(home, eq(teamSource.snapshotId, snapshotId)))
      .all();
    for (const one of held) {
      if (one.slots.some((member) => member !== null)) {
        const sources = sourceIds(one.id, tx);
        insertTeam(tx, {
          id: crypto.randomUUID(),
          ownerId: one.ownerId,
          name: copyName(one.name, suffix),
          anyPokemon: true,
          slots: movedTo === null ? freed(one.slots, snapshotId, sheet.data.pokemon) : one.slots,
          pool: one.pool,
          freePool: one.freePool,
          sources: movedTo === null ? sources.filter((id) => id !== snapshotId) : sources,
          private: true,
        });
      }
      tx.delete(team).where(eq(team.id, one.id)).run();
    }
  }
}

function sourceIds(teamId: string, tx: Reader = db): string[] {
  const snapshots = tx.select({ id: teamSource.snapshotId, position: teamSource.position }).from(teamSource).where(eq(teamSource.teamId, teamId)).all();
  const live = tx.select().from(teamLiveSource).where(eq(teamLiveSource.teamId, teamId)).all();
  return inOrder([...snapshots, ...live.map((row) => ({ id: liveSourceId(row.seriesId, row.userId), position: row.position }))]).map((row) => row.id);
}

async function stored(id: string): Promise<{ slots: TeamSlots; anyPokemon: boolean }> {
  const [row] = await db.select({ slots: team.slots, anyPokemon: team.anyPokemon }).from(team).where(eq(team.id, id));
  return row ?? { slots: [], anyPokemon: false };
}

async function latestSnapshot(userId: string, reader: Viewer): Promise<{ id: string; seriesId: string; number: number } | undefined> {
  const [row] = await db
    .select({ id: snapshot.id, seriesId: series.id, number: series.number })
    .from(snapshot)
    .innerJoin(save, eq(save.id, snapshot.saveId))
    .innerJoin(series, eq(series.id, save.seriesId))
    .innerJoin(milestone, eq(milestone.id, snapshot.milestoneId))
    .where(and(eq(save.userId, userId), seriesShown(reader)))
    .orderBy(desc(snapshot.takenAt), desc(milestone.position))
    .limit(1);
  return row;
}

async function newTeamPool(sources: readonly string[], latest: string | undefined): Promise<TeamPool> {
  const [first] = sources;
  const live = first ? livePcOf(first) : null;
  const [row] = live
    ? [{ id: live.seriesId }]
    : first
    ? await db
        .select({ id: series.id })
        .from(snapshot)
        .innerJoin(save, eq(save.id, snapshot.saveId))
        .innerJoin(series, eq(series.id, save.seriesId))
        .where(eq(snapshot.id, first))
    : [];
  const [running] = row || latest ? [] : await db.select({ id: series.id }).from(series).where(mainRunning()).orderBy(desc(series.number)).limit(1);
  const seriesId = row?.id ?? latest ?? running?.id;
  return seriesId ? seriesPool(db, seriesId) : DEFAULT_POOL;
}

async function shownSnapshots(reader: Viewer, ids: readonly string[]): Promise<boolean> {
  const snapshotIds = ids.filter((id) => livePcOf(id) === null);
  for (const id of ids) {
    const live = livePcOf(id);
    if (!live) continue;
    const [held] = await db
      .select({ id: series.id })
      .from(playerState)
      .innerJoin(series, eq(series.id, playerState.seriesId))
      .where(and(eq(playerState.seriesId, live.seriesId), eq(playerState.userId, live.userId), seriesShown(reader)));
    if (!held) return false;
  }
  if (snapshotIds.length === 0) return true;
  const rows = await db
    .select({ id: snapshot.id })
    .from(snapshot)
    .innerJoin(save, eq(save.id, snapshot.saveId))
    .innerJoin(series, eq(series.id, save.seriesId))
    .where(and(inArray(snapshot.id, snapshotIds), seriesShown(reader)));
  return rows.length === snapshotIds.length;
}

teams.use("/:id/*", async (c, next) => {
  const reader = await viewer(c.req.raw);
  for (const { id, gate } of reader ? await gatesOwed(reader) : []) {
    const [held] = await db.select({ id: team.id }).from(team).where(and(eq(team.id, c.req.param("id")), eq(team.ownerId, reader!.id), not(notInSeries([id]))));
    if (held) return gateRefusal(c, gate);
  }
  await next();
});

teams.get("/snapshots", async (c) => {
  const reader = await viewer(c.req.raw);
  if (!reader) return c.json({ error: t(c).signIn }, 401);
  const rows = await db
    .select({
      id: snapshot.id,
      seriesId: series.id,
      playerId: user.id,
      playerName: user.name,
      seriesNumber: series.number,
      seriesName: series.name,
      milestone: milestone.name,
    })
    .from(snapshot)
    .innerJoin(save, eq(save.id, snapshot.saveId))
    .innerJoin(user, eq(user.id, save.userId))
    .innerJoin(series, eq(series.id, save.seriesId))
    .innerJoin(milestone, eq(milestone.id, snapshot.milestoneId))
    .where(seriesShown(reader))
    .orderBy(desc(series.number), asc(folded(user.name)), desc(milestone.position));
  const live = await db
    .select({ seriesId: series.id, playerId: user.id, playerName: user.name, seriesNumber: series.number, seriesName: series.name })
    .from(playerState)
    .innerJoin(user, eq(user.id, playerState.userId))
    .innerJoin(series, eq(series.id, playerState.seriesId))
    .where(and(seriesShown(reader), eq(series.ingestion, "automatic")));
  const list = [...live.map(asLive), ...rows].sort((a, b) => b.seriesNumber - a.seriesNumber || a.playerName.localeCompare(b.playerName, undefined, { sensitivity: "base" }));
  return c.json(list.map(sourceOf) satisfies TeamSourceRow[]);
});

async function tryTeams(ids: readonly string[]): Promise<Map<string, TeamLeague>> {
  if (ids.length === 0) return new Map();
  const numbered = db
    .select({
      id: leagueTry.id,
      teamId: leagueTry.teamId,
      seriesNumber: series.number,
      loggedAt: leagueTry.loggedAt,
      number: sql<number>`row_number() over (partition by ${leagueTry.seriesId}, ${leagueTry.playerId} order by ${leagueTry.loggedAt}, ${leagueTry.id})`.mapWith(Number).as("try_number"),
    })
    .from(leagueTry)
    .innerJoin(series, eq(series.id, leagueTry.seriesId))
    .as("numbered");
  const rows = await db
    .select()
    .from(numbered)
    .where(and(isNotNull(numbered.teamId), inArray(numbered.teamId, [...ids])))
    .orderBy(asc(numbered.loggedAt), asc(numbered.id));
  return new Map(rows.map((row) => [row.teamId ?? "", { kind: "try", series: row.seriesNumber, number: row.number, at: row.loggedAt.toISOString() }]));
}

async function tournamentTeams(ids: readonly string[]): Promise<Map<string, TeamLeague>> {
  if (ids.length === 0) return new Map();
  const rows = await db
    .select({ id: team.id, series: series.number })
    .from(team)
    .innerJoin(tournament, eq(tournament.id, team.tournamentId))
    .innerJoin(series, eq(series.id, tournament.seriesId))
    .where(inArray(team.id, [...ids]));
  return new Map(rows.map((row) => [row.id, { kind: "tournament", series: row.series }]));
}

const roundNumber = sql<number>`(select count(*) from ${milestone} as round_mark where round_mark.series_id = ${milestone.seriesId} and round_mark.mark = 'round' and round_mark.position <= ${milestone.position})`.mapWith(Number);

async function roundTeams(ids: readonly string[], reader: Viewer): Promise<Map<string, TeamLeague>> {
  if (ids.length === 0) return new Map();
  const rows = await db
    .select({ id: team.id, ownerId: team.ownerId, match: leagueMatch.id, a: leagueMatch.playerA, b: leagueMatch.playerB, series: series.number, round: roundNumber, milestone: milestone.name })
    .from(team)
    .innerJoin(leagueMatch, eq(leagueMatch.id, team.matchId))
    .innerJoin(leagueRound, eq(leagueRound.id, leagueMatch.roundId))
    .innerJoin(milestone, eq(milestone.id, leagueRound.milestoneId))
    .innerJoin(series, eq(series.id, leagueRound.seriesId))
    .where(inArray(team.id, [...ids]));
  const names = await namesOf(rows.map((row) => (row.ownerId === row.a ? row.b : row.a)));
  const hidden = await hiddenPairs(reader, rows.map((row) => row.match));
  return new Map(
    rows.map((row) => [
      row.id,
      {
        kind: "round",
        series: row.series,
        match: hidden.has(row.match) ? null : row.match,
        round: row.round,
        milestone: row.milestone,
        opponent: hidden.has(row.match) ? null : (names.get(row.ownerId === row.a ? row.b : row.a) ?? "?"),
      },
    ]),
  );
}

async function rivalOf(match: string | null, ownerId: string, reader: Viewer): Promise<TeamRival | null> {
  if (!match) return null;
  const [rival] = await db
    .select({
      id: user.id,
      name: user.name,
      reached: sql<boolean>`exists (select 1 from ${snapshot} inner join ${save} on ${save.id} = ${snapshot.saveId} where ${snapshot.milestoneId} = ${leagueRound.milestoneId} and ${save.userId} = ${user.id})`.mapWith(Boolean),
    })
    .from(leagueMatch)
    .innerJoin(leagueRound, eq(leagueRound.id, leagueMatch.roundId))
    .innerJoin(user, sql`${user.id} = iif(${leagueMatch.playerA} = ${ownerId}, ${leagueMatch.playerB}, ${leagueMatch.playerA})`)
    .where(eq(leagueMatch.id, match));
  return rival && rival.id !== reader.id ? rival : null;
}

async function namesOf(players: readonly string[]): Promise<Map<string, string>> {
  const unique = [...new Set(players)];
  return new Map(unique.length ? (await db.select({ id: user.id, name: user.name }).from(user).where(inArray(user.id, unique))).map((p) => [p.id, p.name]) : []);
}

async function leaguesOf(ids: readonly string[], reader: Viewer): Promise<Map<string, TeamLeague>> {
  const [tries, tournaments, rounds] = await Promise.all([tryTeams(ids), tournamentTeams(ids), roundTeams(ids, reader)]);
  return new Map([...tries, ...tournaments, ...rounds]);
}

teams.get("/", async (c) => {
  const reader = await viewer(c.req.raw);
  if (!reader) return c.json({ error: t(c).signIn }, 401);
  const owner = c.req.query("owner");
  const rows = await db
    .select({
      id: team.id,
      name: team.name,
      anyPokemon: team.anyPokemon,
      private: team.private,
      slots: team.slots,
      lockedAt: team.lockedAt,
      updatedAt: team.updatedAt,
      ownerId: user.id,
      ownerName: user.name,
    })
    .from(team)
    .innerJoin(user, eq(user.id, team.ownerId))
    .where(and(owner ? eq(team.ownerId, owner) : undefined, await teamsSeenBy(reader)))
    .orderBy(desc(team.updatedAt));
  const ids = rows.map((row) => row.id);
  const sources = await sourcesOf(ids);
  const leagues = await leaguesOf(ids, reader);
  const list: TeamRow[] = rows.map((row) => {
    const own = sources.filter((s) => s.teamId === row.id).map(sourceOf);
    const league = leagues.get(row.id) ?? null;
    return {
      id: row.id,
      name: row.name,
      owner: { id: row.ownerId, name: row.ownerName },
      series: league ? [league.series] : [...new Set(own.map((s) => s.series.number))].sort((a, b) => a - b),
      league,
      state: teamState(teamKind({ league }), row.lockedAt !== null),
      lockedAt: row.lockedAt?.toISOString() ?? null,
      sources: own,
      anyPokemon: row.anyPokemon,
      private: row.private,
      members: row.slots.map((member) => member?.species ?? null),
      updatedAt: row.updatedAt.toISOString(),
    };
  });
  return c.json(list);
});

teams.get("/waiting", async (c) => {
  const reader = await viewer(c.req.raw);
  if (!reader) return c.json({ error: t(c).signIn }, 401);
  const rows = await db
    .select({ match: leagueMatch.id, a: leagueMatch.playerA, b: leagueMatch.playerB, seriesId: series.id, synced: sql<boolean>`${series.ingestion} = 'automatic'`.mapWith(Boolean), series: series.number, round: roundNumber, milestone: milestone.name })
    .from(leagueMatch)
    .innerJoin(leagueRound, eq(leagueRound.id, leagueMatch.roundId))
    .innerJoin(milestone, eq(milestone.id, leagueRound.milestoneId))
    .innerJoin(series, eq(series.id, leagueRound.seriesId))
    .where(
      and(
        isNull(leagueMatch.gamesA),
        seriesShown(reader),
        or(eq(leagueMatch.playerA, reader.id), eq(leagueMatch.playerB, reader.id)),
        sql`not exists (select 1 from ${team} where ${team.matchId} = ${leagueMatch.id} and ${team.ownerId} = ${reader.id})`,
      ),
    )
    .orderBy(desc(series.number), asc(milestone.position));
  const drawn = new Set<string>();
  for (const id of new Set(rows.map((row) => row.seriesId))) if (await heldOf(id)) drawn.add(id);
  const next = rows.filter((row, at) => !drawn.has(row.seriesId) || rows.findIndex((one) => one.seriesId === row.seriesId) === at);
  const names = await namesOf(next.map((row) => (row.a === reader.id ? row.b : row.a)));
  const hidden = await hiddenPairs(reader, next.map((row) => row.match));
  const list: TeamWait[] = next.map((row) => ({
    series: row.series,
    match: row.match,
    round: row.round,
    milestone: row.milestone,
    opponent: hidden.has(row.match) ? null : (names.get(row.a === reader.id ? row.b : row.a) ?? "?"),
    synced: row.synced,
  }));
  return c.json(list);
});

teams.get("/to-build", async (c) => {
  const reader = await viewer(c.req.raw);
  if (!reader) return c.json({ error: t(c).signIn }, 401);
  const rows = await db
    .select({ id: team.id })
    .from(team)
    .where(and(eq(team.ownerId, reader.id), isNull(team.lockedAt), leagueTeam(), await teamsSeenBy(reader)));
  const leagues = await leaguesOf(rows.map((row) => row.id), reader);
  const count = rows.filter((row) => teamState(teamKind({ league: leagues.get(row.id) ?? null }), false) === "todo").length;
  return c.json({ count });
});

async function heldSeries(ids: readonly string[], number: number | null): Promise<boolean> {
  const [row] = await db
    .select({ id: seriesSettings.seriesId })
    .from(seriesSettings)
    .innerJoin(series, eq(series.id, seriesSettings.seriesId))
    .where(or(inArray(series.id, [...ids]), number === null ? undefined : eq(series.number, number)))
    .limit(1);
  return row !== undefined;
}

function settledSlots(slots: TeamSlots, views: ReadonlyMap<string, Snapshot>): TeamSlots {
  return slots.map((member) => {
    const mon = member && !isFree(member) ? views.get(member.source)?.pokemon[member.index] : undefined;
    if (!member || isFree(member) || mon?.species !== member.species) return member;
    return { ...member, ability: member.ability === mon.ability ? null : member.ability, nature: member.nature === mon.nature ? null : member.nature };
  });
}

export async function teamPageOf(id: string, reader: Viewer): Promise<TeamPage | null> {
  const [row] = await db
    .select({
      id: team.id,
      name: team.name,
      anyPokemon: team.anyPokemon,
      private: team.private,
      slots: team.slots,
      pool: team.pool,
      freePool: team.freePool,
      lockedAt: team.lockedAt,
      fixedAt: team.fixedAt,
      dropped: team.dropped,
      fixedBy: sql<string | null>`(select ${user.name} from ${user} where ${user.id} = ${team.fixedBy})`,
      updatedAt: team.updatedAt,
      ownerId: user.id,
      ownerName: user.name,
    })
    .from(team)
    .innerJoin(user, eq(user.id, team.ownerId))
    .where(and(eq(team.id, id), await teamsSeenBy(reader)));
  if (!row) return null;
  const gameColumns = {
    gameId: series.gameId,
    abilitySetas: game.abilitySetas,
    mintPrice: game.mintPrice,
    baseBuild: game.baseBuild,
    ingestion: series.ingestion,
    seriesState: series.state,
  };
  const livePcs = await db
    .select({ ...liveColumns, ...gameColumns, state: playerState.state, takenAt: playerState.stateAt })
    .from(teamLiveSource)
    .innerJoin(playerState, and(eq(playerState.seriesId, teamLiveSource.seriesId), eq(playerState.userId, teamLiveSource.userId)))
    .innerJoin(user, eq(user.id, teamLiveSource.userId))
    .innerJoin(series, eq(series.id, teamLiveSource.seriesId))
    .leftJoin(game, eq(game.id, series.gameId))
    .where(eq(teamLiveSource.teamId, row.id));
  const snapshots = await db
    .select({ ...sourceColumns, ...gameColumns, data: snapshot.data, takenAt: snapshot.takenAt, missing: snapshot.missing })
    .from(teamSource)
    .innerJoin(snapshot, eq(snapshot.id, teamSource.snapshotId))
    .innerJoin(save, eq(save.id, snapshot.saveId))
    .innerJoin(user, eq(user.id, save.userId))
    .innerJoin(series, eq(series.id, save.seriesId))
    .innerJoin(milestone, eq(milestone.id, snapshot.milestoneId))
    .leftJoin(game, eq(game.id, series.gameId))
    .where(eq(teamSource.teamId, row.id));
  const sources = inOrder([...snapshots, ...livePcs.map(({ state, ...live }) => ({ ...asLive(live), data: snapshotOfState(state), missing: null }))]);
  const latest = sources.length ? undefined : await latestSnapshot(row.ownerId, reader);
  const [running] = sources.length || latest ? [] : await db.select({ id: series.id, number: series.number }).from(series).where(mainRunning()).orderBy(desc(series.number)).limit(1);
  const homeSeries = sources[0]?.seriesNumber ?? latest?.number ?? running?.number ?? null;
  const homeId = sources[0]?.seriesId ?? latest?.seriesId ?? running?.id;
  const limits = new Map<string, StrongLimit | null>();
  for (const seriesId of new Set([...sources.map((s) => s.seriesId), ...(homeId ? [homeId] : [])])) limits.set(seriesId, strongLimitOf(await heldOf(seriesId)));
  const members = new Map(sources.map(({ id: source }) => [source, new Set(row.slots.flatMap((member) => (member && !isFree(member) && member.source === source ? [member.index] : [])))]));
  const spent = await spentSnapshots(sources, row.lockedAt, row.id, { ownerId: row.ownerId, members }, reader);
  const teamShown = await teamsSeenBy(reader);
  const had = new Map(
    sources
      .filter((s) => s.ingestion === "automatic")
      .map((s) => [s.id, row.lockedAt ? hadAtLock(db, row.id, s) : hadLive(db, s, spent.get(s.id) ?? s.data, null, teamShown)] as const),
  );
  const rolled = await rolledAbilities(sources.map((s) => s.id));
  for (const s of sources) s.data = withForms(spent.get(s.id) ?? s.data, rolled.get(s.id));
  const league = (await leaguesOf([row.id], reader)).get(row.id) ?? null;
  const mine = reader.id === row.ownerId;
  const locked = row.lockedAt !== null;
  const capOf = await capsOf(sources.map((s) => s.seriesId));
  const roundGym = league?.kind === "round" ? gymOf(league.milestone) : null;
  const slots = locked ? row.slots : settledSlots(row.slots, new Map(sources.map((s) => [s.id, s.data])));
  const page: TeamPage = {
    id: row.id,
    name: row.name,
    owner: { id: row.ownerId, name: row.ownerName },
    mine,
    league,
    rival: league?.kind === "round" ? await rivalOf(league.match, row.ownerId, reader) : null,
    lockedAt: row.lockedAt?.toISOString() ?? null,
    canEdit: mine && !locked,
    canLock: mine && !locked && (league?.kind === "tournament" || league?.kind === "round"),
    gameSpends: league !== null && sources.some((s) => s.ingestion === "automatic" && s.seriesState !== "finished" && s.playerId === row.ownerId),
    canUnlock: !!reader.admin && locked,
    canClone: locked && (mine || !!reader.admin),
    canFix: !!reader.admin && locked && league !== null,
    canRename: mine,
    calcBarred: await heldSeries(sources.map((s) => s.seriesId), league?.series ?? null),
    ...(await leagueRulesOf(league)),
    dropped: row.dropped,
    fix: row.fixedAt ? { by: row.fixedBy, at: row.fixedAt.toISOString() } : null,
    sources: sources.map((s) => {
      const shown = seesSpreads(reader, s.playerId);
      return {
        ...sourceOf(s),
        gameId: s.gameId,
        snapshot: shown ? s.data : withoutSpreads(s.data),
        missing: s.missing,
        had: had.get(s.id) ?? [],
        costs: {
          abilitySetas: s.abilitySetas ?? DEFAULT_COSTS.abilitySetas,
          mintPrice: s.ingestion === "automatic" ? null : (s.mintPrice ?? DEFAULT_COSTS.mintPrice),
          abilityChange: s.ingestion !== "automatic" || s.data.abilityChange === true,
        },
        fightPockets: [...fightPocketsOf(s.baseBuild)],
        spreadHidden: !shown,
        levelCap: league?.kind === "tournament" ? null : capOf(s.seriesId, capAt(roundGym ?? gymOf(s.milestone ?? ""), s.data.trainer.badges)),
        strongLimit: limits.get(s.seriesId) ?? null,
      };
    }),
    homeSeries,
    homeLimit: homeId ? (limits.get(homeId) ?? null) : null,
    anyPokemon: row.anyPokemon,
    private: row.private,
    slots: seesSpreads(reader, row.ownerId) ? slots : slotsWithoutSpreads(slots),
    pool: row.pool,
    freePool: row.freePool,
    updatedAt: row.updatedAt.toISOString(),
  };
  return page;
}

teams.get("/:id", async (c) => {
  const reader = await viewer(c.req.raw);
  if (!reader) return c.json({ error: t(c).signIn }, 401);
  const page = await teamPageOf(c.req.param("id"), reader);
  if (!page) return c.json({ error: t(c).noTeam }, 404);
  return c.json(page);
});

teams.post("/", async (c) => {
  const reader = await viewer(c.req.raw);
  if (!reader) return c.json({ error: t(c).signIn }, 401);
  if (reader.admin) return c.json({ error: t(c).adminNoTeams }, 403);
  const input = await body(c.req.raw, newTeamInput);
  if (!input) return c.json({ error: t(c).notTeam }, 400);
  const anyPokemon = input.anyPokemon ?? false;
  const latest = input.sources ? undefined : await latestSnapshot(reader.id, reader);
  const sources = input.sources ?? (latest && !anyPokemon ? [latest.id] : []);
  if (sources.length === 0 && !anyPokemon) return c.json({ error: input.sources ? t(c).needSource : t(c).uploadFirst }, 400);
  if (!(await shownSnapshots(reader, sources))) return c.json({ error: t(c).noSnapshot }, 400);
  const slots = input.slots ?? emptySlots();
  if (!backedBy(slots, sources, anyPokemon)) return c.json({ error: t(c).outsideSources }, 400);
  if (offPc(slots, await pcsOf(sources))) return c.json({ error: t(c).offPc }, 400);
  const names = await db.select({ name: team.name }).from(team).where(eq(team.ownerId, reader.id));
  const pool = input.pool ?? (await newTeamPool(sources, latest?.seriesId));
  const id = crypto.randomUUID();
  write((tx) => insertTeam(tx, { id, ownerId: reader.id, name: input.name ?? nextTeamName(names.map((n) => n.name), t(c).team), anyPokemon, slots, pool, freePool: input.freePool, sources }));
  return c.json({ id });
});

teams.put("/:id", async (c) => {
  const reader = await viewer(c.req.raw);
  if (!reader) return c.json({ error: t(c).signIn }, 401);
  const id = c.req.param("id");
  const held = await owned(id, reader.id);
  if (!held) return reader.admin ? fixTeam(c, reader, id) : c.json({ error: t(c).ownerChanges }, 403);
  const input = await body(c.req.raw, teamInput);
  if (!input) return c.json({ error: t(c).notTeam }, 400);
  if (held.lockedAt) return renameLocked(c, id, input);
  if (held.league && (input.sources !== undefined || input.anyPokemon !== undefined || input.private !== undefined || (input.slots && input.slots.length !== held.slots.length))) {
    return c.json({ error: t(c).leagueSet }, 400);
  }
  if (held.league && (input.pool !== undefined || input.freePool !== undefined) && (await teamSettings(held))) return c.json({ error: t(c).settingsSet }, 400);
  const resourcing = input.sources !== undefined || input.anyPokemon !== undefined;
  const now = resourcing || input.slots ? await stored(id) : undefined;
  const sources = input.sources ?? (await sourceIds(id));
  const anyPokemon = input.anyPokemon ?? now?.anyPokemon ?? false;
  if (resourcing && sources.length === 0 && !anyPokemon) return c.json({ error: t(c).needSource }, 400);
  if ((input.sources || input.slots) && !(await shownSnapshots(reader, sources))) return c.json({ error: t(c).noSnapshot }, 400);
  const slots = input.slots ?? (resourcing ? now?.slots : undefined);
  if (slots && !backedBy(slots, sources, anyPokemon)) return c.json({ error: t(c).outsideSources }, 400);
  if (input.slots) {
    const pcs = await pcsOf(sources);
    if (offPc(input.slots, pcs)) return c.json({ error: t(c).offPc }, 400);
    const ruling = held.league ? await seriesMoveRule(id) : null;
    if (ruling && ruledOut(input.slots, pcs, ruling)) return c.json({ error: t(c).ruledOut }, 400);
  }
  const written = write((tx) => {
    const changed = tx
      .update(team)
      .set({
        ...(input.name ? { name: input.name } : {}),
        ...(input.slots ? { size: input.slots.length, slots: input.slots, dropped: [] } : {}),
        ...(input.anyPokemon !== undefined ? { anyPokemon: input.anyPokemon } : {}),
        ...(input.pool ? { pool: input.pool } : {}),
        ...(input.freePool ? { freePool: input.freePool } : {}),
        ...(input.private !== undefined ? { private: input.private } : {}),
        updatedAt: new Date(),
      })
      .where(and(eq(team.id, id), isNull(team.lockedAt)))
      .returning({ id: team.id })
      .get();
    if (!changed) return false;
    if (input.sources) putSources(tx, id, input.sources);
    return true;
  });
  if (!written) return c.json({ error: t(c).locked }, 409);
  return c.json({});
});

async function renameLocked(c: Context, id: string, input: TeamInput) {
  const { slots, ...rest } = input;
  if (!slots || Object.values(rest).some((value) => value !== undefined)) return c.json({ error: t(c).locked }, 409);
  const renamed = write((tx) => {
    const held = tx.select({ lockedAt: team.lockedAt, slots: team.slots }).from(team).where(eq(team.id, id)).get();
    if (!held?.lockedAt || !onlyRenamed(held.slots, slots)) return false;
    tx.update(team).set({ slots, updatedAt: new Date() }).where(eq(team.id, id)).run();
    return true;
  });
  return renamed ? c.json({}) : c.json({ error: t(c).locked }, 409);
}

async function fixTeam(c: Context, reader: Viewer, id: string) {
  const input = await body(c.req.raw, teamInput);
  if (!input) return c.json({ error: t(c).notTeam }, 400);
  const { slots, ...rest } = input;
  if (!slots || Object.values(rest).some((value) => value !== undefined)) return c.json({ error: t(c).adminFixes }, 400);
  const checked = sourceIds(id);
  const shown = await shownSnapshots(reader, checked);
  const pcs = await pcsOf(checked);
  const ruling = await seriesMoveRule(id);
  const refused = write((tx) => {
    const home = homeMatches(tx, id);
    if (!home) return "noTeam" as const;
    const held = tx.select({ lockedAt: team.lockedAt, slots: team.slots, anyPokemon: team.anyPokemon }).from(team).where(eq(team.id, id)).get();
    if (!held) return "noTeam" as const;
    const tries = tx.select({ id: leagueTry.id, members: leagueTry.members }).from(leagueTry).where(eq(leagueTry.teamId, id)).all();
    if (!held.lockedAt || (!home.league && tries.length === 0)) return "adminFixes" as const;
    if (slots.length !== held.slots.length) return "resized" as const;
    const sources = sourceIds(id, tx);
    if (!shown || sources.join() !== checked.join()) return "noSnapshot" as const;
    if (!backedBy(slots, sources, held.anyPokemon)) return "outsideSources" as const;
    if (offPc(slots, pcs)) return "offPc" as const;
    if (ruling && ruledOut(slots, pcs, ruling)) return "ruledOut" as const;
    if (draftingAny(tx, home.matches)) return "drafting" as const;
    const members = slots.filter((member) => member !== null);
    if (tries.some((one) => one.members.length !== members.length)) return "tryCount" as const;
    const now = new Date();
    tx.update(team).set({ slots, fixedBy: reader.id, fixedAt: now, updatedAt: now }).where(eq(team.id, id)).run();
    chargeTeam(tx, id);
    for (const one of tries) {
      tx.update(leagueTry)
        .set({ members: one.members.map((was, at) => ({ species: members[at]?.species ?? was.species, fell: was.fell })), editedBy: reader.id, editedAt: now })
        .where(eq(leagueTry.id, one.id))
        .run();
    }
    return null;
  });
  if (refused === "noTeam") return c.json({ error: t(c).noTeam }, 404);
  if (refused === "adminFixes") return c.json({ error: t(c).adminFixes }, 403);
  if (refused === "resized") return c.json({ error: t(c).adminFixes }, 400);
  if (refused === "drafting") return c.json({ error: t(c).drafting }, 409);
  if (refused) return c.json({ error: t(c)[refused] }, 400);
  return c.json({});
}

teams.delete("/:id", async (c) => {
  const reader = await viewer(c.req.raw);
  if (!reader) return c.json({ error: t(c).signIn }, 401);
  const id = c.req.param("id");
  const held = await owned(id, reader.id);
  if (!held) return c.json({ error: t(c).ownerDeletes }, 403);
  if (held.lockedAt) return c.json({ error: t(c).locked }, 409);
  if (held.league) return c.json({ error: t(c).leagueKept }, 409);
  await db.delete(team).where(eq(team.id, id));
  return c.json({});
});

teams.post("/:id/lock", async (c) => {
  const reader = await viewer(c.req.raw);
  if (!reader) return c.json({ error: t(c).signIn }, 401);
  const id = c.req.param("id");
  const held = await owned(id, reader.id);
  if (!held) return c.json({ error: t(c).ownerLocks }, 403);
  if (!held.league) return c.json({ error: t(c).notLeague }, 400);
  if (held.lockedAt) return c.json({ error: t(c).locked }, 409);
  const strong = strongLimitOf(await teamSettings(held));
  const banned = strong ? await bannedIn(held.slots, strong) : [];
  if (strong && banned.length > 0) return c.json({ error: t(c).banned(banned.join(", "), strong.upTo) }, 400);
  const need = lockNeeds(held.tournamentId ? "tournament" : "round", held.slots.length, held.tournamentId && !strong ? null : await livingOn(id), strong);
  if (held.slots.filter((member) => member !== null).length < need) return c.json({ error: t(c).fillFirst(need, held.slots.length) }, 400);
  if (strong && (await strongIn(held.slots, strong)) > strong.most) return c.json({ error: t(c).tooStrong(strong.most, strong.from, strong.upTo) }, 400);
  const refused = write((tx) => {
    const short = shortfallOf(tx, id);
    if (short) return short;
    const done = tx
      .update(team)
      .set({ lockedAt: new Date(), lockedBy: reader.id, dropped: [] })
      .where(and(eq(team.id, id), isNull(team.lockedAt)))
      .returning({ id: team.id })
      .get();
    if (!done) return "locked" as const;
    chargeTeam(tx, id);
    return null;
  });
  if (refused) return c.json({ error: t(c)[refused] }, refused === "locked" ? 409 : 400);
  if (held.matchId) await startWhenReady(held.matchId);
  if (held.tournamentId) await startTournamentGames(held.tournamentId);
  return c.json({});
});

teams.post("/:id/clone", async (c) => {
  const reader = await viewer(c.req.raw);
  if (!reader) return c.json({ error: t(c).signIn }, 401);
  const id = c.req.param("id");
  const [held] = await db
    .select({ name: team.name, ownerId: team.ownerId, anyPokemon: team.anyPokemon, slots: team.slots, pool: team.pool, freePool: team.freePool, lockedAt: team.lockedAt })
    .from(team)
    .where(and(eq(team.id, id), await teamsSeenBy(reader)));
  if (!held) return c.json({ error: t(c).noTeam }, 404);
  if (!reader.admin && held.ownerId !== reader.id) return c.json({ error: t(c).ownerClones }, 403);
  if (!held.lockedAt) return c.json({ error: t(c).notLocked }, 409);
  const sources = await sourceIds(id);
  const made = crypto.randomUUID();
  write((tx) =>
    insertTeam(tx, { id: made, ownerId: reader.id, name: copyName(held.name, t(c).copy), anyPokemon: held.anyPokemon, slots: held.slots, pool: held.pool, freePool: held.freePool, sources }),
  );
  return c.json({ id: made });
});

teams.post("/:id/unlock", requireAdmin, async (c) => {
  const id = c.req.param("id");
  const refused = write((tx) => {
    const home = homeMatches(tx, id);
    if (!home) return "noTeam" as const;
    const held = tx.select({ lockedAt: team.lockedAt }).from(team).where(eq(team.id, id)).get();
    if (!held) return "noTeam" as const;
    if (!held.lockedAt) return "notLocked" as const;
    if (draftingAny(tx, home.matches)) return "drafting" as const;
    tx.update(team).set({ lockedAt: null, lockedBy: null }).where(eq(team.id, id)).run();
    chargeLater(tx, home.ownerId, held.lockedAt);
    return null;
  });
  if (refused === "noTeam") return c.json({ error: t(c).noTeam }, 404);
  if (refused) return c.json({ error: t(c)[refused] }, 409);
  return c.json({});
});
