# tom Migration — Discovery

Planned with the owner in conversation on 2026-12-07, and revised the same day after the front door landed and the owner settled the storage questions. It graduates the backlog idea "home: take the sign-in tables out of pkmn's database" (owner, 2026-11-15). Every answer below is the owner's from 2026-12-07 unless it is marked as the agent's.

## Goal

Hosting the next pkmn series must not depend on free or small plans. Series 1's tournament already hit one: Neon's free tier stopped answering on 2026-12-05 ([What the Docs Already Say](#what-the-docs-already-say)). So the APIs and their databases move off Vercel Functions and Neon. They go onto the owner's home Kubernetes cluster `tom`: two Raspberry Pi CM5 boards, arm64, Talos and Flux, with its manifests in the owner's separate `dloez` repository ([The Enbraile Bot → How It Runs](../../home/bot/explanation/bot.md#how-it-runs)). Each app gets its own SQLite database. They move one piece at a time, and the owner tests each piece before the next one starts.

The migration is done when:

- every API that holds or reads the group's data answers from `tom` behind the group's own front door, home and pkmn each over a SQLite database of their own;
- every frontend is served from `tom` beside its API, on the app's own hostname, with `casper` caching the immutable files, and no Vercel project is left ([Where Things Run](#where-things-run));
- Neon is retired as soon as no app reads it (owner, 2026-12-08: no quiet periods; done: its projects were deleted on 2026-12-08, and the conversion code left the repository on 2026-12-09);
- every stateful volume on `tom` is backed up to Backblaze B2 by Longhorn, and a restore has been tested;
- pkmn's files have moved to a bucket store on `tom`, backed up to B2, in a later step that nothing before it depends on ([Files](#files); moved on 2026-12-09, its restore still to be tested);
- the owning docs say how it all runs.

## Decisions

### Where Things Run

- **Q: What moves to `tom`?** **A:** The APIs and their databases, and each app's frontend with its API ([How the frontends leave Vercel](#how-the-frontends-leave-vercel)). pkmn's files follow later, as a separate step ([Files](#files)). _(owner, 2026-12-07; the files' timing refined the same day; the frontends added the same day, when the owner set the end goal below. It replaces "the static frontends stay on Vercel", whose reason was that the frontends get little traffic)_
- **Q: In what steps?** **A:** One piece at a time, each tested before the next: the front door (done), a spike that proves SQLite on pkmn's hardest code, home's API on `tom` at a staging name, pkmn's API ported with the sign-in split and run at a staging name, a load check, the same-origin frontend images, then home and pkmn cut over together, frontends included. The private Showdown's client follows straight after, then the cache on `casper`; the DJ panel follows with its frontend; pkmn's files move after the cutover; Neon is retired ([tasks](tasks.md)). The order is the agent's proposal, reasoned from what each step needs, and the owner can reorder it. _(owner; the order the agent's proposal, 2026-12-07)_
- **Q: Which providers?** **A:** Compute on UpCloud, in Madrid, and object storage on Backblaze B2: the front door's server, and B2 for the OpenTofu state, for Longhorn's backups of `tom`'s volumes, and, until they moved on 2026-12-09, pkmn's files. **Why:** Hetzner was chosen first and dropped the same day: its cost-optimized servers could not be ordered in any location, and the cheapest it offered with the same size cost about €20 a month, against €6 for UpCloud's 1 CPU / 2 GB plan in Madrid, which is also far closer to the players and to `tom` than Helsinki or Germany. B2 bills only what is stored (10 GB free, then $6.95 per TB a month), while Hetzner's object storage has a flat base price that includes 1 TB. EuroNodes was considered for the server and dropped: its API is not public, so a server there cannot be made by code. _(owner, 2026-12-07)_
- **Q: How are the buckets made?** **A:** By infrastructure-as-code in the `dloez` repository, the backup buckets included. The one exception is the bucket that holds the OpenTofu state, which the owner makes by hand and that repository documents. _(owner, 2026-12-07)_
- **Q: Where does it end?** **A:** Outside Vercel entirely: every frontend leaves it too, and the static files sit behind something Spanish ISPs do not block during LaLiga matches. No Vercel project, deploy workflow, token or integration is left at the end. **Why:** the owner's end goal, stated once the APIs were running on `tom` at staging. It overrules "the static frontends stay on Vercel" as the end state; that remains true only until each frontend's own move. How is the next section. _(owner, 2026-12-07)_
- **Q: Does zombies move?** **A:** No. Zombies is dropped: it did not work as intended. It was neither ported to SQLite nor moved to `tom`; it was removed on 2026-12-08, with its code, docs and skills, its Vercel project and domain, its Neon project and its part of the bot, and its origin left home's `TRUSTED_ORIGINS`. No zombies data was kept. The bot's voice code was not zombies': hearing, speech and the wake word stay in the bot's generic base for later modules, while stored transcripts went in the same change, with their B2 bucket and key, and so did the bot's Claude helper and its Anthropic key ([The Enbraile Bot → Decisions](../../home/bot/explanation/bot.md#decisions)). _(owner, 2026-12-08)_
- **Q: Does the DJ panel's API move?** **A:** Yes, after pkmn is migrated and the clean-up is fully done, the renames of 1Password items and fields included. Its frontend moves with it ([How the Frontends Leave Vercel](#how-the-frontends-leave-vercel)). _(owner, 2026-12-07)_
- **Q: What about the bot and the private Showdown?** **A:** The bot and the Showdown server stay on Tailscale Funnel for now and may move behind the front door later. _(owner, 2026-12-07)_ The Showdown server moved behind `casper` on 2026-12-08, at `server.showdown.enbraile.vip` ([Hosting → Decisions](../../general/explanation/hosting.md#decisions)); the bot followed on 2026-12-09, at `bot.dj.enbraile.vip`, and no app uses Tailscale since. The Showdown client, a static site, is not the server: it leaves Vercel ([How the Frontends Leave Vercel](#how-the-frontends-leave-vercel)).

### How the Frontends Leave Vercel

- **Q: How are the frontends served once off Vercel?** **A:** Each frontend moves with its API and is served from `tom` beside it, under the app's own hostname, the same origin as the API, as pkmn's staging already is: nginx serving the build with pre-compressed files and passing `/api/` and `/.well-known/` on to the API in the cluster (`pkmn/site/web.Dockerfile`, `pkmn/site/nginx.conf`). At each app's cutover its existing name (`pkmn.enbraile.vip`, `enbraile.vip`, later `dj.enbraile.vip`) stops pointing at Vercel and points at `casper`. The page and the API then share an origin: no CORS, no second API hostname in production and no Vercel rewrite ([Calling the API](#calling-the-api)). **Why:** the owner accepted the agent's proposal. _(owner, 2026-12-07)_
- **Q: What plays the CDN's part for the static files?** **A:** `casper`: a cache on the server in Madrid in front of `tom`, for the hashed, immutable files, so they stop crossing the home uplink after the first request ([tasks → Cache the immutable files on casper](tasks.md#cache-the-immutable-files-on-casper)). It is one location, on an address of the owner's own, which is what the blocks have spared ([The Front Door](#the-front-door)). **Rejected:** a commercial CDN, which would add locations six players in Spain do not need, on shared addresses that a match day can block. _(owner, 2026-12-07)_
- **Q: Which frontends move, and when?** **A:** pkmn's and home's at their cutover, in the same window as their APIs; the DJ panel's with its API, in the last entry. _(owner, 2026-12-07)_
- **The Showdown client moves to `tom` in its own entry, straight after pkmn's cutover, served from the `showdown` namespace beside the server by nginx, which sends `/~~enbraile/action.php` and `/replays/<id>` to pkmn's API inside the cluster.** Its only dynamic paths are pkmn's login route and replay page, and the rest is files ([The Private Showdown → In Production](../../pkmn/showdown/explanation/showdown.md#in-production)). Left on Vercel, its rewrite would have kept carrying those paths to `pkmn.enbraile.vip` from Vercel's addresses, and the end state has no Vercel. It was not in the cutover window because the client kept working through it unchanged: the rewrite named `pkmn.enbraile.vip`, wherever that name pointed. Until the client's Vercel project went, those requests reached pkmn's API from a few Vercel addresses: a signed-in player was still counted by their user ID, and only a cookie the API had not seen in the last 30 s, from an address that had spent its budget, was refused ([The pkmn Site → Accounts](../../pkmn/site/explanation/site.md#accounts), Request limits). The local client's nginx (`pkmn/showdown/client/default.conf.template`, the Dockerfile's `client-local` target) already does this job, so the production server block is its neighbour. _(the agent's choice from the code, 2026-12-07; since 2026-12-08 the client is not served at all: the owner deleted its Vercel project, workflow and `client/vercel.json` before it moved, and removed `showdown.enbraile.vip`'s record, so it is down until tasks → Serve the Showdown client from tom serves it, with no Vercel rewrite meanwhile)_
- **Home's page is served by home's API container, not by an nginx of its own.** The page is one 4 KB file, `home/site/public/index.html`, with no assets to cache, which calls only `/api/` on its own origin. Served by the API process, every request reaches Better Auth with the one address Traefik writes in `X-Forwarded-For`. An nginx in front would append a second address, and Better Auth 1.7.30 puts any chain into one shared bucket for its limiter ([How to Run the Root Site's API on tom](../../home/site/how-to/run-the-api-on-tom.md), Verification). It also saves an image, a Deployment and a Service for one file. _(the agent's choice from the code, 2026-12-07)_
- **Each Vercel project and its deploy workflow were to be retired at their app's move, after a quiet period while the project was the rollback ([The Cutover and Monitoring](#the-cutover-and-monitoring)).** pkmn's and home's go in tasks → Clean up after pkmn's cutover (done 2026-12-08), the Showdown client's in its own entry, the DJ panel's in its own entry, and what is left of the Vercel account (`VERCEL_TOKEN`, the GitHub Actions token, any integration) in the last clean-up, which runs after the DJ panel has moved. The image workflows replace them: `.github/workflows/pkmn-api.yml` and `home-api.yml` build the frontends too, and each app that moves gains one. _(the agent's proposal, 2026-12-07; no quiet period was kept: on 2026-12-08 the owner deleted every Vercel project, `enbraile-showdown` included, with their workflows, so what is left of the Vercel account goes in the last clean-up)_ On 2026-12-09 the owner removed the rest: the GitHub Actions token, which was named `GITHUB`, the CLI tokens, the domains and the Neon integration. The account stays, empty.

### The Production Names Today

Read on 2026-12-07 from the repositories, the docs and public DNS (`dig`). Facts, not decisions:

- **The zone `enbraile.vip` is on Cloudflare** (nameservers `kinsley` and `newt.ns.cloudflare.com`). Its SOA minimum, the negative TTL, is 1800 s.
- **`pkmn.enbraile.vip` and `dj.enbraile.vip` are DNS-only `CNAME`s to Vercel targets (`*.vercel-dns-017.com`), and the apex `enbraile.vip` a `CNAME` that Cloudflare flattens into Vercel's addresses.** All three were made by hand in Cloudflare ([How to Deploy the Root Site](../../home/site/how-to/deploy-the-site.md), step 5; [The pkmn Site → Hosting and Deploys](../../pkmn/site/explanation/site.md#hosting-and-deploys)). None is in `dloez`: casper's `dns.tf` holds only `pangolin.enbraile.vip` and the three staging names. Their TTL is Cloudflare's Auto, 300 s.
- **`showdown.enbraile.vip` is a `CNAME` written by external-dns on `tom`** from a `DNSEndpoint` in `dloez`'s `homelab/apps/tom/showdown.yaml`. external-dns runs `policy: upsert-only`, so it rewrites the record while the `DNSEndpoint` exists and leaves it behind when that goes, with its own TXT ownership records beside it. (On 2026-12-08 the owner removed the `DNSEndpoint` and deleted the `CNAME` and its TXT records by hand, so the wildcard `*.enbraile.vip` points the name at `casper`. Later the same day `dloez` PR #74 gave it `A` and `AAAA` records of its own beside `*.showdown.enbraile.vip`, for the server's `server.showdown.enbraile.vip`.)
- **The apex holds no MX, TXT or CAA record.** With no CAA, Let's Encrypt may issue for every name.
- **A `CNAME` cannot share its name with an `A` or `AAAA`** (Cloudflare's docs on records with the same name). So moving a name to `casper` replaces its record rather than adding one. Cloudflare's batch endpoint (`POST /zones/<zone>/dns_records/batch`) runs deletes before posts in one database transaction, though its docs say propagation is not atomic. One request can therefore replace a `CNAME` with `A` and `AAAA` without the gap that two edits leave. A resolver that asked during that gap would cache "no record" for up to 1800 s.
- **Traefik on `casper` gets a certificate only after the name resolves to `casper`, and does not retry a failed first attempt.** It issues over HTTP-01 alone ([The Front Door as Built](#the-front-door-as-built)), so no certificate can be obtained ahead of the switch. In Traefik v3.7.20's ACME provider (`pkg/provider/acme/provider.go`) a failed first issue is logged ("Unable to obtain ACME certificate for domains") and dropped, with no backoff. The renewal ticker covers only certificates it already holds. A retry needs a new configuration, and its configuration watcher skips one that is unchanged (`reflect.DeepEqual`, `pkg/server/configurationwatcher.go`). A router for the name must therefore appear only after the record points at `casper`, which is the order `dloez`'s how-to for exposing a service already keeps.

### The Front Door

- **Q: Can Cloudflare (proxy or Tunnel) carry the API?** **A:** No. Spanish ISPs block Cloudflare's IPs during LaLiga matches, and other shared CDNs, Vercel and Bunny included, have been blocked too. Only an IP of the group's own avoids the blocks. So no CDN sits in front of the API, whose answers are per reader and could not be cached anyway. _(owner, 2026-12-07)_
- **Q: Can Tailscale Funnel carry it?** **A:** No. Funnel serves only `*.ts.net` names (confirmed in Tailscale's docs), and the sign-in cookie is set on `enbraile.vip` ([The Root Site](../../home/site/explanation/site.md)), so the API needs an `enbraile.vip` name. _(owner, 2026-12-07)_
- **Q: What is the front door?** **A:** `casper`, an UpCloud server in Madrid running Pangolin, a self-hosted tunnelled reverse proxy, with CrowdSec. **Why:** the owner asked for a self-hosted alternative to tunnels, over Tailscale with Caddy. _(owner, 2026-12-07)_ It is built and verified ([The Front Door as Built](#the-front-door-as-built)).
- **Q: Does a moved API keep a public Funnel address too?** **A:** No. It would bypass the proxy and its protections. _(owner, 2026-12-07)_

### The Front Door as Built

Built and verified by the owner on 2026-12-07, in `dloez`; facts, not decisions:

- **The server.** `casper` is an UpCloud Starter server in Madrid, 1 CPU and 2 GB, €6 a month plus backups. OpenTofu in `dloez` creates it through a GitHub Actions workflow that plans on pull requests and applies on `main` after the owner approves in a `Casper` environment; a ruleset protects `main`.
- **What runs on it.** Pangolin 1.27.2 Community Edition with Gerbil, Traefik and CrowdSec. The server pulls its stack from `dloez`'s `main`.
- **The connector on `tom`.** Pangolin's connector runs on `tom` from the `pangolin-cli` Helm chart through Flux, on arm64. Its site was created once by hand, since provisioning keys are an Enterprise feature, and its credentials are in 1Password.
- **Proven end to end** with a test resource, since removed: HTTPS with a Let's Encrypt certificate per hostname, WebSockets pass (101), and about 0.28 s for a first request from the owner's home, a fresh TLS handshake included.
- **Exposing a service** is one blueprint entry in `dloez`'s `homelab/apps/tom/pangolin.yaml` plus one hostname line in `casper`'s `dns.tf`, in one pull request. The how-to is `docs/homelab/how-to/expose-service-through-casper.md` in `dloez`.
- **Never look a hostname up before its DNS record exists.** Resolvers cache the negative answer for up to 30 minutes, so an early `dig` or `curl` makes a new name look broken long after it works.
- **No per-resource limits.** Pangolin 1.27.2 has no per-resource rate limit and no request size cap. The only place for either is a global Traefik middleware on `casper`, which would apply to every hostname at once. Whether to add one is an open question in `dloez`'s backlog, not here.

### Protection

- **Q: Which layers protect the API?** **A:**
  - Home is never exposed: the tunnel is outbound only.
  - The provider's network and a cloud firewall guard `casper`.
  - CrowdSec on `casper` bans abusive addresses.
  - The tunnel reaches only the resources the blueprint names.
  - Nearly every route already needs an allowed, signed-in player (`pkmn/site/api/_lib/access.ts`).
  - Per-user rate limits in each API, besides Better Auth's built-in limiter on `/api/auth/*`. pkmn's are built ([The pkmn Site → Accounts](../../pkmn/site/explanation/site.md#accounts), Request limits). With no per-resource limit at the proxy, they are the only limit a single signed-in reader meets, so they matter more than the plan first assumed.
  - The API pods have resource limits.

  The plan first put per-resource rate limits and size caps at the proxy; Pangolin 1.27.2 has neither ([The Front Door as Built](#the-front-door-as-built)), and a global limit on `casper` is the owner's open question in `dloez`. _(owner, 2026-12-07; the proxy's missing limits found when the front door was built, 2026-12-07; the rate limits' absence in the code found by the agent, 2026-12-07)_
- **Q: What gap is accepted?** **A:** A large application-level flood can exhaust a small VPS. The worst case is downtime, and nothing at home is hurt. _(owner, 2026-12-07)_

### Storage

The comparison is [Storage, Postgres and Files on tom](storage.md). It recommended Postgres; the owner chose SQLite.

- **Q: Postgres or SQLite?** **A:** SQLite. Each app gets its own SQLite file on its own Longhorn volume, opened by that app's single API process. **Why (owner):** changing the code is cheap, the Postgres-only features can be replaced, and with one node and one process per app there is no database server or operator to run. The comparison's objections were the porting cost and losing the rollback to Vercel, and neither weighs for the owner. _(owner, 2026-12-07)_
  - **Risks proven by a spike:** it ran on 2026-12-07 and its verdict is go, with changes ([SQLite Spike](sqlite-spike.md)): better-sqlite3 with the pinned Drizzle, every transaction synchronous, the league clock as a one-row table bumped by row triggers, the big snapshot columns as SQLite JSONB, and migrations run by the app at start with foreign keys off, never by drizzle-kit's `migrate`. Its code is on the branch `pkmn-sqlite-spike`. The arm64 build of the driver, which the spike could not load, was loaded on `tom` on 2026-12-07 by a one-off pod of home's image (`arm64`, Node 24.23.0, SQLite 3.54.1). The two risks were:
    - async transactions with the pinned Drizzle (0.45.4) and the choice of SQLite driver: better-sqlite3 cannot run an `async` transaction, and how libsql isolates two transactions on one file in one process is not verified ([storage → Drizzle's SQLite Transactions](storage.md#drizzles-sqlite-transactions));
    - drizzle-kit's table rebuild, which runs inside one transaction where `PRAGMA foreign_keys=OFF` does nothing, so an `ALTER` that rebuilds a parent table can wipe child rows through `ON DELETE CASCADE` (drizzle-kit 0.31.11, issue #5782).
  - **Given up:** `psql`-style access through a port-forward (ad hoc SQL runs in the pod or on a restored copy), more than one API replica per app, and Vercel previews for the API.
  - **Scripts never run against a live database from a laptop.** `admin:create`, `createTestPlayer` and the other scripts that write the database run on a converted file before it is loaded onto a volume (the conversion is repeatable, so adding a user means converting and loading again), or inside the pod. _(the agent's choice, 2026-12-07, since no second process may open the file)_
- **Q: One database or several?** **A:** One per app: home and pkmn each have their own. The DJ panel has none. _(owner, 2026-12-07)_ It also follows from SQLite: a file is opened by one process, so two apps could not share one. _(the agent's reading, 2026-12-07)_
- **Q: Does the data live as one copy on `worker1`?** **A:** Yes, until `worker1` gets a better drive or a second worker joins Longhorn: every volume has one replica (the default class `longhorn-encrypted` since 2026-12-07), and Longhorn's backups to B2 are the second copy. The cluster offers nothing else today ([Cluster Facts](#cluster-facts)). _(the agent's reading, forced by the cluster, 2026-12-07)_

### Backups

- **Q: How is the data backed up?** **A:** One mechanism for everything stateful on `tom`: Longhorn recurring backups of the volumes to Backblaze B2. No app-level dumps. How much can be lost is set by the backup frequency. A backup counts once a restore is tested: restore to a spare volume, open the database, run an integrity check. The owner built it in `dloez` in another session the same day: a nightly backup at 05:00 UTC keeping 14, of every volume that carries no recurring-job label of its own, and a restore of the bot's `dj-data` that opened with `PRAGMA integrity_check` answering ok. New volumes use the cluster's default class, `longhorn-encrypted` (one replica, encrypted), and add no backup labels, or they leave the backed-up group. _(owner, 2026-12-07; as reported by the session that built it)_
- **Q: When must it exist?** **A:** Before production data lands on `tom`: the backups run and one restore has been tested before the cutover. It is a human-run prerequisite of tasks → Cut home and pkmn over to tom, not an entry of this queue. _(owner, 2026-12-07)_ The staging copies before it do not count as production data landing: Neon stays the source of truth while they exist, so losing one loses nothing. _(the agent's reading, 2026-12-07; the owner can overrule it)_
- **Q: Does it cover what is already on `tom`?** **A:** Yes, being one mechanism for every volume, it covers the bot's `dj-data` too, which nothing backs up today ([Cluster Facts](#cluster-facts)). _(follows from the owner's decision, 2026-12-07)_

### The Cutover and Monitoring

- **Q: Must the cutover keep a rollback to Vercel?** **A:** No. Nothing is kept only for a fallback: the Vercel Functions need not stay able to run, and Neon is not a live fallback. A bad cutover is fixed forward on `tom`, or by restoring a volume from Longhorn's backup. _(owner, 2026-12-07; replaces the plan's rollback by repointing the frontend and home at Vercel and Neon)_
- **What rolling back costs now.** With each frontend moving with its API, a cutover is a DNS change per name. Each Vercel project keeps its last build, with its functions and the frozen Neon, until the clean-up after the cutover ([How the Frontends Leave Vercel](#how-the-frontends-leave-vercel)). Until then, putting the records back to their Vercel targets and lifting the freeze is a rollback, and it keeps nothing alive that would not be there anyway. It loses every write made on `tom` since the freeze, since nothing copies them back to Neon. So the door is open only while writes on `tom` are few, and it closes for good when the clean-up deletes the projects or Neon. Fixing forward stays the plan. _(the agent's reading, 2026-12-07, after the frontends' decision; the owner's answer above stands; the door closed on 2026-12-08, when the Vercel projects and Neon's were deleted)_
- **Q: Do logs, alerts and an outside uptime check block the migration?** **A:** No. The owner builds monitoring for `tom` in parallel, outside this queue; it is an external dependency, and nothing here waits for it. _(owner, 2026-12-07)_

### Calling the API

- **Q: In production, does the page call the API on a hostname of its own, or on its own origin?** **A:** On its own origin. In production the API has no hostname of its own: `pkmn.enbraile.vip` is the frontend's nginx on `tom`, which passes `/api/` and `/.well-known/` on to the API in the cluster, and `enbraile.vip` is home's API container serving its page beside `/api/` ([How the Frontends Leave Vercel](#how-the-frontends-leave-vercel)). So the production frontend is built with no `VITE_API_URL`, and CORS plays no part. _(owner, 2026-12-07, with the frontends' decision; replaces the agent's proposal of a separate API host, such as `api.pkmn.enbraile.vip`, with CORS, made so API traffic would not count against Vercel's allowance)_
  - **Staging keeps the separate host.** Its page calls `api-staging.pkmn.enbraile.vip` with credentials, and the API answers CORS for `SITE_URL`'s origin alone ([The pkmn Site → Decisions](../../pkmn/site/explanation/site.md#decisions)). It was built that way while the proposal stood, and it proves the API's own name behind `casper`. That path (`VITE_API_URL`, `apiUrl`'s base and the API's `cors()`) has no other user, so it goes with staging (tasks → Clean up after pkmn's cutover (done 2026-12-08)).
- **Q: How do callers that came through a Vercel rewrite reach pkmn's API?** **A:** Through the same name, now served from `tom`. No rewrite is left to carry API traffic, so every request reaches the API with its real client address in `X-Forwarded-For`, which is what the request limits key on ([The pkmn Site → Accounts](../../pkmn/site/explanation/site.md#accounts), Request limits). Traefik on `casper` deletes any `X-Forwarded-For` it is sent, so a rewrite would have counted every caller it carried at a few Vercel addresses. Each caller, by name:
  - the page: same origin;
  - `.mcp.json`'s `pkmn-site` URL, `https://pkmn.enbraile.vip/api/mcp`, and the MCP's OAuth metadata: unchanged. `siteOrigin` (`pkmn/site/api/_lib/oauth.ts`) takes one origin from `SITE_URL`, now both the frontend's and the API's, so the two-host problem the old proposal met is gone;
  - the Showdown server's `SHOWDOWN_LOGIN_SERVER`, `https://pkmn.enbraile.vip/api/showdown/`: unchanged. It now reaches `tom` through `casper`, and carries `SHOWDOWN_SECRET`, so it is never counted;
  - the Showdown client's `/~~enbraile/action.php` and `/replays/<id>`: through its own nginx in the cluster once it moves to `tom`. Its Vercel rewrite carried them until 2026-12-08, when the project was deleted and the client went down until its move ([How the Frontends Leave Vercel](#how-the-frontends-leave-vercel)).

  _(owner, 2026-12-07, with the frontends' decision; the callers listed by the agent from the code)_

### Landing the Ported Code

- **The SQLite code cannot run on Vercel, and every push deploys there.** `.github/workflows/pkmn-site.yml` and `home-site.yml` run `vercel deploy` on every push that touches their project, with `--prod` on `main`, and pkmn's build runs `npm run db:migrate` against Neon (`pkmn/site/vercel.json`). So the first ported commit that reaches `main` would replace production with code that cannot run there. _(found by the agent in the workflows, 2026-12-07)_
- **Q: How does the port land before each app's cutover?** **A:** On `main`, with that app's Vercel deployments frozen: the first ported commit of an app also stops its Vercel deploy workflow, so production keeps its last Vercel build, which keeps working against Neon, until the cutover. Changes made to the app in between reach production at its cutover, so the stretch from port to cutover is kept short and away from a live series. A long-lived branch per app, merged at its cutover, was the alternative. _(owner, 2026-12-07)_
- **The cutover does not resume the Vercel workflow.** With the frontend moving with its API, nothing of the app is deployed to Vercel again. The frozen workflow stays frozen through the quiet period while the project is the rollback ([The Cutover and Monitoring](#the-cutover-and-monitoring)), and is deleted with the project. From the cutover, production deploys through the app's image workflow and Flux's image automation, frontend included. _(follows from the frontends' decision, 2026-12-07; replaces "the cutover resumes the workflow as a frontend-only deploy")_
- **A frozen build keeps its cron.** pkmn's last Vercel build still runs `sweep-files` daily (`pkmn/site/vercel.json`). Against the frozen Neon it would delete from B2 every file uploaded on `tom`, since no Neon row names them. Vercel's project setting **Disable Cron Jobs** stops it without a deploy. It persists across promotions and Instant Rollbacks until re-enabled, and stays available for the rollback (Vercel's docs, Managing Cron Jobs, read 2026-12-07). The cutover turns it off at the freeze. _(found by the agent, 2026-12-07; the project, its cron with it, and Neon were deleted on 2026-12-08)_

### The Sign-in Split

- **Q: Do the sign-in tables leave pkmn's database?** **A:** Yes. With one database per app, they must ([Storage](#storage)).
  - Home's own database owns `user`, `session`, `account` and `verification`, with identity columns only.
  - pkmn keeps a `user` table of its own with the same IDs. It holds its own fields (`allowed`, `pkmn_requested_at`) and a copy of the name and image, so its foreign keys stay as they are. The `admin` flag is home's, shared by every app ([pkmn's Own Sign-in Paths](#pkmns-own-sign-in-paths)).
  - pkmn learns who the reader is from home's `/api/me` through an in-cluster call on `tom`. It creates its local row the first time it sees a reader.

  _(the design proposed by the agent, 2026-12-07; required by the owner's one-database-per-app decision, 2026-12-07)_
- **Q: When?** **A:** As part of the port, before the cutover, so pkmn never reads the sign-in tables on `tom`. It replaces the earlier "after the cutover, never in the same window", which assumed one shared Postgres. It does not happen on Neon. _(owner, 2026-12-07)_
- **Q: Does the home site's sign-in API move with pkmn?** **A:** Yes, in the same cutover. Today it reads pkmn's database directly (`home/site/api/_lib/auth.ts`); after the split it reads its own. _(owner, 2026-12-07)_

### pkmn's Own Sign-in Paths

Traced from the code on 2026-12-07 (agent). Production pkmn runs its own Better Auth over the same four tables as home. It uses the same cookie prefix (`enbraile`) and the same cookie domain (`AUTH_COOKIE_DOMAIN`, `pkmn/site/api/_lib/auth.ts`), with the `username` and `bearer` plugins that home lacks. Each path that touches sign-in data:

| Path | Code | Tables | Better Auth features |
|------|------|--------|----------------------|
| Allowlist and admin checks, the series viewer, `/api/join` | `access.ts`, `admin.ts`, `series-data.ts` (`viewer`), `app.ts` | `session`, `user` (`admin`, `allowed`; `/join` writes `pkmn_requested_at`) | `getSession` from the cookie; `additionalFields` |
| The page's own session | `src/lib/auth-client.ts` (`/api/auth/get-session`) | `session`, `user` | the React client, `usernameClient`, `inferAdditionalFields` |
| Admin sign-in at `/admin` | `src/pages/admin-sign-in.tsx` (`signIn.username`), `scripts/accounts.ts` (`createAdmin`), `scripts/admin-create.ts` | `user` (`username`, `display_username`, `admin`), `account` (`credential`, with the password hash), `session` | `emailAndPassword` with `disableSignUp`, the `username` plugin, password hashing from `$context`, and the account hook that refuses any account but a password for an admin |
| The MCP's OAuth (`/admin/mcp`, `/api/oauth/*`, `/api/mcp`) | `oauth.ts`, `mcp.ts` | `verification` (`oauth-code:<code>`, 2 minutes), `session` (the access token, user agent `pkmn-site MCP`), `user` (`admin`) | `internalAdapter` (`createVerificationValue`, `consumeVerificationValue`, `findUserById`, `createSession`), the `bearer` plugin, and `getSession` from an `Authorization` header. Client IDs are HMACs keyed with `BETTER_AUTH_SECRET` |
| The Showdown login server | `showdown.ts` (`action.php`, line 82), `showdown-admin.ts` (`adminName`) | `session`, `user` (id, name, `admin`, `allowed`), read only | `getSession` from the cookie, and nothing else |
| Invites and deletes | `players.ts` | inserts a `user` and a `discord` `account` with no token, reads `account.access_token` to mark "Invited", deletes a `user` (its sessions and accounts cascade) | none (Drizzle directly) |
| Test sign-in and seeding (local, previews) | `dev-sign-in.ts`, `scripts/accounts.ts` (`createTestPlayer`), `scripts/seed.ts`, `scripts/league-import.ts` | `user` (looked up by `username`), `session` | a plugin endpoint, `internalAdapter.createSession`, `setSessionCookie` |
| Discord sign-in on pkmn's own instance | `auth.ts` (`socialProviders`) | `user`, `account`, `session` | the Discord provider with `overrideUserInfoOnSignIn`. Production does not use it: a signed-out reader is redirected to the root site |

The table leads to these decisions:

- **The Showdown login server keeps no sign-in of its own.** It only reads the reader, so after the split it reads them the way every player route does: home's `/api/me` plus pkmn's local row. _(the agent's choice, forced by the code, 2026-12-07)_
- **Invites and deletes need a way to write into home.** An invite has to make home's `user` and its `discord` `account` before the player ever signs in. Better Auth then signs the player into that row, and an admin can put them in a series first. "Invited" is read from that account's missing token, and deleting a player removes their identity. Writing into home's database directly is impossible with one SQLite file per app. So the agent proposes a small internal home route behind a shared secret, called in-cluster; the pkmn split entry builds it. _(the agent's choice, 2026-12-07)_
- **Q: Where do admins sign in, and where do the MCP's tokens live?** **A:** Admins are shared across the Enbraile apps and their logic lives at home. Home holds every identity and the `admin` flag: its Better Auth gains `emailAndPassword` (sign-up off) and `username`, the admins' `credential` accounts move there, `/api/me` says whether the reader is an admin, and pkmn's `/admin` form signs in against home. pkmn drops Better Auth, keeps `allowed` and `pkmn_requested_at` in its own `user` table, and keeps the MCP's codes and tokens in two small tables of its own, checked against the reader's admin flag from home. **Why:** the owner: for Enbraile it is fine to have shared admins, with their logic at home. The alternative, a small Better Auth kept in pkmn for admins and the MCP, would have left pkmn two ways to know a reader. _(owner, 2026-12-07; the MCP's tables the agent's proposal)_
- **An admin session is already a home session.** By reading the code, not by a probe: an admin's cookie has home's prefix and domain, and home's `/api/me` would answer it with `discordId: null`.
- **Home's Better Auth carries pkmn's fields today.** `home/site/api/_lib/auth.ts` declares `admin` and `allowed` as additional fields and refuses a non-password account for an admin by reading `user.admin`. After the split those fields are pkmn's, so that hook goes or changes with the admin sign-in answer. _(found by the agent in the code, 2026-12-07)_
- **32 foreign keys stay.** Of the 34 references to `user.id` in `pkmn/site/api/_lib/schema.ts`, two belong to `session.user_id` and `account.user_id`, which leave with their tables.

### Jobs

- **Q: What replaces the Vercel cron `sweep-files`?** **A:** An in-process daily timer in pkmn's API container, calling `sweepFiles()` (`pkmn/site/api/_lib/sweep.ts`) directly at 04:00 UTC. The `/api/cron` route and `CRON_SECRET` go with Vercel. **Why:** SQLite makes the API exactly one process, so a timer in it runs once with no lock; `sweepFiles()` is already a plain function, so the timer needs no HTTP call, no secret and no CronJob manifest. A run missed by a restart at 04:00 is harmless: the sweep only removes objects older than a day that no row names, and the next day's run catches them. The timer starts in the container's entry point, never in `scripts/dev-api.ts`. _(the agent's choice from the code, 2026-12-07)_

### Files

- **Q: Do pkmn's files move to `tom`?** **A:** Yes, eventually, to a bucket store on `tom` with B2 as its backup, but not necessarily in this migration. The database port and the cutover must not depend on it: `S3_*` keeps pointing at B2 until the bucket entry runs, after the cutover. _(owner, 2026-12-07; refines the morning's "the buckets move to `tom`")_
- **Q: Does the code keep its file store variables?** **A:** Yes. The bucket store on `tom` is S3-compatible, so `S3_*` stays. _(owner, 2026-12-07)_
- **Q: Do browsers still upload and download straight from the bucket?** **A:** Yes. The bucket store gets its own public hostname behind Pangolin, for example `files.pkmn.enbraile.vip`. The code leaves one workable option without rewriting uploads. Save and game uploads are multipart with presigned part URLs (`partUrl`, parts of at least 16 MiB, four at once, `shared/upload.ts`), and downloads are presigned too (`downloadUrl` in `api/_lib/files.ts`), so a browser must reach the bucket. Any global size cap on `casper` must let a whole part through. The store needs B2's CORS rule ([How to Run and Deploy the Site](../../pkmn/site/how-to/run-and-deploy-the-site.md), step 6). _(the agent's choice, forced by the code, 2026-12-07)_
  - **Done 2026-12-09:** production's files are on the store `pkmn-files` on `tom`, at `files.pkmn.enbraile.vip`; B2's `pkmn-site-enbraile` is read by nothing and goes in the last clean-up ([The pkmn Site → Decisions](../../pkmn/site/explanation/site.md#decisions)).
  - **Settled 2026-12-09:** SigV4 signs the `host` header, so the API keeps its own calls on `S3_ENDPOINT` and signs the browsers' presigned URLs for `S3_PUBLIC_ENDPOINT` ([The pkmn Site → Decisions](../../pkmn/site/explanation/site.md#decisions)).

## Cluster Facts

Read off the cluster on 2026-12-07 ([storage → The Cluster as Measured](storage.md#the-cluster-as-measured)):

- `worker1` is the only node that takes workloads and the only Longhorn node; `controlplane1` is tainted. So every volume has one copy. When this was read the default class, `longhorn`, asked for three replicas; since later that day the default is `longhorn-encrypted`, one replica and encrypted, and new volumes use it ([Backups](#backups)).
- `worker1`'s drive is a DRAM-less QLC NVMe that stalls under sustained writes, which can take every Longhorn volume read-only at once.
- Nothing on `tom` was backed up: Longhorn's backup target had no URL and no recurring jobs ran.
- Capacity is ample: about 11.5 GiB of memory free on `worker1` and 877 GB on its Longhorn data disk.
- The Metrics API is not installed, so `kubectl top` fails; pod memory is read from the kubelet's `/stats/summary`.

## What the Docs Already Say

These findings narrow or contradict parts of the conversation.

- **Neon was the limit hit during the tournament.** Its free tier stopped answering after the site sent out its 5 GB of monthly transfer in five days. The site was on Neon's paid Launch plan from 2026-12-05 until the cutover (Neon's projects deleted 2026-12-08), and it was then optimised to read only what each page needs ([The pkmn Site → Data and Storage](../../pkmn/site/explanation/site.md#data-and-storage), and its Performance section's "Database transfer (2026-12-05)" and Decisions).
- **A December decision said no to the database on `tom`.** The pkmn site's decision on the league clock (2026-12-05) records that the owner "would not run a WebSocket hub or the database on `tom`", and it chose a Postgres sequence moved by statement triggers. This plan supersedes both: the database moves, and SQLite has neither sequences nor statement triggers, so the spike settles the clock's new form. The decision is rewritten when pkmn's port lands. (Rewritten on 2026-12-07 with the port; since 2026-12-09 it also says that Neon's transfer limit and the Vercel Functions' limits no longer apply.)
- **The private Showdown's queue wants the server off the owner's hardware** ([Private Showdown → tasks → Choose a cloud host for the server](../private-showdown/tasks.md#choose-a-cloud-host-for-the-server)). This plan left the server on `tom` behind Funnel, and moving it behind `casper` later is the other direction. That entry is left as it is; the owner reconciles the two. (On 2026-12-08 the server moved behind `casper`, still on `tom`.)
- **The DJ panel's live socket does not go through the panel's API.** It runs from the browser straight to the bot through Funnel ([The DJ Panel](../../dj/panel/explanation/panel.md)). Moving the panel's API alone needs no proxied WebSockets. `casper` carries them (101 in the front door's test), which matters only if the bot moves behind it. It did on 2026-12-09: the live socket now goes to `bot.dj.enbraile.vip` through `casper` ([Hosting → Decisions](../../general/explanation/hosting.md#decisions)).
- **More buckets than pkmn's.** Besides `pkmn-site-enbraile` and `pkmn-site-preview-enbraile` (the preview bucket deleted on 2026-12-08, production's emptied of users when its files moved to `tom` on 2026-12-09), B2 holds:
  - the public `showdown-assets-enbraile`, the private Showdown's sprite and sound mirror, served through the client's paths `/sprites/` and `/audio/`, by its Vercel rewrites until 2026-12-08 and by its nginx on `tom` once it moves ([How to Mirror Showdown's Sprites and Sounds](../../pkmn/showdown/how-to/mirror-showdown-assets.md));
  - the bot's `discord-voice-transcriptions-enbraile`, deleted by the owner on 2026-12-08 when the bot stopped storing transcripts ([The Enbraile Bot → Heard Lines](../../home/bot/explanation/bot.md#heard-lines)).

  See [Scope Edges](#scope-edges).

## Anchor Areas

- **Goal & success:** see [Goal](#goal).
- **Scope edges:** see [Scope Edges](#scope-edges).
- **Surfaces:**
  - In this repository:
    - `pkmn/site/`: the SQLite port (schema, a new migration baseline, transactions, raw SQL, the league clock), the split, the API's container and its entry point, its env, `vercel.json` and `api/index.ts` (retired), the frontend's image (`web.Dockerfile`, `nginx.conf`), `src/lib/api.ts` and the API's CORS (staging's alone, retired with it), `.env.example`, `compose.yaml`, and a conversion script from Postgres (removed 2026-12-09);
    - `home/site/`: the SQLite port with its own schema and migrations, a container for its API that also serves `public/index.html`, the internal route pkmn writes through, and a conversion script (removed 2026-12-09);
    - `dj/panel/`: its API's container and a frontend image, env;
    - `pkmn/showdown/`: the client's nginx image in place of `client/vercel.json`;
    - `.github/workflows/`: an image workflow per app, mirroring `home-bot.yml` and building the frontend too, and the Vercel deploy workflows, each deleted with its project;
    - `.mcp.json`: unchanged, since `pkmn.enbraile.vip/api/mcp` stays;
    - `pkmn/site/CLAUDE.md`, whose API rule names the one Vercel Function;
    - `.claude/skills/verify-site/`, whose local stack changes;
    - the docs listed in each entry.
  - In `dloez`, by the owner: per app a namespace, a `longhorn-encrypted` volume, the secret from 1Password, the API's and the frontend's Deployments and their image automation; a blueprint entry per hostname and its DNS line, the production names brought under casper's `dns.tf` once they point at `casper` ([The Production Names Today](#the-production-names-today)); the cache on `casper` (`homelab/apps/casper/`); Longhorn's recurring backups to B2; the bucket store later.
- **Dependencies & ordering:** the order is the one in [tasks](tasks.md).
  - Everything after the spike follows its findings on the driver, transactions and migrations.
  - Home's staging API comes before pkmn's port, because pkmn learns its reader from home.
  - The cutover needs staging to pass its checks, the same-origin frontend images, and Longhorn's backups with one tested restore ([Backups](#backups)).
  - A name moves from Vercel to `casper` before its blueprint entry exists, never after, so Traefik's one attempt at its certificate finds the name already pointing at `casper` ([The Production Names Today](#the-production-names-today)).
  - The cache on `casper` needs a frontend on `tom` to cache; the Vercel account is closed only once the last frontend, the DJ panel's, has left it.
  - The bucket store needs only the cutover; nothing before the cutover needs it.
  - Retiring Neon needs every app that reads it moved or removed; there is no quiet period (owner, 2026-12-08).
  - **External:** the owner's monitoring for `tom` (logs, alerts, an outside uptime check) is built in parallel, outside this queue ([The Cutover and Monitoring](#the-cutover-and-monitoring)). Nothing here waits for it, but the cutover is safer once it exists.
- **Data, secrets & config:**
  - Secrets go to `tom` as the private Showdown's do: a 1Password item in the `Homelab - Tom` vault per app, read by the manifests ([How to Deploy the Private Showdown](../../pkmn/showdown/how-to/deploy-showdown.md), step 2).
  - pkmn needs, after the split, a database file path in place of `DATABASE_URL`, `SITE_URL`, `S3_*`, `SHOWDOWN_*` and `OAUTH_CLIENT_SECRET` (`pkmn/site/.env.example`), home's in-cluster URLs and the shared secret of home's internal route. It has no Better Auth of its own any more. `CRON_SECRET` goes ([Jobs](#jobs)). The production frontend needs no build-time API host, since it is same-origin ([Calling the API](#calling-the-api)), but it needs `VITE_ROOT_URL`, which sends a signed-out reader to the root site.
  - Home's `BETTER_AUTH_SECRET` must stay the same through the cutover: sessions are signed with it, and the cutover's conversion copies them. The MCP's client IDs are HMACs of pkmn's `OAUTH_CLIENT_SECRET` (`api/_lib/oauth.ts`), and its codes and tokens are not converted, so an MCP client registers and signs in once more after the cutover.
  - Vercel's sensitive variables cannot be read back, so a production secret that lives only there is made anew on `tom`, never copied from Vercel. This holds for the Showdown login key and pkmn's bucket key. Home's two secrets were in the untracked `home/site/.env.production.local` ([How to Deploy the Root Site](../../home/site/how-to/deploy-the-site.md), steps 2 and 3); no such file is left on the owner's machine (2026-12-09).
  - Production data moves by a conversion script per app from Postgres to SQLite, repeatable from a `pg_dump`: a rehearsal copy for staging, then the final copy in a write freeze at the cutover. The split happens in that conversion: home's file gets the four sign-in tables, pkmn's file its own `user` rows. (Done at the cutover of 2026-12-08; the scripts and the `pg` driver removed 2026-12-09.)
  - Each app's migrations run at its process start, as the spike settles; there is no second process to run them.
- **Interfaces:**
  - Names under `enbraile.vip` that point at `casper`, DNS-only, never proxied, for the LaLiga reason ([The pkmn Site → Hosting and Deploys](../../pkmn/site/explanation/site.md#hosting-and-deploys)). New ones: staging's three names, and later the bucket store's. Moved from Vercel, each at its app's move: `enbraile.vip` and `pkmn.enbraile.vip` at the cutover; `showdown.enbraile.vip` and `dj.enbraile.vip` lost their records on 2026-12-08 and fall under the wildcard `*.enbraile.vip` at `casper`; the Showdown client's and the DJ panel's get their blueprint entries when they run on `tom` ([The Production Names Today](#the-production-names-today)). No API gets a production name of its own.
  - Calls between apps on `tom` stay in the cluster: pkmn to home's `/api/me`, pkmn to home's internal route, and later the DJ panel to the bot.
- **Reuse:**
  - The bot's deploy pattern: image on GitHub's arm64 runner to `ghcr.io`, then Flux image automation ([The Enbraile Bot → Deploying](../../home/bot/explanation/bot.md#deploying), `.github/workflows/home-bot.yml`, `home/bot/Dockerfile`).
  - The bot's SQLite precedent: one process, `journal_mode = WAL`, a file on a `longhorn-single-replica` volume (`home/bot/src/db.ts`).
  - The Hono app as `scripts/dev-api.ts` serves it on Node with `@hono/node-server`.
  - The bundled handler of home (`scripts/build-api.ts`, `api/_lib/handler.ts`).
  - `api/_lib/files.ts` unchanged against B2, and later against the new store.
- **Idempotency & rollback:**
  - Images are tagged per commit, so a rollback of code is Flux pinning an older tag; a migration that already ran stays, since migrations are forward only.
  - A Deployment on a `ReadWriteOnce` volume rolls out with the `Recreate` strategy: the old pod stops before the new one opens the file, so each deploy has a short gap.
  - **No rollback to Vercel is kept.** Until the clean-up deletes the Vercel projects, putting the DNS records back is one, at the cost of every write made on `tom` since ([The Cutover and Monitoring](#the-cutover-and-monitoring)).
  - The conversion scripts are repeatable: each writes a fresh file from a dump.
- **Portability:**
  - Every image is built for `linux/arm64` (Raspberry Pi CM5); the SQLite driver must ship or build arm64 binaries (the spike checks).
- **Observability:**
  - Today: Vercel's function logs, and nothing else ([The pkmn Site → Hosting and Deploys](../../pkmn/site/explanation/site.md#hosting-and-deploys)).
  - On `tom`: the pods' stdout through `kubectl logs`, the frontends' nginx access logs among them, and Pangolin's and CrowdSec's own views on `casper`, and the cache's own status header there.
  - Logs, alerts and an outside uptime check are the owner's parallel work outside this queue ([The Cutover and Monitoring](#the-cutover-and-monitoring)).
- **Verification:**
  - The load check's profile is a league night: six players at once for 10 minutes, each on a match page asking the league clock, games recorded meanwhile, and one save upload; the quiz with every player answering is run as a second pass. _(owner, 2026-12-07; the quiz pass the agent's addition)_
  - The gates stay as they are: `npm run gate` per project, and each image build.
  - The pkmn flows run through `verify-site`, on the local stack and against the staging hostname, and its flows are driven against production after the cutover.
  - A load check covers the pages that hurt during the tournament, against staging, with timings against Postgres from the spike.
  - The human-run checks are the owner's: everything in `dloez`, a check during a LaLiga match, the tested restore, and a game night after the cutover.
  - Previews and staging: none after the migration. The owner: for this group's size, localhost and production are enough. Changes are checked on the local stack through `verify-site`; the staging run on `tom` (home at `api-staging.enbraile.vip`, pkmn at `staging.pkmn.enbraile.vip` and `api-staging.pkmn.enbraile.vip`, the scratch bucket `dloez-tom-pkmn-staging`) exists only to prove the migration and is taken down after the cutover, in the clean-up entry. _(owner, 2026-12-07)_

## Risks

- **Two Pis at home become a single point of failure** for every app and for sign-in. A power cut, a home internet outage or a failed `worker1` takes down every app at once, page and API, and the sign-in with them. Once the frontends leave Vercel no page loads either. The cache on `casper` holds only the hashed files, never `index.html`, so it cannot serve a page on its own.
- **One copy on a stall-prone drive.** Every volume has one replica on `worker1`, whose drive is documented to stall ([Cluster Facts](#cluster-facts)). Longhorn's backups to B2 are the only second copy, and they count only once a restore is tested.
- **Neon's point-in-time restore goes away.** Until the cutover a mistake was undone with Neon's restore (Neon's projects deleted 2026-12-08) ([The pkmn Site → Data and Storage](../../pkmn/site/explanation/site.md#data-and-storage)). After the move a mistake is undone only to the last Longhorn backup, so the backup frequency sets how much can be lost.
- **Longhorn backs up a live file.** A backup of a SQLite database in WAL mode taken while the API writes is crash-consistent, which SQLite recovers from on open; the tested restore's integrity check is what proves it.
- **The SQLite port's own risks:** async transactions with the pinned Drizzle, and drizzle-kit's table rebuild wiping child rows ([Storage](#storage)). The spike proves the first; every later migration that rebuilds a parent table is read by hand for the second.
- **The site secret on `tom` can rewrite the front door.** The connector's credentials in 1Password can declare or overwrite any public resource of the Pangolin organization, so whoever holds them can publish or repoint any hostname `casper` serves.
- **No per-resource limits at the proxy.** One signed-in reader is limited only by the API's own per-user limits ([Protection](#protection)).
- **`casper` can be flooded.** An application-level flood can exhaust it (accepted, see [Protection](#protection)).
- **The front door adds a detour.** Requests go from the player to Madrid, then to `tom` through the tunnel: about 0.28 s for a first request from the owner's home, TLS included. Until the cache on `casper` holds them, every static file crosses the home uplink too.
- **The first minutes after a name moves.** Traefik cannot get a certificate before the name resolves to `casper` ([The Production Names Today](#the-production-names-today)). Between the DNS change and the certificate, a reader whose resolver already follows the new record meets Traefik's default certificate. A resolver that asked in the instant the record was replaced may cache "no record" for up to 30 minutes. Both happen inside an announced window.

## Scope Edges

- In: every frontend, the Showdown client's included, which moves with its API, and every Vercel project, workflow and token, which go ([How the Frontends Leave Vercel](#how-the-frontends-leave-vercel)).
- Out: a commercial CDN, for the static files or anything else.
- Out for now: the bot, which stayed on Funnel. The private Showdown server was out too, and moved behind `casper` on its own on 2026-12-08; the bot followed on its own on 2026-12-09.
- Out: any CDN or Cloudflare proxying in front of an API.
- Out: B2 as a whole. It stays for the backups and, until the bucket entry, pkmn's files. The apps' file buckets are `pkmn-site-enbraile` and `pkmn-site-preview-enbraile`; the public `showdown-assets-enbraile` mirror stays on B2 unless the owner adds it. _(the agent's reading, 2026-12-07)_ Since 2026-12-09 B2 holds the backups, the OpenTofu state and the Showdown mirror, which stays there (owner, 2026-12-09); the preview bucket went on 2026-12-08, and production's files left for `tom` on 2026-12-09.
- Out: changing the sign-in itself (Discord, the shared cookie, the root site's redirect) beyond where its tables live.
- Out: monitoring, which the owner builds in parallel ([The Cutover and Monitoring](#the-cutover-and-monitoring)), and a global rate limit or size cap on `casper`, an open question in `dloez`'s backlog.

## References

- `CLAUDE.md`, `pkmn/site/CLAUDE.md`, `docs/general/how-to/write-documentation.md`, `docs/work-in-progress/backlog.md`, `docs/work-in-progress/private-showdown/`.
- [Storage, Postgres and Files on tom](storage.md), and the spike's findings in [SQLite Spike](sqlite-spike.md).
- In `dloez` (named, not linked): `docs/homelab/how-to/expose-service-through-casper.md`, `docs/homelab/explanation/architecture.md`, `docs/homelab/explanation/casper.md`, `docs/homelab/explanation/tom-casper-tunnel.md`, `homelab/apps/tom/pangolin.yaml`, `pkmn-staging.yaml`, `home-api-staging.yaml`, `showdown.yaml` (its `DNSEndpoint`), `homelab/apps/casper/` (`docker-compose.yml`, `config/config.yml`, `config/traefik/traefik_config.yml` and `dynamic_config.yml`), `homelab/infrastructure/platform/config/external-dns.yaml`, `casper`'s `dns.tf`.
- Outside both: Traefik's middleware reference (the open-source list has no cache, read 2026-12-07) and its v3.7.20 source (`pkg/provider/acme/provider.go`, `pkg/server/configurationwatcher.go`); Vercel's Managing Cron Jobs; Cloudflare's docs on records with the same name and on batched record changes; public DNS through `dig`, 2026-12-07.
- Docs:
  - `docs/general/how-to/deploy-vercel-projects.md`, `docs/general/explanation/hosting.md`;
  - `docs/pkmn/site/how-to/run-the-api-on-tom.md`, `docs/home/site/how-to/run-the-api-on-tom.md`, `docs/home/site/how-to/deploy-the-site.md`;
  - `docs/pkmn/site/explanation/site.md` (Accounts, Data and Storage, Hosting and Deploys, League, Performance, Decisions);
  - `docs/pkmn/site/how-to/run-and-deploy-the-site.md`;
  - `docs/pkmn/site/how-to/verify-the-site.md`;
  - `docs/home/site/explanation/site.md`;
  - `docs/home/bot/explanation/bot.md`;
  - `docs/pkmn/showdown/explanation/showdown.md`;
  - `docs/pkmn/showdown/how-to/deploy-showdown.md`;
  - `docs/pkmn/showdown/how-to/mirror-showdown-assets.md`;
  - `docs/dj/panel/explanation/panel.md`.
- Code:
  - in `pkmn/site/`: `vercel.json`, `Dockerfile`, `web.Dockerfile`, `nginx.conf`, `src/components/site-shell.tsx` (`VITE_ROOT_URL`), `.env.example`, `compose.yaml`, `scripts/dev-api.ts`, `scripts/accounts.ts`, `api/_lib/schema.ts`, `db.ts`, `auth.ts`, `access.ts`, `app.ts`, `oauth.ts`, `mcp.ts`, `showdown.ts`, `showdown-admin.ts`, `series-data.ts`, `players.ts`, `dev-sign-in.ts`, `files.ts`, `sweep.ts`, `snapshot-parts.ts`, `shared/upload.ts`, `src/lib/api.ts` and `src/lib/auth-client.ts`;
  - `home/site/api/_lib/` (`app.ts`, `auth.ts`, `handler.ts`, `schema.ts`), `server.ts`, `home/site/scripts/build-api.ts`, `home/site/Dockerfile` and its `.dockerignore`, `home/site/public/index.html` and `home/site/vercel.json`;
  - `pkmn/showdown/Dockerfile`, `pkmn/showdown/client/vercel.json` and `default.conf.template`;
  - `home/bot/Dockerfile`, `home/bot/src/db.ts`;
  - `.github/workflows/` (`home-bot.yml`, `pkmn-api.yml`, `home-api.yml`, `pkmn-site.yml`, `home-site.yml`, `pkmn-showdown-client.yml`, `dj-panel.yml`);
  - `.mcp.json`.
