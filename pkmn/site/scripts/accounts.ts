import { inArray } from "drizzle-orm";
import { db } from "../api/_lib/db.js";
import { identitiesBy, testUserAtHome } from "../api/_lib/home.js";
import { user } from "../api/_lib/schema.js";

export async function testPlayer(name: string, allowed: boolean): Promise<string> {
  const identity = await testUserAtHome(name, false);
  db.insert(user).values({ id: identity.id, name: identity.name, allowed }).onConflictDoNothing().run();
  return identity.id;
}

export async function testAdmin(name: string, password: string): Promise<string> {
  const identity = await testUserAtHome(name, true, password);
  db.insert(user).values({ id: identity.id, name: identity.name, admin: true }).onConflictDoNothing().run();
  return identity.id;
}

export async function userIds(usernames: readonly string[]): Promise<Map<string, string>> {
  const lower = usernames.map((name) => name.toLowerCase());
  const found = await identitiesBy({ usernames: lower });
  const local = new Set(found.length === 0 ? [] : db.select({ id: user.id }).from(user).where(inArray(user.id, found.map((identity) => identity.id))).all().map((row) => row.id));
  return new Map(found.filter((identity) => identity.username !== null && local.has(identity.id)).map((identity) => [identity.username!, identity.id]));
}
