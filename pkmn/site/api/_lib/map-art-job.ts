import { createHash } from "node:crypto";
import { MAP_ART_TILE } from "../../shared/map-items.js";
import { objectsUnder, objectSize, putObject } from "./files.js";
import { type ArtSource, artPaths, type ReadGraphics, renderArt, type Tileset, tilesetsOf } from "./map-art.js";
import { gameFiles, storedEntries, storedEntry, storedFiles } from "./stored-zip.js";
import type { ZipEntry } from "./export/zip.js";

const DRAWING = 1;

export const TILESETS = "data/tilesets.rxdata";

export type ArtJob = { gameId: string; fileKey: string; sources: ArtSource[]; held: { version: string; maps: number } | null };

export type DrawnArt = { version: string; maps: number[]; bytes: number } | { kept: string } | null;

export function artFolder(gameId: string, version: string): string {
  return `games/${gameId}/map-art-${version}/`;
}

export function artKey(gameId: string, version: string, map: number): string {
  return `${artFolder(gameId, version)}${map}.png`;
}

function bytesOf(cells: Uint16Array): Uint8Array {
  return new Uint8Array(cells.buffer, cells.byteOffset, cells.byteLength);
}

function versionOf(sources: ArtSource[], tilesets: Map<number, Tileset>, byPath: Map<string, ZipEntry>): string {
  const hash = createHash("sha256").update(JSON.stringify([DRAWING, MAP_ART_TILE]));
  for (const { tiles, ...source } of [...sources].sort((a, b) => a.id - b.id)) {
    hash.update(JSON.stringify([source.id, source.tileset, source.width, source.height, source.sprites])).update(bytesOf(tiles));
  }
  for (const id of [...new Set(sources.map((source) => source.tileset))].sort((a, b) => a - b)) {
    const tileset = tilesets.get(id);
    hash.update(JSON.stringify([id, tileset?.image, tileset?.autotiles]));
    if (tileset) hash.update(bytesOf(tileset.priorities));
  }
  for (const path of artPaths(sources, tilesets)) {
    const entry = byPath.get(path);
    hash.update(JSON.stringify([path, entry?.crc, entry?.size]));
  }
  return hash.digest("hex").slice(0, 32);
}

export async function drawArt({ gameId, fileKey, sources, held }: ArtJob): Promise<DrawnArt> {
  const size = await objectSize(fileKey);
  if (size === undefined) return null;
  const byPath = new Map(gameFiles(await storedEntries(fileKey, size)).map(({ path, entry }) => [path.toLowerCase(), entry]));
  const tilesetEntry = byPath.get(TILESETS);
  const tilesets = tilesetEntry ? tilesetsOf(await storedEntry(fileKey, size, tilesetEntry)) : new Map<number, Tileset>();
  const version = versionOf(sources, tilesets, byPath);
  if (held?.version === version && (await objectsUnder(artFolder(gameId, version))).length >= held.maps) return { kept: version };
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
  let bytes = 0;
  const maps = tilesets.size
    ? await renderArt(sources, tilesets, read, MAP_ART_TILE, async (map, png) => {
        bytes += png.length;
        await putObject(artKey(gameId, version, map), png, "image/png");
      })
    : [];
  return { version, maps, bytes };
}
