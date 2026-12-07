import { createInterface } from "node:readline";

const NEON_OPTION = /pg_attver\s*=\s*(?:'(?:[^']|'')*'|[^,)\s]+)/g;
const COPY_START = /^COPY ([^ ]+) .* FROM stdin;$/;
const EMPTY_COLUMN_OPTIONS = /^ALTER TABLE .+ ALTER COLUMN .+ SET \(\s*\);$/;

function withoutNeon(line: string): string {
  if (!line.includes("pg_attver")) return line;
  const cleaned = line
    .replace(NEON_OPTION, "")
    .replace(/\(\s*,\s*/g, "(")
    .replace(/,\s*,/g, ",")
    .replace(/,\s*\)/g, ")");
  return cleaned.replace(/\s*WITH \(\s*\)/g, "");
}

const rows = new Map<string, number>();
let copying: string | null = null;
let dropped = 0;
const out = process.stdout;

for await (const line of createInterface({ input: process.stdin, crlfDelay: Infinity })) {
  if (copying !== null) {
    if (line === "\\.") copying = null;
    else rows.set(copying, (rows.get(copying) ?? 0) + 1);
    if (!out.write(`${line}\n`)) await new Promise((resolve) => out.once("drain", resolve));
    continue;
  }
  const start = COPY_START.exec(line);
  if (start?.[1]) {
    copying = start[1];
    rows.set(copying, rows.get(copying) ?? 0);
  }
  const kept = withoutNeon(line);
  if (kept !== line) dropped += 1;
  if (EMPTY_COLUMN_OPTIONS.test(kept)) continue;
  if (!out.write(`${kept}\n`)) await new Promise((resolve) => out.once("drain", resolve));
}

for (const [table, count] of [...rows].sort(([a], [b]) => a.localeCompare(b))) console.error(`dump rows  ${table}: ${count}`);
console.error(`neon options dropped from ${dropped} lines`);
