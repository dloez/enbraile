import { createHash } from "node:crypto";
import { directoryEntries, readEntry, type ZipEntry, zipDirectory } from "./export/zip.js";
import { readRange } from "./files.js";

const TAIL = 0xffff + 22 + 20;
export const LOCAL_HEADER_ROOM = 30 + 0xffff * 2;

export type StoredDirectory = { start: number; count: number; bytes: Uint8Array; entries: ZipEntry[] };

export async function storedDirectory(key: string, size: number): Promise<StoredDirectory> {
  const tailStart = Math.max(0, size - TAIL);
  const tail = await readRange(key, tailStart, size);
  let directory = zipDirectory(tail, tailStart);
  if ("record" in directory) directory = zipDirectory(tail, tailStart, await readRange(key, directory.record, directory.record + 56));
  if ("record" in directory) throw new Error("The zip's directory could not be found");
  const bytes = await readRange(key, directory.start, directory.start + directory.size);
  return { start: directory.start, count: directory.count, bytes, entries: directoryEntries(bytes, directory.count) };
}

export async function storedEntries(key: string, size: number): Promise<ZipEntry[]> {
  return (await storedDirectory(key, size)).entries;
}

export async function storedEntry(key: string, size: number, entry: ZipEntry): Promise<Uint8Array> {
  const bytes = await readRange(key, entry.offset, Math.min(size, entry.offset + entry.compressedSize + LOCAL_HEADER_ROOM));
  return readEntry(bytes, entry, entry.offset);
}

const NEAR = 1024 * 1024;

function runs(entries: ZipEntry[]): ZipEntry[][] {
  const sorted = [...entries].sort((a, b) => a.offset - b.offset);
  const out: ZipEntry[][] = [];
  for (const entry of sorted) {
    const last = out[out.length - 1];
    const previous = last?.[last.length - 1];
    if (previous && entry.offset - (previous.offset + previous.compressedSize) < NEAR) last.push(entry);
    else out.push([entry]);
  }
  return out;
}

export async function storedFiles(key: string, size: number, entries: ZipEntry[]): Promise<Map<ZipEntry, Uint8Array>> {
  const files = new Map<ZipEntry, Uint8Array>();
  for (const run of runs(entries)) {
    const start = run[0].offset;
    const last = run[run.length - 1];
    const bytes = await readRange(key, start, Math.min(size, last.offset + last.compressedSize + LOCAL_HEADER_ROOM));
    for (const entry of run) files.set(entry, readEntry(bytes, entry, start));
  }
  return files;
}

export function entryPath(entry: ZipEntry): string {
  return entry.name.replace(/\\/g, "/");
}

export function topFolder(entries: ZipEntry[]): string {
  const tops = new Set(
    entries
      .map(entryPath)
      .filter((path) => !path.endsWith("/"))
      .map((path) => (path.includes("/") ? path.split("/", 1)[0] : "")),
  );
  const [top] = tops;
  return tops.size === 1 && top ? top : "";
}

export function gameFiles(entries: ZipEntry[]): { path: string; entry: ZipEntry }[] {
  const top = topFolder(entries);
  return entries
    .filter((entry) => !entryPath(entry).endsWith("/"))
    .map((entry) => ({ path: top ? entryPath(entry).slice(top.length + 1) : entryPath(entry), entry }));
}

export function contentPrint(entries: ZipEntry[]): string {
  const lines = gameFiles(entries)
    .map(({ path, entry }) => `${path}\t${entry.crc}\t${entry.size}`)
    .sort();
  return createHash("sha256").update(lines.join("\n")).digest("hex");
}
