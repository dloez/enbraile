import { Worker } from "node:worker_threads";
import { and, asc, eq, isNotNull, sql } from "drizzle-orm";
import type { ModdedDex } from "@pkmn/dex";
import { Hono } from "hono";
import { z } from "zod";
import { TRAINER_KIND, trainerData } from "../../shared/feed.js";
import { zBuild } from "../../shared/games.js";
import { type DoneRule, type ItemMap, MAP_ART_TILE, type MapArt, type MapItemsPage, type MapProgress, type MapTrainer, type PageMap, spotKey, usedMaps } from "../../shared/map-items.js";
import { syncState } from "../../shared/sync.js";
import { mapStretch, openStretch, trainerStretch } from "../../shared/trainer-stretches.js";
import { db, folded } from "./db.js";
import { deleteObject, objectSize, readObject } from "./files.js";
import { says } from "./i18n.js";
import type { ArtSource } from "./map-art.js";
import { type ArtJob, artKey, type DrawnArt, TILESETS } from "./map-art-job.js";
import { ENCOUNTERS, MAP_FILE, MAP_INFOS, type ReadMaps, readMaps } from "./map-read.js";
import { METADATA, reach, type ReachGraph, TILESETS as READ_TILESETS, TOWN_MAP } from "./map-reach.js";
import { game, playerState, seriesEvent, seriesPlayer, user } from "./schema.js";
import { findShown, type SeriesRow, type Viewer, viewer } from "./series-data.js";
import { gameFiles, storedEntries, storedFiles } from "./stored-zip.js";

const t = says({
  en: {
    signIn: "Sign in first",
    noSeries: "No such series",
    noItems: "This series' game has no item map",
    noArt: "No such map art",
  },
  es: {
    signIn: "Inicia sesión primero",
    noSeries: "Esa serie no existe",
    noItems: "El juego de esta serie no tiene mapa de objetos",
    noArt: "Ese dibujo de mapa no existe",
  },
});

export async function buildItemMaps(fileKey: string, objects: boolean): Promise<ReadMaps | null> {
  const size = await objectSize(fileKey);
  if (size === undefined) throw new Error("The game zip is not in the file store");
  const wanted = gameFiles(await storedEntries(fileKey, size)).filter(({ path }) => [MAP_INFOS, ENCOUNTERS, TOWN_MAP, METADATA].includes(path) || path.toLowerCase() === TILESETS || MAP_FILE.test(path));
  const read = await storedFiles(
    fileKey,
    size,
    wanted.map(({ entry }) => entry),
  );
  const files = new Map<string, Uint8Array>();
  for (const { path, entry } of wanted) {
    const bytes = read.get(entry);
    if (bytes) files.set(path.toLowerCase() === TILESETS ? READ_TILESETS : path, bytes);
  }
  return readMaps(files, objects);
}

export function artKeys(gameId: string, art: MapArt | null): string[] {
  return art ? art.maps.map((map) => artKey(gameId, art.version, map)) : [];
}

async function dropArt(gameId: string, art: MapArt | null) {
  for (const key of artKeys(gameId, art)) await deleteObject(key).catch(() => undefined);
}

const workerMemory = { maxOldGenerationSizeMb: 64, maxYoungGenerationSizeMb: 8 };

const workerFile = new URL(import.meta.url.endsWith(".ts") ? "./map-art-worker.ts" : "./map-art-worker.mjs", import.meta.url);

function drawApart(job: ArtJob): Promise<DrawnArt> {
  return new Promise((resolve, reject) => {
    const worker = new Worker(workerFile, { workerData: job, resourceLimits: workerMemory, transferList: job.sources.map(({ tiles }) => tiles.buffer as ArrayBuffer) });
    worker.once("message", (drawn: DrawnArt) => {
      resolve(drawn);
      void worker.terminate();
    });
    worker.once("error", reject);
    worker.once("exit", (code) => reject(new Error(`The map art worker stopped with code ${code}`)));
  });
}

async function drawMapArt(gameId: string, fileKey: string, sources: ArtSource[]): Promise<void> {
  const started = Date.now();
  const count = sources.length;
  const [held] = await db.select({ mapArt: game.mapArt }).from(game).where(eq(game.id, gameId));
  const drawn = await drawApart({ gameId, fileKey, sources, held: held?.mapArt ? { version: held.mapArt.version, maps: held.mapArt.maps.length } : null });
  const took = `in ${Math.round((Date.now() - started) / 1000)} s`;
  if (!drawn) return;
  if ("kept" in drawn) {
    console.log(`map art for game ${gameId}: unchanged, kept, ${took}`);
    return;
  }
  const { version, maps, bytes } = drawn;
  const art: MapArt | null = maps.length ? { version, tile: MAP_ART_TILE, maps } : null;
  const [before] = await db.select({ mapArt: game.mapArt, fileKey: game.fileKey }).from(game).where(eq(game.id, gameId));
  if (before?.fileKey !== fileKey) {
    if (before?.mapArt?.version !== version) await dropArt(gameId, art);
    return;
  }
  await db.update(game).set({ mapArt: art }).where(eq(game.id, gameId));
  if (before.mapArt && before.mapArt.version !== version) await dropArt(gameId, before.mapArt);
  console.log(`map art for game ${gameId}: ${maps.length} of ${count} maps, ${bytes} bytes, ${took}`);
}

const drawing = new Map<string, Promise<void>>();

export function drawingArt(gameId: string): boolean {
  return drawing.has(gameId);
}

function startMapArt(gameId: string, fileKey: string, sources: ArtSource[]) {
  const job: Promise<void> = (drawing.get(gameId) ?? Promise.resolve())
    .then(() => drawMapArt(gameId, fileKey, sources))
    .catch((error: unknown) => console.error(`map art for game ${gameId} failed`, error))
    .finally(() => {
      if (drawing.get(gameId) === job) drawing.delete(gameId);
    });
  drawing.set(gameId, job);
}

async function nameAsks(gameId: string, maps: ItemMap[]): Promise<ItemMap[]> {
  const [row] = await db.select({ dex: game.dex, items: game.items }).from(game).where(eq(game.id, gameId));
  const names = new Map((row?.dex?.species ?? []).map((species) => [species.id, species.name]));
  const items = new Map((row?.items ?? []).map((entry) => [entry.item, entry]));
  return maps.map((map) => ({
    ...map,
    spots: map.spots.map((spot) => {
      if (!spot.asks?.species && !spot.asks?.items) return spot;
      const species = spot.asks.species?.map((held) => ({ id: held.id, name: names.get(held.id) ?? held.name }));
      const asked = spot.asks.items?.map((held) => {
        const entry = items.get(held.id);
        return { ...held, name: entry?.name ?? held.name, ...(entry?.nameEn ? { nameEn: entry.nameEn } : {}) };
      });
      return { ...spot, asks: { ...spot.asks, ...(species ? { species } : {}), ...(asked ? { items: asked } : {}) } };
    }),
  }));
}

export async function refreshItemMaps(gameId: string, fileKey: string, baseBuild: string | null): Promise<ItemMap[] | null> {
  const read = baseBuild ? await buildItemMaps(fileKey, zBuild(baseBuild)).catch(() => null) : null;
  if (read) read.maps = await nameAsks(gameId, read.maps);
  await db.update(game).set({ itemMaps: read?.maps ?? null, mapReach: read?.reach ?? null }).where(eq(game.id, gameId));
  if (read) startMapArt(gameId, fileKey, read.art);
  else {
    const [before] = await db.select({ mapArt: game.mapArt }).from(game).where(eq(game.id, gameId));
    await db.update(game).set({ mapArt: null }).where(eq(game.id, gameId));
    await dropArt(gameId, before?.mapArt ?? null);
  }
  return read?.maps ?? null;
}

export async function hasItemMaps(gameId: string | null): Promise<boolean> {
  if (!gameId) return false;
  const [row] = await db.select({ held: sql<number>`coalesce(json_array_length(${game.itemMaps}), 0) > 0` }).from(game).where(eq(game.id, gameId));
  return !!row?.held;
}

const badgeList = syncState.shape.trainer.shape.badges;

const progressState = syncState.pick({ selfSwitches: true, switches: true, variables: true });

type Progress = { selfSwitches: Set<string>; switches: Set<number>; variables: Record<string, number>; visited: Set<number> };

function meets(rule: DoneRule, held: Progress): boolean {
  if ("self" in rule) return held.selfSwitches.has(rule.self);
  if ("switch" in rule) return held.switches.has(rule.switch);
  if ("visited" in rule) return held.visited.has(rule.visited);
  return (held.variables[String(rule.variable)] ?? 0) >= rule.value;
}

type Fought = { ids: Set<string>; battles: { key: string; map: string }[] };

function battleKey(type: string, name: string, party: number): string {
  return `${type}|${name}|${party}`;
}

async function foughtBy(seriesId: string): Promise<Map<string, Fought>> {
  const rows = await db
    .select({ userId: seriesEvent.userId, data: seriesEvent.data })
    .from(seriesEvent)
    .where(and(eq(seriesEvent.seriesId, seriesId), eq(seriesEvent.kind, TRAINER_KIND), isNotNull(seriesEvent.data)));
  const out = new Map<string, Fought>();
  for (const row of rows) {
    const read = trainerData.safeParse(row.data);
    if (!read.success) continue;
    const fought = out.get(row.userId) ?? { ids: new Set<string>(), battles: [] };
    out.set(row.userId, fought);
    const { type, name, party, map, mapId, eventId } = read.data;
    if (mapId !== undefined && eventId !== undefined) fought.ids.add(spotKey(mapId, eventId));
    else fought.battles.push({ key: battleKey(type, name, party), map });
  }
  return out;
}

function beatenBattles(maps: ItemMap[], fought: Fought | undefined): { onMap: Set<string>; anywhere: Set<string> } {
  const hosts = new Map<string, Set<string>>();
  for (const map of maps) {
    for (const spot of map.spots) {
      for (const battle of spot.battles ?? []) {
        const key = battleKey(battle.type, battle.name, battle.party);
        hosts.set(key, (hosts.get(key) ?? new Set()).add(map.name));
      }
    }
  }
  const onMap = new Set<string>();
  const anywhere = new Set<string>();
  for (const { key, map } of fought?.battles ?? []) {
    if (hosts.get(key)?.has(map)) onMap.add(`${key}|${map}`);
    else anywhere.add(key);
  }
  return { onMap, anywhere };
}

function holds(condition: { switches: number[]; variable: { id: number; value: number } | null }, held: Progress): boolean {
  return condition.switches.every((id) => held.switches.has(id)) && (!condition.variable || (held.variables[String(condition.variable.id)] ?? 0) >= condition.variable.value);
}

function waitingKeys(maps: ItemMap[], held: Progress, settled: ReadonlySet<string>): string[] {
  return maps.flatMap((map) =>
    map.spots.flatMap((spot) => {
      if (spot.event === undefined) return [];
      const key = spotKey(map.id, spot.event);
      const closed = !!spot.openedBy && !spot.openedBy.some((condition) => holds(condition, held));
      const away = !!spot.away?.some((condition) => holds(condition, held));
      return !settled.has(key) && (closed || away) ? [key] : [];
    }),
  );
}

function goneKeys(maps: ItemMap[], held: Progress, done: ReadonlySet<string>): string[] {
  return maps.flatMap((map) =>
    map.spots.flatMap((spot) => {
      if (spot.event === undefined || !spot.gone?.length) return [];
      const key = spotKey(map.id, spot.event);
      return !done.has(key) && spot.gone.some((condition) => holds(condition, held)) ? [key] : [];
    }),
  );
}

function doneKeys(maps: ItemMap[], held: Progress, fought: Fought | undefined): string[] {
  const beaten = beatenBattles(maps, fought);
  const out: string[] = [];
  for (const map of maps) {
    for (const spot of map.spots) {
      if (!spot.done || spot.event === undefined) continue;
      const key = spotKey(map.id, spot.event);
      const fight =
        (spot.kind === "trainer" || spot.kind === "riddle") &&
        (!!fought?.ids.has(key) ||
          (spot.battles ?? []).some((battle) => {
            const id = battleKey(battle.type, battle.name, battle.party);
            return beaten.onMap.has(`${id}|${map.name}`) || beaten.anywhere.has(id);
          }));
      if (fight || meets(spot.done, held)) out.push(key);
    }
  }
  return out;
}

function tracks(maps: ItemMap[]): boolean {
  return maps.some((map) => map.spots.some((spot) => !!spot.done));
}

const graphs = new Map<string, { stamp: string; graph: ReachGraph }>();

async function reachGraphOf(gameId: string | null): Promise<ReachGraph | null> {
  if (!gameId) return null;
  const [row] = await db.select({ fileKey: game.fileKey, size: sql<number | null>`length(${game.mapReach})` }).from(game).where(eq(game.id, gameId));
  if (!row?.size) return null;
  const stamp = `${row.fileKey}:${row.size}`;
  const held = graphs.get(gameId);
  if (held?.stamp === stamp) return held.graph;
  const [read] = await db.select({ mapReach: game.mapReach }).from(game).where(eq(game.id, gameId));
  if (!read?.mapReach) return null;
  graphs.set(gameId, { stamp, graph: read.mapReach });
  return read.mapReach;
}

async function tradedSpecies(gameId: string | null, maps: ItemMap[]): Promise<Map<string, string>> {
  const asked = [...new Set(maps.flatMap((map) => map.spots.flatMap((spot) => (spot.kind === "trade" ? (spot.asks?.species ?? []).map(({ id }) => id) : []))))];
  const ids = new Map(asked.map((id) => [id.toLowerCase().replace(/[^a-z0-9]/g, ""), id]));
  if (!gameId || !asked.length) return ids;
  const [row] = await db
    .select({
      forms: sql<string>`(select json_group_array(json_array(form.value ->> 'showdown', species.value ->> 'id')) from json_each(${game.dex}, '$.species') species, json_each(species.value, '$.forms') form where form.value ->> 'showdown' is not null and species.value ->> 'id' in (select value from json_each(${JSON.stringify(asked)})))`,
    })
    .from(game)
    .where(eq(game.id, gameId));
  for (const [showdown, id] of row ? heldForms.parse(JSON.parse(row.forms)) : []) ids.set(showdown, id);
  return ids;
}

const heldForms = z.array(z.tuple([z.string(), z.string()]));

const livingPokemon = z.array(z.object({ species: z.string(), gender: z.string().nullable() })).catch([]);

const LAST_GEN = 7;

function stepsTo(dex: ModdedDex, from: string, gender: string | null, target: string): number | null {
  const start = dex.species.get(dex.species.get(from).baseSpecies);
  let stage = dex.species.get(target);
  for (let steps = 0; stage.exists; steps += 1) {
    if (stage.id === start.id) return steps || null;
    if (!stage.prevo || stage.gen > LAST_GEN || (stage.gender && stage.gender !== gender)) return null;
    stage = dex.species.get(dex.species.get(stage.prevo).baseSpecies);
  }
  return null;
}

function evolvableOf(dex: ModdedDex, living: z.infer<typeof livingPokemon>, asked: Iterable<string>, held: ReadonlySet<string>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const id of asked) {
    if (held.has(id)) continue;
    const nearest = living
      .flatMap(({ species, gender }) => {
        const steps = stepsTo(dex, species, gender, id);
        return steps === null ? [] : [{ species, steps }];
      })
      .sort((a, b) => a.steps - b.steps)[0];
    if (nearest) out[id] = dex.species.get(nearest.species).name;
  }
  return out;
}

const reachState = syncState.pick({ at: true, visited: true });

const bagNames = z.array(z.object({ item: z.string(), quantity: z.number() }).loose()).catch([]);

async function trainersOf(row: SeriesRow, reader: Viewer, maps: ItemMap[]): Promise<MapTrainer[]> {
  if (row.ingestion !== "automatic") return [];
  const tracked = tracks(maps);
  const players = await db
    .select({
      id: user.id,
      name: user.name,
      stateAt: playerState.stateAt,
      used: sql<string | null>`${playerState.state} -> '$.used'`,
      badges: sql<string | null>`${playerState.state} -> '$.trainer.badges'`,
      selfSwitches: sql<string | null>`${playerState.state} -> '$.selfSwitches'`,
      switches: sql<string | null>`${playerState.state} -> '$.switches'`,
      variables: sql<string | null>`${playerState.state} -> '$.variables'`,
      at: sql<string | null>`${playerState.state} -> '$.at'`,
      visited: sql<string | null>`${playerState.state} -> '$.visited'`,
      items: sql<string | null>`${playerState.state} -> '$.items'`,
      living: sql<string>`(select json_group_array(json_object('species', value ->> 'species', 'gender', value ->> 'gender')) from json_each(${playerState.state}, '$.pokemon'))`,
    })
    .from(seriesPlayer)
    .innerJoin(user, eq(user.id, seriesPlayer.userId))
    .innerJoin(playerState, and(eq(playerState.seriesId, seriesPlayer.seriesId), eq(playerState.userId, seriesPlayer.userId)))
    .where(eq(seriesPlayer.seriesId, row.id))
    .orderBy(asc(folded(user.name)));
  const parse = (text: string | null): unknown => (text === null ? undefined : JSON.parse(text));
  const read = players.map((player) => ({
    player,
    used: usedMaps.safeParse(parse(player.used) ?? null),
    badges: badgeList.safeParse(parse(player.badges) ?? null),
    state: tracked ? progressState.safeParse({ selfSwitches: parse(player.selfSwitches), switches: parse(player.switches), variables: parse(player.variables) }) : null,
    place: reachState.safeParse({ at: parse(player.at) ?? null, visited: parse(player.visited) ?? [] }),
    bag: bagNames.parse(parse(player.items) ?? []).reduce<Record<string, number>>((held, { item, quantity }) => ({ ...held, [item]: (held[item] ?? 0) + quantity }), {}),
  }));
  const graph = tracked ? await reachGraphOf(row.gameId) : null;
  const traded = await tradedSpecies(row.gameId, maps);
  const dex = traded.size ? (await import("../../shared/dex.js")).dexFor(9) : null;
  const switchless = read.some(({ state }) => state?.success && !state.data.selfSwitches.length && !state.data.switches.length);
  const fought = switchless ? await foughtBy(row.id) : new Map<string, Fought>();
  return read.flatMap(({ player, used, badges, state, place, bag }) => {
    if (!used.success) return [];
    const living = livingPokemon.parse(parse(player.living));
    const tradeable = new Set(living.flatMap(({ species }) => traded.get(species) ?? []));
    const out: MapTrainer = {
      id: player.id,
      name: player.name,
      you: player.id === reader.id,
      stateAt: player.stateAt.toISOString(),
      ...(badges.success ? { badges: badges.data.filter(Boolean).length } : {}),
      used: used.data,
      ...(dex ? { tradeable: [...tradeable], evolvable: evolvableOf(dex, living, new Set(traded.values()), tradeable) } : {}),
    };
    if (!state?.success) return [out];
    const held = { selfSwitches: new Set(state.data.selfSwitches), switches: new Set(state.data.switches), variables: state.data.variables, visited: new Set(place.success ? place.data.visited : []) };
    const byFeed = !held.selfSwitches.size && !held.switches.size ? fought.get(player.id) : undefined;
    const done = doneKeys(maps, held, byFeed);
    const gone = goneKeys(maps, held, new Set(done));
    const waiting = held.switches.size ? waitingKeys(maps, held, new Set([...done, ...gone])) : [];
    const reached =
      graph && place.success
        ? reach(graph, {
            at: place.data.at,
            visited: place.data.visited,
            switches: state.data.switches,
            variables: state.data.variables,
            selfSwitches: state.data.selfSwitches,
            badges: out.badges ?? 0,
            items: bag,
          })
        : null;
    return [{ ...out, done, ...(gone.length ? { gone } : {}), ...(waiting.length ? { waiting } : {}), ...(reached ? { reach: reached } : {}) }];
  });
}

function fightStretch(battles: ItemMap["spots"][number]["battles"]): number | undefined {
  const known = (battles ?? []).flatMap((battle) => {
    const stretch = trainerStretch(battle.type, battle.name, battle.party);
    return stretch === undefined ? [] : [stretch];
  });
  return known.length ? Math.min(...known) : undefined;
}

function pageMaps(maps: ItemMap[], staged: boolean): PageMap[] {
  return maps.map((map) => {
    const story = staged ? mapStretch(map) : undefined;
    const gym = staged ? openStretch(map) : undefined;
    return {
      ...map,
      ...(gym === undefined ? {} : { gym }),
      spots: map.spots.map(({ done, battles, opensAt, openedBy, gone: _gone, away: _away, ...spot }) => {
        const fight = gym === undefined ? undefined : fightStretch(battles);
        const waits = openedBy !== undefined && opensAt === undefined;
        const base = fight !== undefined && fight !== story ? fight : waits ? story : gym;
        const own = base === undefined ? undefined : Math.max(base, opensAt ?? 0);
        return { ...spot, ...(done ? { once: true } : {}), ...(own !== undefined && own !== gym ? { gym: own } : {}) };
      }),
    };
  });
}

export const mapItemRoutes = new Hono();

mapItemRoutes.get("/:number/items", async (c) => {
  const user = await viewer(c.req.raw);
  if (!user) return c.json({ error: t(c).signIn }, 401);
  const row = await findShown(c.req.param("number"), user);
  if (!row) return c.json({ error: t(c).noSeries }, 404);
  const [chosen] = row.gameId
    ? await db.select({ name: game.name, itemMaps: game.itemMaps, mapArt: game.mapArt, baseBuild: game.baseBuild }).from(game).where(eq(game.id, row.gameId))
    : [];
  if (!chosen?.itemMaps?.length) return c.json({ error: t(c).noItems }, 404);
  c.header("Cache-Control", "private, no-cache");
  return c.json({
    number: row.number,
    name: row.name,
    game: chosen.name,
    maps: pageMaps(chosen.itemMaps, zBuild(chosen.baseBuild)),
    trainers: await trainersOf(row, user, chosen.itemMaps),
    art: chosen.mapArt,
  } satisfies MapItemsPage);
});

mapItemRoutes.get("/:number/items/progress", async (c) => {
  const user = await viewer(c.req.raw);
  if (!user) return c.json({ error: t(c).signIn }, 401);
  const row = await findShown(c.req.param("number"), user);
  if (!row) return c.json({ error: t(c).noSeries }, 404);
  const [chosen] = row.gameId ? await db.select({ itemMaps: game.itemMaps }).from(game).where(eq(game.id, row.gameId)) : [];
  if (!chosen?.itemMaps?.length) return c.json({ error: t(c).noItems }, 404);
  c.header("Cache-Control", "private, no-cache");
  return c.json({ trainers: await trainersOf(row, user, chosen.itemMaps) } satisfies MapProgress);
});

mapItemRoutes.get("/:number/items/art/:version/:file", async (c) => {
  const user = await viewer(c.req.raw);
  if (!user) return c.json({ error: t(c).signIn }, 401);
  const row = await findShown(c.req.param("number"), user);
  if (!row?.gameId) return c.json({ error: t(c).noSeries }, 404);
  const map = Number(/^(\d+)\.png$/.exec(c.req.param("file"))?.[1]);
  const [chosen] = await db.select({ mapArt: game.mapArt }).from(game).where(eq(game.id, row.gameId));
  const art = chosen?.mapArt;
  if (!art || !art.maps.includes(map)) return c.json({ error: t(c).noArt }, 404);
  if (art.version !== c.req.param("version")) {
    c.header("Cache-Control", "no-store");
    return c.redirect(`/api/series/${row.number}/items/art/${art.version}/${map}.png`, 302);
  }
  const image = await readObject(artKey(row.gameId, art.version, map));
  return c.body(new Uint8Array(image), 200, { "Content-Type": "image/png", "Cache-Control": "private, max-age=31536000, immutable" });
});
