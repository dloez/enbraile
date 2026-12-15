import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import type { Context } from "hono";
import * as z from "zod";
import { mcpToolRequest } from "./limits.js";
import { render, select } from "./mcp-view.js";
import { resourceMetadataUrl, siteOrigin } from "./oauth.js";
import { readerOf } from "./reader.js";

type Reply = { status: number; ok: boolean; body: unknown; location?: string };
type Fetch = (request: Request) => Response | Promise<Response>;

function apiPath(path: string): string {
  const trimmed = path.trim().replace(/^\/+/, "");
  return trimmed.startsWith("api/") ? `/${trimmed}` : `/api/${trimmed}`;
}

async function callApi(fetch: Fetch, origin: string, authorization: string, method: string, path: string, query?: Record<string, string>, body?: unknown): Promise<Reply> {
  const search = query && Object.keys(query).length > 0 ? `?${new URLSearchParams(query)}` : "";
  const headers: Record<string, string> = { authorization, accept: "application/json", "accept-language": "en" };
  if (body !== undefined) headers["content-type"] = "application/json";
  const response = await fetch(mcpToolRequest(new Request(`${origin}${apiPath(path)}${search}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body), redirect: "manual" })));
  const location = response.headers.get("location") ?? undefined;
  const type = response.headers.get("content-type") ?? "";
  let parsed: unknown;
  if (type.includes("json")) parsed = await response.json().catch(() => null);
  else if (type.startsWith("text/") || type === "") parsed = await response.text();
  else parsed = `<${type}, ${response.headers.get("content-length") ?? "?"} bytes>`;
  return { status: response.status, ok: response.ok, body: parsed, ...(location ? { location } : {}) };
}

const view = z.enum(["json", "shape"]).default("json").describe('"json" returns the value; "shape" returns its structure: keys, types, array lengths, merged across items');
const selectPath = z.string().optional().describe('Dot path into the JSON reply before rendering: "standings.0", "pc.mons.*.species.name", "data.trainer"; "*" spreads an array or an object\'s values');
const maxChars = z.number().int().min(1000).max(100000).default(30000).describe("Characters returned before truncating");
const query = z.record(z.string(), z.string()).optional().describe("Query string parameters");

function answer(reply: Reply, options: { select?: string; view: "json" | "shape"; maxChars: number }) {
  const head = `${reply.status}${reply.location ? ` → ${reply.location}` : ""}`;
  const body = reply.ok ? select(reply.body, options.select) : reply.body;
  return {
    content: [{ type: "text" as const, text: `${head}\n${render(body, reply.ok ? options.view : "json", options.maxChars)}` }],
    ...(reply.ok ? {} : { isError: true }),
  };
}

function serverFor(call: (method: string, path: string, query?: Record<string, string>, body?: unknown) => Promise<Reply>, origin: string, admin: string) {
  const server = new McpServer(
    { name: "pkmn-site", version: "1.0.0" },
    {
      instructions: [
        `The pkmn site at ${origin}, called as the admin ${admin}, so every route answers as it would to that admin in the browser, and every change is recorded under them.`,
        "Think in the site's terms (series, players, snapshots, teams, the league), never its database: site_routes lists every route, site_get reads one, site_write changes data through the same routes the admin pages use, with their checks.",
        "Admin-only reads fill what the pages leave out: admin/users (every account), admin/snapshots (a series' or player's snapshots with upload details), admin/snapshots/<id> (one snapshot whole: data, world, tmRolls) and admin/league/<series number> (the league's full record: every game's bans and picks, who recorded or logged what and when, and each match's battles stored from the private Showdown with their outcome). admin/battles/<battle id>/log gives a stored battle's log as text.",
        "The private Showdown's live server answers under showdown/admin/: users (who is online), rooms (every room and running battle), battles/<room> (one battle with its log so far), and site_write POST battles/<room>/end, battles/<room>/start (start a league game's battle again) and battles/<room>/resend (send a finished league battle's result to the site again) and formats/reload (load every series' Showdown formats from the site again). Moderation runs as your own Showdown command, so the server names you: site_write POST users/<user>/kick ({room?, reason?}, Showdown's /kick, which warns), users/<user>/lock ({reason?, week?}), users/<user>/unlock, rooms/<room>/settings ({setting, value}: modchat, slowchat or a filter) and rooms/<room>/announce ({message}).",
        'Big replies (a PC, a league, a snapshot) read best with view "shape" first, then select narrowing to the part needed.',
        "Route bodies are the zod schemas in pkmn/site/shared/ and the handlers in pkmn/site/api/_lib/.",
      ].join("\n"),
    },
  );

  server.registerTool(
    "site_routes",
    {
      title: "List the site's API routes",
      description: "Every API route with its method and who may call it (admin, signedIn, public), read live from the running API.",
      inputSchema: { filter: z.string().optional().describe("Keep routes whose path contains this text") },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ filter }) => {
      const reply = await call("GET", "admin/routes");
      if (!reply.ok || !Array.isArray(reply.body)) return answer(reply, { view: "json", maxChars: 30000 });
      const routes = (reply.body as { method: string; path: string; access: string }[]).filter((route) => !filter || route.path.includes(filter));
      return { content: [{ type: "text" as const, text: routes.map((route) => `${route.method.padEnd(6)} ${route.path}  [${route.access}]`).join("\n") }] };
    },
  );

  server.registerTool(
    "site_get",
    {
      title: "Read from the site's API",
      description: "GET any API route as the admin, e.g. series/1, series/1/league, series/1/trainers/<player>/pc, admin/users, admin/league/1, teams/<id>. Paths may start with /api/ or not.",
      inputSchema: { path: z.string(), query, select: selectPath, view, maxChars },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ path, query, select, view, maxChars }) => answer(await call("GET", path, query), { select, view, maxChars }),
  );

  server.registerTool(
    "site_write",
    {
      title: "Change data through the site's API",
      description: "POST, PUT or DELETE an API route as the admin, with a JSON body. It runs the route's own checks and writes what the admin pages would.",
      inputSchema: {
        method: z.enum(["POST", "PUT", "DELETE"]),
        path: z.string(),
        body: z
          .union([z.record(z.string(), z.unknown()), z.array(z.unknown())])
          .optional()
          .describe("JSON body, as an object or array, the shape the route's zod schema in pkmn/site/shared/ parses"),
        query,
        select: selectPath,
        view,
        maxChars,
      },
      annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: false, openWorldHint: false },
    },
    async ({ method, path, body, query, select, view, maxChars }) => answer(await call(method, path, query, body), { select, view, maxChars }),
  );

  return server;
}

function unauthorized(c: Context, error?: string) {
  const parts = [`resource_metadata="${resourceMetadataUrl(c)}"`, ...(error ? [`error="${error}"`] : [])];
  c.header("WWW-Authenticate", `Bearer ${parts.join(", ")}`);
  return c.json({ error: error ?? "unauthorized" }, 401);
}

export function mcpEndpoint(fetch: Fetch) {
  return async (c: Context) => {
    const authorization = c.req.header("authorization");
    if (!authorization?.toLowerCase().startsWith("bearer ")) return unauthorized(c);
    const reader = await readerOf(c.req.raw);
    if (!reader?.admin) return unauthorized(c, "invalid_token");
    if (c.req.method !== "POST") return c.json({ error: "Method not allowed" }, 405);
    const origin = siteOrigin(c);
    const server = serverFor((method, path, query, body) => callApi(fetch, origin, authorization, method, path, query, body), origin, reader.name);
    const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
    await server.connect(transport);
    return transport.handleRequest(c.req.raw);
  };
}
