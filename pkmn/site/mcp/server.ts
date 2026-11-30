import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import * as z from "zod";
import { loadTarget, type Reply, Site, type Target } from "./site.js";
import { render, select } from "./view.js";

const targetArg = process.argv[process.argv.indexOf("--target") + 1];
const target: Target = targetArg === "production" ? "production" : "local";
const config = loadTarget(target);
const site = new Site(config.url, config.password);

async function call(method: string, path: string, query?: Record<string, string>, body?: unknown): Promise<Reply> {
  try {
    return await site.call(method, path, query, body);
  } catch (error) {
    return { status: 0, ok: false, body: { error: error instanceof Error ? error.message : String(error) } };
  }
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

const server = new McpServer(
  { name: `pkmn-site-${target}`, version: "1.0.0" },
  {
    instructions: [
      `The pkmn site's API at ${config.url} (${target}), called as an admin, so every route answers as it would to that admin in the browser.${config.password ? "" : " The first call opens the site's admin page in the browser to sign in; once allowed, the session is kept between restarts."}`,
      "Think in the site's terms (series, players, snapshots, teams, the league), never its database: site_routes lists every route, site_get reads one, site_write changes data through the same routes the admin pages use, with their checks.",
      "Admin-only reads fill what the pages leave out: admin/users (every account), admin/snapshots (a series' or player's snapshots with upload details) and admin/snapshots/<id> (one snapshot whole: data, world, tmRolls), admin/league/<series number> (the league's full record: every game's bans and picks, who recorded or logged what and when).",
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
    description: "GET any API route as the admin, e.g. series/1, series/1/league, series/1/trainers/<player>/pc, admin/series, players, teams/<id>. Paths may start with /api/ or not.",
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

server.registerTool(
  "site_sign_out",
  {
    title: "Sign the MCP out of the site",
    description: "Ends the MCP's session on the site and forgets it, so the next call signs in again.",
    inputSchema: {},
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  },
  async () => ({ content: [{ type: "text" as const, text: await site.signOut() }] }),
);

await server.connect(new StdioServerTransport());
console.error(`pkmn-site MCP on ${config.url} (${target})${site.signedIn ? ", signed in" : ""}`);
