import { and, asc, eq, sql } from "drizzle-orm";
import { Hono } from "hono";
import { type ItemMap, MAP_ART_TILE, type MapArt, type MapItemsPage, type MapTrainer, usedMaps } from "../../shared/map-items.js";
import { db, folded } from "./db.js";
import { deleteObject, objectSize, putObject, readObject } from "./files.js";
import { says } from "./i18n.js";
import { type ArtSource, type ReadGraphics, renderArt, tilesetsOf } from "./map-art.js";
import { ENCOUNTERS, MAP_FILE, MAP_INFOS, type ReadMaps, readMaps } from "./map-read.js";
import { game, playerState, seriesPlayer, user } from "./schema.js";
import { findShown, type SeriesRow, type Viewer, viewer } from "./series-data.js";
import { gameFiles, storedEntries, storedEntry, storedFiles } from "./stored-zip.js";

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

const TILESETS = "data/tilesets.rxdata";

export async function buildItemMaps(fileKey: string): Promise<ReadMaps | null> {
  const size = await objectSize(fileKey);
  if (size === undefined) throw new Error("The game zip is not in the file store");
  const wanted = gameFiles(await storedEntries(fileKey, size)).filter(({ path }) => path === MAP_INFOS || path === ENCOUNTERS || MAP_FILE.test(path));
  const read = await storedFiles(
    fileKey,
    size,
    wanted.map(({ entry }) => entry),
  );
  const files = new Map<string, Uint8Array>();
  for (const { path, entry } of wanted) {
    const bytes = read.get(entry);
    if (bytes) files.set(path, bytes);
  }
  return readMaps(files);
}

export function artKey(gameId: string, version: string, map: number): string {
  return `games/${gameId}/map-art-${version}/${map}.png`;
}

export function artKeys(gameId: string, art: MapArt | null): string[] {
  return art ? art.maps.map((map) => artKey(gameId, art.version, map)) : [];
}

async function dropArt(gameId: string, art: MapArt | null) {
  for (const key of artKeys(gameId, art)) await deleteObject(key).catch(() => undefined);
}

async function drawMapArt(gameId: string, fileKey: string, sources: ArtSource[]): Promise<void> {
  const started = Date.now();
  const size = await objectSize(fileKey);
  if (size === undefined) return;
  const byPath = new Map(gameFiles(await storedEntries(fileKey, size)).map(({ path, entry }) => [path.toLowerCase(), entry]));
  const tilesetEntry = byPath.get(TILESETS);
  const tilesets = tilesetEntry ? tilesetsOf(await storedEntry(fileKey, size, tilesetEntry)) : new Map();
  const read: ReadGraphics = async (paths) => {
    const wanted = paths.flatMap((path) => {
      const entry = byPath.get(path);
      return entry ? [{ path, entry }] : [];
    });
    const got = await storedFiles(
      fileKey,
      size,
      wanted.map(({ entry }) => entry),
    );
    const out = new Map<string, Uint8Array>();
    for (const { path, entry } of wanted) {
      const bytes = got.get(entry);
      if (bytes) out.set(path, bytes);
    }
    return out;
  };
  const version = crypto.randomUUID();
  let bytes = 0;
  const maps = tilesets.size
    ? await renderArt(sources, tilesets, read, MAP_ART_TILE, async (map, png) => {
        bytes += png.length;
        await putObject(artKey(gameId, version, map), png, "image/png");
      })
    : [];
  const art: MapArt | null = maps.length ? { version, tile: MAP_ART_TILE, maps } : null;
  const [before] = await db.select({ mapArt: game.mapArt, fileKey: game.fileKey }).from(game).where(eq(game.id, gameId));
  if (before?.fileKey !== fileKey) {
    await dropArt(gameId, art);
    return;
  }
  await db.update(game).set({ mapArt: art }).where(eq(game.id, gameId));
  if (before.mapArt && before.mapArt.version !== version) await dropArt(gameId, before.mapArt);
  console.log(`map art for game ${gameId}: ${maps.length} of ${sources.length} maps, ${bytes} bytes, in ${Math.round((Date.now() - started) / 1000)} s`);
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

export async function refreshItemMaps(gameId: string, fileKey: string, baseBuild: string | null): Promise<ItemMap[] | null> {
  const read = baseBuild ? await buildItemMaps(fileKey).catch(() => null) : null;
  await db.update(game).set({ itemMaps: read?.maps ?? null }).where(eq(game.id, gameId));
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

async function trainersOf(row: SeriesRow, reader: Viewer): Promise<MapTrainer[]> {
  if (row.ingestion !== "automatic") return [];
  const players = await db
    .select({ id: user.id, name: user.name, used: sql<string | null>`${playerState.state} -> '$.used'` })
    .from(seriesPlayer)
    .innerJoin(user, eq(user.id, seriesPlayer.userId))
    .innerJoin(playerState, and(eq(playerState.seriesId, seriesPlayer.seriesId), eq(playerState.userId, seriesPlayer.userId)))
    .where(eq(seriesPlayer.seriesId, row.id))
    .orderBy(asc(folded(user.name)));
  return players.flatMap((player) => {
    const used = usedMaps.safeParse(player.used === null ? null : JSON.parse(player.used));
    return used.success ? [{ id: player.id, name: player.name, you: player.id === reader.id, used: used.data }] : [];
  });
}

export const mapItemRoutes = new Hono();

mapItemRoutes.get("/:number/items", async (c) => {
  const user = await viewer(c.req.raw);
  if (!user) return c.json({ error: t(c).signIn }, 401);
  const row = await findShown(c.req.param("number"), user);
  if (!row) return c.json({ error: t(c).noSeries }, 404);
  const [chosen] = row.gameId ? await db.select({ name: game.name, itemMaps: game.itemMaps, mapArt: game.mapArt }).from(game).where(eq(game.id, row.gameId)) : [];
  if (!chosen?.itemMaps?.length) return c.json({ error: t(c).noItems }, 404);
  c.header("Cache-Control", "private, no-cache");
  return c.json({
    number: row.number,
    name: row.name,
    game: chosen.name,
    maps: chosen.itemMaps,
    trainers: await trainersOf(row, user),
    art: chosen.mapArt,
  } satisfies MapItemsPage);
});

mapItemRoutes.get("/:number/items/art/:version/:file", async (c) => {
  const user = await viewer(c.req.raw);
  if (!user) return c.json({ error: t(c).signIn }, 401);
  const row = await findShown(c.req.param("number"), user);
  if (!row?.gameId) return c.json({ error: t(c).noSeries }, 404);
  const map = Number(/^(\d+)\.png$/.exec(c.req.param("file"))?.[1]);
  const [chosen] = await db.select({ mapArt: game.mapArt }).from(game).where(eq(game.id, row.gameId));
  const art = chosen?.mapArt;
  if (!art || art.version !== c.req.param("version") || !art.maps.includes(map)) return c.json({ error: t(c).noArt }, 404);
  const image = await readObject(artKey(row.gameId, art.version, map));
  return c.body(new Uint8Array(image), 200, { "Content-Type": "image/png", "Cache-Control": "private, max-age=31536000, immutable" });
});
