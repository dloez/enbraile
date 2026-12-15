import { eq, sql } from "drizzle-orm";
import { Hono } from "hono";
import { PNG } from "pngjs";
import type { ItemIcons } from "../../shared/items.js";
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
const ITEM_LINE = /^\uFEFF?\s*(\d+)\s*,\s*([A-Za-z0-9_]+)\s*,/;
const COLUMNS = 32;

const showdownItems = (DATA as unknown as { showdown: { items: Record<string, string> } }).showdown.items;

export function iconKey(gameId: string, version: string): string {
  return `games/${gameId}/item-icons-${version}.png`;
}

function namesOf(list: Uint8Array | undefined): Map<number, string> {
  const names = new Map<number, string>();
  if (!list) return names;
  for (const line of new TextDecoder().decode(list).split(/\r?\n/)) {
    const found = ITEM_LINE.exec(line);
    if (found) names.set(Number(found[1]), found[2]!);
  }
  return names;
}

async function iconFiles(key: string, size: number): Promise<Map<string, Uint8Array>> {
  const entries = await storedEntries(key, size);
  const named = entries.filter((entry) => ITEM_ICON.test(entryPath(entry)));
  const numbered = named.length ? [] : entries.filter((entry) => NUMBERED_ICON.test(entryPath(entry)));
  const list = numbered.length ? entries.find((entry) => ITEM_LIST.test(entryPath(entry))) : undefined;
  const read = await storedFiles(key, size, [...named, ...numbered, ...(list ? [list] : [])]);
  const names = namesOf(list ? read.get(list) : undefined);
  const files = new Map<string, Uint8Array>();
  for (const [entry, bytes] of [...read].sort(([a], [b]) => a.offset - b.offset)) {
    const path = entryPath(entry);
    const number = NUMBERED_ICON.exec(path)?.[1];
    const stem = number === undefined ? ITEM_ICON.exec(path)?.[1] : names.get(Number(number));
    if (stem && !files.has(stem)) files.set(stem, bytes);
  }
  return files;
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

export async function buildItemIcons(gameId: string, fileKey: string): Promise<ItemIcons | null> {
  const size = await objectSize(fileKey);
  if (size === undefined) throw new Error("The game zip is not in the file store");
  const files = await iconFiles(fileKey, size);
  if (files.size === 0) return null;
  const { sheet, width, height, at } = pack(files);
  const version = crypto.randomUUID();
  await putObject(iconKey(gameId, version), sheet, "image/png");
  const showdown: Record<string, string> = {};
  for (const [item, id] of Object.entries(showdownItems)) if (Object.hasOwn(at, item) && !Object.hasOwn(showdown, id)) showdown[id] = item;
  return { version, width, height, at, showdown };
}

export async function refreshItemIcons(gameId: string, fileKey: string, previous: ItemIcons | null): Promise<ItemIcons | null> {
  const icons = await buildItemIcons(gameId, fileKey);
  await db.update(game).set({ itemIcons: icons }).where(eq(game.id, gameId));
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
