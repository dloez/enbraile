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
