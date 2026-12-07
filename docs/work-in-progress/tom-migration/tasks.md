# tom Migration — Tasks

The order is the agent's proposal of 2026-12-07, reasoned from what each entry needs ([Discovery → Where Things Run](discovery.md#where-things-run)); the owner can reorder it. The front door is built and verified ([Discovery → The Front Door as Built](discovery.md#the-front-door-as-built)). Exposing any hostname below is one blueprint entry in `dloez`'s `homelab/apps/tom/pangolin.yaml` and one line in `casper`'s `dns.tf`, in one pull request, as `docs/homelab/how-to/expose-service-through-casper.md` in `dloez` says. Never look a new name up before its record exists.

## Run the load check against pkmn's staging API

Staging runs the agreed profile, on `tom` through `casper`, with test players.

The profile the owner agreed to (2026-12-07): a league night. Six players at once for 10 minutes, each with a match page open asking the league clock at the page's own pace and reloading it when the clock moves, while games are recorded; one save upload during it. The agent adds the quiz with every player answering, the busiest thing the site does, as a second pass, since a heavier check costs nothing ([Discovery → Anchor Areas](discovery.md#anchor-areas)).

**Do:**
- [ ] Test players added to the copied series on freshly converted files: their identities made at home (its `DEV_SIGN_IN` test route is off on staging, so a home script run on home's converted file, written here if none fits) and their pkmn rows beside them, which are then loaded onto staging's volumes as before ([Discovery → Storage](discovery.md#storage): scripts never run against a live database). They sign in through home's staging test sign-in, turned on (`DEV_SIGN_IN=1`) for the run only.
- [ ] Run the profile, then turn the test sign-in off again.
- [ ] Record medians, failures and each pod's memory and CPU in the hosting doc, beside the spike's timings against Postgres.

**Acceptance:**
- Claude-run:
  - The run's medians and failure count, per route.
  - Each pod's memory and CPU from the kubelet's `/stats/summary` (the Metrics API is not installed, so `kubectl top` fails).
  - After the run, the test sign-in answers `404` on staging.
- Human-run: the owner turns the test sign-in on and off in staging's secret, and reads `casper`'s load during the run.
- Reuse: `scripts/accounts.ts`; the profile from the entry before.
- Neighbors: [The pkmn Site → Performance](../../pkmn/site/explanation/site.md#performance).
- Forbidden: the test sign-in left on; running it against production.

**Touches:** `docs/general/explanation/hosting.md`

## Decide how the frontends leave Vercel and what serves their static files

The owner's end goal is to be outside Vercel entirely, with the static files behind a CDN that is not blocked during LaLiga matches ([Discovery → Where Things Run](discovery.md#where-things-run)). The blocks hit shared addresses: Cloudflare's, Vercel's and Bunny's ranges have all been blocked, and only an address of our own has not ([Discovery → The Front Door](discovery.md#the-front-door)). Staging already serves pkmn's frontend from `tom`: nginx with pre-compressed files, the same origin as the API, through `casper`.

**Needs the author:**
- How are the frontends served once off Vercel? Recommended, in two steps.
  - At each app's cutover its frontend moves with its API, served from `tom` beside it under the app's own hostname, as staging does. The page and the API then share an origin, so there is no CORS, no rewrite and no second hostname for the callers that name `pkmn.enbraile.vip/api` today, and the question of rewritten callers' addresses goes away ([Decide how callers that came through a Vercel rewrite reach pkmn's API](#decide-how-callers-that-came-through-a-vercel-rewrite-reach-pkmns-api)). The cutover becomes one DNS change per hostname, from Vercel to `casper`.
  - Then `casper` plays the CDN's part for static files: a cache in front of `tom` on the server in Madrid, for the hashed, immutable files, so they stop crossing the home uplink after the first request. It is one location with an address of our own, which no shared CDN can offer and which is the only thing the blocks have spared. A commercial CDN is the alternative: more locations, which six players in Spain do not need, on shared addresses that can be blocked on a match day.
- Which frontends, and when: pkmn and home at their cutover; zombies, the DJ panel and the Showdown client's static site at theirs, or together afterwards.

**Do:**
- [ ] Record the answer, dated, in [Discovery → Where Things Run](discovery.md#where-things-run) and [Discovery → Calling the API](discovery.md#calling-the-api), and rewrite the cutover entry and the entries after it to match: the frontend's image and manifests, the hostnames that move from Vercel to `casper`, what happens to each Vercel project, and an entry for the cache on `casper`.

**Acceptance:**
- Claude-run: none.
- Human-run: the owner answers.
- Reuse: staging's `web.Dockerfile` and `nginx.conf`.
- Neighbors: the cutover entry.
- Forbidden: a CDN on shared addresses chosen without the owner knowing the block risk.

**Touches:** `docs/work-in-progress/tom-migration/`

## Decide how callers that came through a Vercel rewrite reach pkmn's API

The request limits count a request without a known reader by its client address ([The pkmn Site → Decisions](../../pkmn/site/explanation/site.md#decisions)). Traefik on `casper` drops the `X-Forwarded-For` a rewrite on Vercel sends, so everything a rewrite carries arrives from a few Vercel addresses: the Showdown client's `/~~enbraile/action.php`, and `pkmn.enbraile.vip/api/*` if that rewrite stays for the callers other than the page ([Discovery → Calling the API](discovery.md#calling-the-api)).

**Needs the author:**
- What address should pkmn's API count such a request by? Signed-out requests through a rewrite would share one budget of 30 at once and 1 a second per Vercel address, and a signed-in reader whose cookie the site has not seen in the last 30 s is refused too once that address is spent, a player opening the Showdown client included; home's sign-in limiter sees those addresses as well. Recommended: every caller calls the API's own host directly, as the page will, so no rewrite carries API traffic: the Showdown client's login server address, the MCP's URL in `.mcp.json` and the OAuth metadata all name the API's host. The alternative: trust Vercel's addresses at Traefik (`forwardedHeaders.trustedIPs`), but Vercel publishes no fixed list.

**Do:**
- [ ] Record the answer, dated, in [Discovery → Calling the API](discovery.md#calling-the-api), and adjust the cutover entry's inventory of callers to match.

**Acceptance:**
- Claude-run: none.
- Human-run: the owner answers.
- Reuse: none.
- Neighbors: the cutover entry's inventory of `pkmn.enbraile.vip/api` callers.
- Forbidden: a cutover that leaves API traffic on a rewrite without this answered.

**Touches:** `docs/work-in-progress/tom-migration/discovery.md`

## Cut home and pkmn over to tom

Production moves in one window: home's and pkmn's APIs and data move to `tom` together, each to its own database, the sign-in split done in the conversion. There is no rollback to Vercel ([Discovery → Anchor Areas](discovery.md#anchor-areas), Idempotency & rollback): what remains, for as long as Neon is kept, is the final Neon dump and Neon's own state at the freeze.

**Before it, outside this queue (owner, in `dloez`):** Longhorn's recurring backups of `tom`'s volumes to B2 run, and one restore has been tested: restored to a spare volume, the database opened, its integrity check passed ([Discovery → Backups](discovery.md#backups)). Production data must not land on `tom` before that.

**Do:**
- [ ] Production's 1Password items are created with normal titles (`<Service> - <Purpose>`) and descriptive fields, Backblaze values as `b2-…` ([Clean up after pkmn's cutover](#clean-up-after-pkmns-cutover)), and the manifests read them under those names from the start.
- [ ] Before the window, inventory every caller of `pkmn.enbraile.vip/api` and `/.well-known` and decide each one, per [Discovery → Calling the API](discovery.md#calling-the-api):
  - the page;
  - the Showdown client's two rewrites (`pkmn/showdown/client/vercel.json`);
  - the server's `SHOWDOWN_LOGIN_SERVER`;
  - `.mcp.json`;
  - the MCP's OAuth metadata and consent check (`api/_lib/oauth.ts`'s `siteOrigin`).

  Agent's proposal: the page calls the API host, and a rewrite carries the rest. Check that the rewrite carries the cookie, with the `curl` in [How to Deploy the Private Showdown](../../pkmn/showdown/how-to/deploy-showdown.md), Verification.
- [ ] Home's production name, such as `api.enbraile.vip`. Agent's proposal, to verify here: `enbraile.vip/api/*` becomes a Vercel rewrite to it, so Better Auth's `baseURL` (`https://enbraile.vip`) and the Discord callback stay as they are. Zombies' and the DJ panel's `ROOT_URL` point straight at the new name until they move.
- [ ] pkmn's production name, such as `api.pkmn.enbraile.vip`, and the frontend built with it.
- [ ] Write the window's runbook as a how-to beside the hosting doc, before the window. The steps:
  1. Announce the window.
  2. Freeze writes on Neon. Agent's proposal, rehearsed on Neon's `dev` branch before the window: `ALTER ROLE … SET default_transaction_read_only = on` for the role the apps use, then end that role's open connections (`pg_terminate_backend`), since the setting applies only to new sessions and the functions keep pooled ones. Reads still answer and every write fails.
  3. Take the final `pg_dump` of pkmn's Neon database, restore it into a throwaway local Postgres, and run both conversion scripts: home's with sessions, pkmn's. The admins' `credential` accounts and the MCP's codes and tokens go to whichever file the admin decision put them in, so the MCP's clients stay valid.
  4. Load each file onto its production volume with the Deployment at 0, then scale to 1.
  5. Deploy home's Vercel project with the rewrite, and pkmn's as a frontend-only build with the API host variable and the rewrites the inventory kept. `pkmn/site/vercel.json` loses `api/index.ts`'s function, `crons` and `db:migrate`; `api/index.ts` goes.
  6. Resume the Vercel deploy workflows as the landing decision said.
- [ ] Keep `BETTER_AUTH_SECRET`, `DISCORD_*` and the Showdown keys the same on `tom` as on Vercel, so no one is signed out and the MCP's clients stay valid. `S3_*` keeps pointing at `pkmn-site-enbraile` on B2.
- [ ] Update every doc that says the APIs run on Vercel Functions or that data lives on Neon: [The pkmn Site](../../pkmn/site/explanation/site.md) (intro, Stack, Data and Storage, Hosting and Deploys), [How to Run and Deploy the Site](../../pkmn/site/how-to/run-and-deploy-the-site.md), [The Root Site](../../home/site/explanation/site.md), [The Private Showdown → In Production](../../pkmn/showdown/explanation/showdown.md#in-production) and its deploy how-to if the rewrites changed, [How to Deploy the Vercel Projects](../../general/how-to/deploy-vercel-projects.md), and `pkmn/site/CLAUDE.md`'s API rule.

**Acceptance:**
- Claude-run:
  - `npm run gate` in `pkmn/site/` and `home/site/`.
  - In the rehearsal on Neon's `dev` branch and again in the window: after the freeze, a write through the live site fails, and a row count per table taken right after the freeze equals the one taken from the final dump.
  - Row counts per table match between the final dump and the converted files, and every pkmn `user` ID exists in home's.
  - After the window, through `verify-site` against production as the admin: the series page, a PC, the match page and an upload. `site_get` of `series` through the `pkmn-site` MCP.
  - `curl` of `/~~enbraile/action.php` with a session cookie answers `"loggedin":true`.
  - Vercel's function logs show no pkmn or home API calls after the window, and pkmn's Vercel project has no cron.
- Human-run:
  - The backups prerequisite above holds, checked before the freeze.
  - The owner and a second player stay signed in across the window, sign in from Discord on `enbraile.vip`, and open pkmn, zombies and DJ.
  - They play a league game on the private Showdown and see it recorded.
  - They do a game night.
  - During a LaLiga match, the site still loads.
- Reuse: the staging manifests, images and conversion scripts; the file loading of the staging entries.
- Neighbors: the private Showdown's production setup ([How to Deploy the Private Showdown](../../pkmn/showdown/how-to/deploy-showdown.md)).
- Forbidden:
  - production data on `tom` before the backups prerequisite holds;
  - deleting Neon or the final dump;
  - the Vercel cron left running against the frozen Neon, whose sweep would delete files uploaded on `tom` that Neon does not name;
  - changing `BETTER_AUTH_SECRET`;
  - a proxied DNS record.

**Touches:** `pkmn/site/`, `home/site/`, `pkmn/showdown/client/vercel.json`, `.mcp.json`, `.github/workflows/`, `docs/pkmn/site/`, `docs/home/site/`, `docs/pkmn/showdown/`, `docs/general/`, `docs/index.md`
**After:** Run the load check against pkmn's staging API; Decide how callers that came through a Vercel rewrite reach pkmn's API; Decide how the frontends leave Vercel and what serves their static files

## Clean up after pkmn's cutover

What home's and pkmn's move made obsolete, removed straight after their cutover rather than at the end of the migration, so staging and the oddly named secrets do not linger while zombies is ported (the agent's split, left to it by the owner, 2026-12-07). Each item is listed with where it lives before anything is deleted, so the owner sees the list first.

**Do:**
- [ ] List, then remove with the owner's yes:
  - Vercel: the environment variables of home's and pkmn's moved APIs (`DATABASE_URL`, `S3_*`, `CRON_SECRET`, `BETTER_AUTH_*`, `DISCORD_*` and the like) and their functions' leftovers; the projects stay, serving the frontends.
  - GitHub: repository secrets, variables and workflow steps that only home's and pkmn's Vercel Functions used, and the staging frontend image's build in `.github/workflows/pkmn-api.yml`.
  - DNS records under `enbraile.vip` that pointed at Vercel for home's and pkmn's APIs, if any remain.
  - UpCloud and Pangolin: test resources, throwaway servers or backups, firewall rules opened for a test.
  - Hetzner: the project `casper` and its API token, left from the first choice of provider, with their 1Password item.
  - `tom`: test pods and copies of production data made for the staging runs.
  - 1Password: staging secrets, and tokens made for one-off copies, in the `Homelab - Tom` and `Homelab - Casper` vaults and the owner's own.
- [ ] Take staging down, since nothing keeps it after the cutover (owner, 2026-12-07: localhost and production are enough): in `dloez`, the namespaces `home-staging` and `pkmn-staging` with their volumes and image automation, their blueprint entries, their three hostnames in casper's `dns.tf`, the scratch bucket `dloez-tom-pkmn-staging` (emptied first) and its key, and the staging frontend image's build in `.github/workflows/pkmn-api.yml`; the certificates Traefik holds for those hostnames, as `dloez`'s how-to for removing a hostname says; the 1Password items `Enbraile - Home API Staging` and `Enbraile - Pkmn API Staging`.
- [ ] Discord, in the `Enbraile` application's OAuth2 redirects: remove every redirect nothing signs in through any more (owner, 2026-12-07). After the cutover that is staging's `https://api-staging.enbraile.vip/api/auth/callback/discord` once staging is taken down, and any older callback still listed beside production's; list what is registered first and keep the one production uses. With them go the copies of the client secret and of `BETTER_AUTH_SECRET` left in Vercel's environment variables and in the untracked `home/site/.env.production.local`, and staging's own 1Password item when staging goes.
- [ ] Give every 1Password item a normal title, `<Service> - <Purpose>` as `dloez`'s conventions name them, in place of the hyphenated ones (owner, 2026-12-07: do it at the end of the migration, or whenever one is touched before then, even if it costs a commit that only renames). Known today in `Homelab - Tom`: `discord-bot-enbraile` and `showdown-enbraile`; any item this migration adds is created with a normal title from the start (`Enbraile - Home API Staging` was). A rename is one change in two places at once: the item's title in 1Password and the `remoteRef` keys that read it in `dloez`'s manifests, then the docs here that name it ([How to Run and Deploy the Bot](../../home/bot/how-to/run-and-deploy-the-bot.md), [How to Deploy the Private Showdown](../../pkmn/showdown/how-to/deploy-showdown.md)).
- [ ] Name secret fields for what they are, as the items are (owner, 2026-12-07): a field holding a Backblaze value is `b2-<what>` (`b2-key-id`, `b2-application-key`, `b2-region`), as the bot's item already names them, never a bare `key-id` or `application-key`, which could be anything in an item that is not about Backblaze. New items and fields follow this from now on. Existing ones are renamed here, after the unused secrets are cleared, or earlier whenever one is touched during the migration: today `key-id`, `application-key` and `region` in `Enbraile - Pkmn API Staging` (staging's item goes with staging, so only if it outlives it), and any other field found the same way. A rename changes the field in 1Password and the `remoteRef` that reads it in `dloez` in the same moment.
- [ ] Say what was kept and why, in the owning docs.

Not ours: the test resource's certificate left on `casper` is a task in `dloez`'s backlog.

**Acceptance:**
- Claude-run: the list written before any removal; after it, every hostname the docs name resolves and answers, `grep -rn` over the docs of both repositories finds no name that was removed, and no manifest in `dloez` reads a hyphenated item title or a bare Backblaze field name.
- Human-run: the owner removes what only their accounts reach (1Password, Cloudflare, UpCloud, Hetzner, Backblaze, Vercel, Discord) and confirms each; after each rename, the cluster's ExternalSecrets still read `SecretSynced`.
- Reuse: `dloez`'s how-to for removing a hostname.
- Neighbors: "Cut home and pkmn over to tom".
- Forbidden: deleting anything not on the list the owner approved; taking staging down before production has run on `tom` for the days the cutover entry asks; removing a backup bucket, the state bucket or their keys; Neon, which zombies still uses.

**Touches:** `*`
**After:** Cut home and pkmn over to tom

## Run zombies on SQLite on the local stack

Zombies moves to its own SQLite file, the same port as pkmn's ([Discovery → Storage](discovery.md#storage)). With one process, its six `pg_advisory_xact_lock` sites (`maps.ts`, `runs.ts`, `coach.ts`) and the coach's lease row (`acquire` and `release` in `coach.ts`) become in-process locks keyed the same way. Map images move from `bytea` to blobs.

**Do:**
- [ ] In the same change as the first ported commit, stop zombies's Vercel deployments by taking the `push` trigger out of `.github/workflows/zombies-site.yml` (keeping `workflow_dispatch`), so production keeps its last Vercel build until the cutover ([Discovery → Landing the Ported Code](discovery.md#landing-the-ported-code)).
- [ ] `api/_lib/db.ts` and `schema.ts` on the spike's driver, with a new migration baseline run at process start; the 12 transactions, the `for("update")` in `runs.ts`, the identity keys and the raw SQL (`runs.ts`'s `jsonb` unions) ported.
- [ ] One in-process lock per key in place of each advisory lock and of the lease; a reply still waits at most as long as today ([The Zombies Site → Decisions](../../zombies/site/explanation/site.md#decisions)).
- [ ] `compose.yaml` drops Postgres; the scripts keep going through the API.
- [ ] Apply the [Discovery → Landing the Ported Code](discovery.md#landing-the-ported-code) answer to `zombies-site.yml`.
- [ ] Update [The Zombies Site](../../zombies/site/explanation/site.md) where it names Postgres, advisory locks or the lease.

**Acceptance:**
- Claude-run: `npm run gate` in `zombies/site/`; on the local stack with `DEV_USER_ID`, the maps page and a run's page load, two members asking at once get one reply each in turn, and an import of a map replaces its images.
- Human-run: none; nothing is deployed.
- Reuse: pkmn's port and `sqlite-spike.md`.
- Neighbors: `pkmn/site/api/_lib/db.ts` after its port.
- Forbidden: a lock kept in the database; a change to production on Vercel.

**Touches:** `zombies/site/`, `.github/workflows/zombies-site.yml`, `docs/zombies/site/`
**After:** Cut home and pkmn over to tom

## Move zombies' API to tom and cut it over

Zombies' API runs on `tom`, staging first, then a cutover with the same freeze as pkmn's.

**Do:**
- [ ] A container with the entry point pattern of home and pkmn, `.github/workflows/zombies-api.yml`, manifests in `dloez` (a `longhorn-encrypted` volume, `Recreate`), a staging name and then a production name behind Pangolin.
- [ ] `zombies/site/scripts/from-postgres.ts`, as pkmn's, `bytea` to blobs.
- [ ] `ROOT_URL` and the bot's URL in-cluster. Check that the `waitUntil` fallback lets the bot request finish on Node ([The Zombies Site → Decisions](../../zombies/site/explanation/site.md#decisions)).
- [ ] `GET /api/images/<sha-256>` loses Vercel's CDN. Check that the browser's cache still serves repeat loads, and measure a map page's first load against today's figures ([The Zombies Site → Load Time](../../zombies/site/explanation/site.md#load-time)).
- [ ] The frontend calls the API host, as pkmn's does.
- [ ] The cutover: freeze zombies' Neon role read-only and end its open connections as pkmn's runbook does, convert the final dump, load it, deploy the frontend.
- [ ] Update [The Zombies Site → Hosting](../../zombies/site/explanation/site.md#hosting) and every other part of it that names Vercel Functions or Neon, `delete-run`'s note on Neon's restore included.

**Acceptance:**
- Claude-run: `npm run gate` in `zombies/site/`; after the freeze a write through the live site fails; the maps page and a run's page load through the browser against production; `npm run runs` lists the attempts; row counts match the final dump.
- Human-run: the owner plays a coached run on production and hears the coach's spoken lines.
- Reuse: pkmn's workflow, manifests, conversion script and runbook.
- Neighbors: `pkmn/site`'s container.
- Forbidden: deleting the Neon project in this entry.

**Touches:** `zombies/site/`, `.github/workflows/zombies-api.yml`, `docs/zombies/site/`
**After:** Run zombies on SQLite on the local stack

## Serve pkmn's files from a bucket store on tom

pkmn's files move from B2 to a bucket store on `tom`, with B2 as their backup through Longhorn's backups of the store's volume ([Discovery → Files](discovery.md#files)). Nothing before this entry depends on it, so it runs whenever the owner wants it after the cutover. Browsers keep uploading and downloading straight from the bucket with presigned URLs, and the code keeps its `S3_*` variables.

**Do:**
- [ ] The store (owner, in `dloez`): PGSTY Silo, as [storage → A. An S3-compatible Store on tom](storage.md#a-an-s3-compatible-store-on-tom) proposes, on a `longhorn-encrypted` volume that Longhorn's recurring backups cover. A bucket named like production's, a key limited to it, and the CORS rule B2 has: `PUT`, `GET` and `HEAD`, headers `*`, `ETag` exposed, max age 3600, for origin `https://pkmn.enbraile.vip` ([How to Run and Deploy the Site](../../pkmn/site/how-to/run-and-deploy-the-site.md), step 6).
- [ ] A hostname such as `files.pkmn.enbraile.vip` to its S3 port. Any global size cap on `casper` must let a 16 MiB part through: parts are at least 16 MiB, four at once (`pkmn/site/shared/upload.ts`).
- [ ] Settle the signing host: a URL signed for the in-cluster name fails at the public one. Either the API signs and calls through the public name, or one variable names the public endpoint that only `partUrl` and `downloadUrl` sign with. Name it in `.env.example`, and record the choice with its measurement in [The pkmn Site → Data and Storage](../../pkmn/site/explanation/site.md#data-and-storage).
- [ ] Move the files: `rclone sync` from B2, switch `S3_*` and let the pod restart, then `rclone copy` once more for anything uploaded in between; compare object counts and total size.

**Acceptance:**
- Claude-run:
  - On the local stack with a scratch bucket on the store whose CORS rule allows `http://localhost:5173` (production's bucket never allows that origin), through `verify-site`: upload a save zip as Red and download a game zip, then read both back in the bucket.
  - `rclone size` of B2 and of the store match after the move.
  - Through `verify-site` against production: an upload and a download.
- Human-run: the owner applies the manifests, makes the keys, and restores the store's volume once from its Longhorn backup.
- Reuse: `pkmn/site/api/_lib/files.ts` as it stands; the CORS rule above.
- Neighbors: the local MinIO in `pkmn/site/compose.yaml`, which plays the same role.
- Forbidden: a public-read bucket; routing uploads through the API; deleting the B2 buckets in this entry.

**Touches:** `pkmn/site/api/_lib/files.ts`, `pkmn/site/.env.example`, `docs/pkmn/site/explanation/site.md`, `docs/general/explanation/hosting.md`
**After:** Cut home and pkmn over to tom

## Retire Neon

After two quiet weeks on `tom` for every app that used it, Neon goes. The migration's outcome is folded into the owning docs.

**Do:**
- [ ] Delete the Neon projects (`pkmn-site`, `zombies`) through the Vercel Marketplace, and remove their Vercel integrations and variables. The freeze-time dumps are kept or deleted as the owner says when confirming.
- [ ] Remove what only the conversion used: the `from-postgres.ts` scripts and any Postgres driver left for them.
- [ ] Fold in the outcome:
  - Make sure the pkmn site's league clock decision (2026-12-05) says what is true now ([Discovery → What the Docs Already Say](discovery.md#what-the-docs-already-say)).
  - Make sure every doc grep finds says the right thing: `grep -rn -i 'neon\|postgres\|vercel function' docs`.

**Acceptance:**
- Claude-run: the gates of every project; the grep above leaves only true statements; every link in the changed docs resolves.
- Human-run: the owner deletes the Neon projects, and checks Neon's billing page a month later.
- Reuse: none.
- Neighbors: none.
- Forbidden: retiring before two quiet weeks; deleting a B2 bucket.

**Touches:** `*`
**After:** Cut home and pkmn over to tom; Move zombies' API to tom and cut it over

## Clean up what the rest of the migration left behind

The last clean-up: what zombies' move, the files' move and Neon's retirement leave, after [Clean up after pkmn's cutover](#clean-up-after-pkmns-cutover) took everything of home's and pkmn's (owner, 2026-12-07). Each item is listed with where it lives before anything is deleted, so the owner sees the list first.

**Do:**
- [ ] List, then remove with the owner's yes:
  - B2: `pkmn-site-enbraile` and `pkmn-site-preview-enbraile` once the files have lived two quiet weeks on `tom`, and their keys. `pkmn-site-enbraile` never followed `dloez`'s naming (`dloez-<location>-<resource>`); it is not renamed, it goes.
  - DNS records under `enbraile.vip` nothing serves any more, zombies' included, and their external-dns TXT records.
  - 1Password items and the keys behind them that nothing reads: Neon's, the retired buckets' keys, zombies' staging secrets if it had any.
  - Vercel: zombies' environment variables and anything else of a moved API; unused projects and tokens.
  - GitHub: repository secrets, variables and workflows that only the Vercel Functions or Neon used.
  - Cloudflare and Backblaze: API tokens and application keys with no user left.
- [ ] Any item or field created since the first clean-up follows the naming rules of that entry; rename what does not.
- [ ] Say what was kept and why, in the owning docs.

**Acceptance:**
- Claude-run: the list written before any removal; after it, every hostname the docs name resolves and answers, and `grep -rn` over the docs finds no name that was removed.
- Human-run: the owner removes what only their accounts reach (1Password, Cloudflare, Backblaze, Vercel) and confirms each.
- Reuse: none.
- Neighbors: "Retire Neon".
- Forbidden: deleting anything not on the list the owner approved; removing a backup bucket, the state bucket or their keys.

**Touches:** `*`
**After:** Retire Neon; Serve pkmn's files from a bucket store on tom

## Move the DJ panel's API to tom

The owner decided on 2026-12-07 that the DJ panel's API moves too, and when: after pkmn is migrated and its clean-up is fully done, renames included ([Clean up after pkmn's cutover](#clean-up-after-pkmns-cutover)). It is the last entry by priority, and whatever it leaves behind is cleaned up in it.

The live socket keeps going from the browser to the bot through Funnel, so this entry needs no proxied WebSockets.

**Do:**
- [ ] A container for `dj/panel`'s API, a workflow, manifests in `dloez`, and a name behind Pangolin. `BOT_URL` and `ROOT_URL` point in-cluster.
- [ ] The frontend calls the API host.
- [ ] Update [The DJ Panel](../../dj/panel/explanation/panel.md): how it runs, and the decision that names Vercel Hobby's limits.

**Acceptance:**
- Claude-run: the gate in `dj/panel/`; the panel loads through the browser and `/api/me` answers.
- Human-run: the owner plays, skips and queues a song from the panel during a call, and the live socket stays open.
- Reuse: the bot's `INTERNAL_SECRET` pattern as it stands; the other APIs' container and workflow.
- Neighbors: the zombies entry before.
- Forbidden: moving the bot or its Funnel in this entry.

**Touches:** `dj/panel/`, `.github/workflows/`, `docs/dj/panel/`
**After:** Clean up after pkmn's cutover
