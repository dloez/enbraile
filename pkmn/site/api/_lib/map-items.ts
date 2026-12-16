import { and, asc, eq, sql } from "drizzle-orm";
import { Hono } from "hono";
import { type ItemMap, type ItemSpot, type MapItemKind, type MapItemsPage, type MapTrainer, usedMaps } from "../../shared/map-items.js";
import { db, folded } from "./db.js";
import { isHash, isInt, MarshalReader, RubyObject, RubySymbol } from "./export/marshal.js";
import { objectSize } from "./files.js";
import { says } from "./i18n.js";
import { game, milestone, playerState, save, seriesPlayer, snapshot, user } from "./schema.js";
import { takenSnapshot } from "./snapshot-parts.js";
import { findShown, liveSeen, savesSeenBy, type SeriesRow, type Viewer, viewer } from "./series-data.js";
import { gameFiles, storedEntries, storedFiles } from "./stored-zip.js";

const t = says({
  en: {
    signIn: "Sign in first",
    noSeries: "No such series",
    noItems: "This series' game has no item map",
  },
  es: {
    signIn: "Inicia sesión primero",
    noSeries: "Esa serie no existe",
    noItems: "El juego de esta serie no tiene mapa de objetos",
  },
});

const MAP_INFOS = "Data/MapInfos.rxdata";
const MAP_FILE = /^Data\/Map(\d{3,})\.rxdata$/i;
const ENCOUNTERS = "Data/encounters.dat";
const WILD_BATTLE = /\bpb(?:Double)?WildBattle\b/;
const SHOWN: Record<string, MapItemKind> = { objeto: "ball", objetoMT: "tm", megapiedra: "stone" };
const ITEM_BALL = /\bpbItemBall\b/g;
const HIDDEN_COMMANDS = new Set([0, 123, 355, 655]);
const SCRIPT = 355;
const SCRIPT_MORE = 655;
const ACTION = 0;

function objectOf(value: unknown): RubyObject | null {
  return value instanceof RubyObject ? value : null;
}

function load(bytes: Uint8Array): unknown {
  try {
    return new MarshalReader(bytes).load();
  } catch {
    return null;
  }
}

function commands(page: RubyObject): { code: number; text: string }[] {
  const list = page.get("list");
  if (!Array.isArray(list)) return [];
  return list.flatMap((command) => {
    const held = objectOf(command);
    const code = held?.get("code");
    if (!held || !isInt(code)) return [];
    const parameters = held.get("parameters");
    const first = Array.isArray(parameters) ? parameters[0] : undefined;
    return [{ code, text: typeof first === "string" ? first : "" }];
  });
}

function spotKind(event: RubyObject): MapItemKind | null {
  const pages = event.get("pages");
  const page = Array.isArray(pages) ? objectOf(pages[0]) : null;
  if (!page) return null;
  const list = commands(page);
  const script = list
    .filter((command) => command.code === SCRIPT || command.code === SCRIPT_MORE)
    .map((command) => command.text)
    .join("\n");
  const balls = script.match(ITEM_BALL)?.length ?? 0;
  if (balls === 0) return null;
  const sprite = objectOf(page.get("graphic"))?.get("character_name");
  const name = typeof sprite === "string" ? sprite : "";
  if (name !== "") return SHOWN[name] ?? null;
  const hidden = balls === 1 && page.get("trigger") === ACTION && list.every((command) => HIDDEN_COMMANDS.has(command.code));
  return hidden ? "hidden" : null;
}

function wildBattleIn(map: RubyObject): boolean {
  const events = map.get("events");
  if (!isHash(events)) return false;
  for (const value of events.values()) {
    const pages = objectOf(value)?.get("pages");
    if (!Array.isArray(pages)) continue;
    for (const held of pages) {
      const page = objectOf(held);
      if (page && commands(page).some((command) => (command.code === SCRIPT || command.code === SCRIPT_MORE) && WILD_BATTLE.test(command.text))) return true;
    }
  }
  return false;
}

function encounterMapsOf(bytes: Uint8Array | undefined): Set<number> {
  const tables = bytes ? load(bytes) : null;
  const out = new Set<number>();
  if (!isHash(tables)) return out;
  for (const [id, value] of tables) {
    const held = objectOf(value);
    if (held) {
      const map = held.get("map");
      const types = held.get("types");
      const met =
        isHash(types) &&
        [...types.values()].some((entries) => Array.isArray(entries) && entries.some((entry) => Array.isArray(entry) && entry[1] instanceof RubySymbol));
      if (isInt(map) && met) out.add(map);
      continue;
    }
    const types = Array.isArray(value) ? value[1] : null;
    const met =
      Array.isArray(types) &&
      types.some((entries) => Array.isArray(entries) && entries.some((entry) => Array.isArray(entry) && isInt(entry[0]) && entry[0] > 0));
    if (isInt(id) && met) out.add(id);
  }
  return out;
}

function spotsOf(map: RubyObject): ItemSpot[] {
  const events = map.get("events");
  if (!isHash(events)) return [];
  const spots: ItemSpot[] = [];
  for (const value of events.values()) {
    const event = objectOf(value);
    const x = event?.get("x");
    const y = event?.get("y");
    if (!event || !isInt(x) || !isInt(y) || x < 0 || y < 0) continue;
    const kind = spotKind(event);
    if (kind) spots.push({ kind, x, y });
  }
  return spots.sort((a, b) => a.y - b.y || a.x - b.x);
}

type Info = { name: string; parent: number };

function infosOf(bytes: Uint8Array): Map<number, Info> | null {
  const infos = load(bytes);
  if (!isHash(infos)) return null;
  const out = new Map<number, Info>();
  for (const [id, value] of infos) {
    const info = objectOf(value);
    const name = info?.get("name");
    const parent = info?.get("parent_id");
    if (isInt(id) && typeof name === "string") out.set(id, { name: name.trim(), parent: isInt(parent) ? parent : 0 });
  }
  return out;
}

function areaOf(id: number, infos: Map<number, Info>): string | null {
  const own = infos.get(id)?.name;
  const seen = new Set([id]);
  for (let at = infos.get(id)?.parent ?? 0; at > 0 && !seen.has(at); at = infos.get(at)?.parent ?? 0) {
    seen.add(at);
    const name = infos.get(at)?.name;
    if (name && name !== own) return name;
  }
  return null;
}

export function itemMapsOf(files: Map<string, Uint8Array>): ItemMap[] | null {
  const infoBytes = files.get(MAP_INFOS);
  const infos = infoBytes ? infosOf(infoBytes) : null;
  if (!infos) return null;
  const encounters = encounterMapsOf(files.get(ENCOUNTERS));
  const maps: ItemMap[] = [];
  for (const [path, bytes] of files) {
    const id = Number(MAP_FILE.exec(path)?.[1]);
    const info = infos.get(id);
    if (!info) continue;
    const map = objectOf(load(bytes));
    const width = map?.get("width");
    const height = map?.get("height");
    if (!map || !isInt(width) || !isInt(height) || width < 1 || height < 1) continue;
    const spots = spotsOf(map).filter((spot) => spot.x < width && spot.y < height);
    const wild = encounters.has(id) || wildBattleIn(map);
    if (spots.length || wild) maps.push({ id, name: info.name, area: areaOf(id, infos), width, height, wild, spots });
  }
  return maps.sort((a, b) => a.id - b.id);
}

export async function buildItemMaps(fileKey: string): Promise<ItemMap[] | null> {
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
  return itemMapsOf(files);
}

export async function refreshItemMaps(gameId: string, fileKey: string, baseBuild: string | null): Promise<ItemMap[] | null> {
  const maps = baseBuild ? await buildItemMaps(fileKey).catch(() => null) : null;
  await db.update(game).set({ itemMaps: maps }).where(eq(game.id, gameId));
  return maps;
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
  if (players.length === 0) return [];
  const taken = await db
    .select({ userId: save.userId, milestoneId: snapshot.milestoneId })
    .from(snapshot)
    .innerJoin(save, eq(save.id, snapshot.saveId))
    .innerJoin(milestone, eq(milestone.id, snapshot.milestoneId))
    .where(and(eq(save.seriesId, row.id), takenSnapshot()))
    .orderBy(asc(milestone.position));
  const seen = await savesSeenBy(reader, [row.id]);
  return players.flatMap((player) => {
    const used = usedMaps.safeParse(player.used === null ? null : JSON.parse(player.used));
    const shown = liveSeen(
      seen,
      row.id,
      player.id,
      taken.filter((held) => held.userId === player.id).map((held) => held.milestoneId),
    );
    return used.success && shown ? [{ id: player.id, name: player.name, you: player.id === reader.id, used: used.data }] : [];
  });
}

export const mapItemRoutes = new Hono();

mapItemRoutes.get("/:number/items", async (c) => {
  const user = await viewer(c.req.raw);
  if (!user) return c.json({ error: t(c).signIn }, 401);
  const row = await findShown(c.req.param("number"), user);
  if (!row) return c.json({ error: t(c).noSeries }, 404);
  const [chosen] = row.gameId ? await db.select({ name: game.name, itemMaps: game.itemMaps }).from(game).where(eq(game.id, row.gameId)) : [];
  if (!chosen?.itemMaps?.length) return c.json({ error: t(c).noItems }, 404);
  c.header("Cache-Control", "private, no-cache");
  return c.json({ number: row.number, name: row.name, game: chosen.name, maps: chosen.itemMaps, trainers: await trainersOf(row, user) } satisfies MapItemsPage);
});
