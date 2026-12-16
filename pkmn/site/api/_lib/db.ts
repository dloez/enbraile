import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import Database from "better-sqlite3";
import { type SQL, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { type SQLiteColumn, SQLiteDialect } from "drizzle-orm/sqlite-core";
import { ensureClock } from "./clock.js";
import { requireEnv } from "./env.js";
import * as schema from "./schema.js";

type Selection = { buildSelection(fields: unknown, options?: { isSingleTable?: boolean }): unknown };
const dialect = SQLiteDialect.prototype as unknown as Selection;
const buildSelection = dialect.buildSelection;
dialect.buildSelection = function (this: Selection, fields: unknown) {
  return buildSelection.call(this, fields, { isSingleTable: false });
};

const migrations = process.env.MIGRATIONS_PATH ?? fileURLToPath(new URL("../../drizzle", import.meta.url));

function open(path: string) {
  mkdirSync(dirname(path), { recursive: true });
  const client = new Database(path);
  client.pragma("journal_mode = WAL");
  client.pragma("synchronous = NORMAL");
  client.pragma("busy_timeout = 5000");
  client.pragma("temp_store = MEMORY");
  client.pragma("foreign_keys = OFF");
  const opened = drizzle(client, { schema });
  migrate(opened, { migrationsFolder: migrations });
  const broken = client.pragma("foreign_key_check") as unknown[];
  if (broken.length > 0) throw new Error(`Migrations left ${broken.length} broken foreign keys`);
  client.pragma("foreign_keys = ON");
  ensureClock(client);
  const probe = opened.select({ id: sql`${schema.user.id}` }).from(schema.user).toSQL().sql;
  if (!probe.includes(`"user"."id"`)) throw new Error(`drizzle no longer qualifies selected columns: ${probe}`);
  return { client, opened };
}

const { client, opened } = open(requireEnv("SQLITE_PATH"));

export { client };

type Full = typeof opened;

export type Tx = Omit<Parameters<Parameters<Full["transaction"]>[0]>[0], "transaction">;

export const db: Omit<Full, "transaction"> = opened;

export type Reader = Tx | typeof db;

export type Sync<T> = T extends PromiseLike<unknown> ? never : T;

export function write<T>(fn: (tx: Tx) => Sync<T>): T {
  return opened.transaction(fn, { behavior: "immediate" }) as T;
}

const CODES = { unique: ["SQLITE_CONSTRAINT_UNIQUE"], foreignKey: ["SQLITE_CONSTRAINT_FOREIGNKEY", "SQLITE_CONSTRAINT_TRIGGER"] } as const;

const MESSAGES = { unique: "UNIQUE constraint failed", foreignKey: "FOREIGN KEY constraint failed" } as const;

export function violates(error: unknown, kind: keyof typeof CODES, columns?: string): boolean {
  const cause = error instanceof Error && "cause" in error ? error.cause : error;
  if (!(cause instanceof Database.SqliteError) || !(CODES[kind] as readonly string[]).includes(cause.code)) return false;
  if (!cause.message.startsWith(MESSAGES[kind])) return false;
  return columns === undefined || cause.message.endsWith(`: ${columns}`);
}

export const folded = (column: SQLiteColumn): SQL => sql`${column} collate nocase`;

export const ascNullsLast = (column: SQLiteColumn): SQL => sql`${column} asc nulls last`;

export const descNullsFirst = (column: SQLiteColumn): SQL => sql`${column} desc nulls first`;
