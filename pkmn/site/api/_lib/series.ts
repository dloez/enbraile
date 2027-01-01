import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import { Hono } from "hono";
import type { SearchPage } from "../../shared/search.js";
import { fallenAcross, type JourneyPage } from "../../shared/journey.js";
import type { PcPage } from "../../shared/pc.js";
import type { Snapshot } from "../../shared/snapshot.js";
import { POINTS_PER_COMBAT, POINTS_PER_WIN } from "../../shared/league.js";
import { gymOf, type SeriesListItem, type SeriesPage } from "../../shared/series.js";
import type { SeriesRulesPage } from "../../shared/series-rules.js";
import { buildGen, zBuild } from "../../shared/games.js";
import { db } from "./db.js";
import { downloadUrl } from "./files.js";
import { game, milestone, playerState, save, series, seriesPlayer, snapshot, user } from "./schema.js";
import { findRules, findShown, gameOf, seriesListed, mayUpload, milestonesOf, plays, teamsSeenBy, trainersOf, type Viewer, viewer } from "./series-data.js";
import { documentPart, listFields } from "./snapshot-parts.js";
import { seesSpreads, withoutSpreads } from "./spreads.js";
import { says } from "./i18n.js";
import { capAt, capsOf, heldOf, levelCapsOf, rewardItemsOf, strongLimitOf } from "./settings.js";
import { hasItemMaps } from "./map-items.js";
import { buildFor } from "./player-keys.js";
import { liveOf, stateOf } from "./live.js";
import { leagueOf } from "./league.js";
import { beforeHidden, pokemonBeforeHidden } from "./team-changes.js";
import { snapshotOfState } from "../../shared/sync.js";
import { liveSourceId } from "../../shared/team.js";
import { fightPocketsOf } from "../../shared/items.js";
import { rolledAbilities, withForms } from "./forms.js";

const t = says({
  en: {
    noSnapshotAt: (name: string) => `No snapshot at ${name}`,
    signIn: "Sign in first",
    noSeries: "No such series",
    gameDownload: "Only this series' players download its game",
    noFile: "No file uploaded",
    notPlayer: "Not a player of this series",
  },
  es: {
    noSnapshotAt: (name: string) => `No hay captura en ${name}`,
    signIn: "Inicia sesión primero",
    noSeries: "Esa serie no existe",
    gameDownload: "Solo los jugadores de esta serie descargan su juego",
    noFile: "No hay ningún archivo subido",
    notPlayer: "No es jugador de esta serie",
  },
});

export const seriesRoutes = new Hono();

const playsIn = (reader: Viewer | undefined) =>
  reader && !reader.admin
    ? sql<boolean>`exists (select 1 from ${seriesPlayer} where ${seriesPlayer.seriesId} = ${series.id} and ${seriesPlayer.userId} = ${reader.id})`.mapWith(Boolean)
    : sql<boolean>`0`.mapWith(Boolean);

seriesRoutes.get("/", async (c) => {
  c.header("cache-control", "private, no-store");
  const reader = await viewer(c.req.raw);
  const rows = await db
    .select({ number: series.number, name: series.name, scene: series.scene, state: series.state, hidden: series.hidden, game: game.name, plays: playsIn(reader) })
    .from(series)
    .leftJoin(game, eq(game.id, series.gameId))
    .where(seriesListed(reader))
    .orderBy(desc(series.number));
  return c.json(rows satisfies SeriesListItem[]);
});

seriesRoutes.get("/:number", async (c) => {
  const user = await viewer(c.req.raw);
  if (!user) return c.json({ error: t(c).signIn }, 401);
  const row = await findShown(c.req.param("number"), user);
  if (!row) return c.json({ error: t(c).noSeries }, 404);
  const chosen = await gameOf(row);
  const [{ written }] = await db
    .select({ written: sql<number>`trim(${series.rules} || ${series.rulesEs}, char(32, 9, 10, 13)) <> ''`.mapWith(Boolean) })
    .from(series)
    .where(eq(series.id, row.id));
  const live = row.ingestion === "automatic" ? await liveOf(row.id) : null;
  const held = await heldOf(row.id);
  const milestones = await milestonesOf(row.id);
  const standings = held || milestones.some((at) => at.mark === "round") ? (await leagueOf(row, user)).standings : [];
  const pointsOf = (player: string) => {
    const standing = standings.find((one) => one.player === player);
    if (!standing) return null;
    const parts = standing.parts ?? { run: (standing.best ?? 0) * POINTS_PER_COMBAT, league: standing.wins * POINTS_PER_WIN, tournament: null };
    return { place: standing.place, ...parts, total: standing.points };
  };
  const page: SeriesPage = {
    number: row.number,
    name: row.name,
    scene: row.scene,
    state: row.state,
    hidden: row.hidden,
    game: chosen?.name ?? null,
    ingestion: row.ingestion,
    hasRules: held !== null || written,
    settings: held,
    rewardItems: rewardItemsOf(chosen?.items, held),
    milestones,
    trainers: (await trainersOf(row.id, user, live)).map((trainer) => ({ ...trainer, points: pointsOf(trainer.id), canUpload: mayUpload(user, row, trainer.id) })),
    canDownload: chosen?.fileKey != null && (!!user.admin || (await plays(row.id, user.id))),
    changelog: zBuild(chosen?.baseBuild ?? null) ? (chosen?.releaseManifest?.packageVersion ?? null) : null,
    itemMaps: await hasItemMaps(row.gameId),
  };
  return c.json(page);
});

seriesRoutes.get("/:number/rules", async (c) => {
  c.header("cache-control", "private, no-store");
  const reader = await viewer(c.req.raw);
  if (!reader) return c.json({ error: t(c).signIn }, 401);
  const row = await findRules(c.req.param("number"), reader);
  if (!row) return c.json({ error: t(c).noSeries }, 404);
  const chosen = await gameOf(row);
  const held = await heldOf(row.id);
  const page: SeriesRulesPage = {
    number: row.number,
    name: row.name,
    scene: row.scene,
    state: row.state,
    hidden: row.hidden,
    game: chosen
      ? { name: chosen.name, build: chosen.baseBuild, gen: buildGen(chosen.baseBuild), packageVersion: chosen.releaseManifest?.packageVersion ?? null, fileSize: chosen.fileSize }
      : null,
    rules: row.rules,
    rulesEs: row.rulesEs,
    settings: held,
    rewardItems: rewardItemsOf(chosen?.items, held),
    levelCaps: levelCapsOf(chosen?.levels, held),
    milestones: await milestonesOf(row.id),
    showdown: row.showdown,
    battleLevel: row.battleLevel,
  };
  return c.json(page);
});

seriesRoutes.get("/:number/download", async (c) => {
  const user = await viewer(c.req.raw);
  if (!user) return c.json({ error: t(c).signIn }, 401);
  const row = await findShown(c.req.param("number"), user);
  if (!row) return c.json({ error: t(c).noSeries }, 404);
  if (!user.admin && !(await plays(row.id, user.id))) return c.json({ error: t(c).gameDownload }, 403);
  const chosen = await gameOf(row);
  if (!chosen?.fileKey || !chosen.fileName) return c.json({ error: t(c).noFile }, 404);
  if (chosen.releaseManifest) return c.json({ url: `/api/series/${row.number}/download/zip` });
  return c.json({ url: await downloadUrl(chosen.fileKey, chosen.fileName) });
});

seriesRoutes.get("/:number/download/zip", async (c) => {
  const user = await viewer(c.req.raw);
  if (!user) return c.json({ error: t(c).signIn }, 401);
  const row = await findShown(c.req.param("number"), user);
  if (!row) return c.json({ error: t(c).noSeries }, 404);
  const player = await plays(row.id, user.id);
  if (!user.admin && !player) return c.json({ error: t(c).gameDownload }, 403);
  const chosen = await gameOf(row);
  if (!chosen?.fileKey || !chosen.fileName || chosen.fileSize === null || !chosen.releaseManifest) return c.json({ error: t(c).noFile }, 404);
  const built = await buildFor(c, row, { fileKey: chosen.fileKey, fileSize: chosen.fileSize }, player ? user.id : null);
  return new Response(built.body, {
    headers: {
      "content-type": "application/zip",
      "content-length": String(built.length),
      "content-disposition": `attachment; filename*=UTF-8''${encodeURIComponent(chosen.fileName)}`,
      "cache-control": "no-store",
    },
  });
});

seriesRoutes.get("/:number/trainers/:player/pc", async (c) => {
  const reader = await viewer(c.req.raw);
  if (!reader) return c.json({ error: t(c).signIn }, 401);
  const row = await findShown(c.req.param("number"), reader);
  if (!row) return c.json({ error: t(c).noSeries }, 404);
  const player = await playerOf(row.id, c.req.param("player"));
  if (!player) return c.json({ error: t(c).notPlayer }, 404);
  const playerId = player.id;
  const taken = await db
    .select({ milestone: milestone.name, snapshotId: snapshot.id })
    .from(milestone)
    .leftJoin(save, and(eq(save.seriesId, milestone.seriesId), eq(save.userId, playerId)))
    .leftJoin(snapshot, and(eq(snapshot.saveId, save.id), eq(snapshot.milestoneId, milestone.id)))
    .where(eq(milestone.seriesId, row.id))
    .orderBy(asc(milestone.position));
  const asked = c.req.query("snapshot");
  const state = row.ingestion === "automatic" ? await stateOf(row.id, playerId) : undefined;
  const live = asked === undefined && state !== undefined;
  const chosen = live ? undefined : asked === undefined ? taken.findLast((m) => m.snapshotId !== null) : taken.find((m) => m.milestone === asked);
  if (asked !== undefined && !chosen?.snapshotId) return c.json({ error: t(c).noSnapshotAt(asked) }, 404);
  const [held] = chosen?.snapshotId ? await db.select({ data: snapshot.data, takenAt: snapshot.takenAt, missing: snapshot.missing }).from(snapshot).where(eq(snapshot.id, chosen.snapshotId)) : [];
  const read = live ? { data: snapshotOfState(state.state), at: state.stateAt } : held && { data: held.data, at: held.takenAt };
  const seen = read && beforeHidden(db, row.id, playerId, read.at, read.data, await teamsSeenBy(reader));
  const data = seen && withForms(seen, held && chosen?.snapshotId ? (await rolledAbilities([chosen.snapshotId])).get(chosen.snapshotId) : undefined);
  const pockets = fightPocketsOf((await gameOf(row))?.baseBuild ?? null);
  const shown = seesSpreads(reader, playerId);
  const capOf = await capsOf([row.id]);
  const page: PcPage = {
    player,
    series: { number: row.number, name: row.name, gameId: row.gameId },
    milestones: taken.map((m) => ({ name: m.milestone, taken: m.snapshotId !== null })),
    milestone: held ? (chosen?.milestone ?? null) : null,
    live: state ? { syncedAt: state.syncedAt.toISOString(), shown: live } : null,
    source: live ? liveSourceId(row.id, playerId) : held ? (chosen?.snapshotId ?? null) : null,
    pc: data ? (await import("../../shared/describe.js")).describePc(shown ? data : withoutSpreads(data), pockets, strongLimitOf(await heldOf(row.id)), !shown) : null,
    missing: held?.missing ?? null,
    levelCap: data ? capOf(row.id, capAt(gymOf(chosen?.milestone ?? ""), data.trainer.badges)) : null,
  };
  return c.json(page);
});

seriesRoutes.get("/:number/search", async (c) => {
  const reader = await viewer(c.req.raw);
  if (!reader) return c.json({ error: t(c).signIn }, 401);
  const row = await findShown(c.req.param("number"), reader);
  if (!row) return c.json({ error: t(c).noSeries }, 404);
  const taken = await db
    .select({
      player: { id: user.id, name: user.name },
      snapshotId: snapshot.id,
      takenAt: snapshot.takenAt,
      milestone: milestone.name,
    })
    .from(snapshot)
    .innerJoin(save, eq(save.id, snapshot.saveId))
    .innerJoin(milestone, eq(milestone.id, snapshot.milestoneId))
    .innerJoin(seriesPlayer, and(eq(seriesPlayer.seriesId, save.seriesId), eq(seriesPlayer.userId, save.userId)))
    .innerJoin(user, eq(user.id, save.userId))
    .where(eq(save.seriesId, row.id))
    .orderBy(asc(milestone.position));
  const states =
    row.ingestion === "automatic"
      ? await db
          .select({
            player: { id: user.id, name: user.name },
            takenAt: playerState.stateAt,
            pokemon: sql<string>`${playerState.state} -> '$.pokemon'`.mapWith((value: string) => JSON.parse(value) as Snapshot["pokemon"]),
            badges: sql<string>`${playerState.state} -> '$.trainer.badges'`.mapWith((value: string) => JSON.parse(value) as Snapshot["trainer"]["badges"]),
          })
          .from(playerState)
          .innerJoin(user, eq(user.id, playerState.userId))
          .where(eq(playerState.seriesId, row.id))
      : [];
  const latest = new Map(taken.filter((t) => !states.some((live) => live.player.id === t.player.id)).map((t) => [t.player.id, t]));
  const boxes = latest.size
    ? await db
        .select({ id: snapshot.id, pokemon: documentPart<Snapshot["pokemon"]>("$.pokemon"), badges: documentPart<Snapshot["trainer"]["badges"]>("$.trainer.badges") })
        .from(snapshot)
        .where(inArray(snapshot.id, [...latest.values()].map((t) => t.snapshotId)))
    : [];
  const pcs = [
    ...states.map((live) => ({ ...live, source: liveSourceId(row.id, live.player.id), milestone: null })),
    ...[...latest.values()].map(({ snapshotId, ...held }) => {
      const box = boxes.find((one) => one.id === snapshotId);
      return { ...held, source: snapshotId, pokemon: box?.pokemon ?? [], badges: box?.badges ?? [] };
    }),
  ].sort((a, b) => a.player.name.localeCompare(b.player.name, undefined, { sensitivity: "base" }));
  const capOf = await capsOf([row.id]);
  const { describeHolders } = await import("../../shared/describe.js");
  const moves: Record<string, string> = {};
  const limit = strongLimitOf(await heldOf(row.id));
  const seen = await teamsSeenBy(reader);
  const page: SearchPage = {
    series: { number: row.number, name: row.name, gameId: row.gameId },
    moves,
    trainers: pcs.map(({ player, milestone, source, takenAt, pokemon, badges }) => ({
      player,
      milestone,
      source,
      levelCap: capOf(row.id, capAt(gymOf(milestone ?? ""), badges)),
      mons: describeHolders(pokemonBeforeHidden(db, row.id, player.id, takenAt, pokemon, seen), moves, limit),
    })),
  };
  return c.json(page);
});

async function playerOf(seriesId: string, playerId: string) {
  if (!(await plays(seriesId, playerId))) return undefined;
  const [player] = await db.select({ id: user.id, name: user.name }).from(user).where(eq(user.id, playerId));
  return player;
}

seriesRoutes.get("/:number/trainers/:player/journey", async (c) => {
  const reader = await viewer(c.req.raw);
  if (!reader) return c.json({ error: t(c).signIn }, 401);
  const row = await findShown(c.req.param("number"), reader);
  if (!row) return c.json({ error: t(c).noSeries }, 404);
  const player = await playerOf(row.id, c.req.param("player"));
  if (!player) return c.json({ error: t(c).notPlayer }, 404);
  const taken = await db
    .select({
      milestone: milestone.name,
      playTime: documentPart<Snapshot["playTime"]>("$.playTime"),
      trainer: documentPart<Snapshot["trainer"]>("$.trainer"),
      pokedex: documentPart<Snapshot["pokedex"]>("$.pokedex"),
      records: documentPart<Snapshot["records"]>("$.records"),
      fainted: listFields("fainted", "species", "gameSpecies", "nickname", "level", "personalId"),
      faintedSet: snapshot.faintedSet,
    })
    .from(snapshot)
    .innerJoin(save, eq(save.id, snapshot.saveId))
    .innerJoin(milestone, eq(milestone.id, snapshot.milestoneId))
    .where(and(eq(save.seriesId, row.id), eq(save.userId, player.id)))
    .orderBy(asc(milestone.position));
  const page: JourneyPage = {
    player,
    series: { number: row.number, name: row.name },
    columns: (await milestonesOf(row.id)).map(({ name }) => {
      const s = taken.find((t) => t.milestone === name);
      return {
        milestone: name,
        record: s
          ? {
              playTime: s.playTime,
              badges: s.trainer.badges.filter(Boolean).length,
              badgeSlots: s.trainer.badges.length,
              money: s.trainer.money,
              seen: s.pokedex.seen,
              owned: s.pokedex.owned,
              trainerBattlesWon: s.records.trainerBattlesWon,
              trainerBattlesLost: s.records.trainerBattlesLost,
              blackouts: s.records.blackouts,
              fainted: s.faintedSet ?? s.fainted.length,
            }
          : null,
      };
    }),
    latest: taken.at(-1)?.milestone ?? null,
    fallen: fallenAcross(taken, (await import("../../shared/species.js")).describeMember),
  };
  return c.json(page);
});
