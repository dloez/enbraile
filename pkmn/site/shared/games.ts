import * as z from "zod";
import { POOL_GENS, type PoolGen } from "./pool.js";

export const gameName = z.string().trim().min(1).max(100);

export const newGame = z.object({ name: gameName });

export const DEFAULT_ABILITY_SETAS = 1;

export const DEFAULT_MINT_PRICE = 30000;

export const MAX_COST = 9999999;

export const gameCosts = z.object({
  abilitySetas: z.number().int().min(0).max(99),
  mintPrice: z.number().int().min(0).max(MAX_COST),
});

export const teamCosts = gameCosts.extend({ mintPrice: gameCosts.shape.mintPrice.nullable(), abilityChange: z.boolean() });

export type TeamCosts = z.infer<typeof teamCosts>;

export const DEFAULT_COSTS: GameCosts = { abilitySetas: DEFAULT_ABILITY_SETAS, mintPrice: DEFAULT_MINT_PRICE };

export const zipName = z
  .string()
  .trim()
  .min(1)
  .max(255)
  .refine((name) => name.toLowerCase().endsWith(".zip"), "Not a zip");

export const uploadRequest = z.object({ fileName: zipName, size: z.number().int().positive() });

export const uploadTicket = z.object({ key: z.string(), uploadId: z.string(), partSize: z.number().int().positive() });

const openUpload = z.object({ key: z.string().min(1), uploadId: z.string().min(1) });

export const partRequest = openUpload.extend({ size: z.number().int().positive(), part: z.number().int().positive() });

export const partTicket = z.object({ url: z.string() });

export const uploadDone = openUpload.extend({
  fileName: zipName,
  parts: z.array(z.object({ part: z.number().int().positive(), etag: z.string().min(1) })).min(1),
});

export const uploadAbort = openUpload;

export const uploadAborted = z.object({});

export const Z_BUILDS: readonly string[] = ["es-v2.19"];

export const ANIL_BUILDS: readonly string[] = ["es-v4.14"];

export const BASE_BUILDS: readonly string[] = [...Z_BUILDS, ...ANIL_BUILDS];

const BUILD_GENS: Readonly<Record<string, PoolGen>> = { "es-v2.19": 7, "es-v4.14": 5 };

export function buildGen(build: string | null): PoolGen | null {
  return build !== null && Object.hasOwn(BUILD_GENS, build) ? BUILD_GENS[build]! : null;
}

export function knownBuild(build: string | null): boolean {
  return build !== null && BASE_BUILDS.includes(build);
}

export function zBuild(build: string | null): boolean {
  return build !== null && Z_BUILDS.includes(build);
}

export const RELEASE_MANIFEST = "z_release.json";

export const releaseFile = z.object({
  path: z.string().min(1),
  sha256: z.string().regex(/^[0-9a-f]{64}$/),
  size: z.int().min(0),
});

export const releaseManifest = z.object({
  build: z.string().min(1),
  packageVersion: z.int().positive(),
  commit: z.string(),
  files: z.array(releaseFile),
});

export const gameRelease = z.object({
  build: z.string(),
  packageVersion: z.int(),
  commit: z.string(),
  files: z.int(),
});

export const game = z.object({
  id: z.string(),
  name: z.string(),
  fileName: z.string().nullable(),
  fileSize: z.number().nullable(),
  uploadedAt: z.string().nullable(),
  baseBuild: z.string().nullable(),
  itemIcons: z.int().nullable(),
  itemSpots: z.int().nullable(),
  mapArt: z.int().nullable(),
  drawingArt: z.boolean(),
  costs: gameCosts,
  poolGen: z.literal(POOL_GENS).nullable(),
  release: gameRelease.nullable(),
});

export const gameList = z.array(game);

export const uploadedGame = game.extend({ warnings: z.array(z.string()) });

export const downloadLink = z.object({ url: z.string() });

export type Game = z.infer<typeof game>;

export type ReleaseManifest = z.infer<typeof releaseManifest>;

export type ReleaseFile = z.infer<typeof releaseFile>;

export type GameRelease = z.infer<typeof gameRelease>;

export type GameCosts = z.infer<typeof gameCosts>;

export type UploadTicket = z.infer<typeof uploadTicket>;
