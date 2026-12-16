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
  type TeamRow,
  type TeamSlots,
  type TeamSourceRow,
  TEAM_NAME_MAX,
  teamState,
  type TeamWait,
} from "../../shared/team.js";
import { DEFAULT_COSTS } from "../../shared/games.js";
import { fightPocketsOf } from "../../shared/items.js";
import { DEFAULT_POOL, type FreePool, type TeamPool } from "../../shared/pool.js";
import { gateRefusal } from "./access.js";
import { body } from "./body.js";
import { db, type Reader, type Tx, write, folded } from "./db.js";
import { seriesPool } from "./series-pool.js";
import { requireAdmin } from "./admin.js";
import { cup, game, gameSide, leagueGame, leagueMatch, leagueRound, leagueTry, milestone, save, series, seriesPlayer, snapshot, team, teamSource, user } from "./schema.js";
import { gatesOwed, hiddenPairs, leagueTeam, mainRunning, notInSeries, savesSeenBy, seriesShown, teamsSeenBy, type Viewer, viewer } from "./series-data.js";
import { seesSpreads, slotsWithoutSpreads, withoutBuild, withoutSpreads } from "./spreads.js";
import { cupMilestone } from "./milestones.js";
import { speciesList, takenSnapshot } from "./snapshot-parts.js";
import { capsOf, heldOf } from "./settings.js";
import { spentSnapshots } from "./spends.js";
import { startWhenReady } from "./showdown-ready.js";
import { says } from "./i18n.js";

const t = says({
  en: {
    signIn: "Sign in first",
    noTeam: "No such team",
    adminNoTeams: "Admins have no teams",
    notTeam: "Not a team",
    noSnapshot: "No such snapshot",
    outsideSources: "A member comes from outside the team's sources",
    ownerChanges: "Only the team's owner changes it",
    needSource: "A team needs a source",
    ownerDeletes: "Only the team's owner deletes it",
    uploadFirst: "Upload a snapshot to the running series first",
    team: "Team",
    locked: "This team is locked",
    notLocked: "This team is not locked",
    leagueSet: "A league team's sources, size and visibility are set by its match",
    leagueKept: "A league team stays with its match",
    ownerLocks: "Only the team's owner locks it in",
    notLeague: "Only a league team is locked in",
    fillFirst: (need: number, size: number) => (need === size ? `Fill all ${size} slots before locking in` : `Fill ${need} slots before locking in`),
    tooStrong: (most: number, from: number, upTo: number) => `A round or cup team holds at most ${most} Pokémon of ${from} to ${upTo} base stat total`,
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
    ownerChanges: "Solo el dueño del equipo puede cambiarlo",
    needSource: "Un equipo necesita una fuente",
    ownerDeletes: "Solo el dueño del equipo puede borrarlo",
    uploadFirst: "Sube antes una captura a la serie en curso",
    team: "Equipo",
    locked: "Este equipo está bloqueado",
    notLocked: "Este equipo no está bloqueado",
    leagueSet: "Las fuentes, el tamaño y la visibilidad de un equipo de liga los fija su enfrentamiento",
    leagueKept: "Un equipo de liga se queda con su enfrentamiento",
    ownerLocks: "Solo el dueño del equipo puede bloquearlo",
    notLeague: "Solo se bloquea un equipo de liga",
    fillFirst: (need: number, size: number) => (need === size ? `Llena los ${size} huecos antes de bloquearlo` : `Llena ${need} huecos antes de bloquearlo`),
    tooStrong: (most: number, from: number, upTo: number) => `Un equipo de ronda o de copa lleva como mucho ${most} Pokémon con un total de estadísticas base de ${from} a ${upTo}`,
    ownerClones: "Solo el dueño del equipo o un administrador lo clona",
    drafting: "Una partida sin resultado del combate de este equipo ya tiene vetos o elecciones",
    adminFixes: "Un administrador solo cambia los miembros de un equipo de liga bloqueado, sin cambiar su tamaño",
    tryCount: "El equipo de un intento conserva su número de Pokémon; cambia el equipo del intento",
    copy: "(copia)",
  },
});

export const teams = new Hono();

export type NewTeam = { id: string; ownerId: string; name: string; anyPokemon: boolean; slots: TeamSlots; pool: TeamPool; freePool?: FreePool; sources: readonly string[]; matchId?: string; cupId?: string; locked?: { at: Date; by: string | null }; private?: boolean };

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
      cupId: made.cupId ?? null,
      lockedAt: made.locked?.at ?? null,
      lockedBy: made.locked?.by ?? null,
    })
    .run();
  if (made.sources.length > 0) tx.insert(teamSource).values(made.sources.map((snapshotId, position) => ({ teamId: made.id, snapshotId, position }))).run();
}

const sourceColumns = {
  teamId: teamSource.teamId,
  id: snapshot.id,
  seriesId: series.id,
  milestoneId: snapshot.milestoneId,
  playerId: user.id,
  playerName: user.name,
  seriesNumber: series.number,
  seriesName: series.name,
  milestone: milestone.name,
  standIn: snapshot.standIn,
};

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

type SourceRow = Omit<Awaited<ReturnType<typeof sourcesQuery>>[number], "teamId">;

function sourceOf(row: SourceRow): TeamSourceRow {
  return {
    id: row.id,
    player: { id: row.playerId, name: row.playerName },
    series: { number: row.seriesNumber, name: row.seriesName },
    milestone: row.milestone,
    standIn: row.standIn,
  };
}

async function owned(id: string, ownerId: string) {
  const [row] = await db
    .select({ matchId: team.matchId, cupId: team.cupId, lockedAt: team.lockedAt, slots: team.slots })
    .from(team)
    .where(and(eq(team.id, id), eq(team.ownerId, ownerId)));
  return row && { ...row, league: row.matchId !== null || row.cupId !== null };
}

export function cupMatchesOf(tx: Reader, cupId: string, owner: string): string[] {
  const rows = tx
    .select({ id: leagueMatch.id })
    .from(leagueMatch)
    .where(and(eq(leagueMatch.cupId, cupId), or(eq(leagueMatch.playerA, owner), eq(leagueMatch.playerB, owner))))
    .all();
  return rows.map((one) => one.id);
}

function homeMatches(tx: Tx, id: string): { league: boolean; matches: string[] } | null {
  const home = tx.select({ matchId: team.matchId, cupId: team.cupId, ownerId: team.ownerId }).from(team).where(eq(team.id, id)).get();
  if (!home) return null;
  const ids = home.matchId ? [home.matchId] : home.cupId ? cupMatchesOf(tx, home.cupId, home.ownerId) : [];
  return { league: home.matchId !== null || home.cupId !== null, matches: ids };
}

function draftingAny(tx: Tx, matchIds: readonly string[]): boolean {
  return matchIds.some((matchId) => drafting(tx, matchId));
}

async function leagueRulesOf(league: TeamLeague | null): Promise<{ battleLevel: number; strongLimit: StrongLimit | null }> {
  const plain = { battleLevel: LEAGUE_LEVEL, strongLimit: null };
  if (!league || league.kind === "try") return plain;
  const [row] = await db.select({ id: series.id, battleLevel: series.battleLevel }).from(series).where(eq(series.number, league.series));
  if (!row) return plain;
  const held = await heldOf(row.id);
  if (!held) return { battleLevel: row.battleLevel, strongLimit: null };
  return {
    battleLevel: row.battleLevel,
    strongLimit: strongLimitOf(held),
  };
}

export function strongLimitOf(held: HeldSettings | null): StrongLimit | null {
  return held && { from: held.settings.strongFrom, upTo: held.settings.catchMax, most: held.settings.strongPerTeam };
}

async function teamLimitOf(home: { matchId: string | null; cupId: string | null }): Promise<StrongLimit | null> {
  const [row] = home.cupId
    ? await db.select({ seriesId: cup.seriesId }).from(cup).where(eq(cup.id, home.cupId))
    : await db
        .select({ seriesId: leagueRound.seriesId })
        .from(leagueMatch)
        .innerJoin(leagueRound, eq(leagueRound.id, leagueMatch.roundId))
        .where(eq(leagueMatch.id, home.matchId ?? ""));
  return row ? strongLimitOf(await heldOf(row.seriesId)) : null;
}

async function strongIn(slots: TeamSlots, limit: StrongLimit): Promise<number> {
  const { baseTotal } = await import("../../shared/dex.js");
  return slots.filter((member) => member !== null && isStrong(baseTotal(member.species), limit)).length;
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
  tx.update(team)
    .set({ lockedAt: new Date(), lockedBy: by })
    .where(and(eq(team.id, id), isNull(team.lockedAt)))
    .run();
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

export function underWay(tx: Tx, matchId: string): boolean {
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

export function standsOn(tx: Tx, snapshotId: string, deleting: boolean): "underWay" | "played" | null {
  const homes = tx
    .selectDistinct({ matchId: team.matchId, cupId: team.cupId, ownerId: team.ownerId })
    .from(teamSource)
    .innerJoin(team, eq(team.id, teamSource.teamId))
    .where(and(eq(teamSource.snapshotId, snapshotId), leagueTeam()))
    .all();
  const cupHomes = homes.map((row) => (row.cupId ? cupMatchesOf(tx, row.cupId, row.ownerId) : []));
  const matchIds = [...new Set([...homes.flatMap((row) => (row.matchId ? [row.matchId] : [])), ...cupHomes.flat()])].sort();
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

export type RestingTeam = Pick<typeof team.$inferSelect, "id" | "cupId" | "lockedAt" | "slots" | "dropped"> & { position: number };

export function teamsOn(tx: Reader, snapshotId: string): (RestingTeam & { matchId: string | null })[] {
  return tx
    .select({ id: team.id, matchId: team.matchId, cupId: team.cupId, lockedAt: team.lockedAt, slots: team.slots, dropped: team.dropped, position: teamSource.position })
    .from(teamSource)
    .innerJoin(team, eq(team.id, teamSource.teamId))
    .where(eq(teamSource.snapshotId, snapshotId))
    .all();
}

export function standInAt(tx: Reader, saveId: string, milestoneId: string): Sheeted | undefined {
  return tx
    .select({ id: snapshot.id, data: snapshot.data })
    .from(snapshot)
    .where(and(eq(snapshot.saveId, saveId), eq(snapshot.milestoneId, milestoneId), eq(snapshot.standIn, true)))
    .get();
}

export function takeStandIn(tx: Tx, saveId: string, milestoneId: string): { from: Sheeted; resting: RestingTeam[] } | null {
  const from = standInAt(tx, saveId, milestoneId);
  if (!from) return null;
  const resting = teamsOn(tx, from.id);
  tx.delete(snapshot).where(eq(snapshot.id, from.id)).run();
  return { from, resting };
}

const movesOf = (mon: SnapshotMon) => [...(mon.moves?.current ?? []), ...(mon.moves?.relearner ?? []), ...(mon.moves?.tms ?? [])];

const abilitiesOf = (mon: SnapshotMon) => [...(mon.abilities?.base ?? []), ...(mon.abilities?.hidden ?? []), ...(mon.ability ? [mon.ability] : [])];

const itemsOf = (from: Sheeted) => from.data.items.flatMap((entry) => (entry.showdown ? [entry.showdown] : []));

const gone = (id: string, was: readonly string[], now: readonly string[]) => was.includes(id) && !now.includes(id);

export function movedOnto(slots: TeamSlots, from: Sheeted, to: Sheeted): { slots: TeamSlots; dropped: DroppedMember[] } {
  const dropped: DroppedMember[] = [];
  const moved = slots.map((member) => {
    if (member === null || isFree(member) || member.source !== from.id) return member;
    const was = from.data.pokemon[member.index];
    const index = was?.personalId ? to.data.pokemon.findIndex((mon) => mon.personalId === was.personalId) : -1;
    const now = to.data.pokemon[index];
    if (!was || !now) {
      dropped.push({ species: member.species, nickname: member.nickname ?? was?.nickname ?? null });
      return null;
    }
    return {
      ...member,
      source: to.id,
      index,
      species: now.species,
      item: member.item && gone(member.item, itemsOf(from), itemsOf(to)) ? null : member.item,
      ability: member.ability && gone(member.ability, abilitiesOf(was), abilitiesOf(now)) ? null : member.ability,
      moves: member.moves.map((move) => (move && gone(move, movesOf(was), movesOf(now)) ? null : move)),
    };
  });
  return { slots: moved, dropped };
}

export function moveTeams(tx: Tx, resting: readonly RestingTeam[], from: Sheeted, to: Sheeted): void {
  for (const one of resting) {
    const { slots, dropped } = movedOnto(one.slots, from, to);
    const reopened = one.cupId !== null && one.lockedAt !== null && dropped.length > 0;
    tx.update(team)
      .set({ slots, dropped: [...one.dropped, ...dropped], ...(reopened ? { lockedAt: null, lockedBy: null } : {}) })
      .where(eq(team.id, one.id))
      .run();
    tx.delete(teamSource).where(and(eq(teamSource.teamId, one.id), eq(teamSource.snapshotId, from.id))).run();
    tx.insert(teamSource).values({ teamId: one.id, snapshotId: to.id, position: one.position }).onConflictDoNothing().run();
  }
}

export function startOver(tx: Tx, seriesId: string, snapshotId: string, suffix: string, movedTo: string | null): void {
  const sheet = tx.select({ data: snapshot.data }).from(snapshot).where(eq(snapshot.id, snapshotId)).get();
  if (!sheet) return;
  const cupAt = cupMilestone(tx, seriesId);
  const resting = tx
    .select({ matchId: leagueMatch.id, round: leagueRound.milestoneId })
    .from(teamSource)
    .innerJoin(team, eq(team.id, teamSource.teamId))
    .innerJoin(leagueMatch, eq(leagueMatch.id, team.matchId))
    .leftJoin(leagueRound, eq(leagueRound.id, leagueMatch.roundId))
    .where(and(eq(teamSource.snapshotId, snapshotId), isNull(leagueMatch.gamesA)))
    .all();
  const matchIds = [...new Set(resting.filter((row) => movedTo === null || (row.round ?? cupAt?.id) !== movedTo).map((row) => row.matchId))].sort();
  const restingCup =
    movedTo !== null && movedTo === cupAt?.id
      ? []
      : tx
          .select({ id: team.id })
          .from(teamSource)
          .innerJoin(team, eq(team.id, teamSource.teamId))
          .where(
            and(
              eq(teamSource.snapshotId, snapshotId),
              isNotNull(team.cupId),
              sql`not exists (select 1 from ${leagueMatch} where ${leagueMatch.cupId} = ${team.cupId} and ${leagueMatch.gamesA} is not null and (${leagueMatch.playerA} = ${team.ownerId} or ${leagueMatch.playerB} = ${team.ownerId}))`,
            ),
          )
          .all();
  const homes = [...matchIds.map((matchId) => eq(team.matchId, matchId)), ...(restingCup.length ? [inArray(team.id, restingCup.map((one) => one.id))] : [])];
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
  const rows = tx.select({ id: teamSource.snapshotId }).from(teamSource).where(eq(teamSource.teamId, teamId)).orderBy(asc(teamSource.position)).all();
  return rows.map((row) => row.id);
}

async function stored(id: string): Promise<{ slots: TeamSlots; anyPokemon: boolean }> {
  const [row] = await db.select({ slots: team.slots, anyPokemon: team.anyPokemon }).from(team).where(eq(team.id, id));
  return row ?? { slots: [], anyPokemon: false };
}

async function latestSnapshot(userId: string): Promise<string | undefined> {
  const [row] = await db
    .select({ id: snapshot.id })
    .from(snapshot)
    .innerJoin(save, eq(save.id, snapshot.saveId))
    .innerJoin(series, eq(series.id, save.seriesId))
    .innerJoin(milestone, eq(milestone.id, snapshot.milestoneId))
    .where(and(eq(save.userId, userId), mainRunning(), takenSnapshot()))
    .orderBy(desc(milestone.position))
    .limit(1);
  return row?.id;
}

async function newTeamPool(sources: readonly string[]): Promise<TeamPool> {
  const [first] = sources;
  const [row] = first
    ? await db
        .select({ id: series.id })
        .from(snapshot)
        .innerJoin(save, eq(save.id, snapshot.saveId))
        .innerJoin(series, eq(series.id, save.seriesId))
        .where(eq(snapshot.id, first))
    : await db.select({ id: series.id }).from(series).where(mainRunning());
  return row ? seriesPool(db, row.id) : DEFAULT_POOL;
}

async function shownSnapshots(reader: Viewer, ids: readonly string[]): Promise<boolean> {
  if (ids.length === 0) return true;
  const rows = await db
    .select({ seriesId: save.seriesId, owner: save.userId, milestoneId: snapshot.milestoneId })
    .from(snapshot)
    .innerJoin(save, eq(save.id, snapshot.saveId))
    .innerJoin(series, eq(series.id, save.seriesId))
    .where(and(inArray(snapshot.id, [...ids]), seriesShown(reader)));
  const seen = await savesSeenBy(reader, rows.map((row) => row.seriesId));
  return rows.length === ids.length && rows.every((row) => seen(row.seriesId, row.owner, row.milestoneId));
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
      milestoneId: snapshot.milestoneId,
      playerId: user.id,
      playerName: user.name,
      seriesNumber: series.number,
      seriesName: series.name,
      milestone: milestone.name,
      standIn: snapshot.standIn,
    })
    .from(snapshot)
    .innerJoin(save, eq(save.id, snapshot.saveId))
    .innerJoin(user, eq(user.id, save.userId))
    .innerJoin(series, eq(series.id, save.seriesId))
    .innerJoin(milestone, eq(milestone.id, snapshot.milestoneId))
    .where(and(seriesShown(reader), takenSnapshot()))
    .orderBy(desc(series.number), asc(folded(user.name)), desc(milestone.position));
  const seen = await savesSeenBy(reader, rows.map((row) => row.seriesId));
  const list: TeamSourceRow[] = rows.filter((row) => seen(row.seriesId, row.playerId, row.milestoneId)).map(sourceOf);
  return c.json(list);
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

async function cupTeams(ids: readonly string[]): Promise<Map<string, TeamLeague>> {
  if (ids.length === 0) return new Map();
  const rows = await db
    .select({ id: team.id, series: series.number })
    .from(team)
    .innerJoin(cup, eq(cup.id, team.cupId))
    .innerJoin(series, eq(series.id, cup.seriesId))
    .where(inArray(team.id, [...ids]));
  return new Map(rows.map((row) => [row.id, { kind: "cup", series: row.series }]));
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

async function namesOf(players: readonly string[]): Promise<Map<string, string>> {
  const unique = [...new Set(players)];
  return new Map(unique.length ? (await db.select({ id: user.id, name: user.name }).from(user).where(inArray(user.id, unique))).map((p) => [p.id, p.name]) : []);
}

async function leaguesOf(ids: readonly string[], reader: Viewer): Promise<Map<string, TeamLeague>> {
  const [tries, cups, rounds] = await Promise.all([tryTeams(ids), cupTeams(ids), roundTeams(ids, reader)]);
  return new Map([...tries, ...cups, ...rounds]);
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
  const sources = ids.length ? await sourcesQuery().where(inArray(teamSource.teamId, ids)).orderBy(asc(teamSource.position)) : [];
  const leagues = await leaguesOf(ids, reader);
  const seen = await savesSeenBy(reader, sources.map((s) => s.seriesId));
  const list: TeamRow[] = rows.map((row) => {
    const held = sources.filter((s) => s.teamId === row.id);
    const own = held.map(sourceOf);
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
      sourceHidden: held.some((s) => !seen(s.seriesId, s.playerId, s.milestoneId)),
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
    .select({ match: leagueMatch.id, a: leagueMatch.playerA, b: leagueMatch.playerB, series: series.number, round: roundNumber, milestone: milestone.name })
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
  const names = await namesOf(rows.map((row) => (row.a === reader.id ? row.b : row.a)));
  const hidden = await hiddenPairs(reader, rows.map((row) => row.match));
  const list: TeamWait[] = rows.map((row) => ({
    series: row.series,
    match: row.match,
    round: row.round,
    milestone: row.milestone,
    opponent: hidden.has(row.match) ? null : (names.get(row.a === reader.id ? row.b : row.a) ?? "?"),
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

async function rivalBarred(reader: Viewer): Promise<{ ids: Set<string>; numbers: Set<number> }> {
  const rows = await db.select({ id: series.id, number: series.number }).from(seriesPlayer).innerJoin(series, eq(series.id, seriesPlayer.seriesId)).where(eq(seriesPlayer.userId, reader.id));
  const held = await Promise.all(rows.map((row) => heldOf(row.id)));
  const barred = rows.filter((_, at) => held[at] !== null);
  return { ids: new Set(barred.map((row) => row.id)), numbers: new Set(barred.map((row) => row.number)) };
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
  const sources = await db
    .select({
      ...sourceColumns,
      gameId: series.gameId,
      data: snapshot.data,
      missing: snapshot.missing,
      abilitySetas: game.abilitySetas,
      mintPrice: game.mintPrice,
      baseBuild: game.baseBuild,
    })
    .from(teamSource)
    .innerJoin(snapshot, eq(snapshot.id, teamSource.snapshotId))
    .innerJoin(save, eq(save.id, snapshot.saveId))
    .innerJoin(user, eq(user.id, save.userId))
    .innerJoin(series, eq(series.id, save.seriesId))
    .innerJoin(milestone, eq(milestone.id, snapshot.milestoneId))
    .leftJoin(game, eq(game.id, series.gameId))
    .where(eq(teamSource.teamId, row.id))
    .orderBy(asc(teamSource.position));
  const [running] = sources.length ? [] : await db.select({ number: series.number }).from(series).where(mainRunning()).orderBy(desc(series.number)).limit(1);
  const homeSeries = sources[0]?.seriesNumber ?? running?.number ?? null;
  const spent = await spentSnapshots(sources, row.lockedAt, row.id);
  for (const s of sources) s.data = spent.get(s.id) ?? s.data;
  const seen = await savesSeenBy(reader, sources.map((s) => s.seriesId));
  const league = (await leaguesOf([row.id], reader)).get(row.id) ?? null;
  const mine = reader.id === row.ownerId;
  const locked = row.lockedAt !== null;
  const barred = await rivalBarred(reader);
  const capOf = await capsOf(sources.map((s) => s.seriesId));
  const cut = new Map(sources.filter((s) => !seen(s.seriesId, s.playerId, s.milestoneId)).map((s) => [s.id, membersOf(row.slots, s.id, s.data)] as const));
  const slots = cut.size === 0 ? row.slots : row.slots.map((member) => (member && !isFree(member) && cut.has(member.source) ? renumbered(member, cut.get(member.source)?.at) : member));
  const page: TeamPage = {
    id: row.id,
    name: row.name,
    owner: { id: row.ownerId, name: row.ownerName },
    mine,
    league,
    lockedAt: row.lockedAt?.toISOString() ?? null,
    canEdit: mine && !locked && cut.size === 0,
    canLock: mine && !locked && (league?.kind === "cup" || league?.kind === "round"),
    canUnlock: !!reader.admin && locked,
    canClone: locked && (mine || !!reader.admin),
    canFix: !!reader.admin && locked && league !== null && cut.size === 0,
    canRename: mine && cut.size === 0,
    calcBarred: (!mine && league !== null && barred.numbers.has(league.series)) || sources.some((s) => barred.ids.has(s.seriesId) && s.playerId !== reader.id),
    ...(await leagueRulesOf(league)),
    dropped: row.dropped,
    fix: row.fixedAt ? { by: row.fixedBy, at: row.fixedAt.toISOString() } : null,
    sources: sources.map((s) => {
      const shown = seesSpreads(reader, s.playerId);
      const data = cut.get(s.id)?.data ?? s.data;
      const members = new Set(row.ownerId === s.playerId ? slots.flatMap((member) => (member && !isFree(member) && member.source === s.id ? [member.index] : [])) : []);
      return {
        ...sourceOf(s),
        gameId: s.gameId,
        snapshot: shown ? data : withoutBuild(withoutSpreads(data), members),
        missing: s.missing,
        costs: s.abilitySetas === null || s.mintPrice === null ? DEFAULT_COSTS : { abilitySetas: s.abilitySetas, mintPrice: s.mintPrice },
        fightPockets: [...fightPocketsOf(s.baseBuild)],
        spreadHidden: !shown,
        buildsShown: shown ? null : [...members],
        levelCap: capOf(s.seriesId, s.data.trainer.badges),
      };
    }),
    homeSeries,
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

function renumbered<M extends { index: number }>(member: M, at: ReadonlyMap<number, number> | undefined): M | null {
  const index = at?.get(member.index);
  return index === undefined ? null : { ...member, index };
}

function membersOf(slots: TeamSlots, source: string, data: Snapshot): { data: Snapshot; at: Map<number, number> } {
  const kept = [...new Set(slots.flatMap((member) => (member && !isFree(member) && member.source === source && data.pokemon[member.index] ? [member.index] : [])))].sort((a, b) => a - b);
  return {
    data: {
      pokemon: kept.flatMap((index) => data.pokemon[index] ?? []),
      items: [],
      tms: [],
      fainted: [],
      bag: [],
      trainer: { name: null, id: null, publicId: null, money: null, badges: [] },
      playTime: null,
      lives: null,
      pokedex: { seen: null, owned: null },
      records: { trainerBattlesWon: null, trainerBattlesLost: null, wildBattlesWon: null, wildBattlesLost: null, blackouts: null },
      hallOfFame: null,
      usedEncounters: [],
      saveSlot: null,
      randomlockeVersion: null,
      notices: [],
    },
    at: new Map(kept.map((index, position) => [index, position])),
  };
}

teams.post("/", async (c) => {
  const reader = await viewer(c.req.raw);
  if (!reader) return c.json({ error: t(c).signIn }, 401);
  if (reader.admin) return c.json({ error: t(c).adminNoTeams }, 403);
  const input = await body(c.req.raw, newTeamInput);
  if (!input) return c.json({ error: t(c).notTeam }, 400);
  const anyPokemon = input.anyPokemon ?? false;
  const latest = input.sources || anyPokemon ? undefined : await latestSnapshot(reader.id);
  const sources = input.sources ?? (latest ? [latest] : []);
  if (sources.length === 0 && !anyPokemon) return c.json({ error: input.sources ? t(c).needSource : t(c).uploadFirst }, 400);
  if (!(await shownSnapshots(reader, sources))) return c.json({ error: t(c).noSnapshot }, 400);
  const slots = input.slots ?? emptySlots();
  if (!backedBy(slots, sources, anyPokemon)) return c.json({ error: t(c).outsideSources }, 400);
  const names = await db.select({ name: team.name }).from(team).where(eq(team.ownerId, reader.id));
  const pool = input.pool ?? (await newTeamPool(sources));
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
  const resourcing = input.sources !== undefined || input.anyPokemon !== undefined;
  const now = resourcing || input.slots ? await stored(id) : undefined;
  const sources = input.sources ?? (await sourceIds(id));
  const anyPokemon = input.anyPokemon ?? now?.anyPokemon ?? false;
  if (resourcing && sources.length === 0 && !anyPokemon) return c.json({ error: t(c).needSource }, 400);
  if ((input.sources || input.slots) && !(await shownSnapshots(reader, sources))) return c.json({ error: t(c).noSnapshot }, 400);
  const slots = input.slots ?? (resourcing ? now?.slots : undefined);
  if (slots && !backedBy(slots, sources, anyPokemon)) return c.json({ error: t(c).outsideSources }, 400);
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
    if (input.sources) {
      tx.delete(teamSource).where(eq(teamSource.teamId, id)).run();
      if (input.sources.length > 0) tx.insert(teamSource).values(input.sources.map((snapshotId, position) => ({ teamId: id, snapshotId, position }))).run();
    }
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
    if (draftingAny(tx, home.matches)) return "drafting" as const;
    const members = slots.filter((member) => member !== null);
    if (tries.some((one) => one.members.length !== members.length)) return "tryCount" as const;
    const now = new Date();
    tx.update(team).set({ slots, fixedBy: reader.id, fixedAt: now, updatedAt: now }).where(eq(team.id, id)).run();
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
  const strong = await teamLimitOf(held);
  const need = lockNeeds(held.cupId ? "cup" : "round", held.slots.length, held.cupId && !strong ? null : await livingOn(id), strong);
  if (held.slots.filter((member) => member !== null).length < need) return c.json({ error: t(c).fillFirst(need, held.slots.length) }, 400);
  if (strong && (await strongIn(held.slots, strong)) > strong.most) return c.json({ error: t(c).tooStrong(strong.most, strong.from, strong.upTo) }, 400);
  const [done] = await db
    .update(team)
    .set({ lockedAt: new Date(), lockedBy: reader.id, dropped: [] })
    .where(and(eq(team.id, id), isNull(team.lockedAt)))
    .returning({ id: team.id });
  if (!done) return c.json({ error: t(c).locked }, 409);
  if (held.matchId) await startWhenReady(held.matchId);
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
    return null;
  });
  if (refused === "noTeam") return c.json({ error: t(c).noTeam }, 404);
  if (refused) return c.json({ error: t(c)[refused] }, 409);
  return c.json({});
});
