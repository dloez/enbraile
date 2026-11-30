# Private Showdown — Tasks

## Put the private Showdown live

The deploy landed built but not live (cf6d53f): its steps need accounts the repository does not hold, so they are the owner's, in [How to Deploy the Private Showdown](../../pkmn/showdown/how-to/deploy-showdown.md). The landed entry's human-run checks left the queue with it; this entry holds them until a game night can be played on the private Showdown ([Discovery → Goal](discovery.md#goal)).

The owner's `dloez` repository moved past the how-to on 2026-11-30: it holds `homelab/apps/tom/showdown.yaml` and `homelab/clusters/tom/showdown-image-automation.yaml`, a Flux commit rolling out the image built from 568107d, and an external-dns install (`homelab/infrastructure/platform/config/external-dns.yaml`, `sources: crd`, `policy: upsert-only`, `domainFilters: enbraile.vip`) with a `DNSEndpoint` in `showdown.yaml` that makes `showdown.enbraile.vip`'s CNAME to Vercel. The how-to still has the record made by hand.

**Needs the author:**
- Have you run How to Deploy the Private Showdown, steps 1 to 10 (the production key pair and `SHOWDOWN_SECRET`, the Funnel tag and key, the 1Password item, the `dloez` manifests, the first image, the Vercel project, the DNS record, the sprite and sound mirror from [How to Mirror Showdown's Sprites and Sounds](../../pkmn/showdown/how-to/mirror-showdown-assets.md) with `SHOWDOWN_ASSETS_URL`, the repository variables, the site's redeploy, and `SHOWDOWN_PROXY_IPS`)? Say when, and which step failed if one did.

**Do:**
- [ ] Bring [How to Deploy the Private Showdown](../../pkmn/showdown/how-to/deploy-showdown.md) in line with what `dloez` now holds; this needs no answer from the owner:
  - Step 7's DNS record is no longer added by hand in Cloudflare: it is a `DNSEndpoint` in `homelab/apps/tom/showdown.yaml` (CNAME `showdown.enbraile.vip` to the target `npx vercel api /v6/domains/showdown.enbraile.vip/config` gives as `recommendedCNAME`), which the cluster's external-dns writes with its Cloudflare token. As `dloez` stands at 528e456, that token is the 1Password item `Cloudflare - Cert Manager Token` (reused, "reuse the cert-manager cloudflare token for external-dns"), needing Zone:Read and DNS:Edit on `enbraile.vip`. external-dns does not proxy a record unless asked, so the record stays DNS-only; never set its proxied property. Drop the Prerequisites' "Cloudflare `enbraile.vip` zone" in favour of the external-dns install.
  - So the Vercel project (step 6) comes before the `dloez` push (step 4), since the `DNSEndpoint` needs its CNAME target. Renumber, and fix every reference to a step number: `showdown.md` (step 9, The Site's Reach into the Server), `run-and-deploy-the-site.md` (step 9, the env table) and the how-to's own cross-references.
  - Step 4.2's file is `homelab/clusters/tom/showdown-image-automation.yaml`, and its update path is dj's directory-wide `homelab/apps/tom`, not the one file.
  - Step 5: the `ghcr.io/dloez/enbraile-showdown` package is made public, like `enbraile-dj-bot` (neither manifest has a pull secret); the Troubleshooting row "The pod is stuck pulling its image" says the same.
  - [The Private Showdown → What Is in `pkmn/showdown/`](../../pkmn/showdown/explanation/showdown.md#what-is-in-pkmnshowdown) says only the amd64 build has been run; the image workflow's arm64 build has now run and rolled out on `tom`.
  - Write no tailnet name, address, CNAME target or other id into the repository.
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
- Forbidden: a secret, a tailnet name or a DNS target in the repository; a proxied (orange-cloud) DNS record.

**Touches:** `docs/pkmn/showdown/`, `docs/pkmn/site/how-to/run-and-deploy-the-site.md`, `docs/pkmn/index.md`

## Leave a game whose battle is stored out of the server's league answer

A finish the site stores but does not record (`tie`, `refused`, or `pending` mid-record; [The Private Showdown → Finished Battles](../../pkmn/showdown/explanation/showdown.md#finished-battles)) leaves its game ready, and the rules leave it to an admin ([Rules → The League](../../pkmn/series/1/reference/rules.md#the-league)). Yet `GET /api/showdown/players/<id>` (`playable` and the route in `pkmn/site/api/_lib/showdown.ts`) still lists that game, since it filters only on `readyGame` and a match without a result. The server's `made` set keeps it from being made again only until the server restarts ([The Private Showdown → Decisions](../../pkmn/showdown/explanation/showdown.md#decisions), "A battle the server made is not made again until it restarts"), and every new image Flux rolls out is a restart. After one, the players' next connection starts a second battle under the same room id, and its finish is answered `{"ok":true,"stored":false}` and dropped: a whole game played with no result and no log kept. The site already refuses an admin's start again for a stored battle (`showdown-admin.ts`, "This game's battle is already stored"); the league answer must follow the same rule.

**Do:**
- [ ] In the `players/<id>` answer, leave out of `games` and `watch` a game whose battle id (`battleId(showdownBattleRoom(match, number))`) has a `showdown_battle` row, so the server neither makes nor lets anyone watch a battle the site would swallow. The site's ask after a move (`startWhenReady`) then gets the server's 404 (`notReady`) for it, as it already handles.
- [ ] Update [The Private Showdown](../../pkmn/showdown/explanation/showdown.md): League Battles' `games` bullet, the "One battle per game" rule, and the Decisions line on a made battle, so a restart no longer reads as lifting the rule for a stored battle.

**Acceptance:**
- Claude-run: `npm run gate`; through `verify-site` without the browser, on the local stack, post a tie finish for a ready seeded game to `POST /api/showdown/battles` with the secret, then `GET /api/showdown/players/red` with the secret no longer lists that game; restart the `showdown` service, connect Red and Blue, and no battle opens for it; an admin's record through Edit then makes the next game ready, and it starts.
- Human-run: none.
- Reuse: the stored-battle check of `showdownAdmin`'s start route; `battleId` and `gameOfRoom` in `api/_lib/showdown.ts`.
- Neighbors: `onBattleEnd` and `startLeagueGame` in `pkmn/showdown/server/config.js`, unchanged.
- Forbidden: persisting the server's `made` set; recording a tie.

**Touches:** `pkmn/site/api/_lib/showdown.ts`, `docs/pkmn/showdown/explanation/showdown.md`

## Show an admin the battles a finish left to them

A finish stored as `tie`, `notNext` or `refused` is "left to an admin" ([The Private Showdown → Finished Battles](../../pkmn/showdown/explanation/showdown.md#finished-battles)), and the discovery's Observability counts on "a game without a stored battle" showing a lost finish. Nothing the site serves shows either: only the replay page reads `showdown_battle`, the admin league record (`GET /api/admin/league/:number`, `pkmn/site/api/_lib/admin-reads.ts`) has no stored battle, and the local how-to's troubleshooting sends an admin to the database row. The owner set the MCP's reach to cover the stored logs ([Discovery → Product](discovery.md#product)), and the MCP reaches the league through that admin read ([The Site's MCP Server → Reads for Admins](../../pkmn/site/explanation/mcp.md#reads-for-admins)).

**Do:**
- [ ] In `GET /api/admin/league/:number`, give each match its stored battles: battle id, game number, `outcome`, winner, each side's Pokémon left, when it ended, and its replay link (`replayUrl`), so a game played on the private Showdown and recorded shows its battle, and a stored battle that was not recorded shows why.
- [ ] Let an admin read a stored battle's log as text (the replay page answers HTML), through an admin read beside it; choose and record where.
- [ ] Update [The Site's MCP Server → Reads for Admins](../../pkmn/site/explanation/mcp.md#reads-for-admins), the server's instructions in `api/_lib/mcp.ts` if the read's summary there changes, [The Private Showdown → Finished Battles](../../pkmn/showdown/explanation/showdown.md#finished-battles) ("Or left to an admin" names where the admin finds it), and the local how-to's troubleshooting row that reads the `showdown_battle` row.

**Acceptance:**
- Claude-run: `npm run gate`; through `verify-site` without the browser, as the admin, `GET /api/admin/league/1` shows the seeded Gym 1 game 1's stored battle as `recorded`, and a tie finish posted with the secret shows as `tie`; the log read gives the seeded stand-in log; as Red, both answer 403.
- Human-run: none.
- Reuse: the admin league read and its `person` and `at` helpers; `battleLogKey`, `replayUrl` and the file store's `readObject`.
- Neighbors: the replay page (`GET /api/showdown/replays/:id`), unchanged.
- Forbidden: a page or MCP tool of its own; showing a stored battle to a player through the admin read.

**Touches:** `pkmn/site/api/_lib/admin-reads.ts`, `pkmn/site/api/_lib/showdown.ts`, `pkmn/site/api/_lib/mcp.ts`, `docs/pkmn/site/explanation/mcp.md`, `docs/pkmn/showdown/explanation/showdown.md`, `docs/pkmn/showdown/how-to/run-showdown-locally.md`

## Give the Showdown admin routes and client variables one owning doc each

Two facts landed in two docs. The site's `/api/showdown/admin/…` routes are listed in full both in [The Private Showdown → The Site's Reach into the Server](../../pkmn/showdown/explanation/showdown.md#the-sites-reach-into-the-server) and in [The Site's MCP Server → The Live Showdown Server](../../pkmn/site/explanation/mcp.md#the-live-showdown-server), whose table already words them differently (start again "once it has ended or was ended", while the server also starts one that was never made) and says they need only `SHOWDOWN_SERVER_URL`, while they answer 503 without `SHOWDOWN_SECRET` too. And [How to Deploy the Vercel Projects](../../general/how-to/deploy-vercel-projects.md) names the client workflow's repository variables as two, `SHOWDOWN_VERCEL_PROJECT_ID` and `SHOWDOWN_SERVER_HOST`, while the workflow now also fails without `SHOWDOWN_ASSETS_URL`, which [The Private Showdown → In Production](../../pkmn/showdown/explanation/showdown.md#in-production) owns.

**Do:**
- [ ] Keep the route table in `showdown.md`, and cut `mcp.md`'s section to what the MCP needs: that the live server is reached through those admin routes, with the link, and the decision line it already has.
- [ ] In `deploy-vercel-projects.md`, link the variables' owning section rather than naming a partial list.

**Acceptance:**
- Claude-run: `grep -rn 'showdown/admin' docs/` finds the full list in `showdown.md` alone; every link and anchor touched resolves.
- Human-run: none.
- Reuse: [How to Write Documentation](../../general/how-to/write-documentation.md)'s one-owner rule.
- Neighbors: the MCP server's instructions in `pkmn/site/api/_lib/mcp.ts`, which are code and stay.
- Forbidden: changing what any route does.

**Touches:** `docs/pkmn/site/explanation/mcp.md`, `docs/pkmn/showdown/explanation/showdown.md`, `docs/general/how-to/deploy-vercel-projects.md`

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
- Reuse: the stored-battle table (`showdown_battle`, whose `match_id` is required today) and the replay page (`GET /api/showdown/replays/:id`, which opens a battle only to readers of its match page) of [The Private Showdown → Finished Battles](../../pkmn/showdown/explanation/showdown.md#finished-battles); a free replay needs a row with no match, so the table changes, with its migration and seed rows.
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
