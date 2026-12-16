# The Site's MCP Server

An MCP server that lets Claude Code use the [pkmn Site](site.md) as an admin does. It reads and changes series, players, snapshots, teams and the league, and it answers development questions about what data exists and what shape it has. It does all of this through the site's own API and in the site's own terms; the database behind it never shows. How to connect to it is in [How to Use the Site's MCP Server](../how-to/use-the-mcp.md).

## Where It Runs

The site serves the MCP itself, at `/api/mcp`, from the same process as the rest of the API (`api/_lib/mcp.ts`). It uses the MCP SDK's Streamable HTTP transport, stateless: each `POST` builds a fresh server and transport, answers in JSON, and keeps nothing between requests. `GET` and `DELETE` answer 405.

Claude Code reaches it through two `http` entries in the root `.mcp.json`:

- `pkmn-site` at `https://pkmn.enbraile.vip/api/mcp`.
- `pkmn-site-local` at `http://localhost:5173/api/mcp`, the local stack behind Vite.

Each tool call goes back into the site's own Hono app in-process (`app.fetch`). It carries the caller's bearer token, so every call passes the same checks a click on the admin pages does: the route's validation, `requireAdmin`, and the series' state rules.

## Signing In

The MCP speaks MCP's OAuth flow, so Claude Code shows the server as needing authentication until you sign in. The **Authenticate** action in `/mcp` then runs the flow below. It is implemented in `api/_lib/oauth.ts` over two small tables of pkmn's own, `oauth_code` and `oauth_token`:

1. **Discovery.** An unauthenticated call to `/api/mcp` answers 401 with `WWW-Authenticate: Bearer resource_metadata=".../.well-known/oauth-protected-resource/api/mcp"`. That document names the site as the authorization server, and `/.well-known/oauth-authorization-server` lists the endpoints. It advertises the authorization-code grant only, with S256 PKCE and no client secret. Both documents sit outside `/api`, so `site` in `api/_lib/app.ts` wraps the API app with them. The frontend's nginx on `tom` passes `/.well-known/` on to the API, and Vite does locally.
2. **Registration** (`POST /api/oauth/register`). It accepts any client whose redirect URIs are all loopback (`http://localhost`, `127.0.0.1` or `[::1]`) and refuses anything else. The client id is the client's name and redirects, signed with `OAUTH_CLIENT_SECRET`, so nothing is stored.
3. **Authorize** (`GET /api/oauth/authorize`). It checks the client's signature, that the redirect is one the client registered (on any loopback port, as RFC 8252 allows), and the PKCE challenge. Errors answer 400 and never redirect. It then sends the browser to `/admin/mcp`, the approval page (`src/pages/admin-mcp.tsx`), behind the usual admin sign-in.
4. **Consent** (`POST /api/oauth/consent`). Pressing **Allow** posts the request back from the page. The server checks the request's `Origin` and that the session is an admin's, and validates the whole request again, since the page's query can be forged. It then stores a single-use code for two minutes in `oauth_code`, by its SHA-256 hash, bound to the admin, the client, the redirect and the challenge, and sends the browser to the client's loopback redirect. **Deny** sends it back with `access_denied`.
5. **Token** (`POST /api/oauth/token`). It consumes the code, whatever the outcome, and checks the client, the redirect string and the PKCE verifier. It asks home whether that user is still an admin, then stores a new random token's SHA-256 hash in `oauth_token` for seven days and returns the token as the bearer access token, with no expiry and no refresh token. Expired codes and tokens are cleared then.

The site's reader (`api/_lib/reader.ts`) reads `Authorization: Bearer <token>` on every route: it finds the token's row, asks home for that user ([The pkmn Site → Accounts](site.md#accounts)) and accepts them only while home says they are an admin, so the token works like the admin's own sign-in. Its lifetime goes back to seven days when it is used a day or more after it was last stretched. When it ends, the MCP answers 401 with `invalid_token`, and Claude Code asks to authenticate again. Signing in on the local stack works the same way, through its seeded `admin`, and a reseed asks again. Tokens issued before the sign-in split were Better Auth sessions; they are not carried over, so after the cutover each admin authenticates once more, and `OAUTH_CLIENT_SECRET` takes production's old `BETTER_AUTH_SECRET` so registered clients keep their IDs.

Only an admin, signed in on the site in their browser, can approve a client. The code then only travels to a loopback address on the approver's machine, and only the process holding the PKCE verifier can trade it.

## Tools

| Tool | Kind | What it does |
|------|------|--------------|
| `site_routes` | read | Every API route with its method and who may call it (`admin`, `signedIn`, `public`), read live from the running API |
| `site_get` | read | `GET` any route as the admin |
| `site_write` | write | `POST`, `PUT` or `DELETE` any route as the admin, with a JSON body |

The read tools are marked read-only and `site_write` is marked destructive, so a session can allow reads and still be asked before each write.

The tools take any route rather than wrapping each one. Each route's body is the zod schema in `pkmn/site/shared/` that its handler in `pkmn/site/api/_lib/` parses. The routes keep changing, and a route that is added or reshaped needs nothing here.

Replies such as a PC, a league or a whole snapshot run to megabytes, so `site_get` and `site_write` take three options (`api/_lib/mcp-view.ts`):

- **`view`:** `"json"` returns the value. `"shape"` returns its structure: keys, types, array lengths as a range, keys present in only some items marked `?`, objects with many keys folded to one value shape, and a value that may be null marked `"<or>": "null"`.
- **`select`:** a dot path that narrows the reply first. `*` spreads an array or an object's values, as in `pc.mons.*.species.name`.
- **`maxChars`:** caps the text, 30 000 characters by default and at most 100 000.

## Reads for Admins

The pages read what a page shows. An audit on 2026-11-30 found site data that no route returned. Five admin-only reads in `api/_lib/admin-reads.ts` now return it, in the site's terms, with every person as `{ id, name }`:

| Route | Returns |
|-------|---------|
| `GET /api/admin/users` | Every account: admins, players, people waiting, and people who signed in but never asked to join. Each comes with its role, username, when it asked, and each series it plays with its state |
| `GET /api/admin/snapshots?series=<n>&player=<id>` | Snapshots, filters optional and drafts included. Each gives whether it is a cup entrant's latest PC standing in for one they have not submitted (`standIn`, [The pkmn Site → League](site.md#league), "The cup's PCs"), its series, player, milestone, when it was taken and who uploaded it, the file's name, size and save slot, whether a rolled zip exists, the Pokémon and fainted counts and lives (`{ left, start }`, null with the lives clause off) with any hand override or move, who made it and when |
| `GET /api/admin/snapshots/:id` | The same details plus the whole snapshot: `data` (trainer, bag, Pokémon, records, pokedex, encounters, notices), `world` (the randomizer's tables, switches and variables), `missing` and `tmRolls`. That is about 1.2 MB for a full save, under the 4.5 MB a Vercel Function could return when it was built |
| `GET /api/admin/league/:number` | The league's full record. It lists every enrolled player with their hatched eggs, and whether that count was imported or who set it. It also lists every round and cup match with its teams, and every game with its result, who recorded it and when, and both sides' bans and picks with their times, nothing held back. Each match also lists its battles stored from the [private Showdown](../../showdown/explanation/showdown.md#finished-battles) (`battles`): battle id, game number, `outcome` (`recorded`, or why it was not: `tie`, `notNext`, `refused`; `pending` while it is being recorded), winner, Pokémon left for its players `a` and `b`, when it ended, and its replay link (`replayUrl`, null while `SHOWDOWN_CLIENT_URL` is unset), so a lost finish shows as a game without a stored battle. Last come the cup's opening and start, and every try with who logged and edited it |
| `GET /api/admin/battles/:id/log` | A stored battle's whole log as plain text, as the server sent it, a league battle's or an uploaded free replay's ([The Private Showdown → Free Replays](../../showdown/explanation/showdown.md#free-replays)), which no league read lists; the replay page shows the same log as a viewer page |

`GET /api/admin/routes` (`api/_lib/admin-routes.ts`) is the catalog behind `site_routes`. It is Hono's route list without middleware entries. A route counts as `admin` when `requireAdmin` guards it, on that route or on a `use` over its prefix.

## The Live Showdown Server

The [private Showdown](../../showdown/explanation/showdown.md)'s live state is reached the same way, through the site's admin routes under `/api/showdown/admin/`, which ask the server's admin endpoint; there is no tool of its own, and the MCP never reaches the server itself. The routes, what each asks the server and what they need are listed in [The Private Showdown → The Site's Reach into the Server](../../showdown/explanation/showdown.md#the-sites-reach-into-the-server). The server's instructions name them, so a session finds them without listing every route.

## Decisions

- **The live Showdown server is reached through site routes, never a tool of its own or a connection from the MCP to the server.** The owner set the MCP's reach to full admin, all of it through site routes ([private Showdown discovery](../../../work-in-progress/private-showdown/discovery.md)) _(owner, 2026-11-30)_.
- **A stored battle's log is read through `GET /api/admin/battles/:id/log`, beside the admin league read that lists the battle ids.** The replay page answers HTML for the client's viewer, and the admin routes under `/api/showdown/admin/` ask the live server, while a stored battle's log is in the site's own file store; a read of the site's own data belongs with the other admin reads _(the agent's choice, 2026-11-30)_.
- **The MCP goes through the API, never the database.** Every write passes the same validation and rules as the admin pages, and no database credentials are needed. The owner asked for it _(owner, 2026-11-30)_.
- **The agent thinks in the site's terms, not its tables.** The first version had table and row tools over the schema. The owner rejected them as the database in disguise. They were replaced by admin reads shaped like the rest of the API, which close the gaps the audit found _(owner, 2026-11-30)_.
- **The site hosts the MCP and signs clients in with MCP's OAuth.** The owner wanted Claude Code's authenticate badge, which only a hosted server with OAuth gets. This replaces, the same day, a local stdio MCP that signed in through a loopback page and kept its session in `~/.config` _(owner, 2026-11-30)_.
- **A small OAuth server of its own, not an OAuth provider package.** Client ids are signed rather than stored _(settled 2026-11-30)_. Codes and access tokens live in `oauth_code` and `oauth_token`, stored by hash, and every use checks the admin flag with home: pkmn dropped Better Auth when the sign-in moved to home, so its `verification` store, its sessions and its `bearer` plugin went with it ([The pkmn Site → Decisions](site.md#decisions)) _(owner's decision on shared admins, 2026-12-07; the tables the agent's proposal, the same day)_.
- **The seed leaves `oauth_code` and `oauth_token` empty,** against the rule that a new table extends the seed: they hold only live credentials, and a seeded token would be a known admin token; signing the MCP in once on the local stack fills them _(the agent's choice, 2026-12-07)_.
- **Client ids stay signed with the old key:** `OAUTH_CLIENT_SECRET` replaces `BETTER_AUTH_SECRET` as the HMAC key, and takes production's value at the cutover, so a client Claude Code registered before keeps working and only signs in again _(the agent's choice, 2026-12-07)_.
- **Loopback redirects only.** Registration is open to anyone, so this is what keeps a phishing link from delivering an admin's code anywhere but the approver's own machine. It rules out web clients such as claude.ai until they are asked for _(settled 2026-11-30)_.
- **It acts as the admin who approved it.** What it changes is recorded under that admin in the `…By` columns, as their clicks would be _(owner, 2026-11-30)_.
- **Generic route tools instead of one tool per route.** The cup's routes were changing in parallel work, and a pass-through follows any route the moment it ships _(settled 2026-11-30)_.
- **It reaches local and production.** Vercel's previews, while they existed, sat behind Vercel's own sign-in, which an MCP client cannot pass, and held only seeded data. _(settled 2026-11-30; previews removed 2026-12-08)_
- **It exposes every admin move: players, games, series, the league's results and the overrides.** That follows from the write tool taking any route _(settled 2026-11-30)_.
- **Uploads stay in the browser.** A save or game zip goes to the file store in parts, each through a presigned URL that the upload routes hand out. The MCP can call those routes, but it has no tool that sends a file's bytes to those URLs _(settled 2026-11-30)_.
