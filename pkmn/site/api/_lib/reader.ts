import { createHash } from "node:crypto";
import { and, eq, gt } from "drizzle-orm";
import { db } from "./db.js";
import { type Identity, identityById, identityOfCookie, renewedIdentityOfCookie, sessionCookies } from "./home.js";
import { oauthToken, user } from "./schema.js";

export type Reader = Identity & { allowed: boolean };

const TOKEN_DAYS = 7;
const DAY_MS = 24 * 60 * 60 * 1000;

export function tokenHash(token: string): string {
  return createHash("sha256").update(token).digest("base64url");
}

function bearer(request: Request): string | null {
  const header = request.headers.get("authorization");
  return header?.toLowerCase().startsWith("bearer ") ? header.slice(7).trim() : null;
}

async function identityOfToken(token: string): Promise<Identity | null> {
  const hash = tokenHash(token);
  const now = new Date();
  const row = db
    .select({ userId: oauthToken.userId, expiresAt: oauthToken.expiresAt })
    .from(oauthToken)
    .where(and(eq(oauthToken.tokenHash, hash), gt(oauthToken.expiresAt, now)))
    .get();
  if (!row) return null;
  const identity = await identityById(row.userId);
  if (!identity?.admin) return null;
  if (row.expiresAt.getTime() - now.getTime() < (TOKEN_DAYS - 1) * DAY_MS) {
    db.update(oauthToken)
      .set({ expiresAt: new Date(now.getTime() + TOKEN_DAYS * DAY_MS) })
      .where(eq(oauthToken.tokenHash, hash))
      .run();
  }
  return identity;
}

export function tokenExpiry(): Date {
  return new Date(Date.now() + TOKEN_DAYS * DAY_MS);
}

function localRow(identity: Identity): { allowed: boolean } {
  const row = db.select({ name: user.name, image: user.image, admin: user.admin, allowed: user.allowed }).from(user).where(eq(user.id, identity.id)).get();
  if (!row) {
    db.insert(user)
      .values({ id: identity.id, name: identity.name, image: identity.image, admin: identity.admin })
      .onConflictDoNothing()
      .run();
    return { allowed: false };
  }
  if (row.name !== identity.name || row.image !== identity.image || row.admin !== identity.admin) {
    db.update(user).set({ name: identity.name, image: identity.image, admin: identity.admin }).where(eq(user.id, identity.id)).run();
  }
  return { allowed: row.allowed };
}

const resolved = new WeakMap<Request, Promise<Reader | null>>();

const renewals = new WeakMap<Request, string[]>();

async function identityOfRequest(request: Request): Promise<Identity | null> {
  const token = bearer(request);
  if (token) return identityOfToken(token);
  const cookies = sessionCookies(request.headers.get("cookie") ?? undefined);
  if (new URL(request.url).pathname !== "/api/me") return identityOfCookie(cookies);
  const { identity, setCookies } = await renewedIdentityOfCookie(cookies);
  renewals.set(request, setCookies);
  return identity;
}

export function renewedCookies(request: Request): string[] {
  return renewals.get(request) ?? [];
}

async function resolve(request: Request): Promise<Reader | null> {
  const identity = await identityOfRequest(request);
  if (!identity) return null;
  return { ...identity, ...localRow(identity) };
}

export function readerOf(request: Request): Promise<Reader | null> {
  let found = resolved.get(request);
  if (!found) {
    found = resolve(request);
    resolved.set(request, found);
  }
  return found;
}
