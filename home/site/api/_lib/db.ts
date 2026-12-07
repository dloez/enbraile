import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import * as schema from "./schema.js";

export const migrations = process.env.MIGRATIONS_PATH ?? "drizzle";

export function open(path: string) {
  mkdirSync(dirname(path), { recursive: true });
  const client = new Database(path);
  client.pragma("journal_mode = WAL");
  client.pragma("synchronous = NORMAL");
  client.pragma("foreign_keys = ON");
  client.pragma("busy_timeout = 5000");
  const db = drizzle(client, { schema });
  return { client, db };
}

export function migrated(path: string) {
  const opened = open(path);
  opened.client.pragma("foreign_keys = OFF");
  migrate(opened.db, { migrationsFolder: migrations });
  const broken = opened.client.pragma("foreign_key_check") as unknown[];
  if (broken.length > 0) throw new Error(`Migrations left ${broken.length} broken foreign keys`);
  opened.client.pragma("foreign_keys = ON");
  return opened;
}

export type Db = ReturnType<typeof open>["db"];

export type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];

export type Sync<T> = T extends PromiseLike<unknown> ? never : T;

export function writeOn<T>(db: Db, fn: (tx: Tx) => Sync<T>): T {
  return db.transaction(fn, { behavior: "immediate" }) as T;
}
