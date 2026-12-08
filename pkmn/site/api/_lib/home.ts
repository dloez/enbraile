import { requireEnv } from "./env.js";

export type Identity = { id: string; name: string; image: string | null; admin: boolean };

export type HomeIdentity = Identity & { username: string | null; discordId: string | null; invited: boolean };

export class HomeUnavailable extends Error {}

const FRESH_MS = 30_000;
const STALE_MS = 5 * 60_000;
const TIMEOUT_MS = 3_000;
const KEPT = 5_000;

type Held = { at: number; value: Identity | null; pending?: Promise<Identity | null> };

const held = new Map<string, Held>();

function prune(now: number) {
  if (held.size < KEPT) return;
  for (const [key, entry] of held) if (!entry.pending && now - entry.at > STALE_MS) held.delete(key);
}

async function cached(key: string, load: () => Promise<Identity | null>): Promise<Identity | null> {
  const now = Date.now();
  const entry = held.get(key);
  if (entry?.pending) return entry.pending;
  if (entry && now - entry.at < FRESH_MS) return entry.value;
  const pending = load().then(
    (value) => {
      held.set(key, { at: Date.now(), value });
      return value;
    },
    (error: unknown) => {
      if (entry && Date.now() - entry.at < STALE_MS) {
        held.set(key, entry);
        return entry.value;
      }
      held.delete(key);
      throw error;
    },
  );
  prune(now);
  held.set(key, { at: entry?.at ?? 0, value: entry?.value ?? null, pending });
  return pending;
}

export function knowsCookies(cookies: string): boolean {
  return (held.get(`cookie:${cookies}`)?.value ?? null) !== null;
}

export function forget(key: string) {
  held.delete(key);
}

export function forgetUser(id: string) {
  for (const [key, entry] of held) if (entry.value?.id === id || key === `id:${id}`) held.delete(key);
}

async function call(url: string, init: RequestInit): Promise<Response> {
  try {
    const response = await fetch(url, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (response.status >= 500) throw new HomeUnavailable(`home answered ${response.status}`);
    return response;
  } catch (error) {
    if (error instanceof HomeUnavailable) throw error;
    throw new HomeUnavailable(error instanceof Error ? error.message : String(error));
  }
}

const SESSION_COOKIE = /^(?:__Secure-)?[^=]+\.session_token$/;

export function sessionCookies(header: string | undefined): string {
  return (header ?? "")
    .split(";")
    .map((part) => part.trim())
    .filter((part) => SESSION_COOKIE.test(part.split("=")[0] ?? ""))
    .sort()
    .join("; ");
}

export function homeUrl(path: string): string {
  return `${requireEnv("HOME_API_URL").replace(/\/+$/, "")}${path}`;
}

export type Renewed = { identity: Identity | null; setCookies: string[] };

async function askMe(cookies: string, refresh: boolean): Promise<Renewed> {
  const response = await call(homeUrl(refresh ? "/api/me?refresh=1" : "/api/me"), { headers: { cookie: cookies, accept: "application/json" } });
  if (response.status === 401) return { identity: null, setCookies: [] };
  if (!response.ok) throw new HomeUnavailable(`home's /api/me answered ${response.status}`);
  const { user } = (await response.json()) as { user: Identity | null };
  return {
    identity: user ? { id: user.id, name: user.name, image: user.image ?? null, admin: user.admin === true } : null,
    setCookies: response.headers.getSetCookie(),
  };
}

export function identityOfCookie(cookies: string): Promise<Identity | null> {
  if (!cookies) return Promise.resolve(null);
  return cached(`cookie:${cookies}`, async () => (await askMe(cookies, false)).identity);
}

export async function renewedIdentityOfCookie(cookies: string): Promise<Renewed> {
  if (!cookies) return { identity: null, setCookies: [] };
  const key = `cookie:${cookies}`;
  try {
    const renewed = await askMe(cookies, true);
    const now = Date.now();
    prune(now);
    held.set(key, { at: now, value: renewed.identity });
    return renewed;
  } catch (error) {
    const entry = held.get(key);
    if (entry && Date.now() - entry.at < STALE_MS) return { identity: entry.value, setCookies: [] };
    throw error;
  }
}

async function internal(method: string, path: string, body?: unknown): Promise<Response> {
  return call(`${requireEnv("HOME_INTERNAL_URL").replace(/\/+$/, "")}/internal${path}`, {
    method,
    headers: { authorization: `Bearer ${requireEnv("HOME_INTERNAL_SECRET")}`, ...(body === undefined ? {} : { "content-type": "application/json" }) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

async function answer<T>(response: Response): Promise<T> {
  if (!response.ok && response.status !== 409) throw new HomeUnavailable(`home's internal api answered ${response.status}: ${await response.text()}`);
  return (await response.json()) as T;
}

export async function identitiesBy(asked: { ids?: string[]; discordIds?: string[]; usernames?: string[] }): Promise<HomeIdentity[]> {
  return (await answer<{ identities: HomeIdentity[] }>(await internal("POST", "/identities", asked))).identities;
}

export function identityById(id: string): Promise<Identity | null> {
  return cached(`id:${id}`, async () => {
    const [found] = await identitiesBy({ ids: [id] });
    return found ? { id: found.id, name: found.name, image: found.image, admin: found.admin } : null;
  });
}

export async function inviteAtHome(id: string, name: string, discordId: string): Promise<{ identity: HomeIdentity; taken: boolean }> {
  return answer(await internal("POST", "/invites", { id, name, discordId }));
}

export async function deleteAtHome(id: string): Promise<"deleted" | "missing"> {
  const response = await internal("DELETE", `/users/${encodeURIComponent(id)}`);
  if (response.status === 404) return "missing";
  if (!response.ok) throw new HomeUnavailable(`home refused the delete: ${response.status} ${await response.text()}`);
  return "deleted";
}

export async function testUserAtHome(name: string, admin: boolean, password?: string): Promise<HomeIdentity> {
  return (await answer<{ identity: HomeIdentity }>(await internal("POST", "/test-users", { name, admin, ...(password ? { password } : {}) }))).identity;
}
