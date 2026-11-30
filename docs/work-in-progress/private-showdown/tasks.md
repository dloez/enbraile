# Private Showdown — Tasks

## Record a finished league battle and keep its log

When a league or cup battle ends, the server posts its battle id, winner, each side's Pokémon left and its full log to the site. The site stores the log in B2, records the game through `recordGame` as the admin's editor does, and sets the game's replay link (`leagueGame.replay` in `pkmn/site/api/_lib/schema.ts`) to the site's own replay page ([Discovery → Product](discovery.md#product)). The replay page renders the stored log with the client's viewer, and its visibility follows the match page. In this entry the page still borrows sprites from pokemonshowdown.com; the next entry mirrors them. Since how a match is played changes, the rulebook changes in the same change: the landed "start a league game's battle" (d6e1e86) already moved league games onto the private Showdown without touching `docs/pkmn/series/1/`, which `pkmn/CLAUDE.md` asks for, so this entry's rulebook update covers both.

**Do:**
- [ ] In the plugin (`handlers` in `pkmn/showdown/server/config.js`, beside `onRename`), add `handlers.onBattleEnd` for battles the site created: those whose room id is a site one (`showdownBattleRoom` in `pkmn/site/shared/showdown.ts`, also in the plugin's `made` set until a restart). It posts the battle id, the winner, `logData.score` and `room.getLog(-1)` to a route under `SHOWDOWN_LOGIN_SERVER`, with `Authorization: Bearer <SHOWDOWN_SECRET>` as `players/<id>` does, and retries until the site acknowledges. Once it does, it asks the site again for both players (as `onRename` does), so a round match's next game, ready at once, starts with no reload.
- [ ] On the site, add the finish route in `pkmn/site/api/_lib/showdown.ts` behind `fromServer`, exempted from `requireAllowed` in `access.ts` as `/api/showdown/players/` is. Add a stored-battle table keyed by Showdown's battle id, with its migration and seed rows, and the log in B2. The room id carries the match id without its dashes and the game number, so the site finds the game from it. A repeated post is a no-op. Fainted per side is the number that side brought (its six's `slots` in `readyGame`, fewer than six for a short cup team after a ban, `bringCount`) minus the Pokémon left; a tie is stored and not recorded, left for the admin.
- [ ] Add the replay page at `showdown.enbraile.vip/replays/<id>`, reading the log from a site route with the match page's visibility. The client project sends every unknown path to `index.html` (`pkmn/showdown/client/vercel.json`, and `location /` in `client/default.conf.template` locally), so the page needs its own rule in both, ahead of that catch-all, and its log read needs a same-origin path to the site that carries the cookie, as `/~~enbraile/action.php` does. Point the game's replay link at it.
- [ ] Update `docs/pkmn/series/1/reference/rules.md` (league games on the group's Showdown, public Showdown as the fallback, the result recorded from the battle, Showdown's winner standing on a forfeit, timer or disconnect), with the dated decision in `docs/pkmn/series/1/explanation/competition-format.md`. Also update `docs/pkmn/site/explanation/site.md`'s match page (its "Playing on the private Showdown" paragraph) and its 2026-10-27 "game by game" decision.
- [ ] While in those docs, fix what the landed battle start left: `site.md`'s "Playing on the private Showdown" restates the ready rule and the early-Watch fact that [The Private Showdown → League Battles](../../pkmn/showdown/explanation/showdown.md#league-battles) and its Decisions own, so keep one and link from the other; and the `pkmn/site/shared/showdown.ts` row of `showdown.md`'s file table leaves out the key id (`SHOWDOWN_KEY_ID`) and the room id (`showdownBattleRoom`) the file also holds.

**Acceptance:**
- Claude-run:
  - `npm run gate`, and the `pkmn/showdown` image builds (its gate).
  - Through `verify-site`, play a seeded round game to its end. Its card shows the winner, each side's fainted (checked against the log's `|faint|` lines) and a Replay link that opens and plays the battle. The round match's next game then starts in both clients with no reload.
  - Forfeit a second game, and see the forfeiter lose with only the Pokémon that actually fainted counted.
  - Post the same finish again by hand, and see nothing change.
  - As a player outside a closed round's hidden pair, see the replay answer 404.
- Human-run: a real game night; every game is recorded with no admin step.
- Reuse: `recordGame` and `readyGame` in `pkmn/site/api/_lib/match.ts`, `fromServer` in `pkmn/site/api/_lib/showdown.ts`, `pkmn/site/api/_lib/files.ts`, and the import's `|win|`/`|faint|` reading of a log.
- Neighbors: the series-1 replay import ([The pkmn Site → League](../../pkmn/site/explanation/site.md#league)).
- Forbidden: a second path that writes a game other than `recordGame`; a replay stored only on the Showdown server.

**Touches:** `pkmn/showdown/`, `pkmn/site/api/`, `pkmn/site/shared/`, `pkmn/site/drizzle/`, `pkmn/site/scripts/seed.ts`, `pkmn/site/src/`, `docs/pkmn/series/1/`, `docs/pkmn/site/`, `docs/pkmn/showdown/`, `docs/pkmn/index.md`

## Put the private Showdown live

The deploy landed built but not live (cf6d53f): its steps need accounts the repository does not hold, so they are the owner's, in [How to Deploy the Private Showdown](../../pkmn/showdown/how-to/deploy-showdown.md). The landed entry's human-run checks left the queue with it; this entry holds them until a game night can be played on the private Showdown ([Discovery → Goal](discovery.md#goal)).

**Needs the author:**
- Have you run How to Deploy the Private Showdown, steps 1 to 10 (the production key pair and `SHOWDOWN_SECRET`, the Funnel tag and key, the 1Password item, the `dloez` manifests, the first image, the Vercel project, the DNS record, the repository variables, the site's redeploy, and `SHOWDOWN_PROXY_IPS`)? Say when, and which step failed if one did.

**Do:**
- [ ] Once the owner says so, run the how-to's Verification against production, and fix the how-to wherever a step did not match what the owner saw.

**Acceptance:**
- Claude-run: the how-to's `curl` checks of the Funnel URL, `showdown.enbraile.vip` and its `/~~enbraile/action.php` answer as it says.
- Human-run:
  - Signed in on `pkmn.enbraile.vip`, open `showdown.enbraile.vip` and see your site name; as an admin, `/whois` shows the global rank.
  - A second player does the same, and the two finish a "[Gen 9] League Custom Game" challenge.
  - On a league game whose sixes are in, both players press Play on our Showdown and the battle starts with no challenge.
  - `/whois <a player>` shows their public address, or `SHOWDOWN_PROXY_IPS` is removed.
- Reuse: [How to Deploy the Private Showdown](../../pkmn/showdown/how-to/deploy-showdown.md) as written.
- Neighbors: the Enbraile bot's deploy ([The Enbraile Bot → Deploying](../../home/bot/explanation/bot.md#deploying)).
- Forbidden: a secret or a tailnet name in the repository; a proxied (orange-cloud) DNS record.

**Touches:** `docs/pkmn/showdown/`, `docs/pkmn/index.md`

## Play replays without pokemonshowdown.com

This entry makes replays permanent ([Discovery → Product](discovery.md#product)). The client project serves the viewer's scripts, `/sprites` and `/audio` from our own copy: the scripts from the client build, and the sprites and sounds, which are not in the client repository, from a mirror in B2. A replay then loads nothing from `pokemonshowdown.com`. Today both `/sprites/` and `/audio/` are proxied to `play.pokemonshowdown.com`: by a rewrite in `pkmn/showdown/client/vercel.json` in production, and by `location` blocks in `client/default.conf.template` locally.

**Do:**
- [ ] Mirror Showdown's `sprites/` (what the viewer asks for) and `audio/` into a B2 bucket with a one-off script in `pkmn/showdown/scripts/` that can be run again. Measure the size and record it. The site's B2 store hands out only signed URLs (`downloadUrl` in `pkmn/site/api/_lib/files.ts`), and a Vercel rewrite cannot sign, so whatever the rewrites point at must be readable without signing: a publicly readable bucket or prefix, or a route that redirects to a signed URL, chosen in this entry.
- [ ] Point the `/sprites/*` and `/audio/*` rewrites in `client/vercel.json` and the two `location` blocks in `client/default.conf.template` at the mirror, and make sure the build (`client/configure.mjs`) rewrites every `pokemonshowdown.com` host in the viewer.
- [ ] Document the mirror and how to refresh it in `docs/pkmn/showdown/`, replacing what `showdown.md` (The Client, In Production) and `run-showdown-locally.md` (the sprites row of Troubleshooting) say about `play.pokemonshowdown.com`.

**Acceptance:**
- Claude-run: the `pkmn/showdown` image builds; open a stored replay in the Playwright browser with every request to `*.pokemonshowdown.com` blocked, and see it play with sprites, backgrounds and sound; the network log shows no request there.
- Human-run: none.
- Reuse: the B2 store's credentials and conventions (`pkmn/site/api/_lib/files.ts`, [The pkmn Site → Data and Storage](../../pkmn/site/explanation/site.md#data-and-storage)).
- Neighbors: the game zips served from B2.
- Forbidden: sprites committed to git; hotlinks left to `pokemonshowdown.com`.

**Touches:** `pkmn/showdown/`, `pkmn/site/compose.yaml`, `.github/workflows/pkmn-showdown-client.yml`, `docs/pkmn/showdown/`, `docs/pkmn/index.md`
**After:** Record a finished league battle and keep its log

## Show a player's site teams in Showdown's teambuilder

After sign-in, the client asks the login server for `getteams` and `getteam`. The site answers with every team the reader owns, locked league teams included, read-only ([Discovery → Product](discovery.md#product)). The reader can load one into a free battle or copy it, and edits made in Showdown stay there. Today the login-server route (`/api/showdown/action.php`, `pkmn/site/api/_lib/showdown.ts`) answers `getteams` with an empty list, a dated decision in [The Private Showdown → Decisions](../../pkmn/showdown/explanation/showdown.md#decisions), and anything else, `getteam` included, with `actionerror`.

**Do:**
- [ ] Add `getteams` (`{teams: [{teamid, name, format, team: "Species,…", private}]}`) and `getteam` (`{team: packed}`) to the login-server route, in place of the empty list. Write each team as the league battles do (`sixText` in `api/_lib/showdown.ts`: `teamPageOf` with `showdownTeam` from `shared/showdown-team.ts`). The site has no packer of its own: the server packs the league's sixes itself with `Teams.pack(Teams.import(text))`, and the site depends only on `@pkmn/dex`, so packing on the site needs a pinned package or a packer of its own.
- [ ] The served client is the old one (`index-old.html`, [The Private Showdown → The Client](../../pkmn/showdown/explanation/showdown.md#the-client)), while the discovery read these acts in the new client's `src/client-main.ts`. Confirm in the pinned client's `src/oldclient/` which acts the old teambuilder sends and in what shape before building on them.
- [ ] Update `docs/pkmn/site/explanation/team-builder.md` and `docs/pkmn/showdown/`, rewriting the `getteams` decision. In `showdown.md`'s Signing In, also put "The route reads the reader … answers three acts:" back directly above its list; the key-id paragraph sits between them.

**Acceptance:**
- Claude-run: `npm run gate`; through `verify-site`, a test player sees their seeded teams in the local client's teambuilder, loads one into a challenge and battles with it; another player's teams never appear.
- Human-run: none.
- Reuse: the team routes' ownership and EV/IV rules (`pkmn/site/api/_lib/teams.ts`, `spreads.ts`), and the team page's Showdown text (`showdownTeam`).
- Neighbors: the old client's teambuilder in `src/oldclient/`.
- Forbidden: writing back to the site from Showdown.

**Touches:** `pkmn/site/api/`, `pkmn/site/shared/`, `pkmn/site/package.json`, `pkmn/site/package-lock.json`, `docs/pkmn/site/explanation/team-builder.md`, `docs/pkmn/showdown/`, `docs/pkmn/index.md`

## Keep a free battle's replay on Upload

A player who presses Upload replay after a free battle gets it kept by the site ([Discovery → Product](discovery.md#product)). The server sends `addreplay` to the login server, and the site stores the log as it stores a league game's. Today the login-server route answers `addreplay`, like every act it does not know, with `actionerror` ("The site does not answer this Showdown request."), so Upload replay shows that error.

**Needs the author:**
- Where a free replay is listed: only the link the battle room gives, as on public Showdown (recommended), or also on the uploader's profile?
- Who may open it: anyone signed in (recommended), or only its two players and admins.

**Do:**
- [ ] Per the answers: handle `addreplay` in the login-server route, store the replay with the league's stored battles, and serve it on the replay page.
- [ ] `addreplay` comes from the server, not from a reader's browser, so the route's session read does not apply to it. Read upstream `server/loginserver.ts` for what the server sends with its own requests (its server id and `Config.servertoken`, or otherwise) and trust only that, with `SHOWDOWN_SECRET` as the token; check which host the server puts in the replay link it gives (`Config.routes`) so it lands on our replay page.
- [ ] Upload replay on a league or cup battle sends `addreplay` too: answer it with that game's stored replay rather than storing a second copy.

**Acceptance:**
- Claude-run: `npm run gate`, and the `pkmn/showdown` image builds; through `verify-site`, finish a free battle, press Upload replay, and open the link it gives; with `*.pokemonshowdown.com` blocked it still plays. Upload replay on a recorded league battle gives the game's own replay.
- Human-run: none.
- Reuse: the stored-battle table and replay page from "Record a finished league battle and keep its log".
- Neighbors: Showdown's `uploadReplay` (server `server/rooms.ts`).
- Forbidden: storing every free battle unasked.

**Touches:** `pkmn/showdown/`, `pkmn/site/api/`, `pkmn/site/shared/`, `pkmn/site/drizzle/`, `pkmn/site/src/`, `docs/pkmn/site/`, `docs/pkmn/showdown/`, `docs/pkmn/index.md`
**After:** Play replays without pokemonshowdown.com

## Read the live server and act on league games from the site and its MCP

The server gets an admin HTTP endpoint behind `SHOWDOWN_SECRET`, and the site adds admin routes that forward to it ([Discovery → Product](discovery.md#product)). These cover who is online, the rooms, the running battles with their logs so far, and the league actions: start a game's battle again, end one, and send a finished battle's result again. The MCP reaches them as it reaches every route. Today nothing on the site reaches the server: the server asks the site (`players/<id>`), never the other way ([The Private Showdown → Decisions](../../pkmn/showdown/explanation/showdown.md#decisions)).

**Do:**
- [ ] Add the endpoint in the plugin and the `/api/showdown/admin/…` routes behind `requireAdmin` (`pkmn/site/api/_lib/admin.ts`), applied with `.use` as `admin-reads.ts` does, so `admin-routes.ts` marks them `admin` in the listing the MCP's `site_routes` reads. The site needs the server's URL, a new variable named in `.env.example` and both how-tos.
- [ ] "Start a game's battle again" has to drop the room id from the plugin's `made` set, which otherwise keeps a battle from being made twice until the server restarts.
- [ ] Update `docs/pkmn/site/explanation/mcp.md` and `docs/pkmn/showdown/`, including the "site has no way to reach the server yet" decision.

**Acceptance:**
- Claude-run: `npm run gate`, and the `pkmn/showdown` image builds; through `pkmn-site-local`'s `site_routes` and `site_get`/`site_write`, list the online users and a running battle's log, end it, start the game's battle again, and resend a finished one's result with no change to the game; as a player, each route answers 403.
- Human-run: the owner sets the server's URL in the `enbraile-pkmn` project's Production variables.
- Reuse: the MCP's in-process routing (`pkmn/site/api/_lib/mcp.ts`), `requireAdmin` (`pkmn/site/api/_lib/admin.ts`), and `fromServer`'s secret check in `pkmn/site/api/_lib/showdown.ts`.
- Neighbors: the admin reads in `pkmn/site/api/_lib/admin-reads.ts`.
- Forbidden: an MCP tool of its own for Showdown; the MCP reaching the server directly.

**Touches:** `pkmn/showdown/`, `pkmn/site/api/`, `pkmn/site/shared/`, `pkmn/site/.env.example`, `pkmn/site/compose.yaml`, `docs/pkmn/site/explanation/mcp.md`, `docs/pkmn/site/how-to/run-and-deploy-the-site.md`, `docs/pkmn/showdown/`, `docs/pkmn/index.md`
**After:** Record a finished league battle and keep its log

## Start a game's battle when it becomes ready with both players connected

The server starts a league battle only when a player takes their name (`handlers.onRename` in `pkmn/showdown/server/config.js`), so a game that becomes ready while both players are already connected starts nothing until one of them opens Play again ([The Private Showdown → League Battles](../../pkmn/showdown/explanation/showdown.md#league-battles)). That is every cup game after the first, whose bans and picks happen on the match page after the game before is recorded, and a round game whose last team is locked while both players wait in the client. The Goal wants the battle to start as soon as both players are connected ([Discovery → Goal](discovery.md#goal)). With the site able to reach the server, the site tells the server when a game becomes ready.

**Do:**
- [ ] After each move that can make a game ready (a round team locked, a cup game's last pick), have the site ask the server's admin endpoint to start that game, with the same answer `players/<id>` gives; the plugin starts it if both players are connected, as `startLeagueGame` does. A server that does not answer leaves the move as it is; the player's next connection still starts it. A recorded game's successor is already started by the plugin's re-ask after a finish ("Record a finished league battle and keep its log"), so a recorded game is not a trigger here; an admin's manual record through Edit is, since no finish reached the plugin.
- [ ] Update `docs/pkmn/showdown/` (League Battles, its "starts on a player's sign-in" decision) and `docs/pkmn/site/explanation/site.md`'s match page.

**Acceptance:**
- Claude-run: `npm run gate`, and the `pkmn/showdown` image builds; through `verify-site`, with both players of the seeded cup final connected to the local client first, ban and pick its game 2 on the match page, and see the battle open in both clients with no reload; with the local server stopped, the pick still saves.
- Human-run: none.
- Reuse: the endpoint from "Read the live server and act on league games from the site and its MCP", `readyGame`, and the `players/<id>` answer's shape.
- Neighbors: the match moves in `pkmn/site/api/_lib/match.ts`.
- Forbidden: a move that fails because the server is down; a second rule for when a game is ready.

**Touches:** `pkmn/showdown/`, `pkmn/site/api/`, `pkmn/site/shared/`, `docs/pkmn/showdown/`, `docs/pkmn/site/explanation/site.md`, `docs/pkmn/index.md`
**After:** Read the live server and act on league games from the site and its MCP

## Moderate the private Showdown from the site and its MCP

This entry adds moderation to the admin endpoint and routes: kick, lock, room settings and announcements, for full admin reach ([Discovery → Product](discovery.md#product)).

**Do:**
- [ ] Add the moderation actions to the endpoint and the routes, each run as the calling admin's Showdown command so the server's own logs name them.
- [ ] Update `docs/pkmn/site/explanation/mcp.md` and `docs/pkmn/showdown/`.

**Acceptance:**
- Claude-run: `npm run gate`, and the `pkmn/showdown` image builds; through `pkmn-site-local`, kick a connected test player, lock and unlock them, change a room's setting and post an announcement, each seen in the local client.
- Human-run: none.
- Reuse: the endpoint and routes from "Read the live server and act on league games from the site and its MCP", and `requireAdmin` (`pkmn/site/api/_lib/admin.ts`).
- Neighbors: the server's own moderation commands (`server/chat-commands/moderation.ts`).
- Forbidden: moderation that bypasses the server's commands.

**Touches:** `pkmn/showdown/`, `pkmn/site/api/`, `pkmn/site/shared/`, `docs/pkmn/site/explanation/mcp.md`, `docs/pkmn/showdown/`, `docs/pkmn/index.md`
**After:** Read the live server and act on league games from the site and its MCP

## Choose a cloud host for the server

The server runs on `tom` for now, but the owner wants it off their own hardware, so the group's Showdown does not depend on them ([Discovery → Product](discovery.md#product)). It needs an always-on process holding websockets, which Vercel cannot hold, and the Enbraile bot's move off Cloudflare (2026-11-07) shows what woke-on-demand hosts cost in latency and money.

**Needs the author:**
- The monthly budget, and whether a host other than Cloudflare and Vercel is fine. To inform it, measure the server's memory and CPU on `tom` over a game night, then compare a few always-on options (a small VM, Fly.io, Railway and the like) on price, region near Frankfurt, and websocket support.

**Do:**
- [ ] Per the answer: deploy the same image there. The image workflow (`.github/workflows/pkmn-showdown.yml`) builds `linux/arm64` alone on the arm runner, so an amd64 host needs that platform added. Point the client at it by setting the repository variable `SHOWDOWN_SERVER_HOST` and rerunning `pkmn-showdown-client.yml`, which writes `Config.defaultserver` (`client/configure.mjs`); point the site's server URL at it, revisit `SHOWDOWN_PROXY_IPS` for the new host's proxy, and retire the `tom` deployment.

**Acceptance:**
- Claude-run: the image runs on the new host; the client connects there; through `verify-site` against production, sign in and battle.
- Human-run: a game night on the new host; the owner removes the `dloez` manifests.
- Reuse: the `server` target of `pkmn/showdown/Dockerfile`, as `pkmn-showdown.yml` builds it, unchanged.
- Neighbors: the Enbraile bot's hosting decisions ([The Enbraile Bot → Decisions](../../home/bot/explanation/bot.md#decisions)).
- Forbidden: a host-specific build of the image.

**Touches:** `pkmn/showdown/`, `.github/workflows/`, `docs/pkmn/showdown/`, `docs/pkmn/index.md`
**After:** Read the live server and act on league games from the site and its MCP
