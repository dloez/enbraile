# How to Use the Site's MCP Server

Let Claude Code read and change the pkmn site as an admin, locally or on production, and ask it what the data looks like. How the server works and why is in [The Site's MCP Server](../explanation/mcp.md).

## Prerequisites

- `npm install` run in `pkmn/site/`. The server runs on the site's own `tsx` and `@modelcontextprotocol/sdk`.
- Claude Code started from the repository root, so it loads the root `.mcp.json`, and the `pkmn-site-local` and `pkmn-site-production` servers approved when it asks.
- **For local:** the local stack migrated, seeded and served by `npm run dev` ([How to Run and Deploy the Site](run-and-deploy-the-site.md), steps 2 to 4).
- **For production:** your admin account's username and password, and a deploy that includes `/api/admin/data`.

## Steps

### 1. Point the local server at your stack

Nothing to do for a default stack. The server reads `pkmn/site/.env.local`, calls `BETTER_AUTH_URL` (the Vite URL, which passes `/api` on to the API), and signs in as the seed's `admin` / `admin-password`.

To change any of that, set these in `.env.local`:

- `MCP_SITE_URL`
- `MCP_ADMIN_USERNAME`
- `MCP_ADMIN_PASSWORD`

### 2. Give the production server your admin credentials

The production server signs in with your own admin account, the one you use at `pkmn.enbraile.vip/admin`, so what it changes is recorded under your name. Write `pkmn/site/.env.mcp-production.local` with an editor, never through a command line that keeps a history. The `.env.*.local` rule in the root `.gitignore` keeps it out of git; check with `git check-ignore pkmn/site/.env.mcp-production.local`.

```sh
MCP_SITE_URL=https://pkmn.enbraile.vip
MCP_ADMIN_USERNAME=<your admin username>
MCP_ADMIN_PASSWORD=<your admin password>
```

Restart the server with `/mcp` in Claude Code, or restart the session, so it reads the file. Changing your password means changing it here too.

### 3. Ask

Claude picks the tools itself. These are the usual routes through them:

- **Find a route:** `site_routes` with a `filter`, such as `league`.
- **Read a page's data:** `site_get` with the route, for example:
  - `series/1/league`
  - `series/1/trainers/<player id>/pc`
  - `admin/series`
  - `players`
  - `teams/<id>`

  Player ids are in `series/<n>` or in `site_rows` on `user`.
- **Change something:** `site_write` with the same route and body the admin page sends, for example `PUT series/1/trainers/<player id>/hatched` with `{"count": 2}`. Then read it back.
- **Learn a reply's shape:** `site_get` with `view: "shape"`, then `select` to narrow it, as in `pc.mons.*.species.name`.
- **Learn the database:** `site_tables` lists every table. `site_tables` with `table` describes one. `site_rows` reads one, with `where`, `columns`, `order`, `limit` and `offset`; ask for a big JSON column, such as `snapshot.data`, with `view: "shape"`.

## Verification

- **Local:** ask for `site_rows` on `series` with the columns `number` and `state`. On a seeded stack, it answers Series 1 `running` and Series 2 `finished`.
- **Production:** `site_routes` lists the routes. If the credentials file is missing, every tool answers with what it lacks.
