# How to Use the Site's MCP Server

Let Claude Code read and change the pkmn site as an admin, on production or the local stack, and ask it what the data looks like. How it works and why is in [The Site's MCP Server](../explanation/mcp.md).

## Prerequisites

- Claude Code started from the repository root, so it loads the root `.mcp.json` with its `pkmn-site` and `pkmn-site-local` servers.
- Your admin account on the site you connect to: yours on `pkmn.enbraile.vip`, or the seed's `admin` / `admin-password` locally.
- **For local:** the local stack migrated, seeded and served by `npm run dev` ([How to Run and Deploy the Site](run-and-deploy-the-site.md), steps 2 to 4).

## Steps

### 1. Authenticate

1. Run `/mcp` in Claude Code. `pkmn-site` shows that it needs authentication.
2. Pick it and choose **Authenticate**. Your browser opens the site's `/admin/mcp` page.
3. Sign in with your admin account if the page asks, and press **Allow**.
4. The browser returns to Claude Code, and the server shows as connected with its three tools.

Claude Code keeps the token. It stays valid while it is used, and when it ends, `/mcp` asks you to authenticate again. `pkmn-site-local` works the same way against the local stack; a reseed asks again.

### 2. Ask

Claude picks the tools itself. These are the usual ways through them:

- **Find a route:** `site_routes` with a `filter`, such as `league`.
- **Read what a page shows:** `site_get` with the route, for example:
  - `series/1/league`
  - `series/1/trainers/<player id>/pc`
  - `admin/series`
  - `teams/<id>`
- **Read what no page shows:**
  - `admin/users`
  - `admin/snapshots` with `series` or `player`
  - `admin/snapshots/<id>` for one snapshot whole
  - `admin/league/<series number>` for every ban, pick and result, who did what, and each match's stored Showdown battles
  - `admin/battles/<battle id>/log` for a stored battle's log as text
- **Learn a reply's shape:** `site_get` with `view: "shape"`, then `select` to narrow it, as in `data.trainer` or `pc.mons.*.species.name`.
- **Change something:** `site_write` with the same route and body the admin page sends, for example `PUT series/1/trainers/<player id>/hatched` with `{"count": 2}`. Then read it back.

## Verification

- `/mcp` lists `pkmn-site` as connected after step 1.
- Asking "list the site's users" answers with every account, yours with the role `admin`.
