import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import * as z from "zod";
import { loadTarget, type Reply, Site, type Target } from "./site.js";
import { render, select } from "./view.js";

const targetArg = process.argv[process.argv.indexOf("--target") + 1];
const target: Target = targetArg === "production" ? "production" : "local";
const setup = (() => {
  try {
    const config = loadTarget(target);
    return { config, site: new Site(config.url, config.username, config.password) };
  } catch (error) {
    return { config: undefined, problem: error instanceof Error ? error.message : String(error) };
  }
})();

async function call(method: string, path: string, query?: Record<string, string>, body?: unknown): Promise<Reply> {
  if (!setup.config) return { status: 0, ok: false, body: { error: setup.problem } };
  try {
    return await setup.site.call(method, path, query, body);
  } catch (error) {
    return { status: 0, ok: false, body: { error: error instanceof Error ? error.message : String(error) } };
  }
}

const view = z.enum(["json", "shape"]).default("json").describe('"json" returns the value; "shape" returns its structure: keys, types, array lengths, merged across items');
const selectPath = z.string().optional().describe('Dot path into the JSON reply before rendering: "standings.0", "boxes.*.name", "rows.*.data.trainer"; "*" spreads an array or an object\'s values');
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
      setup.config
        ? `The pkmn site's API at ${setup.config.url} (${target}), called as the admin ${setup.config.username}, so every route answers as it would to that admin in the browser.`
        : `The pkmn site's ${target} API is not set up: ${setup.problem}`,
      "Start with site_routes to find a route, then site_get to read it; site_write changes data through the same routes the admin pages use, with their checks.",
      "For what the data looks like, site_tables lists every table with its columns, keys and row counts, and site_rows reads a table's rows; session, account and verification rows are never served.",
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
    const reply = await call("GET", "admin/data/routes");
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
  "site_tables",
  {
    title: "Describe the site's database",
    description: "Every table with its row count and column keys; name a table for its full columns (SQL type, nullability, defaults, enum values), primary key, foreign keys and unique constraints.",
    inputSchema: { table: z.string().optional() },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  async ({ table }) => {
    const reply = await call("GET", "admin/data/tables");
    if (!reply.ok || !Array.isArray(reply.body)) return answer(reply, { view: "json", maxChars: 30000 });
    const tables = reply.body as { name: string; rows: number; sealed: boolean; columns: { key: string }[] }[];
    if (table) {
      const found = tables.find((entry) => entry.name === table);
      if (!found) return { content: [{ type: "text" as const, text: `No table ${table}; tables: ${tables.map((entry) => entry.name).join(", ")}` }], isError: true };
      return { content: [{ type: "text" as const, text: JSON.stringify(found, null, 1) }] };
    }
    const lines = tables.map((entry) => `${entry.name} (${entry.rows} rows${entry.sealed ? ", rows not served" : ""}): ${entry.columns.map((column) => column.key).join(", ")}`);
    return { content: [{ type: "text" as const, text: lines.join("\n") }] };
  },
);

server.registerTool(
  "site_rows",
  {
    title: "Read a table's rows",
    description: "Rows of one table by its column keys (as site_tables names them): equality filters, chosen columns, order, paging. JSON columns (snapshot.data runs to about 1.3 MB a row) are left out and listed as omitted unless named in columns, and naming one caps the page at 2 rows; read them with view \"shape\" and select.",
    inputSchema: {
      table: z.string(),
      where: z.record(z.string(), z.union([z.string(), z.number(), z.boolean(), z.null()])).optional().describe("Column key → value; null matches NULL"),
      columns: z.array(z.string()).optional().describe("Column keys to return; all when left out"),
      order: z.array(z.string()).optional().describe('Column keys, "-key" for descending'),
      limit: z.number().int().min(1).max(200).default(20),
      offset: z.number().int().min(0).default(0),
      select: selectPath,
      view,
      maxChars,
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  async ({ table, where, columns, order, limit, offset, select, view, maxChars }) => {
    const params: Record<string, string> = { limit: String(limit), offset: String(offset) };
    for (const [key, value] of Object.entries(where ?? {})) params[`where.${key}`] = value === null ? "null" : String(value);
    if (columns?.length) params.columns = columns.join(",");
    if (order?.length) params.order = order.join(",");
    return answer(await call("GET", `admin/data/tables/${encodeURIComponent(table)}`, params), { select, view, maxChars });
  },
);

await server.connect(new StdioServerTransport());
console.error(setup.config ? `pkmn-site MCP on ${setup.config.url} (${target}) as ${setup.config.username}` : `pkmn-site MCP (${target}) not set up: ${setup.problem}`);
