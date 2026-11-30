# Private Showdown — Tasks

## Put the private Showdown live

The owner ran [How to Deploy the Private Showdown](../../pkmn/showdown/how-to/deploy-showdown.md) through the `dloez` session on 2026-11-30, and the how-to now matches what `dloez` holds (external-dns writes the DNS record, the package is public). Checked then: the Funnel URL and `showdown.enbraile.vip` answer 200, sprites and cries load from the mirror, the signed-out `upkeep` and the replay rewrite answer as the how-to says, and with `SHOWDOWN_PROXY_IPS` set `/whois` on the admin account shows the global rank and a player's own address. What is left needs two players on production ([Discovery → Goal](discovery.md#goal)).

**Needs the author:**
- Play the two checks below on production with a second player, and say whether each passed, or what went wrong.

**Do:**
- [ ] Fix the how-to, or queue the code fix, for anything the owner reports did not work.

**Acceptance:**
- Claude-run: none.
- Human-run:
  - Two players, each signed in on `pkmn.enbraile.vip`, open `showdown.enbraile.vip` and finish a "[Gen 9] League Custom Game" challenge.
  - On a league game whose sixes are in, both press Play on Showdown on the match page: the battle starts with no challenge, and its end records the game with a Replay link.
- Reuse: [How to Deploy the Private Showdown](../../pkmn/showdown/how-to/deploy-showdown.md) as written.
- Neighbors: the Enbraile bot's deploy ([The Enbraile Bot → Deploying](../../home/bot/explanation/bot.md#deploying)).
- Forbidden: a secret, a tailnet name or a DNS target in the repository; a proxied (orange-cloud) DNS record.

**Touches:** `docs/pkmn/showdown/`, `docs/pkmn/site/how-to/run-and-deploy-the-site.md`, `docs/pkmn/index.md`

## Ship the client's mini Pokédex

The client build never makes `data/pokedex-mini.js` and `data/pokedex-mini-bw.js`, which the client page and the replay viewer load first: locally and on `showdown.enbraile.vip` both answer the client's `index.html` (checked 2026-11-30, `text/html`, 6–7 KB), so the viewer logs a script error and draws still `gen5` sprites rather than animated ones ([The Private Showdown](../../pkmn/showdown/explanation/showdown.md), the replay paragraph), and until the full `pokedex.js` arrives the client has no species data. Upstream makes them with `build-tools/build-minidex` (it writes both files from the server's data), which `node build full --no-update` in `pkmn/showdown/Dockerfile` does not run.

**Do:**
- [ ] Run the client's own minidex step in the `client-build` stage, from the pinned server's data the image already fetches, so both files are built; fail the build if either is missing.
- [ ] Update the replay paragraph and the client's build description in `docs/pkmn/showdown/explanation/showdown.md`.

**Acceptance:**
- Claude-run: the `client` and `client-local` targets build; `curl -sk https://localhost/data/pokedex-mini.js` answers JavaScript, not HTML; a stored replay opened on the local stack logs no script error and draws animated sprites.
- Human-run: after the client deploy, a replay on `showdown.enbraile.vip` shows animated sprites.
- Reuse: upstream `build-tools/build-minidex`; the existing `client-build` stage.
- Neighbors: `client/remote-teams.mjs`, the other build-time step.
- Forbidden: committing generated data files; a hand-written stand-in for the minidex.

**Touches:** `pkmn/showdown/Dockerfile`, `docs/pkmn/showdown/explanation/showdown.md`

## Show open games' team sheets in Showdown

In an open round or an open cup (`mode` `open`, `LEAGUE_MODES` in `pkmn/site/shared/league.ts`) each player may already see the other's team on the site, but in the battle Showdown's hover tooltip shows only what has been revealed. The owner wants the enemy team's whole set on hover in open games (owner, 2026-11-30). Showdown's own rule does it: "Force Open Team Sheets" (`forceopenteamsheets` in the pinned server's `data/rulesets.ts`) shows every Pokémon's species, item, ability and moves to both players at team preview, stats left out, and the client fills its tooltips from it (`showteam`). "Open Team Sheets" asks both players to accept, so the forced one fits a league rule.

**Do:**
- [ ] Add an open preset beside `SHOWDOWN_PRESET` in `pkmn/site/shared/showdown.ts` (the league preset's rules plus `Force Open Team Sheets`), registered in `pkmn/showdown/server/custom-formats.ts`.
- [ ] Start a ready game in the open preset when its round's or cup's mode is `open`, and in the plain preset when `closed`: the site's ready answer (`pkmn/site/api/_lib/showdown.ts`) carries the format, and the battle's room id (`showdownBattleRoom`) and `gameOfRoom` must read both presets, so a finish is still recorded and the stored-battle rule still holds.
- [ ] Write it into `docs/pkmn/series/1/reference/rules.md` (open games show both team sheets on Showdown) with its dated decision in `docs/pkmn/series/1/explanation/competition-format.md`, and update `docs/pkmn/showdown/explanation/showdown.md` and the match page's clauses line in `docs/pkmn/site/explanation/site.md` if it names the format.

**Acceptance:**
- Claude-run: `npm run gate`; the server image builds and `Dex.formats.get` finds both presets, the open one with `forceopenteamsheets`; on a local stack an open round's game starts in the open preset and a closed round's in the plain one, and each finish records its game.
- Human-run: in an open game, hovering an enemy Pokémon in Showdown shows its item, ability and moves from turn one.
- Reuse: `SHOWDOWN_CLAUSES` and the existing preset; `readyGame` and `cupModeOf` for the mode.
- Neighbors: the Terastal Clause change (one more rule on the preset).
- Forbidden: revealing stats (EVs, IVs) to the opponent; a second room-id scheme that the finish route cannot map back to its game.

**Touches:** `pkmn/site/shared/showdown.ts`, `pkmn/showdown/server/`, `pkmn/site/api/_lib/showdown.ts`, `pkmn/site/api/_lib/match.ts`, `docs/pkmn/series/1/`, `docs/pkmn/showdown/explanation/showdown.md`, `docs/pkmn/site/explanation/site.md`
**After:** Ship the client's mini Pokédex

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
**After:** Put the private Showdown live
