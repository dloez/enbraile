# How to Use the Site's MCP Server

Let Claude Code read and change the pkmn site as an admin, locally or on production, and ask it what the data looks like. How it works and why is in [The Site's MCP Server](../explanation/mcp.md).

## Prerequisites

- `npm install` run in `pkmn/site/`; the server runs on the site's own `tsx` and `@modelcontextprotocol/sdk`.
- Claude Code started from the repository root, so it loads the root `.mcp.json`, and the `pkmn-site-local` and `pkmn-site-production` servers approved when it asks.
- **For production:** your admin account on `pkmn.enbraile.vip`.
- **For local:** the local stack migrated, seeded and served by `npm run dev` ([How to Run and Deploy the Site](run-and-deploy-the-site.md), steps 2 to 4).

## Steps

### 1. Sign in to production

Ask Claude for anything on production, such as "list the players on production". The first call opens `pkmn.enbraile.vip/admin/mcp` in your browser:

1. Sign in with your admin account if the page asks.
2. Press **Allow**.
3. The tab says "Claude Code is signed in", and the call carries on.

If the browser does not open, the call's error holds the link; open it yourself within ten minutes and call again.

The session is kept in `~/.config/enbraile/pkmn-site-mcp/`, so later sessions skip this step until it expires. To end it, ask Claude to sign the MCP out (`site_sign_out`).

### 2. Use the local stack

Nothing to set up for a default stack. It signs in as the seed's `admin` against `BETTER_AUTH_URL`. To change that, set `MCP_SITE_URL`, `MCP_ADMIN_USERNAME` and `MCP_ADMIN_PASSWORD` in `pkmn/site/.env.local`.

### 3. Ask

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
  - `admin/league/<series number>` for every ban, pick and result, and who did what
- **Learn a reply's shape:** `site_get` with `view: "shape"`, then `select` to narrow it, as in `data.trainer` or `pc.mons.*.species.name`.
- **Change something:** `site_write` with the same route and body the admin page sends, for example `PUT series/1/trainers/<player id>/hatched` with `{"count": 2}`. Then read it back.

## Verification

- **Production:** "list the users on production" answers with every account, yours as `admin`.
- **Local:** `site_get` on `admin/snapshots` with `series` 1 lists Red's seeded snapshots.
