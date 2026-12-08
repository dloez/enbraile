# Private Showdown — Tasks

## Choose a cloud host for the server

The server runs on `tom` for now, but the owner wants it off their own hardware, so the group's Showdown does not depend on them ([Discovery → Product](discovery.md#product)). It needs an always-on process holding websockets, which Vercel cannot hold, and the Enbraile bot's move off Cloudflare (2026-11-07) shows what woke-on-demand hosts cost in latency and money.

**Needs the author:**
- The monthly budget, and whether a host other than Cloudflare and Vercel is fine. To inform it, measure the server's memory and CPU on `tom` over a game night, then compare a few always-on options (a small VM, Fly.io, Railway and the like) on price, region near Frankfurt, and websocket support.

**Do:**
- [ ] Per the answer: deploy the same image there. The image workflow (`.github/workflows/pkmn-showdown.yml`) builds `linux/arm64` alone on the arm runner, so an amd64 host needs that platform added. Since 2026-12-08 the client connects to `server.showdown.enbraile.vip` (the repository variable `SHOWDOWN_SERVER_HOST`, written into `Config.defaultserver` by `client/configure.mjs`), a blueprint resource on `casper` ([The Private Showdown → In Production](../../pkmn/showdown/explanation/showdown.md#in-production)). Point the client at the new host through that variable and a rebuild of the client's image (`pkmn-showdown-web.yml`); point the site's server URL at it (today the in-cluster Service), revisit `SHOWDOWN_PROXY_IPS` for the new host's proxy, and retire the `tom` deployment. `showdown.enbraile.vip` and `*.showdown.enbraile.vip` have records of their own in `casper`'s `dns.tf` since 2026-12-08, and the client is served from `tom` through `casper`, so moving the server leaves the client's name alone.

**Acceptance:**
- Claude-run: the image runs on the new host; the client connects there; through `verify-site` against production, sign in and battle.
- Human-run: a game night on the new host; the owner removes the `dloez` manifests.
- Reuse: the `server` target of `pkmn/showdown/Dockerfile`, as `pkmn-showdown.yml` builds it, unchanged.
- Neighbors: the Enbraile bot's hosting decisions ([The Enbraile Bot → Decisions](../../home/bot/explanation/bot.md#decisions)).
- Forbidden: a host-specific build of the image.

**Touches:** `pkmn/showdown/`, `.github/workflows/`, `docs/pkmn/showdown/`, `docs/pkmn/site/how-to/run-and-deploy-the-site.md`, `docs/pkmn/index.md`

## Review how a league battle opens and how long sign-in takes

Seen by the owner on a league night and again on 2026-12-08, the first night the client ran from `tom`:

- **An observer cannot join before both players are in.** The battle's room is made only when the second of its two players connects ([The Private Showdown → League Battles](../../pkmn/showdown/explanation/showdown.md#league-battles): `handlers.onRename` makes it once both are connected), so before that there is no room to watch, and a watcher who came early has to come back.
- **Each player sees Showdown's home for a few seconds before the battle.** Their sign-in renames the connection, the server asks the site `players/<id>`, and only then creates the battle and sends them into it.
- **Signing in takes a moment.** Each load of the client asks `/~~enbraile/action.php`, which now goes through `casper` and the tunnel to pkmn's API on `tom`, which asks home's `/api/me` in turn.

**Do:**
- [ ] Measure each step on production during a game: the client's `action.php` (from the browser's network panel and `showdown-web`'s log), pkmn's `players/<id>` as the server sees it (the server's log around "League game"), and the time from the second player's sign-in to the battle opening.
- [ ] Decide with the owner what to change, from what the measures show. Candidates: a waiting room per game that players and watchers can open before the battle exists (or opening the battle room as soon as the first player arrives, if Showdown allows a battle to wait for its second side); sending each player into the battle as soon as it is made rather than after the home view; and cutting `action.php`'s time (for instance, caching the reader home answers for a few seconds, or the cache on `casper` for the client's files).

**Acceptance:**
- Claude-run: the measured times before and after, and the server's and site's logs for one league game end to end.
- Human-run: on a league night, a watcher opens the match before both players are in and lands in the battle when it starts; the players go into the battle without lingering on the home view.
- Reuse: `handlers.onRename` and the admin endpoint in `server/config.js`; `startWhenReady` in `pkmn/site/api/_lib/showdown-ready.ts`.
- Neighbors: the site's match page (its Play and Watch links).
- Forbidden: a league battle any reader can join; starting a game's battle before both sixes are in.

**Touches:** `pkmn/showdown/server/`, `pkmn/site/api/_lib/showdown*.ts`, `docs/pkmn/showdown/`
**After:** the tom migration's "Clean up what the rest of the migration left behind"
