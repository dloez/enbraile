import { createHash } from "node:crypto";
import { directoryEntries, readEntry, type ZipEntry, zipDirectory } from "./export/zip.js";
import { readRange } from "./files.js";

const TAIL = 0xffff + 22 + 20;
export const LOCAL_HEADER_ROOM = 30 + 0xffff * 2;

export async function storedEntries(key: string, size: number): Promise<ZipEntry[]> {
  const tailStart = Math.max(0, size - TAIL);
  const tail = await readRange(key, tailStart, size);
  let directory = zipDirectory(tail, tailStart);
  if ("record" in directory) directory = zipDirectory(tail, tailStart, await readRange(key, directory.record, directory.record + 56));
  if ("record" in directory) throw new Error("The zip's directory could not be found");
  return directoryEntries(await readRange(key, directory.start, directory.start + directory.size), directory.count);
}

export async function storedEntry(key: string, size: number, entry: ZipEntry): Promise<Uint8Array> {
  const bytes = await readRange(key, entry.offset, Math.min(size, entry.offset + entry.compressedSize + LOCAL_HEADER_ROOM));
  return readEntry(bytes, entry, entry.offset);
}

export function entryPath(entry: ZipEntry): string {
  return entry.name.replace(/\\/g, "/");
}

export function gameFiles(entries: ZipEntry[]): { path: string; entry: ZipEntry }[] {
  const files = entries.filter((entry) => !entryPath(entry).endsWith("/")).map((entry) => ({ path: entryPath(entry), entry }));
  const tops = new Set(files.map(({ path }) => (path.includes("/") ? path.split("/", 1)[0] : "")));
  const [top] = tops;
  if (tops.size !== 1 || !top) return files;
  return files.map(({ path, entry }) => ({ path: path.slice(top.length + 1), entry }));
}

export function contentPrint(entries: ZipEntry[]): string {
  const lines = gameFiles(entries)
    .map(({ path, entry }) => `${path}\t${entry.crc}\t${entry.size}`)
    .sort();
  return createHash("sha256").update(lines.join("\n")).digest("hex");
}
