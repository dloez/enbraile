import { migrated, type Sync, type Tx, writeOn } from "./db.js";
import { required } from "./env.js";

export const { client, db } = migrated(required("SQLITE_PATH"));

export function write<T>(fn: (tx: Tx) => Sync<T>): T {
  return writeOn(db, fn);
}
