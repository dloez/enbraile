# Hosting

Where the group's apps run, and why. The APIs and their data are moving off Vercel Functions and Neon onto the owner's home cluster `tom`, behind a front door of the group's own, so that hosting the next pkmn series does not depend on free or small plans: Neon's free tier stopped answering during series 1's cup, on 2026-12-05 ([The pkmn Site → Data and Storage](../../pkmn/site/explanation/site.md#data-and-storage)). The move goes one piece at a time, and the owner tests each piece before the next. The cluster's manifests, the front door and its DNS live in the owner's separate `dloez` repository, which documents them.

## What Runs Where

| Piece | Where | Reached at |
|-------|-------|------------|
| The static frontends (root site, pkmn, DJ panel, zombies, the private Showdown's client) | Vercel | their `enbraile.vip` names |
| pkmn's, zombies' and the DJ panel's APIs | Vercel Functions, with pkmn's and zombies' data in Neon | their sites' `/api` |
| The root site's API in production | the last Vercel build, over pkmn's sign-in tables in Neon | `enbraile.vip/api` |
| The root site's API on SQLite, at staging | `tom`, namespace `home-staging`, once the owner applies it | `api-staging.enbraile.vip` ([How to Run the API on tom](../../home/site/how-to/run-the-api-on-tom.md)) |
| pkmn's API on SQLite, and a frontend for it, at staging | `tom`, namespace `pkmn-staging`, once the owner applies it | `api-staging.pkmn.enbraile.vip` and `staging.pkmn.enbraile.vip` ([How to Run the Site's API on tom](../../pkmn/site/how-to/run-the-api-on-tom.md)) |
| The `Enbraile` bot | `tom`, namespace `dj` | Tailscale Funnel ([The Enbraile Bot → How It Runs](../../home/bot/explanation/bot.md#how-it-runs)) |
| The private Showdown server | `tom`, namespace `showdown` | Tailscale Funnel ([The Private Showdown → In Production](../../pkmn/showdown/explanation/showdown.md#in-production)) |
| The front door, `casper` | an UpCloud server in Madrid | `pangolin.enbraile.vip` and each API's name |
| Files: pkmn's saves and games, the bot's transcripts, the Showdown asset mirror | Backblaze B2 | presigned URLs, and the Showdown client's rewrites |

Calls between the apps stay in the cluster: pkmn's staging API asks home's staging API for the reader at `home-api.home-staging.svc.cluster.local:8080` and changes identities through home's internal port, 8081, which the Service names and the front door never does.

`tom` is two Raspberry Pi CM5 boards, arm64, running Talos and Flux. Every image is built for `linux/arm64` on GitHub's arm64 runner, pushed to `ghcr.io`, and rolled out by Flux's image automation, as the bot's is ([The Enbraile Bot → Deploying](../../home/bot/explanation/bot.md#deploying)).

## Deploying an API on tom

Each API is one pod over its SQLite file, so a Deployment rolls out with `Recreate`: the old pod closes the file before the new one opens it. For those seconds, and until the front door's health check sees the new pod, its name answers `503`; home's staging met it on its first restart. A deploy, a restart and loading a converted file (scale to 0, copy the file in from a one-off pod, scale to 1) all look like that. Each API runs its migrations at start, answers `/api/health` without credentials for the readiness probe and the front door, and closes its file on `SIGTERM`.

Vercel compressed every answer at its edge; nothing between `tom` and the reader does, since Pangolin passes bytes through and every one of them crosses the owner's home uplink and the tunnel. So an API that sends large answers compresses them itself: pkmn's does, brotli or gzip by `Accept-Encoding` ([The pkmn Site → Decisions](../../pkmn/site/explanation/site.md#decisions)), and so does the nginx that serves a staging frontend from `tom`. Home's answers are a few hundred bytes, under any threshold worth compressing, so it does not.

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

## Decisions

- **The APIs and their databases move to `tom`; the static frontends stay on Vercel; pkmn's files move later, to a bucket store on `tom`.** Traffic grows in the API and the data, not in the frontends. _(owner, 2026-12-07)_
- **One piece at a time, each tested before the next:** the front door, the SQLite spike, home's API at a staging name, pkmn's port and staging, a load check, then home and pkmn cut over together; zombies and the DJ panel's API after. _(owner, 2026-12-07)_
- **UpCloud in Madrid for `casper`, Backblaze B2 for objects:** Hetzner's cost-optimised servers could not be ordered and its next size cost about €20 a month against UpCloud's €6, and Madrid is close to the players and to `tom`; B2 bills only what is stored. _(owner, 2026-12-07)_
- **Pangolin on `casper` is the front door,** a self-hosted tunnelled reverse proxy with CrowdSec. _(owner, 2026-12-07)_
- **No Cloudflare and no Funnel in front of an API,** for the LaLiga blocks and the cookie's domain. _(owner, 2026-12-07)_
- **SQLite, one file per app:** with one node and one process per app there is no database server or operator to run, and the porting cost does not weigh for the owner. _(owner, 2026-12-07)_
- **Every volume has one replica,** the only honest setting with one Longhorn node, on the cluster's default class `longhorn-encrypted`, which a nightly Longhorn backup to Backblaze B2 covers without any label on the volume. _(forced by the cluster, 2026-12-07; the class and the backup as `dloez` set them the same day)_
- **Longhorn's recurring backups to B2 back up every stateful volume, the bot's included,** and must run, with one restore tested, before production data lands on `tom`. _(owner, 2026-12-07)_
- **No rollback to Vercel at the cutover:** a bad cutover is fixed forward on `tom` or by restoring a volume. _(owner, 2026-12-07)_
- **Each app's port lands on `main` with its Vercel deploys frozen** until its cutover. _(owner, 2026-12-07)_
- **Monitoring is built in parallel and blocks nothing.** _(owner, 2026-12-07)_
- **A staging frontend is served from `tom` behind `casper`, beside its API, never by a second Vercel deploy:** pkmn's Vercel project holds production's frozen build, and a staging name on it would mean changing that project ([The pkmn Site → Decisions](../../pkmn/site/explanation/site.md#decisions)). _(the agent's choice from the code, 2026-12-07)_
