import { createHash } from "node:crypto";
import { and, asc, eq, isNotNull, ne } from "drizzle-orm";
import { type Context, Hono } from "hono";
import {
  buildGen,
  gameCosts,
  knownBuild,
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
import { partRange, partSizeFor } from "../../shared/upload.js";
import { requireAdmin } from "./admin.js";
import { body } from "./body.js";
import { db, violates } from "./db.js";
import {
  abortUpload,
  abortUploadsUnder,
  completeUpload,
  deleteObject,
  downloadUrl,
  objectSize,
  partUrl,
  startUpload,
} from "./files.js";
import { refreshGameDex } from "./game-dex.js";
import { refreshGameLevels } from "./game-levels.js";
import { refreshItemIcons } from "./item-icons.js";
import { drawingArt, refreshItemMaps } from "./map-items.js";
import { game, series } from "./schema.js";
import { says } from "./i18n.js";
import { type ZipEntry, ZipError } from "./export/zip.js";
import { gameFiles, storedEntries, storedEntry, storedFiles } from "./stored-zip.js";

const t = says({
  en: {
    gameName: "A game needs a name",
    gameExists: "A game by that name exists",
    costs: "Costs are whole numbers of Mini Setas and money",
    noGame: "No such game",
    uploadZip: "Upload a .zip file",
    notGameUpload: "Not this game's upload",
    noPart: "No such part",
    refusedParts: "The file store refused the uploaded parts",
    noReach: "The upload did not reach the file store",
    noFile: "No file uploaded",
    noBaseBuild: "This game's zip is not of a known build",
    badManifest: "The zip's z_release.json cannot be read",
    unread: "The zip could not be read from the file store; upload it again",
    missingFiles: (files: string) => `The zip lacks files its z_release.json names: ${files}`,
    wrongFiles: (files: string) => `The zip's files do not match the sizes and hashes its z_release.json gives: ${files}`,
    unknownBuild: (build: string) => `The zip's z_release.json names build ${build}, which the site does not know`,
    noMaps: "No maps could be read from the game's zip",
    belowMinimum: (numbers: number[], minimum: number, release: number | null) =>
      `${numbers.length === 1 ? `Series ${numbers[0]} takes` : `Series ${numbers.join(", ")} take`} no game below package v${minimum}, and this zip ${release === null ? "carries no package release" : `carries v${release}`}: no update would reach the minimum, so every older game would be refused for good. Upload a release of v${minimum} or above, or lower the minimum on the series' page first.`,
  },
  es: {
    gameName: "Un juego necesita un nombre",
    gameExists: "Ya existe un juego con ese nombre",
    costs: "Los costes son números enteros de Mini Setas y de dinero",
    noGame: "Ese juego no existe",
    uploadZip: "Sube un archivo .zip",
    notGameUpload: "Esa subida no es de este juego",
    noPart: "Esa parte no existe",
    refusedParts: "El almacén de archivos rechazó las partes subidas",
    noReach: "La subida no llegó al almacén de archivos",
    noFile: "No hay ningún archivo subido",
    noBaseBuild: "El zip de este juego no es de una versión conocida",
    badManifest: "No se puede leer el z_release.json del zip",
    unread: "No se pudo leer el zip del almacén de archivos; vuelve a subirlo",
    missingFiles: (files: string) => `Al zip le faltan archivos que nombra su z_release.json: ${files}`,
    wrongFiles: (files: string) => `Los archivos del zip no coinciden con los tamaños y hashes de su z_release.json: ${files}`,
    unknownBuild: (build: string) => `El z_release.json del zip nombra la versión ${build}, que el sitio no conoce`,
    noMaps: "No se pudo leer ningún mapa del zip del juego",
    belowMinimum: (numbers: number[], minimum: number, release: number | null) =>
      `${numbers.length === 1 ? `La serie ${numbers[0]} no acepta` : `Las series ${numbers.join(", ")} no aceptan`} ninguna partida por debajo del paquete v${minimum}, y este zip ${release === null ? "no lleva release del paquete" : `lleva la v${release}`}: ninguna actualización llegaría al mínimo, así que toda partida más antigua quedaría rechazada para siempre. Sube una release de la v${minimum} o superior, o baja antes el mínimo en la página de la serie.`,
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
    mapArt: row.mapArt ? row.mapArt.maps.length : null,
    drawingArt: drawingArt(row.id),
    costs: { abilitySetas: row.abilitySetas, mintPrice: row.mintPrice },
    poolGen: buildGen(row.baseBuild),
    release: row.releaseManifest
      ? {
          build: row.releaseManifest.build,
          packageVersion: row.releaseManifest.packageVersion,
          commit: row.releaseManifest.commit,
          files: row.releaseManifest.files.length,
        }
      : null,
  };
}

function gamePrefix(id: string): string {
  return `games/${id}/`;
}

type Refusal = (c: Context) => string;

async function releaseOf(key: string, size: number): Promise<ReleaseManifest | null | Refusal> {
  let entries: ZipEntry[];
  try {
    entries = await storedEntries(key, size);
  } catch (error) {
    if (error instanceof ZipError) return null;
    return (c) => t(c).unread;
  }
  const byPath = new Map(gameFiles(entries).map(({ path, entry }) => [path, entry]));
  const held = byPath.get(RELEASE_MANIFEST);
  if (!held) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(new TextDecoder().decode(await storedEntry(key, size, held)));
  } catch {
    return (c) => t(c).badManifest;
  }
  const manifest = releaseManifest.safeParse(parsed);
  if (!manifest.success) return (c) => t(c).badManifest;
  const missing = manifest.data.files.filter((file) => !byPath.has(file.path)).map((file) => file.path);
  if (missing.length) return (c) => t(c).missingFiles(missing.slice(0, 5).join(", "));
  const listed = manifest.data.files.map((file) => ({ file, entry: byPath.get(file.path)! }));
  let read: Map<ZipEntry, Uint8Array>;
  try {
    read = await storedFiles(
      key,
      size,
      listed.map(({ entry }) => entry),
    );
  } catch (error) {
    if (!(error instanceof ZipError)) return (c) => t(c).unread;
    read = new Map();
  }
  const wrong = listed
    .filter(({ file, entry }) => {
      const bytes = read.get(entry);
      return !bytes || bytes.length !== file.size || createHash("sha256").update(bytes).digest("hex") !== file.sha256;
    })
    .map(({ file }) => file.path);
  if (wrong.length) return (c) => t(c).wrongFiles(wrong.slice(0, 5).join(", "));
  if (!knownBuild(manifest.data.build)) return (c) => t(c).unknownBuild(manifest.data.build);
  return manifest.data;
}

async function minimumsAbove(gameId: string, release: number | null): Promise<{ numbers: number[]; minimum: number } | null> {
  const rows = await db
    .select({ number: series.number, minimum: series.minPackageVersion })
    .from(series)
    .where(and(eq(series.gameId, gameId), eq(series.ingestion, "automatic"), ne(series.state, "finished"), isNotNull(series.minPackageVersion)))
    .orderBy(asc(series.number));
  const above = rows.flatMap((row) => (row.minimum !== null && (release === null || row.minimum > release) ? [{ number: row.number, minimum: row.minimum }] : []));
  if (!above.length) return null;
  return { numbers: above.map((row) => row.number), minimum: Math.max(...above.map((row) => row.minimum)) };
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

games.put("/:id/name", async (c) => {
  const input = await body(c.req.raw, newGame);
  if (!input) return c.json({ error: t(c).gameName }, 400);
  try {
    const [row] = await db.update(game).set({ name: input.name }).where(eq(game.id, c.req.param("id"))).returning();
    if (!row) return c.json({ error: t(c).noGame }, 404);
    return c.json(view(row));
  } catch (error) {
    if (violates(error, "unique", "game.name")) return c.json({ error: t(c).gameExists }, 409);
    throw error;
  }
});

games.put("/:id/costs", async (c) => {
  const input = await body(c.req.raw, gameCosts);
  if (!input) return c.json({ error: t(c).costs }, 400);
  const [row] = await db.update(game).set(input).where(eq(game.id, c.req.param("id"))).returning();
  if (!row) return c.json({ error: t(c).noGame }, 404);
  return c.json(view(row));
});

games.post("/:id/upload", async (c) => {
  const row = await findGame(c.req.param("id"));
  if (!row) return c.json({ error: t(c).noGame }, 404);
  const input = await body(c.req.raw, uploadRequest);
  if (!input) return c.json({ error: t(c).uploadZip }, 400);
  const prefix = gamePrefix(row.id);
  await abortUploadsUnder(prefix).catch(() => undefined);
  const key = `${prefix}${crypto.randomUUID()}.zip`;
  return c.json({ key, uploadId: await startUpload(key), partSize: partSizeFor(input.size) });
});

games.post("/:id/upload/part", async (c) => {
  const row = await findGame(c.req.param("id"));
  if (!row) return c.json({ error: t(c).noGame }, 404);
  const input = await body(c.req.raw, partRequest);
  if (!input || !input.key.startsWith(gamePrefix(row.id))) return c.json({ error: t(c).notGameUpload }, 400);
  const range = partRange(input.size, partSizeFor(input.size), input.part);
  if (!range) return c.json({ error: t(c).noPart }, 400);
  return c.json({ url: await partUrl(input.key, input.uploadId, input.part, range.end - range.start) });
});

games.delete("/:id/upload", async (c) => {
  const row = await findGame(c.req.param("id"));
  if (!row) return c.json({ error: t(c).noGame }, 404);
  const input = await body(c.req.raw, uploadAbort);
  if (!input || !input.key.startsWith(gamePrefix(row.id))) return c.json({ error: t(c).notGameUpload }, 400);
  await abortUpload(input.key, input.uploadId);
  return c.json({});
});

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

games.post("/:id/file", async (c) => {
  const row = await findGame(c.req.param("id"));
  if (!row) return c.json({ error: t(c).noGame }, 404);
  const done = await completed(c, gamePrefix(row.id));
  if (done instanceof Response) return done;
  const manifest = await releaseOf(done.key, done.size);
  if (typeof manifest === "function") {
    await deleteObject(done.key).catch(() => undefined);
    return c.json({ error: manifest(c) }, 400);
  }
  const release = manifest?.packageVersion ?? null;
  const shut = await minimumsAbove(row.id, release);
  if (shut) {
    await deleteObject(done.key).catch(() => undefined);
    return c.json({ error: t(c).belowMinimum(shut.numbers, shut.minimum, release) }, 409);
  }
  const baseBuild = manifest?.build ?? null;
  const [updated] = await db
    .update(game)
    .set({ fileKey: done.key, fileName: done.fileName, fileSize: done.size, uploadedAt: new Date(), baseBuild, releaseManifest: manifest })
    .where(eq(game.id, row.id))
    .returning();
  if (row.fileKey && row.fileKey !== done.key) await deleteObject(row.fileKey).catch(() => undefined);
  const itemIcons = await refreshItemIcons(row.id, done.key, row.itemIcons).catch(() => row.itemIcons);
  await refreshGameDex(row.id, done.key).catch(() => undefined);
  await refreshGameLevels(row.id, done.key);
  const itemMaps = await refreshItemMaps(row.id, done.key, baseBuild).catch(() => null);
  return c.json(view({ ...(updated ?? row), itemIcons, itemMaps }));
});

games.post("/:id/item-maps", async (c) => {
  const row = await findGame(c.req.param("id"));
  if (!row) return c.json({ error: t(c).noGame }, 404);
  if (!row.fileKey || !row.baseBuild) return c.json({ error: t(c).noBaseBuild }, 400);
  const itemIcons = await refreshItemIcons(row.id, row.fileKey, row.itemIcons).catch(() => row.itemIcons);
  await refreshGameDex(row.id, row.fileKey).catch(() => undefined);
  await refreshGameLevels(row.id, row.fileKey);
  const itemMaps = await refreshItemMaps(row.id, row.fileKey, row.baseBuild);
  if (!itemMaps) return c.json({ error: t(c).noMaps }, 502);
  return c.json(view({ ...row, itemIcons, itemMaps }));
});

games.get("/:id/download", async (c) => {
  const row = await findGame(c.req.param("id"));
  if (!row) return c.json({ error: t(c).noGame }, 404);
  if (!row.fileKey || !row.fileName) return c.json({ error: t(c).noFile }, 404);
  return c.json({ url: await downloadUrl(row.fileKey, row.fileName) });
});
