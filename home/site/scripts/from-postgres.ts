import { existsSync } from "node:fs";
import { count } from "drizzle-orm";
import pg from "pg";
import { migrated, writeOn } from "../api/_lib/db.js";
import { required } from "../api/_lib/env.js";
import { account, session, user, verification } from "../api/_lib/schema.js";

pg.types.setTypeParser(pg.types.builtins.TIMESTAMP, (value) => new Date(`${value.replace(" ", "T")}Z`));

type Row = Record<string, unknown>;

const args = process.argv.slice(2);
const identitiesOnly = args.includes("--identities-only");
const target = args.find((arg) => !arg.startsWith("--"));
if (!target || args.some((arg) => arg.startsWith("--") && arg !== "--identities-only")) {
  throw new Error("Usage: npm run from-postgres -- <new sqlite file> [--identities-only]");
}
if (existsSync(target)) throw new Error(`${target} exists; the conversion only writes a fresh file`);

const source = new pg.Client({ connectionString: required("SOURCE_DATABASE_URL") });
await source.connect();

async function rows(sql: string): Promise<Row[]> {
  return (await source.query<Row>(sql)).rows;
}

const homeSessions = `user_agent is distinct from 'pkmn-site MCP'`;

const date = (value: unknown) => (value === null ? null : (value as Date));

const users = (
  await rows(
    `select id, name, email, email_verified, image, username, display_username, admin, created_at, updated_at from "user" order by created_at, id`,
  )
).map((row) => ({
  id: row.id as string,
  name: row.name as string,
  email: row.email as string,
  emailVerified: row.email_verified as boolean,
  image: row.image as string | null,
  username: row.username as string | null,
  displayUsername: row.display_username as string | null,
  admin: row.admin as boolean,
  createdAt: row.created_at as Date,
  updatedAt: row.updated_at as Date,
}));

const accounts = (
  await rows(
    `select id, account_id, provider_id, user_id, access_token, refresh_token, id_token, access_token_expires_at, refresh_token_expires_at, scope, password, created_at, updated_at from account order by created_at, id`,
  )
).map((row) => ({
  id: row.id as string,
  accountId: row.account_id as string,
  providerId: row.provider_id as string,
  userId: row.user_id as string,
  accessToken: row.access_token as string | null,
  refreshToken: row.refresh_token as string | null,
  idToken: row.id_token as string | null,
  accessTokenExpiresAt: date(row.access_token_expires_at),
  refreshTokenExpiresAt: date(row.refresh_token_expires_at),
  scope: row.scope as string | null,
  password: row.password as string | null,
  createdAt: row.created_at as Date,
  updatedAt: row.updated_at as Date,
}));

const sessions = identitiesOnly
  ? []
  : (await rows(`select id, expires_at, token, ip_address, user_agent, user_id, created_at, updated_at from session where ${homeSessions} order by created_at, id`)).map((row) => ({
      id: row.id as string,
      expiresAt: row.expires_at as Date,
      token: row.token as string,
      ipAddress: row.ip_address as string | null,
      userAgent: row.user_agent as string | null,
      userId: row.user_id as string,
      createdAt: row.created_at as Date,
      updatedAt: row.updated_at as Date,
    }));

const verifications = identitiesOnly
  ? []
  : (await rows(`select id, identifier, value, expires_at, created_at, updated_at from verification order by created_at, id`)).map((row) => ({
      id: row.id as string,
      identifier: row.identifier as string,
      value: row.value as string,
      expiresAt: row.expires_at as Date,
      createdAt: row.created_at as Date,
      updatedAt: row.updated_at as Date,
    }));

const sourceCounts: Record<string, number> = {};
for (const table of ["user", "account", "session", "verification"]) {
  const [row] = await rows(`select count(*)::int as n from "${table}"${table === "session" ? ` where ${homeSessions}` : ""}`);
  sourceCounts[table] = row?.n as number;
}
await source.end();

const { client, db } = migrated(target);

function chunks<T>(items: T[], size = 200): T[][] {
  const out: T[][] = [];
  for (let at = 0; at < items.length; at += size) out.push(items.slice(at, at + size));
  return out;
}

writeOn(db, (tx) => {
  for (const part of chunks(users)) tx.insert(user).values(part).run();
  for (const part of chunks(accounts)) tx.insert(account).values(part).run();
  for (const part of chunks(sessions)) tx.insert(session).values(part).run();
  for (const part of chunks(verifications)) tx.insert(verification).values(part).run();
});

const broken = client.pragma("foreign_key_check") as unknown[];
const integrity = client.pragma("integrity_check", { simple: true });

const written = {
  user: db.select({ n: count() }).from(user).get()?.n ?? 0,
  account: db.select({ n: count() }).from(account).get()?.n ?? 0,
  session: db.select({ n: count() }).from(session).get()?.n ?? 0,
  verification: db.select({ n: count() }).from(verification).get()?.n ?? 0,
};

client.pragma("wal_checkpoint(TRUNCATE)");
client.close();

for (const [table, n] of Object.entries(written)) {
  const left = identitiesOnly && (table === "session" || table === "verification");
  const same = n === sourceCounts[table];
  console.log(`${same ? "same" : left ? "left out" : "DIFFERENT"}  ${table}: source ${sourceCounts[table]}, written ${n}`);
}
console.log(JSON.stringify({ target, identitiesOnly, foreignKeyProblems: broken.length, integrity }));

if (broken.length > 0 || integrity !== "ok" || written.user !== sourceCounts.user || written.account !== sourceCounts.account) process.exitCode = 1;
