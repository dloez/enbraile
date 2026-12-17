import { Hono } from "hono";
import type { SweepResult } from "../../shared/sweep.js";
import { requireAdmin } from "./admin.js";
import { db } from "./db.js";
import { deleteObject, objectsUnder } from "./files.js";
import { iconKey } from "./item-icons.js";
import { artKeys } from "./map-items.js";
import { extrasPrefix } from "./player-keys.js";
import { game, series, showdownBattle, snapshot } from "./schema.js";

const staleMs = 24 * 60 * 60 * 1000;

async function namedKeys(): Promise<Set<string>> {
  const games = await db.select({ id: game.id, fileKey: game.fileKey, itemIcons: game.itemIcons, mapArt: game.mapArt }).from(game);
  const snapshots = await db.select({ fileKey: snapshot.fileKey, rolledKey: snapshot.rolledKey }).from(snapshot);
  const battles = await db.select({ logKey: showdownBattle.logKey }).from(showdownBattle);
  const keys = [
    ...games.flatMap((row) => [row.fileKey, row.itemIcons ? iconKey(row.id, row.itemIcons.version) : null, ...artKeys(row.id, row.mapArt)]),
    ...snapshots.flatMap((row) => [row.fileKey, row.rolledKey]),
    ...battles.map((row) => row.logKey),
  ];
  return new Set(keys.filter((key): key is string => key !== null));
}

export async function sweepFiles(): Promise<SweepResult> {
  const objects = await objectsUnder("");
  const named = await namedKeys();
  const extras = (await db.select({ id: series.id }).from(series)).map((row) => extrasPrefix(row.id));
  const now = Date.now();
  const deleted: string[] = [];
  for (const object of objects) {
    if (extras.some((prefix) => object.key.startsWith(prefix))) continue;
    if (named.has(object.key) || !object.modified || now - object.modified.getTime() < staleMs) continue;
    if ((await namedKeys()).has(object.key)) continue;
    await deleteObject(object.key);
    deleted.push(object.key);
  }
  return { deleted, kept: objects.length - deleted.length };
}

export const sweepRoutes = new Hono();

sweepRoutes.use(requireAdmin);

sweepRoutes.post("/", async (c) => {
  const result = await sweepFiles();
  console.log(`file sweep by an admin: deleted ${result.deleted.length}, kept ${result.kept}${result.deleted.length > 0 ? `: ${result.deleted.join(", ")}` : ""}`);
  return c.json(result);
});
