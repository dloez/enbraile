# Private Showdown — Tasks

## Keep a free battle's replay on Upload

A player who presses Upload replay after a free battle gets it kept by the site ([Discovery → Product](discovery.md#product)). The server sends `addreplay` to the login server, and the site stores the log as it stores a league game's. Today the login-server route answers `addreplay`, like every act it does not know, with `actionerror` ("The site does not answer this Showdown request."), so Upload replay shows that error.

A free replay is listed nowhere but the link the battle room gives, and anyone signed in who reaches that link may open it ([Discovery → Product](discovery.md#product)).

**Do:**
- [ ] Handle `addreplay` in the login-server route, store the replay with the league's stored battles, and serve it on the replay page to any signed-in, allowed reader.
- [ ] `addreplay` comes from the server, not from a reader's browser, so the route's session read does not apply to it. Read upstream `server/loginserver.ts` for what the server sends with its own requests (its server id and `Config.servertoken`, or otherwise) and trust only that, with `SHOWDOWN_SECRET` as the token; check which host the server puts in the replay link it gives (`Config.routes`) so it lands on our replay page.
- [ ] Upload replay on a league or cup battle sends `addreplay` too: answer it with that game's stored replay rather than storing a second copy.

**Acceptance:**
- Claude-run: `npm run gate`, and the `pkmn/showdown` image builds; through `verify-site`, finish a free battle, press Upload replay, and open the link it gives; with `*.pokemonshowdown.com` blocked it still plays. Upload replay on a recorded league battle gives the game's own replay.
- Human-run: none.
- Reuse: the stored-battle table (`showdown_battle`, whose `match_id` is required today) and the replay page (`GET /api/showdown/replays/:id`, which opens a battle only to readers of its match page) of [The Private Showdown → Finished Battles](../../pkmn/showdown/explanation/showdown.md#finished-battles); a free replay needs a row with no match, so the table changes, with its migration and seed rows. Its required `outcome` holds only league outcomes (`pending`, `recorded`, `tie`, `notNext`, `refused`), so a free row needs one of its own or none. The admin reads over the table ([The Site's MCP Server → Reads for Admins](../../pkmn/site/explanation/mcp.md#reads-for-admins)) list stored battles by match in `GET /api/admin/league/:number` and read any one's log by id in `GET /api/admin/battles/:id/log`, so a free replay's log is read there as it stands.
- Neighbors: Showdown's `uploadReplay` (server `server/rooms.ts`).
- Forbidden: storing every free battle unasked.

**Touches:** `pkmn/showdown/`, `pkmn/site/api/`, `pkmn/site/shared/`, `pkmn/site/drizzle/`, `pkmn/site/scripts/seed.ts`, `pkmn/site/src/`, `docs/pkmn/site/`, `docs/pkmn/showdown/`, `docs/pkmn/index.md`

## Choose a cloud host for the server

The server runs on `tom` for now, but the owner wants it off their own hardware, so the group's Showdown does not depend on them ([Discovery → Product](discovery.md#product)). It needs an always-on process holding websockets, which Vercel cannot hold, and the Enbraile bot's move off Cloudflare (2026-11-07) shows what woke-on-demand hosts cost in latency and money.

**Needs the author:**
- The monthly budget, and whether a host other than Cloudflare and Vercel is fine. To inform it, measure the server's memory and CPU on `tom` over a game night, then compare a few always-on options (a small VM, Fly.io, Railway and the like) on price, region near Frankfurt, and websocket support.

**Do:**
- [ ] Per the answer: deploy the same image there. The image workflow (`.github/workflows/pkmn-showdown.yml`) builds `linux/arm64` alone on the arm runner, so an amd64 host needs that platform added. Point the client at it by setting the repository variable `SHOWDOWN_SERVER_HOST` and rerunning `pkmn-showdown-client.yml`, which writes `Config.defaultserver` (`client/configure.mjs`); point the site's server URL at it, revisit `SHOWDOWN_PROXY_IPS` for the new host's proxy, and retire the `tom` deployment. `showdown.enbraile.vip`'s CNAME to Vercel is the `DNSEndpoint` in the same `dloez` `showdown.yaml`, written by external-dns with `policy: upsert-only`: removing the manifests leaves the record in Cloudflare but no longer managed, so keep the `DNSEndpoint` (or move it) when the rest goes, and say so in [How to Deploy the Private Showdown](../../pkmn/showdown/how-to/deploy-showdown.md).

**Acceptance:**
- Claude-run: the image runs on the new host; the client connects there; through `verify-site` against production, sign in and battle.
- Human-run: a game night on the new host; the owner removes the `dloez` manifests.
- Reuse: the `server` target of `pkmn/showdown/Dockerfile`, as `pkmn-showdown.yml` builds it, unchanged.
- Neighbors: the Enbraile bot's hosting decisions ([The Enbraile Bot → Decisions](../../home/bot/explanation/bot.md#decisions)).
- Forbidden: a host-specific build of the image.

**Touches:** `pkmn/showdown/`, `.github/workflows/`, `docs/pkmn/showdown/`, `docs/pkmn/site/how-to/run-and-deploy-the-site.md`, `docs/pkmn/index.md`
