import { BlockList, isIP } from "node:net";
import type { Context } from "hono";
import { createMiddleware } from "hono/factory";
import { knowsCookies, sessionCookies } from "./home.js";
import { says } from "./i18n.js";
import { readerOf } from "./reader.js";
import { fromShowdownServer } from "./showdown.js";
import { SYNC_ACTIONS_PATH, SYNC_MILESTONE_PATH, SYNC_PATH, SYNC_RELEASE_PATH, SYNC_SETTINGS_PATH, SYNC_SUBMIT_PATH } from "./sync.js";

type Rule = { rate: number; burst: number };

export const READER_RULE: Rule = { rate: 5, burst: 120 };
export const TOKEN_RULE: Rule = { rate: 5, burst: 120 };
export const ADDRESS_RULE: Rule = { rate: 1, burst: 30 };

const IDLE_MS = 60_000;
const MOST_KEYS = 50_000;

const t = says({
  en: { tooMany: (seconds: number) => `Too many requests; try again in ${seconds} s` },
  es: { tooMany: (seconds: number) => `Demasiadas peticiones; inténtalo de nuevo en ${seconds} s` },
});

type Bucket = { tokens: number; at: number };

const buckets = new Map<string, Bucket>();

function level(bucket: Bucket | undefined, rule: Rule, now: number): number {
  return bucket ? Math.min(rule.burst, bucket.tokens + ((now - bucket.at) / 1000) * rule.rate) : rule.burst;
}

function prune(now: number) {
  for (const [key, bucket] of buckets) {
    if (now - bucket.at < IDLE_MS && buckets.size <= MOST_KEYS) return;
    buckets.delete(key);
  }
}

function take(key: string, rule: Rule, now: number): { ok: boolean; left: number; retryAfter: number } {
  const held = buckets.get(key);
  buckets.delete(key);
  let tokens = level(held, rule, now);
  const ok = tokens >= 1;
  if (ok) tokens -= 1;
  buckets.set(key, { tokens, at: now });
  prune(now);
  return { ok, left: Math.floor(tokens), retryAfter: Math.max(1, Math.ceil((1 - tokens) / rule.rate)) };
}

function full(key: string, rule: Rule, now: number): boolean {
  return level(buckets.get(key), rule, now) >= 1;
}

const fromMcpTool = new WeakSet<Request>();

export function mcpToolRequest(request: Request): Request {
  fromMcpTool.add(request);
  return request;
}

const PRIVATE = new BlockList();
for (const [network, bits] of [
  ["10.0.0.0", 8],
  ["172.16.0.0", 12],
  ["192.168.0.0", 16],
  ["127.0.0.0", 8],
  ["100.64.0.0", 10],
  ["169.254.0.0", 16],
] as const)
  PRIVATE.addSubnet(network, bits, "ipv4");
for (const [network, bits] of [
  ["::1", 128],
  ["fc00::", 7],
  ["fe80::", 10],
] as const)
  PRIVATE.addSubnet(network, bits, "ipv6");

function plain(address: string): string {
  const trimmed = address.trim().toLowerCase();
  return trimmed.startsWith("::ffff:") && isIP(trimmed.slice(7)) === 4 ? trimmed.slice(7) : trimmed;
}

function isPublic(address: string): boolean {
  const family = isIP(address);
  return family !== 0 && !PRIVATE.check(address, family === 4 ? "ipv4" : "ipv6");
}

function socketAddress(c: Context): string | null {
  const env = c.env as { incoming?: { socket?: { remoteAddress?: string } } } | undefined;
  const address = env?.incoming?.socket?.remoteAddress;
  return address ? plain(address) : null;
}

export function clientAddress(c: Context): string | null {
  const chain = (c.req.header("x-forwarded-for") ?? "")
    .split(",")
    .map(plain)
    .filter((address) => isIP(address) !== 0);
  for (let at = chain.length - 1; at >= 0; at--) if (isPublic(chain[at]!)) return chain[at]!;
  return chain[0] ?? socketAddress(c);
}

function addressKey(address: string | null): string {
  if (!address) return "address:unknown";
  if (isIP(address) !== 6) return `address:${address}`;
  const [head = "", tail] = address.split("::");
  const front = head ? head.split(":") : [];
  const back = tail ? tail.split(":") : [];
  const groups = tail === undefined ? front : [...front, ...Array<string>(Math.max(0, 8 - front.length - back.length)).fill("0"), ...back];
  return `address:${groups
    .slice(0, 4)
    .map((group) => parseInt(group, 16).toString(16))
    .join(":")}::/64`;
}

function readsReader(path: string): boolean {
  if (path.startsWith("/api/auth/")) return false;
  if (path.startsWith("/api/oauth/")) return path === "/api/oauth/consent";
  if (path.startsWith("/api/showdown/players/") || path === "/api/showdown/battles") return false;
  if (SYNC_PATH.test(path) || SYNC_MILESTONE_PATH.test(path) || SYNC_SUBMIT_PATH.test(path) || SYNC_SETTINGS_PATH.test(path) || SYNC_ACTIONS_PATH.test(path) || SYNC_RELEASE_PATH.test(path)) return false;
  return true;
}

function refuse(c: Context, seconds: number) {
  c.header("Retry-After", String(seconds));
  c.header("cache-control", "no-store");
  return c.json({ error: t(c).tooMany(seconds) }, 429);
}

export const limitRequests = createMiddleware(async (c, next) => {
  if (c.req.path === "/api/health" || fromMcpTool.has(c.req.raw)) return next();
  if (await fromShowdownServer(c)) return next();
  const now = Date.now();
  const byAddress = addressKey(clientAddress(c));
  let key = byAddress;
  let rule = ADDRESS_RULE;
  if (readsReader(c.req.path)) {
    const bearer = /^bearer /i.test(c.req.header("authorization") ?? "");
    const cookies = sessionCookies(c.req.header("cookie"));
    if (!bearer && cookies && !knowsCookies(cookies) && !full(byAddress, ADDRESS_RULE, now)) {
      return refuse(c, take(byAddress, ADDRESS_RULE, now).retryAfter);
    }
    const reader = await readerOf(c.req.raw);
    if (reader) {
      key = bearer ? `token:${reader.id}` : `reader:${reader.id}`;
      rule = bearer ? TOKEN_RULE : READER_RULE;
    }
  }
  const taken = take(key, rule, Date.now());
  if (!taken.ok) return refuse(c, taken.retryAfter);
  await next();
  try {
    c.res.headers.set("RateLimit-Remaining", String(taken.left));
  } catch {
    return;
  }
});
