# The Site's MCP Server

An MCP server that lets an agent such as Claude Code use the [pkmn Site](site.md) as an admin does. It can read and change series, players, leagues and teams, and it can answer development questions about what data exists and what shape it has. It does all of this through the site's own API, never against the database directly. Its code is `pkmn/site/mcp/`; how to set it up and use it is in [How to Use the Site's MCP Server](../how-to/use-the-mcp.md).

## How It Talks to the Site

The server runs over stdio, started by Claude Code from the root `.mcp.json`, in two entries:

- `pkmn-site-local` reaches the local stack.
- `pkmn-site-production` reaches `pkmn.enbraile.vip`.

Each entry is the same `pkmn/site/mcp/server.ts`, started with `--target local` or `--target production`. Because the two have separate names, permission rules and write prompts always show which site a call goes to.

The server signs in as an admin with a username and password, exactly as `/admin` does (`POST /api/auth/sign-in/username`), keeps whatever cookies the site sets, and sends them on every call. Production's cookie names differ from local's (`AUTH_COOKIE_DOMAIN` gives them the `enbraile` prefix), so the server keeps every cookie rather than looking for one by name. A 401 makes it sign in again once and retry, so an expired or deleted session heals itself. Every call therefore passes the same checks a click on the admin pages does: the route's validation, `requireAdmin`, and the series' state rules.

Where the settings come from depends on the target:

- **local:** `pkmn/site/.env.local`. The site URL defaults to `BETTER_AUTH_URL`, and the credentials default to the seed's `admin` / `admin-password`.
- **production:** `pkmn/site/.env.mcp-production.local`, which is gitignored (`.env.*.local`) and holds `MCP_SITE_URL`, `MCP_ADMIN_USERNAME` and `MCP_ADMIN_PASSWORD`. Without that file, the server still starts and answers every tool with what is missing.

The production target only talks to `https://` URLs.

## Tools

| Tool | Kind | What it does |
|------|------|--------------|
| `site_routes` | read | Every API route, with its method and who may call it (`admin`, `signedIn`, `public`), read live from the running API |
| `site_get` | read | `GET` any route as the admin |
| `site_write` | write | `POST`, `PUT` or `DELETE` any route as the admin, with a JSON body |
| `site_tables` | read | Every table with its row count and column keys; for one table: SQL types, nullability, defaults, enum values, primary, foreign and unique keys |
| `site_rows` | read | One table's rows by column key, with equality filters, chosen columns, order and paging (at most 200 rows per call) |

The read tools are marked read-only and `site_write` is marked destructive, so a session can allow reads and still be asked before each write.

The API tools take any route rather than wrapping each one. Each route's body is the zod schema in `pkmn/site/shared/` that its handler in `pkmn/site/api/_lib/` parses, and the routes keep changing, so a route added or reshaped needs nothing here.

Replies such as a PC, a league or a snapshot run to tens of thousands of characters, so every tool that returns JSON takes three options:

- **`view`:** `"json"` returns the value. `"shape"` returns its structure instead: keys, types, array lengths as a range, keys present in only some items marked `?`, and objects with many keys (dex maps and the like) folded to one value shape.
- **`select`:** a dot path that picks part of the reply first. `*` spreads an array or an object's values, as in `pc.mons.*.species.name`.
- **`maxChars`:** cuts the text at 30 000 characters by default, and says so.

## The Data Endpoints

The routes `site_routes`, `site_tables` and `site_rows` read are admin-only and live under `/api/admin/data`, in `api/_lib/admin-data.ts`:

| Route | Returns |
|-------|---------|
| `GET /api/admin/data/routes` | Hono's route list, without middleware entries. A route counts as `admin` when `requireAdmin` guards it, either on that route or on a `use` over its prefix |
| `GET /api/admin/data/tables` | Every `pgTable` exported from `api/_lib/schema.ts`, described through drizzle's `getTableConfig`, with a live row count |
| `GET /api/admin/data/tables/:name` | Rows. `where.<key>=<value>` filters (`null` matches NULL, and values are parsed by the column's type), `columns=a,b`, `order=a,-b`, `limit` (default 20, at most 200), `offset`, and the matching total. JSON columns are left out and listed as `omitted` unless `columns` names them, and naming one caps `limit` at 2 |

Tables and columns are read from the schema module when the request is made, so a new table or column appears without touching this file. The JSON rule exists because a seeded snapshot's `data`, `world` and `tmRolls` come to 1.3 MB a row (measured 2026-11-30), so 20 rows would pass the 4.5 MB a Vercel Function may return.

Some data is never served:

- **`session`, `account` and `verification`:** these hold sign-in tokens, OAuth tokens and password hashes. Their columns are described, but their rows answer 403.
- **`user.email`:** Discord's address for each player. It is described as hidden and never returned.

## Decisions

- **The MCP goes through the API, never the database.** That way every write passes the same validation and rules as the admin pages, and production needs no database credentials on the machine. The owner asked for it _(settled 2026-11-30)_.
- **It reaches local and production, not preview.** Vercel's Deployment Protection puts every preview behind Vercel's own sign-in, which a script cannot pass with an admin's password. A preview can still be reached by pointing `MCP_SITE_URL` at it from a machine Vercel lets through _(settled 2026-11-30)_.
- **It exposes every admin move: players, games, series, the league's results and the overrides.** That holds because the write tool takes any route, so nothing is picked out or left out _(settled 2026-11-30)_.
- **It signs in as an admin with a password rather than through a new API key.** That reuses the sign-in `/admin` already has, and it needs no schema change, no migration and no new auth plugin. On production it signs in with the owner's own admin account, so its changes are recorded under the owner in the `…By` columns, as the owner's clicks would be _(owner, 2026-11-30)_.
- **Generic route tools instead of one tool per route.** The cup's routes were changing in parallel work, and a pass-through follows any route the moment it ships _(settled 2026-11-30)_.
- **A table browser instead of read-only SQL.** Raw SQL cannot keep sign-in secrets out of its answers, and equality filters, chosen columns and the `shape` view answer the questions asked about the data's shape. Read-only SQL is the next step if aggregate questions need it _(settled 2026-11-30)_.
- **Local and production are separate servers.** Separate servers make every permission prompt name the target. Production credentials live only in a gitignored file _(settled 2026-11-30)_.
- **Uploads stay in the browser.** A save or game zip goes to the file store in parts, each through a presigned URL that the upload routes hand out. The MCP can call those routes, but it has no tool that sends a file's bytes to those URLs _(settled 2026-11-30)_.
