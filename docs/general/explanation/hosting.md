# Hosting

Where the group's apps run, and why. The APIs and their data are moving off Vercel Functions and Neon onto the owner's home cluster `tom`, behind a front door of the group's own, so that hosting the next pkmn series does not depend on free or small plans: Neon's free tier stopped answering during series 1's cup, on 2026-12-05 ([The pkmn Site → Data and Storage](../../pkmn/site/explanation/site.md#data-and-storage)). The move goes one piece at a time, and the owner tests each piece before the next. The cluster's manifests, the front door and its DNS live in the owner's separate `dloez` repository, which documents them.

## What Runs Where

| Piece | Where | Reached at |
|-------|-------|------------|
| The root site, page and sign-in API, in production | `tom`, namespace `home`, over its SQLite file, since 2026-12-08 | `enbraile.vip` |
| pkmn's frontend and API in production | `tom`, namespace `pkmn`, over its SQLite file, since 2026-12-08 | `pkmn.enbraile.vip`, the frontend's nginx passing `/api/` to the API |
| The DJ panel's, zombies' and the private Showdown client's frontends | Vercel | their `enbraile.vip` names |
| Zombies' and the DJ panel's APIs | Vercel Functions, with zombies' data in Neon | their sites' `/api` |
| The frozen Vercel projects of home and pkmn, over the frozen Neon | Vercel, no longer reached | the cutover's rollback until the clean-up ([How to Cut Home and pkmn Over to tom](../how-to/cut-home-and-pkmn-over-to-tom.md)) |
| The root site's API on SQLite, at staging | `tom`, namespace `home-staging`, once the owner applies it | `api-staging.enbraile.vip` ([How to Run the API on tom](../../home/site/how-to/run-the-api-on-tom.md)) |
| pkmn's API on SQLite, and a frontend for it, at staging | `tom`, namespace `pkmn-staging`, once the owner applies it | `api-staging.pkmn.enbraile.vip` and `staging.pkmn.enbraile.vip` ([How to Run the Site's API on tom](../../pkmn/site/how-to/run-the-api-on-tom.md)) |
| The `Enbraile` bot | `tom`, namespace `dj` | Tailscale Funnel ([The Enbraile Bot → How It Runs](../../home/bot/explanation/bot.md#how-it-runs)) |
| The private Showdown server | `tom`, namespace `showdown` | Tailscale Funnel ([The Private Showdown → In Production](../../pkmn/showdown/explanation/showdown.md#in-production)) |
| The front door, `casper` | an UpCloud server in Madrid | `pangolin.enbraile.vip` and each API's name |
| Files: pkmn's saves and games, the bot's transcripts, the Showdown asset mirror | Backblaze B2 | presigned URLs, and the Showdown client's rewrites |

Calls between the apps stay in the cluster: production's pkmn API asks home's for the reader at `home-api.home.svc.cluster.local:8080`, changes identities on its internal port 8081, and reaches the Showdown server at `showdown.showdown.svc.cluster.local:8000`; staging's do the same in their own namespaces, as pkmn's staging API asks home's staging API for the reader at `home-api.home-staging.svc.cluster.local:8080` and changes identities through home's internal port, 8081, which the Service names and the front door never does.

`tom` is two Raspberry Pi CM5 boards, arm64, running Talos and Flux. Every image is built for `linux/arm64` on GitHub's arm64 runner, pushed to `ghcr.io`, and rolled out by Flux's image automation, as the bot's is ([The Enbraile Bot → Deploying](../../home/bot/explanation/bot.md#deploying)). `.github/workflows/home-api.yml` publishes `enbraile-home-api`, the API with the root site's page in it. `.github/workflows/pkmn-api.yml` publishes three images with one tag: `enbraile-pkmn-api`; `enbraile-pkmn-web`, the frontend built for its own origin with `VITE_ROOT_URL=https://enbraile.vip`, which production runs from the cutover; and `enbraile-pkmn-web-staging`, the same build with staging's API host, until staging goes ([How to Run the Site's API on tom](../../pkmn/site/how-to/run-the-api-on-tom.md#4-get-the-images)).

## Deploying an API on tom

Each API is one pod over its SQLite file, so a Deployment rolls out with `Recreate`: the old pod closes the file before the new one opens it. For those seconds, and until the front door's health check sees the new pod, its name answers `503`; home's staging met it on its first restart. A deploy, a restart and loading a converted file (scale to 0, copy the file in from a one-off pod, scale to 1) all look like that. Each API runs its migrations at start, answers `/api/health` without credentials for the readiness probe and the front door, and closes its file on `SIGTERM`.

Vercel compressed every answer at its edge; nothing between `tom` and the reader does, since Pangolin passes bytes through and every one of them crosses the owner's home uplink and the tunnel. So an API that sends large answers compresses them itself: pkmn's does, brotli or gzip by `Accept-Encoding` ([The pkmn Site → Decisions](../../pkmn/site/explanation/site.md#decisions)), and so does the nginx that serves a frontend from `tom`. Home's answers are a few hundred bytes, under any threshold worth compressing, so it does not.

## Serving a Frontend on tom

Each frontend moves with its API and is served under the app's own name, on the API's origin ([tom Migration → How the Frontends Leave Vercel](../../work-in-progress/tom-migration/discovery.md#how-the-frontends-leave-vercel)):

- **pkmn:** an nginx image of the Vite build, built with no API host, serves the files with pre-compressed copies and passes `/api/` and `/.well-known/` on to the API's Service, `pkmn-api`. The page calls only its own origin, so no request it makes is cross-origin and none needs CORS. The front door's blueprint names the frontend's Service; the API's is reached only through it.
- **Home:** the API's own process serves the one page at `/`, beside `/api/`, so the front door names home's API directly and no nginx sits between them ([The Root Site → Decisions](../../home/site/explanation/site.md#decisions)).

## The Front Door

`casper` runs Pangolin 1.27.2 Community Edition with Gerbil, Traefik and CrowdSec, on 1 CPU and 2 GB. Pangolin's connector runs on `tom` and dials out to it over WireGuard, so nothing at home is exposed. A public name is one blueprint entry in the connector's configuration plus one DNS line in `casper`'s OpenTofu, both in `dloez`. Each name gets its own Let's Encrypt certificate; WebSockets pass. A first request from the owner's home took about 0.28 s, a fresh TLS handshake included.

- **No Cloudflare proxy or Tunnel, and no other shared CDN:** Spanish ISPs block Cloudflare's IPs during LaLiga matches, and Vercel's and Bunny's have been blocked too. Only an address of the group's own avoids the blocks. Every record stays DNS-only.
- **No Funnel for the APIs:** Funnel serves only `*.ts.net` names, and the sign-in cookie lives on `enbraile.vip`. A moved API keeps no Funnel address beside its name, since one would bypass the front door.
- **Never look a new name up before its record exists:** resolvers cache the negative answer for up to 30 minutes.

## Protection

From the outside in:

1. Home is never exposed: the tunnel is outbound only.
2. UpCloud's network and a cloud firewall guard `casper`.
3. CrowdSec on `casper` bans abusive addresses.
4. The tunnel reaches only the resources the blueprint names, and Pangolin's own login is off for the APIs, which do their own sign-in.
5. Nearly every route needs a signed-in reader, and pkmn's an allowed player.
6. Per-user rate limits in each API: Pangolin 1.27.2 has no per-resource rate limit or request size cap, so beyond Better Auth's limiter on `/api/auth/*` they are the only limit a single signed-in reader meets. pkmn's are built ([The pkmn Site → Accounts](../../pkmn/site/explanation/site.md#accounts), Request limits).
7. Each API pod has a memory limit.

An application-level flood large enough to exhaust `casper` is an accepted risk: the worst case is downtime, and nothing at home is hurt.

## Storage and Backups

- **Each app has its own SQLite file,** on its own `longhorn-encrypted` volume, opened by that app's one process. Each app migrates its file at start. Scripts that write a database run on a converted file before it is loaded, or in the pod, never against a live file from a laptop. The [SQLite spike](../../work-in-progress/tom-migration/sqlite-spike.md) settled the driver, the transaction model and the migration procedure.
- **One copy on `worker1`:** it is the only node that takes workloads and the only Longhorn node, and its drive stalls under sustained writes. Longhorn's recurring backups to B2 are the second copy.
- **Backups are Longhorn's recurring backups of every volume to B2,** with no dumps by the apps. The backup frequency sets how much can be lost, and a backup counts once a restore has been tested. Production data lands on `tom` only after that.
- **Staging copies are not production data:** Neon stays the source of truth while they exist. A staging API's files are a scratch copy too, in a bucket of its own made in `dloez` (pkmn's is `dloez-tom-pkmn-staging`), and staging never holds a production bucket's key.
- **Discovery's Storage section** ([tom Migration → Discovery](../../work-in-progress/tom-migration/discovery.md#storage)) holds the comparison with Postgres and the risks that remain.

## The Load Check

Run on 2026-12-07 against staging on `tom`, through `casper`, from a machine on the owner's home network, the network `tom` sits on, so every request went out to Madrid and back through the tunnel as a player's does. It ran the profile the owner agreed ([tom Migration → Tasks](../../work-in-progress/tom-migration/tasks.md)): a league night of six players on match pages for 10 minutes while an admin recorded games and one save was uploaded, then the quiz hosted by the admin with all six answering to its final rank.

**The data.** Staging's two files were copied out (Deployment at 0, a one-off pod, `kubectl cp`), and on the copies, never the live files: home's file got six test players, `load1` to `load6`, from `npm run player:create` ([The Root Site → Sign-in](../../home/site/explanation/site.md#sign-in)), each with a random password; pkmn's file got their `user` rows, allowed, and series 2, "Load check", a copy of series 1 with every row of it (milestones, saves, snapshots with their data, teams with their sources, the five rounds, the cup, games, sides, battles, tries, sets, tags and the finished quiz) given new IDs and the six real players replaced one for one by the test players. Series 1 and its players were left as they were. Series 2 is `finished`, since only one series may run, and its last round's three matches were emptied of games, each side holding a locked team, so their match pages poll as a live match does. The files passed `foreign_key_check` and `integrity_check` and were loaded with no `-wal` or `-shm` beside them. Afterwards the files from before were loaded back: staging holds no test player.

**The method.** A Node script drove the API at the pages' own rates, read from `src/`: each player loaded the match page's shell reads (`/me`, `/series`, `/series/owed`) and their match, then asked the league clock at the page's pace (5 s, doubling to 20 s while nothing moves, the match read again when the clock moves; the page in a browser also asks `/teams/to-build` and the reader's own team once, which the script left out); the admin sat on a match page too and recorded one game every 60 s (nine games, so each match stayed live until the last minute); at 2 minutes the admin uploaded a real 2.1 MB save zip for `load1` through the presigned multipart flow to `dloez-tom-pkmn-staging` and read its slots back (`/file`), without making a snapshot, since series 2 is finished and only an admin uploads to it. The quiz pass polled the quiz clock every second per player, read the state whenever the clock moved, joined, answered every question 1 to 8 s after it opened, and voted every survey poll, the admin advancing as the host does; the quiz offered no bet, the copy's final having been played. All seven sessions came from one address, harsher than seven homes. Home's sign-in limit, Better Auth's default for `/sign-in/*` of 3 per address until 10 s pass without one, refused the fourth sign-in of a first attempt that spaced them 4 s apart; spaced 11 s apart they all passed. Six players behind one address, signing in with Discord within seconds of each other, would meet the same refusal. The players signed in at `POST /api/auth/sign-in/username` through the staging frontend, so home's test sign-in stayed off throughout ([Decisions](#decisions)). The kubelet's `/stats/summary` was read every 10 s and `ls -l /data` in both pods every 30 s. The scripts are in the session's scratchpad, not kept: `load.mjs`, `clone.cjs`, `monitor.sh` and `report.mjs`.

**Answers, as seen from the home network** (no `429`, no `5xx`, no network error in either pass; times are milliseconds to the first byte, which for these small answers is also the whole answer):

| Pass | Route | Requests | p50 | p95 | max |
|------|-------|----------|-----|-----|-----|
| League night, 546 s | `GET …/league/clock` | 280 | 318 | 383 | 427 |
| | `GET …/league/matches/:id` (850 B brotli, 3 kB plain) | 133 | 317 | 466 | 607 |
| | `POST …/matches/:id/games` | 9 | 206 | 222 | 222 |
| | save upload: ticket, part ticket, `PUT` to B2 (2.1 MB), `/file` | 1 each | 567, 316, 1301, 1417 | | |
| Quiz, 226 s | `GET …/quiz/clock` | 1,232 | 142 | 177 | 357 |
| | `GET …/quiz` (680 B brotli, 1.6 kB plain) | 872 | 198 | 249 | 392 |
| | `POST …/quiz/answer`, `vote` | 48, 90 | 145 | 195–210 | 282–354 |
| | `POST …/quiz/advance` | 34 | 176 | 211 | 321 |
| | `GET /series/2` (15.8 kB brotli) | 7 | 164 | 187 | 187 |

A request on an open connection costs about 140 ms however small its answer: `ping` to `casper` is 64 ms from the home network, and each request crosses that link twice, once from the reader to `casper` and once from `casper` through the tunnel to `tom` and back. A new connection adds about 135 ms for TCP and TLS. The league pass's 318 ms median for a 15-byte clock is that handshake again: the script's HTTP client closes a connection idle 4 s and the clock is asked every 5 to 20 s, while a browser keeps it open (the match page in the browser had its clock's answer and the match read again within 142 ms of each other). So the server's own time is what sits above 140 ms on warm connections: about 0 for a clock, about 55 ms for the quiz state, 30 to 60 ms for an answer or an advance. Timed again on staging idle after the run, as the admin, ten in a row on one open connection (medians, first byte and whole answer): the clock 141 and 142 ms; series 1's cup final match page, 1.3 kB brotli of 4.8 kB, 182 and 183 ms; a PC, 65.6 kB of 459 kB, 214 and 241 ms; a team, 61.3 kB of 369 kB, 185 and 187 ms. So building the heaviest answer takes the Pi about 40 to 75 ms and sending the PC about 27 ms more. On the local stack the same quiz pass's routes answered in 3 to 12 ms (p50), and the spike measured the match page at 16.3 ms on SQLite against 47.4 ms on Postgres ([SQLite Spike → Measurements](../../work-in-progress/tom-migration/sqlite-spike.md#measurements)); on the Pi the match page's read is lost inside the round trip, within 80 ms of the clock's at p95.

**The request limits.** No session went below 113 of its 120 in either pass (`RateLimit-Remaining`). A match page's reader made at most 11 requests in any minute, the admin 13; in the quiz a player made at most 115 and the host 94, about 1.9 a second against a refill of 5.

**The pods** (working set and CPU from the kubelet; the pkmn API has no CPU limit and a 512 MiB memory limit, home's 256 MiB):

| Phase | pkmn API CPU, average / peak | pkmn API memory | home API | pkmn's WAL, largest |
|-------|------------------------------|-----------------|----------|---------------------|
| Idle, before | 1–12 m | 83–85 MiB | 23–27 MiB, 0–17 m | 0 |
| League night | 22 m / 155 m | 102–138 MiB | 34–37 MiB, 2 m / 12 m | 140 kB |
| Quiz | 169 m / 279 m | 139–155 MiB | 37–38 MiB, 3 m / 9 m | 2.4 MB |

pkmn's file stayed at 12.1 MB with the copy (6.2 MB without), home's at 78 kB with its WAL at most 523 kB; pkmn's WAL grew with the quiz's writes, as the spike expected, under SQLite's 4 MB auto-checkpoint. `worker1` peaked at 0.72 cores and 4.5 GiB in use. The connector used 8 m on average and 46 m at its peak. By a mistake two copies of the league pass overlapped for about seven minutes before the measured run (twelve player sessions and two admins, the file then loaded again for the measured run); their requests were not kept, but in that window the API peaked at 182 m and 219 MiB (272 MB resident, read in the pod) and logged nothing. No pod outside the two staging namespaces restarted or moved; the API logs held nothing but their start lines; the connector's only warnings were its health checks failing while a staging Deployment was at 0 to load a file.

**In a browser**, during the league pass, the PC and the team page took 0.7 s warm and 1.5 to 2.5 s cold to their last answer, 0.1 s more warm than on staging idle ([The pkmn Site → Performance](../../pkmn/site/explanation/site.md#performance) has the figures). Cold, half of that is the scripts, served here by staging's nginx through the tunnel, as production's frontend on `tom` will serve them until the cache on `casper` keeps them ([tom Migration → Tasks](../../work-in-progress/tom-migration/tasks.md)).

**What it shows.** Staging stands a league night and the quiz with wide headroom: the quiz, the busiest thing the site does, used a sixth of one of the Pi's four cores and under a third of the API's memory limit, and no reader came near the request limit. What a player feels is the round trips, not the server: 140 ms a request from the home network against 40 to 75 ms of the Pi's own work for the heaviest read and under 30 ms of transfer, so a warm page of three waves is about 0.7 s, nearly all of it waves of round trips; a phone further away pays its own distance to Madrid on top of the 64 ms leg from `casper` to `tom`. The slowest thing measured is the cold team page, about 2 s, where the scripts and the item icons' sheet, a 0.8 to 0.9 s request of its own, come last.

**Left behind.** Three save zips uploaded by the runs sit in `dloez-tom-pkmn-staging` under series 2's prefix, which no row names since the files were loaded back; the daily sweep deletes them once they are a day old, at 04:00 UTC on 2026-12-09. Home's file holds the admin's sessions from the checks made after the load. `casper`'s own load during the run is the owner's to read.

## Decisions

- **A staging load check's test players sign in with a username and password made on the copied file (`npm run player:create`), not through home's test sign-in.** **Why:** turning `DEV_SIGN_IN` on at staging is a change to its secret that only the owner makes, and must be turned off again; a password account on the copy needs no change to staging at all, signs in through the same relayed route as an admin, and goes when the files from before are loaded back. _(the agent's choice from the code, 2026-12-07)_
- **The APIs and their databases move to `tom`, each frontend with its API, on the app's own name and the API's origin; pkmn's files move later, to a bucket store on `tom`.** No Vercel project is left at the end, and the static files sit behind an address of the group's own, which the LaLiga blocks spare. _(owner, 2026-12-07; the frontends were first to stay on Vercel, since traffic grows in the API and the data, until the owner set the end goal the same day)_
- **One piece at a time, each tested before the next:** the front door, the SQLite spike, home's API at a staging name, pkmn's port and staging, a load check, the same-origin frontend images, then home and pkmn cut over together, frontends included; zombies and the DJ panel's API after. _(owner, 2026-12-07)_
- **UpCloud in Madrid for `casper`, Backblaze B2 for objects:** Hetzner's cost-optimised servers could not be ordered and its next size cost about €20 a month against UpCloud's €6, and Madrid is close to the players and to `tom`; B2 bills only what is stored. _(owner, 2026-12-07)_
- **Pangolin on `casper` is the front door,** a self-hosted tunnelled reverse proxy with CrowdSec. _(owner, 2026-12-07)_
- **No Cloudflare and no Funnel in front of an API,** for the LaLiga blocks and the cookie's domain. _(owner, 2026-12-07)_
- **SQLite, one file per app:** with one node and one process per app there is no database server or operator to run, and the porting cost does not weigh for the owner. _(owner, 2026-12-07)_
- **Every volume has one replica,** the only honest setting with one Longhorn node, on the cluster's default class `longhorn-encrypted`, which a nightly Longhorn backup to Backblaze B2 covers without any label on the volume. _(forced by the cluster, 2026-12-07; the class and the backup as `dloez` set them the same day)_
- **Longhorn's recurring backups to B2 back up every stateful volume, the bot's included,** and must run, with one restore tested, before production data lands on `tom`. _(owner, 2026-12-07)_
- **No rollback to Vercel is kept after the cutover:** a bad cutover is fixed forward on `tom` or by restoring a volume. Until the clean-up deletes the frozen Vercel projects, putting the two records back and lifting Neon's freeze is still a rollback, at the cost of every write made on `tom` since ([How to Cut Home and pkmn Over to tom → Rollback](../how-to/cut-home-and-pkmn-over-to-tom.md#rollback)). _(owner, 2026-12-07; the window's door the agent's reading of the same day)_
- **Each app's port lands on `main` with its Vercel deploys frozen** until its cutover. _(owner, 2026-12-07)_
- **Monitoring is built in parallel and blocks nothing.** _(owner, 2026-12-07)_
- **A staging frontend is served from `tom` behind `casper`, beside its API, never by a second Vercel deploy:** pkmn's Vercel project holds production's frozen build, and a staging name on it would mean changing that project ([The pkmn Site → Decisions](../../pkmn/site/explanation/site.md#decisions)). _(the agent's choice from the code, 2026-12-07)_
- **At the cutover each name's `CNAME` is edited in place to `pangolin.enbraile.vip`, DNS-only, rather than deleted and replaced by `A` and `AAAA` records.** **Why:** one edit per record changes only its target, so no resolver can meet a moment with no record, and a rollback is the same edit back; the apex `CNAME` is flattened by Cloudflare on every plan, so resolvers still get addresses there, and `pkmn.enbraile.vip` resolves through `pangolin.enbraile.vip` to the same ones. Both names then follow `casper` if its addresses change. Let's Encrypt follows the `CNAME` for HTTP-01, and the zone has no `CAA` record anywhere. The names' TTL is 60 s, the lowest a non-Enterprise zone takes. Replacing each `CNAME` by `A` and `AAAA` in one batch also works and stays possible when the names move into `casper`'s `dns.tf`. _(the agent's choice from Cloudflare's docs, 2026-12-08)_
- **The apex is a Pangolin resource like any other.** Pangolin 1.27.2 accepts `full-domain: enbraile.vip`, the configured base domain itself (`server/lib/blueprints/publicResources.ts`, `getDomainId`: an exact match of the base domain is valid and leaves the subdomain empty), routes `Host(enbraile.vip)`, and asks Traefik for a certificate through the `letsencrypt` resolver, HTTP-01, with no wildcard (`server/lib/traefik/certResolver.ts`). _(read from the source, 2026-12-08)_
- **No certificate can exist before a name points at `casper`, and the minutes without one are kept short.** Vercel sends `Strict-Transport-Security: max-age=63072000` for both names (read 2026-12-08), so a browser that visited them cannot click past Traefik's default certificate. `casper` issues over HTTP-01 only, a challenge Vercel would answer while the name points there, and no DNS-01 resolver is configured. So the window moves the names, waits only for Let's Encrypt's resolvers to follow (the 60 s TTL), merges the blueprint and restarts the connector so it sends the blueprint at once ([How to Cut Home and pkmn Over to tom](../how-to/cut-home-and-pkmn-over-to-tom.md)). _(the agent's choice, 2026-12-08)_
- **Production's bucket key, `dloez-tom-pkmn-site`, has `listAllBucketNames`, `listFiles`, `readFiles` and `writeFiles`, and no `deleteFiles`.** The pkmn API's S3 calls are list, head, get, put, the multipart calls and `DeleteObject` by name. Backblaze maps a delete by name and an aborted upload to `writeFiles` and only a delete of one version to `deleteFiles` (Backblaze's S3-compatible app keys page, read 2026-12-08), and the API never names a version. Checked on staging with the same four capabilities on 2026-12-08: an aborted multipart upload answered 200 and a second abort found it gone, and a game file replaced through `/admin/games` left its predecessor's presigned link answering 404. A delete by name hides the file; whether hidden files are then removed is the production bucket's own lifecycle setting. _(forced by the code and the check, 2026-12-08)_
- **Production's home trusts the pkmn, DJ panel and zombies origins (`TRUSTED_ORIGINS`), not pkmn's alone.** Home's page sends a reader back to the app they came from by passing its address as Better Auth's `callbackURL`, which Better Auth refuses unless its origin is trusted: in a local run of the production images with pkmn's origin alone, a sign-in started from zombies answered `403 INVALID_CALLBACK_URL`, and `200` with all three. The value is the one [The Root Site → Configuration](../../home/site/explanation/site.md#configuration) gives. _(forced by the code and the check, 2026-12-08)_
- **The Showdown login key is swapped after the names move, not before.** Until then players reach pkmn's last Vercel build, which signs with the old key. _(the agent's choice, 2026-12-08)_
- **The window's dump and converted files are kept, encrypted, in the owner's private 1Password vault until Neon is retired,** never in `Homelab - Tom`, which the cluster reads. They hold the group's personal data and live session tokens. _(the agent's proposal, 2026-12-08)_
