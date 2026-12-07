import { createHash } from "node:crypto";
import { existsSync, readFileSync, statSync } from "node:fs";
import Database from "better-sqlite3";
import { getTableColumns, getTableName, is } from "drizzle-orm";
import { type SQLiteColumn, SQLiteTable } from "drizzle-orm/sqlite-core";
import pg from "pg";
import * as schema from "../api/_lib/schema.js";

pg.types.setTypeParser(pg.types.builtins.TIMESTAMP, (value) => new Date(`${value.replace(" ", "T")}Z`));
pg.types.setTypeParser(pg.types.builtins.INT8, (value) => {
  const number = Number(value);
  if (!Number.isSafeInteger(number)) throw new Error(`${value} does not fit a JavaScript number`);
  return number;
});

type Row = Record<string, unknown>;

const SIGN_IN_TABLES = new Set(["session", "account", "verification"]);
const NEW_TABLES = new Set(["oauth_code", "oauth_token", "league_clock"]);
const DROPPED_COLUMNS: Record<string, Set<string>> = { user: new Set(["email", "email_verified", "username", "display_username"]) };
const JSONB_COLUMNS = ["data", "world", "missing", "tm_rolls"];
const BATCH = 50;

const args = process.argv.slice(2);
const homeAt = args.indexOf("--home");
const homeFile = homeAt >= 0 ? args[homeAt + 1] : undefined;
const rest = homeAt >= 0 ? args.filter((_, at) => at !== homeAt && at !== homeAt + 1) : args;
const target = rest[0];
if (!target || rest.length !== 1 || target.startsWith("--") || (homeAt >= 0 && !homeFile)) {
  throw new Error("Usage: npm run from-postgres -- <new sqlite file> [--home <home's converted file>]");
}
if (existsSync(target)) throw new Error(`${target} exists; the conversion only writes a fresh file`);
if (homeFile && !existsSync(homeFile)) throw new Error(`${homeFile} does not exist`);
const sourceUrl = process.env.SOURCE_DATABASE_URL;
if (!sourceUrl) throw new Error("SOURCE_DATABASE_URL is not set");

const source = new pg.Client({ connectionString: sourceUrl });
await source.connect();

async function rows(text: string, values: unknown[] = []): Promise<Row[]> {
  return (await source.query<Row>(text, values)).rows;
}

const sourceTables = new Map<string, Set<string>>();
for (const row of await rows(
  `select c.table_name, c.column_name from information_schema.columns c join information_schema.tables t using (table_schema, table_name) where c.table_schema = 'public' and t.table_type = 'BASE TABLE'`,
)) {
  const table = row.table_name as string;
  if (!sourceTables.has(table)) sourceTables.set(table, new Set());
  sourceTables.get(table)?.add(row.column_name as string);
}

const targets = Object.values(schema).flatMap((one) => (is(one, SQLiteTable) ? [one] : []));
const targetNames = new Set<string>(targets.map((table) => getTableName(table)));

const problems: string[] = [];
for (const name of sourceTables.keys()) {
  if (!targetNames.has(name) && !SIGN_IN_TABLES.has(name)) problems.push(`source table ${name} has no place in the new schema`);
}
const pairs = targets.flatMap((table) => {
  const name = getTableName(table);
  const from = sourceTables.get(name);
  if (!from) {
    if (!NEW_TABLES.has(name)) problems.push(`table ${name} is missing from the source`);
    return [];
  }
  const columns = Object.entries(getTableColumns(table)) as [string, SQLiteColumn][];
  for (const [, column] of columns) if (!from.has(column.name)) problems.push(`${name}.${column.name} is missing from the source`);
  const known = new Set(columns.map(([, column]) => column.name));
  for (const column of from) if (!known.has(column) && !DROPPED_COLUMNS[name]?.has(column)) problems.push(`source column ${name}.${column} has no place in the new schema`);
  return [{ name, table, columns }];
});
if (problems.length > 0) {
  await source.end();
  throw new Error(`The source does not match the schema:\n${problems.join("\n")}`);
}

function coerce(column: SQLiteColumn, value: unknown): unknown {
  if (value === null || value === undefined) return null;
  if (column.columnType === "SQLiteInteger" || column.columnType === "SQLiteReal") return typeof value === "string" ? Number(value) : value;
  return value;
}

function canonical(value: unknown): unknown {
  if (value instanceof Date) return value.toISOString();
  if (Array.isArray(value)) return value.map(canonical);
  if (value && typeof value === "object") {
    const object = value as Record<string, unknown>;
    return Object.fromEntries(
      Object.keys(object)
        .sort()
        .map((key) => [key, canonical(object[key])]),
    );
  }
  return value;
}

function checksum(list: Row[]): string {
  const lines = list.map((row) => JSON.stringify(canonical(row))).sort();
  return createHash("sha256").update(lines.join("\n")).digest("hex").slice(0, 16);
}

const [clock] = await rows(`select last_value::text as value from league_clock`);

process.env.SQLITE_PATH = target;
const { client, db } = await import("../api/_lib/db.js");
client.pragma("foreign_keys = OFF");

const started = performance.now();
const report: { table: string; source: number; written: number; same: boolean }[] = [];

for (const { name, table, columns } of pairs) {
  const list = await rows(`select ${columns.map(([, column]) => `"${column.name}"`).join(", ")} from "${name}"`);
  const mapped = list.map((row) => Object.fromEntries(columns.map(([key, column]) => [key, coerce(column, row[column.name])])));
  client.transaction(() => {
    for (let at = 0; at < mapped.length; at += BATCH) db.insert(table).values(mapped.slice(at, at + BATCH) as never).run();
  }).immediate();
  const back = db.select().from(table).all() as Row[];
  report.push({ table: name, source: list.length, written: back.length, same: list.length === back.length && checksum(mapped) === checksum(back) });
}
await source.end();

client.prepare("UPDATE league_clock SET value = ? WHERE id = 1").run(Number(clock?.value ?? 0) + 1);

const broken = client.pragma("foreign_key_check") as unknown[];
const integrity = client.pragma("integrity_check", { simple: true }) as string;
client.pragma("foreign_keys = ON");

const stored = client
  .prepare(`select ${JSONB_COLUMNS.map((column) => `typeof(${column}) as ${column}`).join(", ")}, count(*) as n from snapshot group by ${JSONB_COLUMNS.map((_, at) => at + 1).join(", ")}`)
  .all();

let missingAtHome: string[] = [];
if (homeFile) {
  const copy = readFileSync(homeFile);
  copy[18] = 1;
  copy[19] = 1;
  const home = new Database(copy);
  const ids = new Set((home.prepare(`select id from "user"`).all() as { id: string }[]).map((row) => row.id));
  home.close();
  missingAtHome = (client.prepare(`select id from "user"`).all() as { id: string }[]).map((row) => row.id).filter((id) => !ids.has(id));
}

client.pragma("wal_checkpoint(TRUNCATE)");
client.close();

for (const row of report) console.log(`${row.same ? "same" : "DIFFERENT"}  ${row.table}: source ${row.source}, written ${row.written}`);
console.log(`snapshot columns stored as: ${JSON.stringify(stored)}`);
console.log(
  JSON.stringify({
    target,
    seconds: ((performance.now() - started) / 1000).toFixed(2),
    bytes: statSync(target).size,
    leagueClock: Number(clock?.value ?? 0) + 1,
    foreignKeyProblems: broken.length,
    integrity,
    usersMissingAtHome: homeFile ? missingAtHome : "not checked",
  }),
);

if (broken.length > 0 || integrity !== "ok" || report.some((row) => !row.same) || missingAtHome.length > 0) process.exitCode = 1;
