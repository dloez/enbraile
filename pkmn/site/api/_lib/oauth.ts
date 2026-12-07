import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import type { Context } from "hono";
import { Hono } from "hono";
import { eq, lt } from "drizzle-orm";
import * as z from "zod";
import { db, write } from "./db.js";
import { requireEnv } from "./env.js";
import { identityById } from "./home.js";
import { readerOf, tokenExpiry, tokenHash } from "./reader.js";
import { oauthCode, oauthToken } from "./schema.js";

const CODE_TTL_MS = 2 * 60 * 1000;
const LOOPBACK_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

export function siteOrigin(c: Context): string {
  return (process.env.SITE_URL || new URL(c.req.url).origin).replace(/\/+$/, "");
}

export function mcpResource(c: Context): string {
  return `${siteOrigin(c)}/api/mcp`;
}

export function resourceMetadataUrl(c: Context): string {
  return `${siteOrigin(c)}/.well-known/oauth-protected-resource/api/mcp`;
}

function loopback(uri: string): URL | null {
  try {
    const url = new URL(uri);
    return url.protocol === "http:" && LOOPBACK_HOSTS.has(url.hostname) && !url.username && !url.password && !url.hash ? url : null;
  } catch {
    return null;
  }
}

function sameRedirect(registered: string, asked: string): boolean {
  if (registered === asked) return true;
  const a = loopback(registered);
  const b = loopback(asked);
  return a !== null && b !== null && a.hostname === b.hostname && a.pathname === b.pathname && a.search === b.search;
}

const clientShape = z.object({ n: z.string().max(200), r: z.array(z.string()).min(1).max(10) });
type Client = { id: string; name: string; redirects: string[] };

function sign(payload: string): string {
  return createHmac("sha256", requireEnv("OAUTH_CLIENT_SECRET")).update(`oauth-client:${payload}`).digest("base64url");
}

function clientOf(id: string | undefined): Client | null {
  if (!id) return null;
  const [payload, mac] = id.split(".");
  if (!payload || !mac) return null;
  const expected = Buffer.from(sign(payload));
  const given = Buffer.from(mac);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  const parsed = clientShape.safeParse(JSON.parse(Buffer.from(payload, "base64url").toString("utf8")));
  if (!parsed.success || !parsed.data.r.every((uri) => loopback(uri))) return null;
  return { id, name: parsed.data.n, redirects: parsed.data.r };
}

const pkce = z.string().regex(/^[A-Za-z0-9_-]{43,128}$/);
const verifier = z.string().regex(/^[A-Za-z0-9._~-]{43,128}$/);

const authorizeShape = z.object({
  response_type: z.literal("code"),
  client_id: z.string().min(1),
  redirect_uri: z.string().min(1),
  code_challenge: pkce,
  code_challenge_method: z.literal("S256"),
  state: z.string().max(1000).optional(),
});

export type ConsentRequest = { client: string; name: string; redirect: string; challenge: string; state?: string };

function checkRequest(input: unknown): { request: ConsentRequest } | { error: string } {
  const parsed = authorizeShape.safeParse(input);
  if (!parsed.success) return { error: "invalid_request" };
  const client = clientOf(parsed.data.client_id);
  if (!client) return { error: "invalid_client" };
  if (!loopback(parsed.data.redirect_uri) || !client.redirects.some((uri) => sameRedirect(uri, parsed.data.redirect_uri))) return { error: "invalid_redirect_uri" };
  return { request: { client: client.id, name: client.name, redirect: parsed.data.redirect_uri, challenge: parsed.data.code_challenge, ...(parsed.data.state ? { state: parsed.data.state } : {}) } };
}

function encodeRequest(request: ConsentRequest): string {
  return Buffer.from(JSON.stringify(request)).toString("base64url");
}

function decodeRequest(raw: unknown): ConsentRequest | null {
  if (typeof raw !== "string" || raw.length > 4000) return null;
  try {
    const value = JSON.parse(Buffer.from(raw, "base64url").toString("utf8")) as ConsentRequest;
    const checked = checkRequest({ response_type: "code", client_id: value.client, redirect_uri: value.redirect, code_challenge: value.challenge, code_challenge_method: "S256", state: value.state });
    return "request" in checked ? checked.request : null;
  } catch {
    return null;
  }
}

function withParams(uri: string, params: Record<string, string | undefined>): string {
  const url = new URL(uri);
  for (const [key, value] of Object.entries(params)) if (value !== undefined) url.searchParams.set(key, value);
  return url.toString();
}

export function protectedResource(c: Context) {
  return c.json({ resource: mcpResource(c), authorization_servers: [siteOrigin(c)], bearer_methods_supported: ["header"], resource_name: "pkmn site" });
}

export function authorizationServer(c: Context) {
  const origin = siteOrigin(c);
  return c.json({
    issuer: origin,
    authorization_endpoint: `${origin}/api/oauth/authorize`,
    token_endpoint: `${origin}/api/oauth/token`,
    registration_endpoint: `${origin}/api/oauth/register`,
    response_types_supported: ["code"],
    grant_types_supported: ["authorization_code"],
    code_challenge_methods_supported: ["S256"],
    token_endpoint_auth_methods_supported: ["none"],
  });
}

export const oauth = new Hono();

oauth.post("/register", async (c) => {
  const body = z
    .object({ redirect_uris: z.array(z.string()).min(1).max(10), client_name: z.string().max(200).optional() })
    .safeParse(await c.req.json().catch(() => undefined));
  if (!body.success) return c.json({ error: "invalid_client_metadata" }, 400);
  if (!body.data.redirect_uris.every((uri) => loopback(uri))) return c.json({ error: "invalid_redirect_uri", error_description: "Only http://localhost or http://127.0.0.1 redirects are accepted" }, 400);
  const payload = Buffer.from(JSON.stringify({ n: body.data.client_name ?? "MCP client", r: body.data.redirect_uris })).toString("base64url");
  return c.json(
    {
      client_id: `${payload}.${sign(payload)}`,
      client_id_issued_at: Math.floor(Date.now() / 1000),
      client_name: body.data.client_name ?? "MCP client",
      redirect_uris: body.data.redirect_uris,
      grant_types: ["authorization_code"],
      response_types: ["code"],
      token_endpoint_auth_method: "none",
    },
    201,
  );
});

oauth.get("/authorize", (c) => {
  const checked = checkRequest(c.req.query());
  if ("error" in checked) return c.json({ error: checked.error }, 400);
  return c.redirect(`${siteOrigin(c)}/admin/mcp?${new URLSearchParams({ request: encodeRequest(checked.request) })}`, 302);
});

oauth.post("/consent", async (c) => {
  if (c.req.header("origin") !== siteOrigin(c)) return c.json({ error: "Wrong origin" }, 403);
  const reader = await readerOf(c.req.raw);
  if (!reader?.admin) return c.json({ error: "Admins only" }, 403);
  const body = z.object({ request: z.string(), allow: z.boolean() }).safeParse(await c.req.json().catch(() => undefined));
  const request = body.success ? decodeRequest(body.data.request) : null;
  if (!body.success || !request) return c.json({ error: "This sign-in request is broken; start it again from Claude Code" }, 400);
  if (!body.data.allow) return c.json({ redirect: withParams(request.redirect, { error: "access_denied", state: request.state }) });
  const code = randomBytes(32).toString("base64url");
  db.insert(oauthCode)
    .values({ codeHash: tokenHash(code), userId: reader.id, client: request.client, redirect: request.redirect, challenge: request.challenge, expiresAt: new Date(Date.now() + CODE_TTL_MS) })
    .run();
  return c.json({ redirect: withParams(request.redirect, { code, state: request.state }) });
});

oauth.post("/token", async (c) => {
  const form = c.req.header("content-type")?.includes("json") ? await c.req.json().catch(() => ({})) : await c.req.parseBody().catch(() => ({}));
  const body = z
    .object({ grant_type: z.literal("authorization_code"), code: z.string().min(1).max(200), redirect_uri: z.string(), client_id: z.string(), code_verifier: verifier })
    .safeParse(form);
  c.header("Cache-Control", "no-store");
  if (!body.success) return c.json({ error: "invalid_request", error_description: body.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`).join("; ") }, 400);
  const hash = tokenHash(body.data.code);
  const grant = write((tx) => {
    const row = tx.select().from(oauthCode).where(eq(oauthCode.codeHash, hash)).get();
    tx.delete(oauthCode).where(eq(oauthCode.codeHash, hash)).run();
    return row;
  });
  if (!grant || grant.expiresAt.getTime() <= Date.now()) return c.json({ error: "invalid_grant", error_description: "The code is used, expired or unknown" }, 400);
  if (grant.client !== body.data.client_id || grant.redirect !== body.data.redirect_uri) return c.json({ error: "invalid_grant" }, 400);
  if (createHash("sha256").update(body.data.code_verifier).digest("base64url") !== grant.challenge) return c.json({ error: "invalid_grant", error_description: "The code verifier does not match" }, 400);
  const identity = await identityById(grant.userId);
  if (!identity?.admin) return c.json({ error: "invalid_grant" }, 400);
  const token = randomBytes(32).toString("base64url");
  write((tx) => {
    tx.delete(oauthCode).where(lt(oauthCode.expiresAt, new Date())).run();
    tx.delete(oauthToken).where(lt(oauthToken.expiresAt, new Date())).run();
    tx.insert(oauthToken).values({ tokenHash: tokenHash(token), userId: identity.id, expiresAt: tokenExpiry() }).run();
  });
  return c.json({ access_token: token, token_type: "Bearer", scope: "admin" });
});
