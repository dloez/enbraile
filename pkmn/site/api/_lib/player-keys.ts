import { randomBytes } from "node:crypto";
import { and, asc, eq, isNull } from "drizzle-orm";
import { type Context, Hono } from "hono";
import { type AdminKey, type PackageMinimum, packageMinimumInput, PLAYER_FILE, type PlayerFile, SETTINGS_FILE } from "../../shared/player-keys.js";
import { settingsFileOf } from "../../shared/series-settings.js";
import { requireAdmin } from "./admin.js";
import { body } from "./body.js";
import { db } from "./db.js";
import { objectsUnder, readObject } from "./files.js";
import { says } from "./i18n.js";
import { siteOrigin } from "./oauth.js";
import { type BuildFile, type PlayerBuild, playerBuild, updateFiles } from "./player-build.js";
import { readerOf } from "./reader.js";
import { game, playerKey, series, seriesPlayer, user } from "./schema.js";
import { heldOf } from "./settings.js";

const t = says({
  en: {
    noSeries: "No such series",
    notPlayer: "Not a player of this series",
    noKey: "This player holds no key",
    badMinimum: "A minimum is a package version, or none",
    noRelease: "This series' game holds no package release",
    aboveRelease: (release: number) => `The minimum cannot be above the release's version, v${release}: no update would reach it`,
  },
  es: {
    noSeries: "Esa serie no existe",
    notPlayer: "No es jugador de esta serie",
    noKey: "Este jugador no tiene clave",
    badMinimum: "Un mínimo es una versión del paquete, o ninguno",
    noRelease: "El juego de esta serie no tiene release del paquete",
    aboveRelease: (release: number) => `El mínimo no puede superar la versión de la release, la v${release}: ninguna actualización llegaría a él`,
  },
});

export function extrasPrefix(seriesId: string, userId?: string): string {
  return userId ? `extras/${seriesId}/${userId}/` : `extras/${seriesId}/`;
}

async function keyOf(seriesId: string, userId: string): Promise<{ id: string; secret: string }> {
  const held = () =>
    db
      .select({ id: playerKey.id, secret: playerKey.secret })
      .from(playerKey)
      .where(and(eq(playerKey.seriesId, seriesId), eq(playerKey.userId, userId), isNull(playerKey.revokedAt)))
      .get();
  const found = held();
  if (found) return found;
  db.insert(playerKey)
    .values({ id: crypto.randomUUID(), seriesId, userId, secret: randomBytes(32).toString("base64url") })
    .onConflictDoNothing()
    .run();
  const made = held();
  if (!made) throw new Error("The player's key could not be kept");
  return made;
}

async function extrasOf(seriesId: string, userId: string): Promise<BuildFile[]> {
  const prefix = extrasPrefix(seriesId, userId);
  const objects = (await objectsUnder(prefix)).filter((object) => !object.key.endsWith("/")).sort((a, b) => a.key.localeCompare(b.key));
  return Promise.all(objects.map(async (object) => ({ path: object.key.slice(prefix.length), data: await readObject(object.key) })));
}

function jsonFile(path: string, value: unknown): BuildFile {
  return { path, data: new TextEncoder().encode(`${JSON.stringify(value, null, 2)}\n`) };
}

export type BuildGame = { fileKey: string; fileSize: number; releaseKey: string };

async function addedFor(seriesId: string, player: string | null): Promise<BuildFile[]> {
  const added: BuildFile[] = [];
  const held = await heldOf(seriesId);
  if (held) added.push(jsonFile(SETTINGS_FILE, settingsFileOf(held.version, held.settings)));
  if (player) added.push(...(await extrasOf(seriesId, player)).filter((file) => file.path !== PLAYER_FILE && file.path !== SETTINGS_FILE));
  return added;
}

export async function buildFor(
  c: Context,
  row: { id: string; number: number },
  built: BuildGame,
  player: string | null,
): Promise<PlayerBuild> {
  const added = await addedFor(row.id, player);
  if (player) {
    const key = await keyOf(row.id, player);
    added.push(jsonFile(PLAYER_FILE, { site: siteOrigin(c), series: row.number, id: key.id, key: key.secret } satisfies PlayerFile));
  }
  return playerBuild({ baseKey: built.fileKey, baseSize: built.fileSize, releaseKey: built.releaseKey, added });
}

export async function updateFor(seriesId: string, releaseKey: string, player: string): Promise<BuildFile[]> {
  return updateFiles(releaseKey, await addedFor(seriesId, player));
}

export const adminKeys = new Hono();

adminKeys.use(requireAdmin);

async function seriesOf(id: string) {
  const [row] = await db
    .select({ id: series.id, releaseKey: game.releaseKey, manifest: game.releaseManifest, minimum: series.minPackageVersion })
    .from(series)
    .leftJoin(game, eq(game.id, series.gameId))
    .where(eq(series.id, id));
  return row;
}

adminKeys.get("/:id/keys", async (c) => {
  const row = await seriesOf(c.req.param("id"));
  if (!row) return c.json({ error: t(c).noSeries }, 404);
  const players = await db
    .select({ userId: user.id, name: user.name })
    .from(seriesPlayer)
    .innerJoin(user, eq(user.id, seriesPlayer.userId))
    .where(eq(seriesPlayer.seriesId, row.id))
    .orderBy(asc(user.name));
  const keys = await db
    .select({ userId: playerKey.userId, createdAt: playerKey.createdAt, revokedAt: playerKey.revokedAt })
    .from(playerKey)
    .where(eq(playerKey.seriesId, row.id));
  const listed: AdminKey[] = players.map((player) => {
    const own = keys.filter((key) => key.userId === player.userId);
    const held = own.find((key) => key.revokedAt === null);
    const revoked = own.flatMap((key) => (key.revokedAt ? [key.revokedAt] : [])).sort((a, b) => b.getTime() - a.getTime());
    return {
      userId: player.userId,
      name: player.name,
      heldSince: held ? held.createdAt.toISOString() : null,
      revoked: revoked.length,
      lastRevokedAt: revoked[0]?.toISOString() ?? null,
    };
  });
  return c.json({ builds: row.releaseKey !== null, players: listed });
});

adminKeys.post("/:id/keys/:player/revoke", async (c) => {
  const row = await seriesOf(c.req.param("id"));
  if (!row) return c.json({ error: t(c).noSeries }, 404);
  const player = c.req.param("player");
  const [plays] = await db
    .select({ userId: seriesPlayer.userId })
    .from(seriesPlayer)
    .where(and(eq(seriesPlayer.seriesId, row.id), eq(seriesPlayer.userId, player)));
  if (!plays) return c.json({ error: t(c).notPlayer }, 404);
  const reader = await readerOf(c.req.raw);
  const [revoked] = await db
    .update(playerKey)
    .set({ revokedAt: new Date(), revokedBy: reader?.id ?? null })
    .where(and(eq(playerKey.seriesId, row.id), eq(playerKey.userId, player), isNull(playerKey.revokedAt)))
    .returning({ id: playerKey.id });
  if (!revoked) return c.json({ error: t(c).noKey }, 404);
  return c.json({});
});

function packageOf(row: { releaseKey: string | null; manifest: { packageVersion: number } | null; minimum: number | null }): PackageMinimum {
  return { release: row.releaseKey && row.manifest ? row.manifest.packageVersion : null, minimum: row.minimum };
}

adminKeys.get("/:id/package", async (c) => {
  const row = await seriesOf(c.req.param("id"));
  if (!row) return c.json({ error: t(c).noSeries }, 404);
  return c.json(packageOf(row));
});

adminKeys.put("/:id/package", async (c) => {
  const row = await seriesOf(c.req.param("id"));
  if (!row) return c.json({ error: t(c).noSeries }, 404);
  const input = await body(c.req.raw, packageMinimumInput);
  if (!input) return c.json({ error: t(c).badMinimum }, 400);
  const { release } = packageOf(row);
  if (release === null) return c.json({ error: t(c).noRelease }, 409);
  if (input.minimum !== null && input.minimum > release) return c.json({ error: t(c).aboveRelease(release) }, 409);
  await db.update(series).set({ minPackageVersion: input.minimum }).where(eq(series.id, row.id));
  return c.json(packageOf({ ...row, minimum: input.minimum }));
});
