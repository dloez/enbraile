import { crc32, deflateRawSync } from "node:zlib";
import { RELEASE_MANIFEST, type ReleaseManifest } from "../../shared/games.js";
import type { ZipEntry } from "./export/zip.js";
import { readRange } from "./files.js";
import { entryPath, gameFiles, storedDirectory, storedEntries, storedFiles, topFolder } from "./stored-zip.js";

const CHUNK = 8 * 1024 * 1024;
const LIMIT = 0xffffffff;

export type BuildFile = { path: string; data: Uint8Array };

export type BuildSources = {
  gameKey: string;
  gameSize: number;
  added: BuildFile[];
};

type Written = {
  nameBytes: Uint8Array;
  flags: number;
  method: number;
  time: number;
  date: number;
  crc: number;
  compressedSize: number;
  size: number;
  madeBy: number;
  external: number;
  stored: Uint8Array;
};

export type PlayerBuild = { length: number; body: ReadableStream<Uint8Array> };

export async function updateFiles(gameKey: string, gameSize: number, manifest: ReleaseManifest, added: BuildFile[]): Promise<BuildFile[]> {
  const addedPaths = new Set(added.map((file) => file.path));
  const byPath = new Map(gameFiles(await storedEntries(gameKey, gameSize)).map(({ path, entry }) => [path, entry]));
  const wanted = [...manifest.files.map((file) => file.path), RELEASE_MANIFEST].filter((path) => !addedPaths.has(path));
  const entries = wanted.map((path) => {
    const entry = byPath.get(path);
    if (!entry) throw new Error(`The game's zip lacks ${path}`);
    return { path, entry };
  });
  const read = await storedFiles(
    gameKey,
    gameSize,
    entries.map(({ entry }) => entry),
  );
  const fromGame = entries.map(({ path, entry }) => ({ path, data: read.get(entry)! }));
  return [...fromGame, ...added].sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
}

const encoder = new TextEncoder();

function dosNow(): { time: number; date: number } {
  const now = new Date();
  return {
    time: (now.getUTCHours() << 11) | (now.getUTCMinutes() << 5) | Math.floor(now.getUTCSeconds() / 2),
    date: ((now.getUTCFullYear() - 1980) << 9) | ((now.getUTCMonth() + 1) << 5) | now.getUTCDate(),
  };
}

function nameOf(top: string, path: string): { nameBytes: Uint8Array; utf8: number } {
  const name = top ? `${top}/${path}` : path;
  return { nameBytes: encoder.encode(name), utf8: /^[\x20-\x7e]*$/.test(name) ? 0 : 0x800 };
}

function fromFile(file: BuildFile, top: string, when: { time: number; date: number }): Written {
  const { nameBytes, utf8 } = nameOf(top, file.path);
  const stored = deflateRawSync(file.data);
  return {
    nameBytes,
    flags: utf8,
    method: 8,
    time: when.time,
    date: when.date,
    crc: crc32(file.data),
    compressedSize: stored.length,
    size: file.data.length,
    madeBy: 20,
    external: 0,
    stored,
  };
}

function localHeader(entry: Written): Uint8Array {
  const out = new Uint8Array(30 + entry.nameBytes.length);
  const view = new DataView(out.buffer);
  view.setUint32(0, 0x04034b50, true);
  view.setUint16(4, 20, true);
  view.setUint16(6, entry.flags, true);
  view.setUint16(8, entry.method, true);
  view.setUint16(10, entry.time, true);
  view.setUint16(12, entry.date, true);
  view.setUint32(14, entry.crc, true);
  view.setUint32(18, entry.compressedSize, true);
  view.setUint32(22, entry.size, true);
  view.setUint16(26, entry.nameBytes.length, true);
  out.set(entry.nameBytes, 30);
  return out;
}

function centralRecord(entry: Written, offset: number): Uint8Array {
  const out = new Uint8Array(46 + entry.nameBytes.length);
  const view = new DataView(out.buffer);
  view.setUint32(0, 0x02014b50, true);
  view.setUint16(4, entry.madeBy, true);
  view.setUint16(6, 20, true);
  view.setUint16(8, entry.flags, true);
  view.setUint16(10, entry.method, true);
  view.setUint16(12, entry.time, true);
  view.setUint16(14, entry.date, true);
  view.setUint32(16, entry.crc, true);
  view.setUint32(20, entry.compressedSize, true);
  view.setUint32(24, entry.size, true);
  view.setUint16(28, entry.nameBytes.length, true);
  view.setUint32(38, entry.external, true);
  view.setUint32(42, offset, true);
  out.set(entry.nameBytes, 46);
  return out;
}

function records(bytes: Uint8Array, count: number): Uint8Array[] {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const found: Uint8Array[] = [];
  let at = 0;
  for (let i = 0; i < count; i += 1) {
    const length = 46 + view.getUint16(at + 28, true) + view.getUint16(at + 30, true) + view.getUint16(at + 32, true);
    found.push(bytes.subarray(at, at + length));
    at += length;
  }
  return found;
}

function endRecord(count: number, size: number, start: number): Uint8Array {
  const out = new Uint8Array(22);
  const view = new DataView(out.buffer);
  view.setUint32(0, 0x06054b50, true);
  view.setUint16(8, count, true);
  view.setUint16(10, count, true);
  view.setUint32(12, size, true);
  view.setUint32(16, start, true);
  return out;
}

function relativeTo(top: string, entry: ZipEntry): string {
  const path = entryPath(entry);
  return top && path.startsWith(`${top}/`) ? path.slice(top.length + 1) : path;
}

export async function playerBuild(sources: BuildSources): Promise<PlayerBuild> {
  const base = await storedDirectory(sources.gameKey, sources.gameSize);
  const top = topFolder(base.entries);
  const addedPaths = new Set(sources.added.map((file) => file.path));
  const when = dosNow();
  const written = sources.added.map((file) => fromFile(file, top, when));
  const baseRecords = records(base.bytes, base.count);
  const kept = baseRecords.filter((_, i) => !addedPaths.has(relativeTo(top, base.entries[i]!)));
  const offsets: number[] = [];
  let at = base.start;
  for (const entry of written) {
    offsets.push(at);
    at += 30 + entry.nameBytes.length + entry.compressedSize;
  }
  const centrals = written.map((entry, i) => centralRecord(entry, offsets[i]!));
  const directorySize = kept.reduce((sum, record) => sum + record.length, 0) + centrals.reduce((sum, record) => sum + record.length, 0);
  const count = kept.length + written.length;
  if (count > 0xffff || at > LIMIT || directorySize > LIMIT || at + directorySize + 22 > LIMIT) throw new Error("The player's zip would need zip64");
  const length = at + directorySize + 22;
  const directoryStart = at;

  async function* chunks(): AsyncGenerator<Uint8Array> {
    for (let from = 0; from < base.start; from += CHUNK) yield await readRange(sources.gameKey, from, Math.min(base.start, from + CHUNK));
    for (const entry of written) {
      yield localHeader(entry);
      yield entry.stored;
    }
    yield* kept;
    yield* centrals;
    yield endRecord(count, directorySize, directoryStart);
  }

  return { length, body: ReadableStream.from(chunks()) };
}
