import { createHash } from "node:crypto";
import { asc, eq } from "drizzle-orm";
import { type Context, Hono } from "hono";
import {
  BASE_BUILDS,
  gameCosts,
  newGame,
  partRequest,
  RELEASE_MANIFEST,
  releaseManifest,
  uploadAbort,
  uploadDone,
  uploadRequest,
  type Game,
  type ReleaseManifest,
} from "../../shared/games.js";
import { spotCount } from "../../shared/map-items.js";
import { gamePool, type PoolGen } from "../../shared/pool.js";
import { partRange, partSizeFor } from "../../shared/upload.js";
import { requireAdmin } from "./admin.js";
import { body } from "./body.js";
import { db } from "./db.js";
import { readEntry } from "./export/zip.js";
import {
  abortUpload,
  abortUploadsUnder,
  completeUpload,
  deleteObject,
  downloadUrl,
  objectSize,
  partUrl,
  readObject,
  startUpload,
} from "./files.js";
import { refreshItemIcons } from "./item-icons.js";
import { refreshItemMaps } from "./map-items.js";
import { game } from "./schema.js";
import { says } from "./i18n.js";
import { contentPrint, entryPath, storedEntries, storedEntry } from "./stored-zip.js";

const t = says({
  en: {
    gameName: "A game needs a name",
    gameExists: "A game by that name exists",
    costs: "Costs are whole numbers of Mini Setas and money",
    poolGen: "Pick a generation from 1 to 9",
    noGame: "No such game",
    uploadZip: "Upload a .zip file",
    notGameUpload: "Not this game's upload",
    noPart: "No such part",
    refusedParts: "The file store refused the uploaded parts",
    noReach: "The upload did not reach the file store",
    noFile: "No file uploaded",
    noBaseBuild: "Upload a base game of a known build first",
    noManifest: "The release holds no z_release.json",
    badManifest: "The release's z_release.json cannot be read",
    missingFiles: (files: string) => `The release lacks files its z_release.json names: ${files}`,
    wrongFiles: (files: string) => `The release's files do not match the sizes and hashes its z_release.json gives: ${files}`,
    wrongBuild: (release: string, base: string) => `The release is for build ${release}, the base game is ${base}`,
    noMaps: "No maps could be read from the game's zip",
  },
  es: {
    gameName: "Un juego necesita un nombre",
    gameExists: "Ya existe un juego con ese nombre",
    costs: "Los costes son números enteros de Mini Setas y de dinero",
    poolGen: "Elige una generación del 1 al 9",
    noGame: "Ese juego no existe",
    uploadZip: "Sube un archivo .zip",
    notGameUpload: "Esa subida no es de este juego",
    noPart: "Esa parte no existe",
    refusedParts: "El almacén de archivos rechazó las partes subidas",
    noReach: "La subida no llegó al almacén de archivos",
    noFile: "No hay ningún archivo subido",
    noBaseBuild: "Sube antes un juego base de una versión conocida",
    noManifest: "La release no trae z_release.json",
    badManifest: "No se puede leer el z_release.json de la release",
    missingFiles: (files: string) => `A la release le faltan archivos que nombra su z_release.json: ${files}`,
    wrongFiles: (files: string) => `Los archivos de la release no coinciden con los tamaños y hashes de su z_release.json: ${files}`,
    wrongBuild: (release: string, base: string) => `La release es de la versión ${release} y el juego base es ${base}`,
    noMaps: "No se pudo leer ningún mapa del zip del juego",
  },
});

type GameRow = typeof game.$inferSelect;

function view(row: GameRow): Game {
  return {
    id: row.id,
    name: row.name,
    fileName: row.fileName,
    fileSize: row.fileSize,
    uploadedAt: row.uploadedAt?.toISOString() ?? null,
    baseBuild: row.baseBuild,
    itemIcons: row.itemIcons ? Object.keys(row.itemIcons.at).length : null,
    itemSpots: row.itemMaps ? spotCount(row.itemMaps) : null,
    costs: { abilitySetas: row.abilitySetas, mintPrice: row.mintPrice },
    poolGen: row.poolGen as PoolGen,
    release:
      row.releaseName && row.releaseSize !== null && row.releaseUploadedAt && row.releaseManifest
        ? {
            fileName: row.releaseName,
            fileSize: row.releaseSize,
            uploadedAt: row.releaseUploadedAt.toISOString(),
            build: row.releaseManifest.build,
            packageVersion: row.releaseManifest.packageVersion,
            commit: row.releaseManifest.commit,
          }
        : null,
  };
}

function gamePrefix(id: string): string {
  return `games/${id}/`;
}

function releasePrefix(id: string): string {
  return `releases/${id}/`;
}

const noRelease = { releaseKey: null, releaseName: null, releaseSize: null, releaseUploadedAt: null, releaseManifest: null };

async function baseBuildOf(key: string, size: number): Promise<string | null> {
  const print = contentPrint(await storedEntries(key, size));
  return Object.entries(BASE_BUILDS).find(([, known]) => known === print)?.[0] ?? null;
}

type Refusal = (c: Context) => string;

async function manifestOf(key: string, size: number, baseBuild: string | null): Promise<ReleaseManifest | Refusal> {
  const entries = await storedEntries(key, size).catch(() => []);
  const held = entries.find((entry) => entryPath(entry) === RELEASE_MANIFEST);
  if (!held) return (c) => t(c).noManifest;
  let parsed: unknown;
  try {
    parsed = JSON.parse(new TextDecoder().decode(await storedEntry(key, size, held)));
  } catch {
    return (c) => t(c).badManifest;
  }
  const manifest = releaseManifest.safeParse(parsed);
  if (!manifest.success) return (c) => t(c).badManifest;
  const byPath = new Map(entries.map((entry) => [entryPath(entry), entry]));
  const missing = manifest.data.files.filter((file) => !byPath.has(file.path)).map((file) => file.path);
  if (missing.length) return (c) => t(c).missingFiles(missing.slice(0, 5).join(", "));
  const data = await readObject(key);
  const wrong = manifest.data.files
    .filter((file) => {
      try {
        const bytes = readEntry(data, byPath.get(file.path)!);
        return bytes.length !== file.size || createHash("sha256").update(bytes).digest("hex") !== file.sha256;
      } catch {
        return true;
      }
    })
    .map((file) => file.path);
  if (wrong.length) return (c) => t(c).wrongFiles(wrong.slice(0, 5).join(", "));
  if (!baseBuild) return (c) => t(c).noBaseBuild;
  if (manifest.data.build !== baseBuild) return (c) => t(c).wrongBuild(manifest.data.build, baseBuild);
  return manifest.data;
}

async function findGame(id: string): Promise<GameRow | undefined> {
  const [row] = await db.select().from(game).where(eq(game.id, id));
  return row;
}

export const games = new Hono();

games.use(requireAdmin);

games.get("/", async (c) => {
  const rows = await db.select().from(game).orderBy(asc(game.createdAt));
  return c.json(rows.map(view));
});

games.post("/", async (c) => {
  const input = await body(c.req.raw, newGame);
  if (!input) return c.json({ error: t(c).gameName }, 400);
  const [row] = await db
    .insert(game)
    .values({ id: crypto.randomUUID(), name: input.name })
    .onConflictDoNothing({ target: game.name })
    .returning();
  if (!row) return c.json({ error: t(c).gameExists }, 409);
  return c.json(view(row), 201);
});

games.put("/:id/costs", async (c) => {
  const input = await body(c.req.raw, gameCosts);
  if (!input) return c.json({ error: t(c).costs }, 400);
  const [row] = await db.update(game).set(input).where(eq(game.id, c.req.param("id"))).returning();
  if (!row) return c.json({ error: t(c).noGame }, 404);
  return c.json(view(row));
});

games.put("/:id/pool", async (c) => {
  const input = await body(c.req.raw, gamePool);
  if (!input) return c.json({ error: t(c).poolGen }, 400);
  const [row] = await db.update(game).set({ poolGen: input.poolGen }).where(eq(game.id, c.req.param("id"))).returning();
  if (!row) return c.json({ error: t(c).noGame }, 404);
  return c.json(view(row));
});

function ticketRoutes(path: string, prefixOf: (id: string) => string, mayStart: (row: GameRow) => Refusal | null) {
  games.post(`/:id/${path}upload`, async (c) => {
    const row = await findGame(c.req.param("id"));
    if (!row) return c.json({ error: t(c).noGame }, 404);
    const refusal = mayStart(row);
    if (refusal) return c.json({ error: refusal(c) }, 400);
    const input = await body(c.req.raw, uploadRequest);
    if (!input) return c.json({ error: t(c).uploadZip }, 400);
    const prefix = prefixOf(row.id);
    await abortUploadsUnder(prefix).catch(() => undefined);
    const key = `${prefix}${crypto.randomUUID()}.zip`;
    return c.json({ key, uploadId: await startUpload(key), partSize: partSizeFor(input.size) });
  });

  games.post(`/:id/${path}upload/part`, async (c) => {
    const row = await findGame(c.req.param("id"));
    if (!row) return c.json({ error: t(c).noGame }, 404);
    const input = await body(c.req.raw, partRequest);
    if (!input || !input.key.startsWith(prefixOf(row.id))) return c.json({ error: t(c).notGameUpload }, 400);
    const range = partRange(input.size, partSizeFor(input.size), input.part);
    if (!range) return c.json({ error: t(c).noPart }, 400);
    return c.json({ url: await partUrl(input.key, input.uploadId, input.part, range.end - range.start) });
  });

  games.delete(`/:id/${path}upload`, async (c) => {
    const row = await findGame(c.req.param("id"));
    if (!row) return c.json({ error: t(c).noGame }, 404);
    const input = await body(c.req.raw, uploadAbort);
    if (!input || !input.key.startsWith(prefixOf(row.id))) return c.json({ error: t(c).notGameUpload }, 400);
    await abortUpload(input.key, input.uploadId);
    return c.json({});
  });
}

async function completed(c: Context, prefix: string): Promise<{ key: string; fileName: string; size: number } | Response> {
  const input = await body(c.req.raw, uploadDone);
  if (!input || !input.key.startsWith(prefix)) return c.json({ error: t(c).notGameUpload }, 400);
  const parts = [...input.parts].sort((a, b) => a.part - b.part);
  try {
    await completeUpload(input.key, input.uploadId, parts);
  } catch {
    await abortUpload(input.key, input.uploadId).catch(() => undefined);
    return c.json({ error: t(c).refusedParts }, 400);
  }
  const size = await objectSize(input.key);
  if (size === undefined) return c.json({ error: t(c).noReach }, 400);
  return { key: input.key, fileName: input.fileName, size };
}

ticketRoutes("", gamePrefix, () => null);

ticketRoutes("release/", releasePrefix, (row) => (row.fileKey && row.baseBuild ? null : (c) => t(c).noBaseBuild));

games.post("/:id/file", async (c) => {
  const row = await findGame(c.req.param("id"));
  if (!row) return c.json({ error: t(c).noGame }, 404);
  const done = await completed(c, gamePrefix(row.id));
  if (done instanceof Response) return done;
  const baseBuild = await baseBuildOf(done.key, done.size).catch(() => null);
  const dropRelease = row.releaseManifest !== null && row.releaseManifest.build !== baseBuild;
  const [updated] = await db
    .update(game)
    .set({ fileKey: done.key, fileName: done.fileName, fileSize: done.size, uploadedAt: new Date(), baseBuild, ...(dropRelease ? noRelease : {}) })
    .where(eq(game.id, row.id))
    .returning();
  if (row.fileKey && row.fileKey !== done.key) await deleteObject(row.fileKey).catch(() => undefined);
  if (dropRelease && row.releaseKey) await deleteObject(row.releaseKey).catch(() => undefined);
  const itemIcons = await refreshItemIcons(row.id, done.key, row.itemIcons).catch(() => row.itemIcons);
  const itemMaps = await refreshItemMaps(row.id, done.key, baseBuild).catch(() => null);
  return c.json(view({ ...(updated ?? row), itemIcons, itemMaps }));
});

games.post("/:id/release/file", async (c) => {
  const row = await findGame(c.req.param("id"));
  if (!row) return c.json({ error: t(c).noGame }, 404);
  const done = await completed(c, releasePrefix(row.id));
  if (done instanceof Response) return done;
  const manifest = await manifestOf(done.key, done.size, row.baseBuild);
  if (typeof manifest === "function") {
    await deleteObject(done.key).catch(() => undefined);
    return c.json({ error: manifest(c) }, 400);
  }
  const [updated] = await db
    .update(game)
    .set({ releaseKey: done.key, releaseName: done.fileName, releaseSize: done.size, releaseUploadedAt: new Date(), releaseManifest: manifest })
    .where(eq(game.id, row.id))
    .returning();
  if (row.releaseKey && row.releaseKey !== done.key) await deleteObject(row.releaseKey).catch(() => undefined);
  return c.json(view(updated ?? row));
});

games.post("/:id/item-maps", async (c) => {
  const row = await findGame(c.req.param("id"));
  if (!row) return c.json({ error: t(c).noGame }, 404);
  if (!row.fileKey || !row.baseBuild) return c.json({ error: t(c).noBaseBuild }, 400);
  const itemMaps = await refreshItemMaps(row.id, row.fileKey, row.baseBuild);
  if (!itemMaps) return c.json({ error: t(c).noMaps }, 502);
  return c.json(view({ ...row, itemMaps }));
});

games.get("/:id/download", async (c) => {
  const row = await findGame(c.req.param("id"));
  if (!row) return c.json({ error: t(c).noGame }, 404);
  if (!row.fileKey || !row.fileName) return c.json({ error: t(c).noFile }, 404);
  return c.json({ url: await downloadUrl(row.fileKey, row.fileName) });
});
