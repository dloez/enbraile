import { eq, sql } from "drizzle-orm";
import { Hono } from "hono";
import type { ItemMap, ItemSpot, MapItemKind, MapItemsPage } from "../../shared/map-items.js";
import { db } from "./db.js";
import { isHash, isInt, MarshalReader, RubyObject } from "./export/marshal.js";
import { objectSize } from "./files.js";
import { says } from "./i18n.js";
import { game } from "./schema.js";
import { findShown, viewer } from "./series-data.js";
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
    if (spots.length) maps.push({ id, name: info.name, area: areaOf(id, infos), width, height, spots });
  }
  return maps.sort((a, b) => a.id - b.id);
}

export async function buildItemMaps(fileKey: string): Promise<ItemMap[] | null> {
  const size = await objectSize(fileKey);
  if (size === undefined) throw new Error("The game zip is not in the file store");
  const wanted = gameFiles(await storedEntries(fileKey, size)).filter(({ path }) => path === MAP_INFOS || MAP_FILE.test(path));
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

export const mapItemRoutes = new Hono();

mapItemRoutes.get("/:number/items", async (c) => {
  const user = await viewer(c.req.raw);
  if (!user) return c.json({ error: t(c).signIn }, 401);
  const row = await findShown(c.req.param("number"), !!user.admin);
  if (!row) return c.json({ error: t(c).noSeries }, 404);
  const [chosen] = row.gameId ? await db.select({ name: game.name, itemMaps: game.itemMaps }).from(game).where(eq(game.id, row.gameId)) : [];
  if (!chosen?.itemMaps?.length) return c.json({ error: t(c).noItems }, 404);
  c.header("Cache-Control", "private, max-age=300");
  return c.json({ number: row.number, name: row.name, game: chosen.name, maps: chosen.itemMaps } satisfies MapItemsPage);
});
