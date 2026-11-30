# Private Showdown — Tasks

## Sign in to a local private Showdown with the site account

This entry stands up the thinnest whole Showdown: the pinned server and client run in the site's local stack, and the pkmn site acts as their login server ([Discovery → Architecture](discovery.md#architecture)). Opening the client signed in to the site names the reader by their site name. A site admin is a Showdown global admin, and a reader who is not allowed, or is signed out, cannot take a name. Two players can then challenge each other in any shipped format, or in the "[Gen 9] Custom Game" preset with the league's clauses.

**Do:**
- [ ] Create `pkmn/showdown/`:
  - The `smogon/pokemon-showdown` and `smogon/pokemon-showdown-client` versions pinned.
  - Our `config.js`, with config from environment variables: the login server, its public key and algorithm, no guest names, `subprocesses` kept low, and the league preset format.
  - A Dockerfile that builds for arm64 and amd64.
  - A build of the client with our `routes.json` and `Config.defaultserver`.
- [ ] Add the server to `pkmn/site/compose.yaml`, and serve the built client locally. The client's `/~~<id>/action.php` must reach the site's API with the site's cookie.
- [ ] In `pkmn/site/api/_lib/`, add the login-server routes (`upkeep`, `getassertion`). They sign `challenge,userid,usertype,time,host` with `SHOWDOWN_LOGIN_KEY` in the format the client repo's reference `api/src/user.ts` uses, and refuse anyone not allowed. The user type marks a site admin.
- [ ] Generate a local key pair, name every new variable in `.env.example`, and record each choice as dated decisions.
- [ ] Write `docs/pkmn/showdown/`: an explanation, and a how-to for running it locally. Add its rows to `docs/pkmn/index.md`, and add the stack to `docs/pkmn/site/how-to/run-and-deploy-the-site.md` and `verify-the-site.md`.

**Acceptance:**
- Claude-run:
  - `npm run gate` in `pkmn/site`.
  - The compose stack comes up healthy.
  - Through `verify-site`, sign in as two test players in two browser contexts, open the local client in each, see each named by their site name, and play a Custom Game challenge with the league preset to its end.
  - Signed in as the seeded admin, see the admin's global rank.
  - Signed out, and as a player not on the allowlist, see that no name can be taken.
- Human-run: none.
- Reuse: Better Auth's session read and `requireAdmin` from `pkmn/site/api/_lib/auth.ts` and `access.ts`; `SHOWDOWN_FORMAT` and `SHOWDOWN_CLAUSES` from `pkmn/site/shared/league.ts`, fed into the server's preset rather than restated.
- Neighbors: `home/bot/Dockerfile`, and the bot's ticket handoff (`home/bot/src/ticket.ts`).
- Forbidden: a fork of the upstream server or client sources; `Config.noguestsecurity`; a secret or private key in the repository; tests.

**Touches:** `pkmn/showdown/`, `pkmn/site/api/`, `pkmn/site/compose.yaml`, `pkmn/site/.env.example`, `docs/pkmn/showdown/`, `docs/pkmn/index.md`, `docs/pkmn/site/how-to/`

## Run the private Showdown at showdown.enbraile.vip

This entry puts the first entry live: the server on `tom` behind Tailscale Funnel, and the client as its own Vercel project at `showdown.enbraile.vip` ([Discovery → Architecture](discovery.md#architecture)). The production site signs its players in there.

**Do:**
- [ ] Add a GitHub Actions workflow that runs `pkmn/showdown`'s gate and pushes an arm64 image to `ghcr.io` on each push to `main` that touches it, mirroring `.github/workflows/home-bot.yml`.
- [ ] Add a workflow that deploys the client to its Vercel project, mirroring the other projects' deploys ([How to Deploy the Vercel Projects](../../general/how-to/deploy-vercel-projects.md)). The rewrite to the pkmn site's login-server route must carry the cookie; check that it does.
- [ ] Write the steps the owner runs, in `docs/pkmn/showdown/how-to/`:
  - the `dloez` manifests (the `showdown` namespace, the Deployment, the Funnel pod, Flux image automation);
  - the Vercel project;
  - the DNS-only CNAME;
  - the production key pair and secrets.
- [ ] Update `docs/general/how-to/deploy-vercel-projects.md` and `docs/index.md`.

**Acceptance:**
- Claude-run: both workflows pass on a push; `curl` of `https://showdown.enbraile.vip` serves the client; `curl` of the server's Funnel URL answers.
- Human-run:
  - The owner applies the `dloez` manifests and sets the secrets.
  - Signed in on `pkmn.enbraile.vip`, open `showdown.enbraile.vip` and see your site name.
  - A second player does the same, and the two finish a Custom Game challenge.
- Reuse: `.github/workflows/home-bot.yml`, and the deploy workflow of an existing Vercel project.
- Neighbors: the Enbraile bot's deploy ([The Enbraile Bot → Deploying](../../home/bot/explanation/bot.md#deploying)).
- Forbidden: anything `tom`-specific baked into the image; a proxied (orange-cloud) DNS record; secrets in the repository.

**Touches:** `.github/workflows/`, `pkmn/showdown/`, `docs/pkmn/showdown/`, `docs/general/how-to/deploy-vercel-projects.md`, `docs/index.md`
**After:** Sign in to a local private Showdown with the site account

## Start a league game's battle from the match page

Once a game's sixes are in (a round match's locked round team, or a cup game's picks after the bans), the match page's "Game <n> · Play" panel gives each player a Play link to the private Showdown. As soon as both players are connected, the server creates the battle with their sixes ([Discovery → Product](discovery.md#product)), and no challenge is sent. The link to watch, and the battle room itself, follow the match page's visibility: a hidden pair's battle is hidden, and admins always see it. "Copy my 6 for Showdown" stays as the public Showdown fallback.

**Do:**
- [ ] Add a site route behind `SHOWDOWN_SECRET`. It answers a connected user's ready game (its battle format, both players and both sixes' Showdown text) and who may watch it.
- [ ] In the server's plugin, on a user's connect or rename, ask the site for that user's ready game. Once both of its players are connected, create the battle with `Rooms.createBattle`, its teams packed from the text, and make it `hidden` for a hidden pair. Never create a second battle for a game that already has one running.
- [ ] Add the Play and watch links to the match page's play panel. Its look comes from the match boards' `MatchPlay`, extended in the design system's terms.
- [ ] Update `docs/pkmn/site/explanation/site.md`'s match page and `docs/pkmn/showdown/`.

**Acceptance:**
- Claude-run:
  - `npm run gate`.
  - Through `verify-site`, on a seeded round match with both teams locked, open Play as both players and see the battle start with exactly each locked six.
  - On a seeded open cup game, after the bans and picks, see that its battle has the picked sixes.
  - A third player can watch an open round's battle but not a closed round's hidden pair.
  - Reloading a player's tab does not start a second battle.
- Human-run: none until the next game night.
- Reuse: `matchOf` and the match page's read, `pairsHidden`, the sixes' Showdown text from the team page's export, and `SHOWDOWN_FORMAT`/`SHOWDOWN_CLAUSES`.
- Neighbors: Showdown's tournaments, which create their battles the same way (server `server/tournaments/index.ts`).
- Forbidden: a second rule for who sees a match; Showdown's `Best Of = 3`; teams typed or pasted by the player.

**Touches:** `pkmn/showdown/`, `pkmn/site/api/`, `pkmn/site/src/`, `docs/pkmn/site/`, `docs/pkmn/showdown/`, `docs/pkmn/site/reference/design-system.md`
**After:** Run the private Showdown at showdown.enbraile.vip

## Record a finished league battle and keep its log

When a league or cup battle ends, the server posts its battle id, winner, each side's Pokémon left and its full log to the site. The site stores the log in B2, records the game through `recordGame` as the admin's editor does, and sets the game's replay link to the site's own replay page ([Discovery → Product](discovery.md#product)). The replay page renders the stored log with the client's viewer, and its visibility follows the match page. In this entry the page still borrows sprites from pokemonshowdown.com; the next entry mirrors them. Since how a match is played changes, the rulebook changes in the same change.

**Do:**
- [ ] In the plugin, add `handlers.onBattleEnd` for battles the site created. It posts the battle id, the winner, `logData.score` and `room.getLog(-1)` behind `SHOWDOWN_SECRET`, and retries until the site acknowledges.
- [ ] On the site, add a stored-battle table keyed by Showdown's battle id, with its migration and seed rows, and the log in B2. A repeated post is a no-op. Fainted per side is six minus the Pokémon left; a tie is stored and not recorded, left for the admin.
- [ ] Add the replay page at `showdown.enbraile.vip/replays/<id>`, reading the log from a site route with the match page's visibility. Point the game's replay link at it.
- [ ] Update `docs/pkmn/series/1/reference/rules.md` (league games on the group's Showdown, public Showdown as the fallback, the result recorded from the battle, Showdown's winner standing on a forfeit, timer or disconnect), with the dated decision in `docs/pkmn/series/1/explanation/competition-format.md`. Also update `docs/pkmn/site/explanation/site.md`'s match page and its 2026-10-27 "game by game" decision.

**Acceptance:**
- Claude-run:
  - `npm run gate`.
  - Through `verify-site`, play a seeded round game to its end. Its card shows the winner, each side's fainted (checked against the log's `|faint|` lines) and a Replay link that opens and plays the battle.
  - Forfeit a second game, and see the forfeiter lose with only the Pokémon that actually fainted counted.
  - Post the same finish again by hand, and see nothing change.
  - As a player outside a closed round's hidden pair, see the replay answer 404.
- Human-run: a real game night; every game is recorded with no admin step.
- Reuse: `recordGame` in `pkmn/site/api/_lib/match.ts`, `pkmn/site/api/_lib/files.ts`, and the import's `|win|`/`|faint|` reading of a log.
- Neighbors: the series-1 replay import ([The pkmn Site → League](../../pkmn/site/explanation/site.md#league)).
- Forbidden: a second path that writes a game other than `recordGame`; a replay stored only on the Showdown server.

**Touches:** `pkmn/showdown/`, `pkmn/site/api/`, `pkmn/site/drizzle/`, `pkmn/site/scripts/seed.ts`, `pkmn/site/src/`, `docs/pkmn/series/1/`, `docs/pkmn/site/`, `docs/pkmn/showdown/`
**After:** Start a league game's battle from the match page

## Play replays without pokemonshowdown.com

This entry makes replays permanent ([Discovery → Product](discovery.md#product)). The client project serves the viewer's scripts, `/sprites` and `/audio` from our own copy: the scripts from the client build, and the sprites and sounds, which are not in the client repository, from a mirror in B2. A replay then loads nothing from `pokemonshowdown.com`.

**Do:**
- [ ] Mirror Showdown's `sprites/` (what the viewer asks for) and `audio/` into a B2 bucket with a one-off script in `pkmn/showdown/scripts/` that can be run again. Measure the size and record it.
- [ ] Route the client project's `/sprites/*` and `/audio/*` to the mirror, and make sure the build rewrites every `pokemonshowdown.com` host in the viewer.
- [ ] Document the mirror and how to refresh it in `docs/pkmn/showdown/`.

**Acceptance:**
- Claude-run: open a stored replay in the Playwright browser with every request to `*.pokemonshowdown.com` blocked, and see it play with sprites, backgrounds and sound; the network log shows no request there.
- Human-run: none.
- Reuse: the B2 store's credentials and conventions (`pkmn/site/api/_lib/files.ts`, [The pkmn Site → Data and Storage](../../pkmn/site/explanation/site.md#data-and-storage)).
- Neighbors: the game zips served from B2.
- Forbidden: sprites committed to git; hotlinks left to `pokemonshowdown.com`.

**Touches:** `pkmn/showdown/`, `docs/pkmn/showdown/`
**After:** Record a finished league battle and keep its log

## Show a player's site teams in Showdown's teambuilder

After sign-in, the client asks the login server for `getteams` and `getteam`. The site answers with every team the reader owns, locked league teams included, read-only ([Discovery → Product](discovery.md#product)). The reader can load one into a free battle or copy it, and edits made in Showdown stay there.

**Do:**
- [ ] Add `getteams` (`{teams: [{teamid, name, format, team: "Species,…", private}]}`) and `getteam` (`{team: packed}`) to the login-server route. Pack from the team page's Showdown text.
- [ ] Update `docs/pkmn/site/explanation/team-builder.md` and `docs/pkmn/showdown/`.

**Acceptance:**
- Claude-run: `npm run gate`; through `verify-site`, a test player sees their seeded teams in the local client's teambuilder, loads one into a challenge and battles with it; another player's teams never appear.
- Human-run: none.
- Reuse: the team routes' ownership and EV/IV rules (`pkmn/site/api/_lib/teams.ts`, `spreads.ts`), and the team page's Showdown text.
- Neighbors: client `src/client-main.ts`'s `getteams`/`getteam` handling.
- Forbidden: writing back to the site from Showdown.

**Touches:** `pkmn/site/api/`, `docs/pkmn/site/explanation/team-builder.md`, `docs/pkmn/showdown/`
**After:** Run the private Showdown at showdown.enbraile.vip

## Keep a free battle's replay on Upload

A player who presses Upload replay after a free battle gets it kept by the site ([Discovery → Product](discovery.md#product)). The server sends `addreplay` to the login server, and the site stores the log as it stores a league game's.

**Needs the author:**
- Where a free replay is listed: only the link the battle room gives, as on public Showdown (recommended), or also on the uploader's profile?
- Who may open it: anyone signed in (recommended), or only its two players and admins.

**Do:**
- [ ] Per the answers: handle `addreplay` in the login-server route, store the replay with the league's stored battles, and serve it on the replay page.

**Acceptance:**
- Claude-run: `npm run gate`; through `verify-site`, finish a free battle, press Upload replay, and open the link it gives; with `*.pokemonshowdown.com` blocked it still plays.
- Human-run: none.
- Reuse: the stored-battle table and replay page from "Record a finished league battle and keep its log".
- Neighbors: Showdown's `uploadReplay` (server `server/rooms.ts`).
- Forbidden: storing every free battle unasked.

**Touches:** `pkmn/site/api/`, `pkmn/site/src/`, `docs/pkmn/showdown/`
**After:** Play replays without pokemonshowdown.com

## Read the live server and act on league games from the site and its MCP

The server gets an admin HTTP endpoint behind `SHOWDOWN_SECRET`, and the site adds admin routes that forward to it ([Discovery → Product](discovery.md#product)). These cover who is online, the rooms, the running battles with their logs so far, and the league actions: start a game's battle again, end one, and send a finished battle's result again. The MCP reaches them as it reaches every route.

**Do:**
- [ ] Add the endpoint in the plugin and the `/api/showdown/admin/…` routes, behind `requireAdmin`.
- [ ] Update `docs/pkmn/site/explanation/mcp.md` and `docs/pkmn/showdown/`.

**Acceptance:**
- Claude-run: `npm run gate`; through `pkmn-site-local`'s `site_routes` and `site_get`/`site_write`, list the online users and a running battle's log, end it, start the game's battle again, and resend a finished one's result with no change to the game; as a player, each route answers 403.
- Human-run: none.
- Reuse: the MCP's in-process routing (`pkmn/site/api/_lib/mcp.ts`), and `requireAdmin`.
- Neighbors: the admin reads in `pkmn/site/api/_lib/admin-reads.ts`.
- Forbidden: an MCP tool of its own for Showdown; the MCP reaching the server directly.

**Touches:** `pkmn/showdown/`, `pkmn/site/api/`, `docs/pkmn/site/explanation/mcp.md`, `docs/pkmn/showdown/`
**After:** Record a finished league battle and keep its log

## Moderate the private Showdown from the site and its MCP

This entry adds moderation to the admin endpoint and routes: kick, lock, room settings and announcements, for full admin reach ([Discovery → Product](discovery.md#product)).

**Do:**
- [ ] Add the moderation actions to the endpoint and the routes, each run as the calling admin's Showdown command so the server's own logs name them.
- [ ] Update `docs/pkmn/site/explanation/mcp.md` and `docs/pkmn/showdown/`.

**Acceptance:**
- Claude-run: `npm run gate`; through `pkmn-site-local`, kick a connected test player, lock and unlock them, change a room's setting and post an announcement, each seen in the local client.
- Human-run: none.
- Reuse: the endpoint and routes from "Read the live server and act on league games from the site and its MCP".
- Neighbors: the server's own moderation commands (`server/chat-commands/moderation.ts`).
- Forbidden: moderation that bypasses the server's commands.

**Touches:** `pkmn/showdown/`, `pkmn/site/api/`, `docs/pkmn/site/explanation/mcp.md`, `docs/pkmn/showdown/`
**After:** Read the live server and act on league games from the site and its MCP

## Choose a cloud host for the server

The server runs on `tom` for now, but the owner wants it off their own hardware, so the group's Showdown does not depend on them ([Discovery → Product](discovery.md#product)). It needs an always-on process holding websockets, which Vercel cannot hold, and the Enbraile bot's move off Cloudflare (2026-11-07) shows what woke-on-demand hosts cost in latency and money.

**Needs the author:**
- The monthly budget, and whether a host other than Cloudflare and Vercel is fine. To inform it, measure the server's memory and CPU on `tom` over a game night, then compare a few always-on options (a small VM, Fly.io, Railway and the like) on price, region near Frankfurt, and websocket support.

**Do:**
- [ ] Per the answer: deploy the same image there, point `Config.defaultserver` and the site's server URL at it, and retire the `tom` deployment.

**Acceptance:**
- Claude-run: the image runs on the new host; the client connects there; through `verify-site` against production, sign in and battle.
- Human-run: a game night on the new host; the owner removes the `dloez` manifests.
- Reuse: the image from "Run the private Showdown at showdown.enbraile.vip", unchanged.
- Neighbors: the Enbraile bot's hosting decisions ([The Enbraile Bot → Decisions](../../home/bot/explanation/bot.md#decisions)).
- Forbidden: a host-specific build of the image.

**Touches:** `pkmn/showdown/`, `.github/workflows/`, `docs/pkmn/showdown/`
**After:** Read the live server and act on league games from the site and its MCP
