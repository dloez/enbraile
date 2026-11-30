# The Site's MCP Server

An MCP server that lets Claude Code use the [pkmn Site](site.md) as an admin does. It reads and changes series, players, snapshots, teams and the league, and it answers development questions about what data exists and what shape it has. It does all of this through the site's own API and in the site's own terms; the database behind it never shows. Its code is `pkmn/site/mcp/`; how to set it up and use it is in [How to Use the Site's MCP Server](../how-to/use-the-mcp.md).

## How It Runs

The server runs on your machine over stdio. Claude Code starts it from the root `.mcp.json`, in two entries:

- `pkmn-site-local` reaches the local stack.
- `pkmn-site-production` reaches `https://pkmn.enbraile.vip`.

Both are the same `pkmn/site/mcp/server.ts`, started with `--target local` or `--target production`. The two have separate names, so permission rules and write prompts always show which site a call goes to.

## Signing In

**Production signs in through the browser.** The first call that needs the site works like this:

1. The MCP starts a listener on `127.0.0.1` on a free port.
2. It opens `https://pkmn.enbraile.vip/admin/mcp`, passing that port, a PKCE challenge and a nonce. On WSL it opens the page through `explorer.exe`; it also logs the link, and `MCP_OPEN_BROWSER=0` stops it opening a browser at all.
3. The page sits behind the usual admin sign-in. It asks whether Claude Code on this computer may act as you; the page is `src/pages/admin-mcp.tsx`.
4. **Allow** asks the site for a single-use code (`POST /api/auth/mcp/grant`, admins only). The site keeps the code for two minutes in Better Auth's `verification` store, bound to you and the challenge. The page then sends the browser to `http://127.0.0.1:<port>/callback` with the code and the nonce.
5. The MCP checks the nonce and trades the code and its PKCE verifier for a session (`POST /api/auth/mcp/token`). The code is consumed whether the trade succeeds or not. The new session belongs to your user and is labelled `pkmn-site MCP`.

Both endpoints come from a Better Auth plugin, `api/_lib/mcp-sign-in.ts`, registered beside `dev-sign-in`. No password ever reaches the MCP, and the MCP stores no credential of its own.

The MCP keeps the session's cookies in `~/.config/enbraile/pkmn-site-mcp/<host>.json` (mode 600, outside the repository), so restarts stay signed in until the session expires. A 401 makes it sign in again. `site_sign_out` ends the session and deletes the file.

**Local signs in with a password.** It uses the seed's `admin` / `admin-password` against `BETTER_AUTH_URL` from `pkmn/site/.env.local`; `MCP_SITE_URL`, `MCP_ADMIN_USERNAME` and `MCP_ADMIN_PASSWORD` there override them. That way an agent checking the local stack needs no browser.

Every call passes the same checks a click on the admin pages does: the route's validation, `requireAdmin`, and the series' state rules.

## Tools

| Tool | Kind | What it does |
|------|------|--------------|
| `site_routes` | read | Every API route with its method and who may call it (`admin`, `signedIn`, `public`), read live from the running API |
| `site_get` | read | `GET` any route as the admin |
| `site_write` | write | `POST`, `PUT` or `DELETE` any route as the admin, with a JSON body |
| `site_sign_out` | — | Ends the MCP's session and forgets it |

The read tools are marked read-only and `site_write` is marked destructive, so a session can allow reads and still be asked before each write.

The tools take any route rather than wrapping each one. Each route's body is the zod schema in `pkmn/site/shared/` that its handler in `pkmn/site/api/_lib/` parses. The routes keep changing, and a route that is added or reshaped needs nothing here.

Replies such as a PC, a league or a whole snapshot run to megabytes, so `site_get` and `site_write` take three options:

- **`view`:** `"json"` returns the value. `"shape"` returns its structure: keys, types, array lengths as a range, keys present in only some items marked `?`, objects with many keys (dex maps and the like) folded to one value shape, and a value that may be null marked `"<or>": "null"`.
- **`select`:** a dot path that narrows the reply first. `*` spreads an array or an object's values, as in `pc.mons.*.species.name`.
- **`maxChars`:** caps the text, 30 000 characters by default and at most 100 000.

## Reads for Admins

The pages read what a page shows. An audit on 2026-11-30 found site data that no route returned. Three admin-only reads in `api/_lib/admin-reads.ts` now return it, in the site's terms, with every person as `{ id, name }`:

| Route | Returns |
|-------|---------|
| `GET /api/admin/users` | Every account: admins, players, people waiting, and people who signed in but never asked to join. Each comes with its role, username, when it asked, and each series it plays with whether it still owes a save |
| `GET /api/admin/snapshots?series=<n>&player=<id>` | Snapshots, filters optional and drafts included. Each gives its series, player, milestone, when it was taken and who uploaded it, the file's name, size and save slot, whether a rolled zip exists, and the Pokémon and fainted counts with any hand override or move, who made it and when |
| `GET /api/admin/snapshots/:id` | The same details plus the whole snapshot: `data` (trainer, bag, Pokémon, records, pokedex, encounters, notices), `world` (the randomizer's tables, switches and variables), `missing` and `tmRolls`. That is about 1.2 MB for a full save, under the 4.5 MB a Vercel Function may return |
| `GET /api/admin/league/:number` | The league's full record. It lists every enrolled player with whether they owe a save and their hatched eggs, and whether that count was imported or who set it. It also lists every round and cup match with its teams, and every game with its result, who recorded it and when, and both sides' bans and picks with their times, nothing held back. Last come the cup's opening and start, and every try with who logged and edited it |

`GET /api/admin/routes` (`api/_lib/admin-routes.ts`) is the catalog behind `site_routes`. It is Hono's route list without middleware entries. A route counts as `admin` when `requireAdmin` guards it, on that route or on a `use` over its prefix.

## Decisions

- **The MCP goes through the API, never the database.** Every write passes the same validation and rules as the admin pages, and production needs no database credentials on the machine. The owner asked for it _(owner, 2026-11-30)_.
- **The agent thinks in the site's terms, not its tables.** The first version had table and row tools over the schema. The owner rejected them as the database in disguise. They were replaced by admin reads shaped like the rest of the API, which close the gaps the audit found _(owner, 2026-11-30)_.
- **Production signs in through the site's own admin page, not a password on disk.** The owner chose a local MCP with a browser sign-in over a hosted MCP with Claude's OAuth. The hosted one would have needed an OAuth provider package, new tables and a hosted MCP _(owner, 2026-11-30)_.
- **The sign-in comes back over loopback with PKCE, not a device code.** A device code can be started by anyone and sent to an admin to approve. A loopback code only ever reaches the approver's own machine, and only the process holding the verifier can trade it. It reuses Better Auth's `verification` store, so no migration was needed _(settled 2026-11-30)_.
- **It acts as the admin who approved it.** What it changes is recorded under that admin in the `…By` columns, as their clicks would be _(owner, 2026-11-30)_.
- **Generic route tools instead of one tool per route.** The cup's routes were changing in parallel work, and a pass-through follows any route the moment it ships _(settled 2026-11-30)_.
- **It reaches local and production, not preview.** Vercel's Deployment Protection puts every preview behind Vercel's own sign-in, which the MCP cannot pass _(settled 2026-11-30)_.
- **It exposes every admin move: players, games, series, the league's results and the overrides.** That follows from the write tool taking any route _(settled 2026-11-30)_.
- **Uploads stay in the browser.** A save or game zip goes to the file store in parts, each through a presigned URL that the upload routes hand out. The MCP can call those routes, but it has no tool that sends a file's bytes to those URLs _(settled 2026-11-30)_.
