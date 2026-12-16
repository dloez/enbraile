import { eq, sql } from "drizzle-orm";
import { Hono } from "hono";
import { PNG } from "pngjs";
import type { GameItem, ItemIcons } from "../../shared/items.js";
import { db } from "./db.js";
import DATA from "./export/data.json" with { type: "json" };
import { deleteObject, objectSize, putObject, readObject } from "./files.js";
import { entryPath, storedEntries, storedFiles } from "./stored-zip.js";
import { game } from "./schema.js";
import { says } from "./i18n.js";

const t = says({
  en: {
    noGame: "No such game",
    noIcons: "No such icons",
  },
  es: {
    noGame: "Ese juego no existe",
    noIcons: "Esos iconos no existen",
  },
});

const ITEM_ICON = /(?:^|\/)Graphics\/Items\/([^/]+)\.png$/i;
const NUMBERED_ICON = /(?:^|\/)Graphics\/Icons\/item(\d+)\.png$/i;
const ITEM_LIST = /(?:^|\/)PBS\/items\.txt$/i;
const ITEM_LINE = /^\uFEFF?\s*(\d+)\s*,\s*([A-Za-z0-9_]+)\s*,([^,]*),(?:([^,]*),)?\s*(\d+)\s*,/;
const SECTION = /^\uFEFF?\s*\[([A-Za-z0-9_]+)\]\s*$/;
const ITEM_FIELD = /^\s*(Name|Pocket|Move)\s*=\s*(.*?)\s*$/;
const ITEM_MACHINE = /,\s*([A-Za-z][A-Za-z0-9_]*)\s*$/;
const MOVE_LIST = /(?:^|\/)PBS\/moves\.txt$/i;
const MOVE_LINE = /^\uFEFF?\s*\d+\s*,\s*([A-Za-z0-9_]+)\s*,([^,]*),/;
const MOVE_NAME = /^\s*Name\s*=\s*(.*?)\s*$/;
const COLUMNS = 32;

const showdownItems = (DATA as unknown as { showdown: { items: Record<string, string> } }).showdown.items;

type EnglishNames = { items: Record<string, string>; moves: Record<string, string>; items_by_spanish: Record<string, string>; moves_by_spanish: Record<string, string> };

const english = (DATA as unknown as { english_names: EnglishNames }).english_names;

const spanishKey = (name: string) => name.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]/g, "");

const bySpanish = (table: Record<string, string>) => new Map(Object.entries(table).map(([spanish, name]) => [spanishKey(spanish), name]));

const itemsBySpanish = bySpanish(english.items_by_spanish);

const movesBySpanish = bySpanish(english.moves_by_spanish);

const MACHINE_NAME = /^(MT|MO)(\d+)$/i;

function englishItem(item: string, name: string): string | undefined {
  const machine = MACHINE_NAME.exec(name);
  return english.items[item] ?? itemsBySpanish.get(spanishKey(name)) ?? (machine ? `${machine[1]!.toUpperCase() === "MT" ? "TM" : "HM"}${machine[2]}` : undefined);
}

export function englishMove(move: string, name: string): string | undefined {
  return english.moves[move] ?? movesBySpanish.get(spanishKey(name));
}

function withEnglish(entry: GameItem): GameItem {
  const nameEn = englishItem(entry.item, entry.name);
  const moveNameEn = entry.move && entry.moveName ? englishMove(entry.move, entry.moveName) : undefined;
  return { ...entry, ...(nameEn ? { nameEn } : {}), ...(moveNameEn ? { moveNameEn } : {}) };
}

export function iconKey(gameId: string, version: string): string {
  return `games/${gameId}/item-icons-${version}.png`;
}

type ListedItem = GameItem & { number: number | null };

function itemsOf(list: Uint8Array | undefined): ListedItem[] {
  if (!list) return [];
  const items: ListedItem[] = [];
  let section: ListedItem | null = null;
  for (const line of new TextDecoder().decode(list).split(/\r?\n/)) {
    const found = ITEM_LINE.exec(line);
    if (found) {
      const move = ITEM_MACHINE.exec(line)?.[1];
      items.push({ number: Number(found[1]), item: found[2]!, name: found[3]!.trim() || found[2]!, pocket: Number(found[5]), ...(move ? { move } : {}) });
      section = null;
      continue;
    }
    const opened = SECTION.exec(line);
    if (opened) {
      section = { number: null, item: opened[1]!, name: opened[1]!, pocket: 0 };
      items.push(section);
      continue;
    }
    const field = section && ITEM_FIELD.exec(line);
    if (section && field) {
      if (field[1] === "Name") section.name = field[2]!;
      else if (field[1] === "Pocket") section.pocket = Number(field[2]) || 0;
      else if (field[2]) section.move = field[2];
    }
  }
  return items;
}

function moveNamesOf(list: Uint8Array | undefined): Map<string, string> {
  const names = new Map<string, string>();
  if (!list) return names;
  let section: string | null = null;
  for (const line of new TextDecoder().decode(list).split(/\r?\n/)) {
    const found = MOVE_LINE.exec(line);
    if (found) {
      names.set(found[1]!, found[2]!.trim() || found[1]!);
      section = null;
      continue;
    }
    const opened = SECTION.exec(line);
    if (opened) {
      section = opened[1]!;
      continue;
    }
    const named = section && MOVE_NAME.exec(line);
    if (section && named) names.set(section, named[1]!);
  }
  return names;
}

function namesOf(items: ListedItem[]): Map<number, string> {
  return new Map(items.flatMap((entry) => (entry.number === null ? [] : [[entry.number, entry.item] as const])));
}

async function iconFiles(key: string, size: number): Promise<{ files: Map<string, Uint8Array>; items: GameItem[] }> {
  const entries = await storedEntries(key, size);
  const named = entries.filter((entry) => ITEM_ICON.test(entryPath(entry)));
  const numbered = named.length ? [] : entries.filter((entry) => NUMBERED_ICON.test(entryPath(entry)));
  const list = entries.find((entry) => ITEM_LIST.test(entryPath(entry)));
  const moves = entries.find((entry) => MOVE_LIST.test(entryPath(entry)));
  const read = await storedFiles(key, size, [...named, ...numbered, ...(list ? [list] : []), ...(moves ? [moves] : [])]);
  const listed = itemsOf(list ? read.get(list) : undefined);
  const moveNames = moveNamesOf(moves ? read.get(moves) : undefined);
  const names = namesOf(listed);
  const files = new Map<string, Uint8Array>();
  for (const [entry, bytes] of [...read].sort(([a], [b]) => a.offset - b.offset)) {
    if (entry === list || entry === moves) continue;
    const path = entryPath(entry);
    const number = NUMBERED_ICON.exec(path)?.[1];
    const stem = number === undefined ? ITEM_ICON.exec(path)?.[1] : names.get(Number(number));
    if (stem && !files.has(stem)) files.set(stem, bytes);
  }
  const seen = new Set<string>();
  const items = listed
    .filter((entry) => !seen.has(entry.item) && seen.add(entry.item))
    .map(({ item, name, pocket, move }) => withEnglish(move ? { item, name, pocket, move, moveName: moveNames.get(move) ?? move } : { item, name, pocket }));
  return { files, items };
}

function pack(files: Map<string, Uint8Array>): { sheet: Uint8Array; width: number; height: number; at: ItemIcons["at"] } {
  const images = [...files]
    .sort(([a], [b]) => a.localeCompare(b))
    .flatMap(([stem, bytes]) => {
      try {
        return [{ stem, png: PNG.sync.read(Buffer.from(bytes)) }];
      } catch {
        return [];
      }
    });
  const cell = Math.max(1, ...images.map(({ png }) => Math.max(png.width, png.height)));
  const width = cell * COLUMNS;
  const height = cell * Math.max(1, Math.ceil(images.length / COLUMNS));
  const sheet = new PNG({ width, height });
  const at: ItemIcons["at"] = {};
  images.forEach(({ stem, png }, index) => {
    const x = (index % COLUMNS) * cell;
    const y = Math.floor(index / COLUMNS) * cell;
    PNG.bitblt(png, sheet, 0, 0, png.width, png.height, x, y);
    at[stem] = [x, y, png.width, png.height];
  });
  return { sheet: new Uint8Array(PNG.sync.write(sheet)), width, height, at };
}

export async function buildItemIcons(gameId: string, fileKey: string): Promise<{ icons: ItemIcons | null; items: GameItem[] | null }> {
  const size = await objectSize(fileKey);
  if (size === undefined) throw new Error("The game zip is not in the file store");
  const { files, items } = await iconFiles(fileKey, size);
  const listed = items.length ? items : null;
  if (files.size === 0) return { icons: null, items: listed };
  const { sheet, width, height, at } = pack(files);
  const version = crypto.randomUUID();
  await putObject(iconKey(gameId, version), sheet, "image/png");
  const showdown: Record<string, string> = {};
  for (const [item, id] of Object.entries(showdownItems)) if (Object.hasOwn(at, item) && !Object.hasOwn(showdown, id)) showdown[id] = item;
  return { icons: { version, width, height, at, showdown }, items: listed };
}

export async function refreshItemIcons(gameId: string, fileKey: string, previous: ItemIcons | null): Promise<ItemIcons | null> {
  const { icons, items } = await buildItemIcons(gameId, fileKey);
  await db.update(game).set({ itemIcons: icons, items }).where(eq(game.id, gameId));
  if (previous && previous.version !== icons?.version) await deleteObject(iconKey(gameId, previous.version)).catch(() => undefined);
  return icons;
}

export const itemIconRoutes = new Hono();

itemIconRoutes.get("/:game", async (c) => {
  const [row] = await db.select({ itemIcons: game.itemIcons }).from(game).where(eq(game.id, c.req.param("game")));
  if (!row) return c.json({ error: t(c).noGame }, 404);
  c.header("Cache-Control", "private, max-age=300");
  return c.json(row.itemIcons);
});

itemIconRoutes.get("/:game/:version", async (c) => {
  const version = c.req.param("version").replace(/\.png$/, "");
  const [row] = await db.select({ version: sql<string | null>`cast(${game.itemIcons} ->> '$.version' as text)` }).from(game).where(eq(game.id, c.req.param("game")));
  if (!row?.version || row.version !== version) return c.json({ error: t(c).noIcons }, 404);
  const sheet = await readObject(iconKey(c.req.param("game"), version));
  return c.body(new Uint8Array(sheet), 200, { "Content-Type": "image/png", "Cache-Control": "private, max-age=31536000, immutable" });
});
