# tom Migration — Discovery

Planned with the owner in conversation on 2026-12-07, and revised the same day after the front door landed and the owner settled the storage questions. It graduates the backlog idea "home: take the sign-in tables out of pkmn's database" (owner, 2026-11-15). Every answer below is the owner's from 2026-12-07 unless it is marked as the agent's.

## Goal

Hosting the next pkmn series must not depend on free or small plans. Series 1's cup already hit one: Neon's free tier stopped answering on 2026-12-05 ([What the Docs Already Say](#what-the-docs-already-say)). So the APIs and their databases move off Vercel Functions and Neon. They go onto the owner's home Kubernetes cluster `tom`: two Raspberry Pi CM5 boards, arm64, Talos and Flux, with its manifests in the owner's separate `dloez` repository ([The Enbraile Bot → How It Runs](../../home/bot/explanation/bot.md#how-it-runs)). Each app gets its own SQLite database. They move one piece at a time, and the owner tests each piece before the next one starts.

The migration is done when:

- every API that holds or reads the group's data answers from `tom` behind the group's own front door, home, pkmn and zombies each over a SQLite database of their own;
- Neon is retired after two quiet weeks;
- every stateful volume on `tom` is backed up to Backblaze B2 by Longhorn, and a restore has been tested;
- pkmn's files have moved to a bucket store on `tom`, backed up to B2, in a later step that nothing before it depends on ([Files](#files));
- the owning docs say how it all runs.

## Decisions

### Where Things Run

- **Q: What moves to `tom`?** **A:** The APIs and their databases. pkmn's files follow later, as a separate step ([Files](#files)). The static frontends stay on Vercel. **Why:** the frontends get little traffic; the API and the data are what grow. _(owner, 2026-12-07; the files' timing refined the same day)_
- **Q: In what steps?** **A:** One piece at a time, each tested before the next: the front door (done), a spike that proves SQLite on pkmn's hardest code, home's API on `tom` at a staging name, pkmn's API ported with the sign-in split and run at a staging name, a load check, then home and pkmn cut over together. Zombies and then the DJ panel's API follow; pkmn's files move after the cutover; Neon is retired last ([tasks](tasks.md)). The order is the agent's proposal, reasoned from what each step needs, and the owner can reorder it. _(owner; the order the agent's proposal, 2026-12-07)_
- **Q: Which providers?** **A:** Compute on UpCloud, in Madrid, and object storage on Backblaze B2: the front door's server, and B2 for the OpenTofu state, for Longhorn's backups of `tom`'s volumes, and, until they move, pkmn's files. **Why:** Hetzner was chosen first and dropped the same day: its cost-optimized servers could not be ordered in any location, and the cheapest it offered with the same size cost about €20 a month, against €6 for UpCloud's 1 CPU / 2 GB plan in Madrid, which is also far closer to the players and to `tom` than Helsinki or Germany. B2 bills only what is stored (10 GB free, then $6.95 per TB a month), while Hetzner's object storage has a flat base price that includes 1 TB. EuroNodes was considered for the server and dropped: its API is not public, so a server there cannot be made by code. _(owner, 2026-12-07)_
- **Q: How are the buckets made?** **A:** By infrastructure-as-code in the `dloez` repository, the backup buckets included. The one exception is the bucket that holds the OpenTofu state, which the owner makes by hand and that repository documents. _(owner, 2026-12-07)_
- **Q: Where does it end?** **A:** Outside Vercel entirely: every frontend leaves it too, and the static files are served through a CDN that Spanish ISPs do not block during LaLiga matches. **Why:** the owner's end goal, stated once the APIs were running on `tom` at staging. It overrules "the static frontends stay on Vercel" as the end state; that remains true only until each frontend's own move. How the frontends are served and what plays the CDN's part is open ([tasks → Decide how the frontends leave Vercel and what serves their static files](tasks.md#decide-how-the-frontends-leave-vercel-and-what-serves-their-static-files)). _(owner, 2026-12-07)_
- **Q: Does the DJ panel's API move?** **A:** Yes, after pkmn is migrated and the clean-up is fully done, the renames of 1Password items and fields included. _(owner, 2026-12-07)_
- **Q: What about the bot and the private Showdown?** **A:** They stay on Tailscale Funnel for now and may move behind the front door later. _(owner, 2026-12-07)_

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
- **Q: One database or several?** **A:** One per app: home, pkmn and zombies each have their own. The DJ panel has none. _(owner, 2026-12-07)_ It also follows from SQLite: a file is opened by one process, so two apps could not share one. _(the agent's reading, 2026-12-07)_
- **Q: Does the data live as one copy on `worker1`?** **A:** Yes, until `worker1` gets a better drive or a second worker joins Longhorn: every volume has one replica (the default class `longhorn-encrypted` since 2026-12-07), and Longhorn's backups to B2 are the second copy. The cluster offers nothing else today ([Cluster Facts](#cluster-facts)). _(the agent's reading, forced by the cluster, 2026-12-07)_

### Backups

- **Q: How is the data backed up?** **A:** One mechanism for everything stateful on `tom`: Longhorn recurring backups of the volumes to Backblaze B2. No app-level dumps. How much can be lost is set by the backup frequency. A backup counts once a restore is tested: restore to a spare volume, open the database, run an integrity check. The owner built it in `dloez` in another session the same day: a nightly backup at 05:00 UTC keeping 14, of every volume that carries no recurring-job label of its own, and a restore of the bot's `dj-data` that opened with `PRAGMA integrity_check` answering ok. New volumes use the cluster's default class, `longhorn-encrypted` (one replica, encrypted), and add no backup labels, or they leave the backed-up group. _(owner, 2026-12-07; as reported by the session that built it)_
- **Q: When must it exist?** **A:** Before production data lands on `tom`: the backups run and one restore has been tested before the cutover. It is a human-run prerequisite of [tasks → Cut home and pkmn over to tom](tasks.md#cut-home-and-pkmn-over-to-tom), not an entry of this queue. _(owner, 2026-12-07)_ The staging copies before it do not count as production data landing: Neon stays the source of truth while they exist, so losing one loses nothing. _(the agent's reading, 2026-12-07; the owner can overrule it)_
- **Q: Does it cover what is already on `tom`?** **A:** Yes, being one mechanism for every volume, it covers the bot's `dj-data` too, which nothing backs up today ([Cluster Facts](#cluster-facts)). _(follows from the owner's decision, 2026-12-07)_

### The Cutover and Monitoring

- **Q: Must the cutover keep a rollback to Vercel?** **A:** No. Nothing is kept only for a fallback: the Vercel Functions need not stay able to run, and Neon is not a live fallback. What remains, for as long as Neon is kept, is the last Neon dump and Neon's own state at the freeze; a bad cutover is fixed forward on `tom`, or by restoring a volume from Longhorn's backup. _(owner, 2026-12-07; replaces the plan's rollback by repointing the frontend and home at Vercel and Neon)_
- **Q: Do logs, alerts and an outside uptime check block the migration?** **A:** No. The owner builds monitoring for `tom` in parallel, outside this queue; it is an external dependency, and nothing here waits for it. _(owner, 2026-12-07)_

### Calling the API

- **Q: Through a Vercel rewrite, or on its own hostname?** **A (proposed):** The page calls the API on its own hostname, for example `api.pkmn.enbraile.vip`, so API traffic never counts against Vercel's request allowance. The cookie already covers `enbraile.vip`, so this is expected to be mostly a CORS and credentials change. This is the agent's proposal, and the owner has not objected. _(proposed by the agent, 2026-12-07)_ Staging tries it first and the cutover verifies it ([tasks → Cut home and pkmn over to tom](tasks.md#cut-home-and-pkmn-over-to-tom)). Staging is built so: its page calls `api-staging.pkmn.enbraile.vip` with credentials, and its frontend on `tom` passes `/api/` and `/.well-known/` on to the API as the rewrite below would ([The pkmn Site → Decisions](../../pkmn/site/explanation/site.md#decisions)).
- **Q: What about callers other than the page?** **A (the agent's proposal, 2026-12-07):** These callers reach `pkmn.enbraile.vip/api/...` and `/.well-known/...` today. Each would need repointing or a rewrite that stays:
  - the private Showdown client's two rewrites, `/~~enbraile/action.php` and `/replays/<id>` ([The Private Showdown → In Production](../../pkmn/showdown/explanation/showdown.md#in-production));
  - the server's `SHOWDOWN_LOGIN_SERVER`;
  - `.mcp.json`'s `pkmn-site` URL;
  - the MCP's OAuth metadata.

  `siteOrigin` in `pkmn/site/api/_lib/oauth.ts` takes one origin from `BETTER_AUTH_URL`. It serves both as the frontend's (the redirect to `/admin/mcp`, and the consent route's `Origin` check) and as the API's (the MCP resource and token endpoints). So one variable cannot name two hosts without a code change. The proposal: keep `pkmn.enbraile.vip/api/*` and `/.well-known/*` as a Vercel rewrite to the API host for these few callers, and send only the page's own calls straight to the API host. The cutover entry checks it.

### Landing the Ported Code

- **The SQLite code cannot run on Vercel, and every push deploys there.** `.github/workflows/pkmn-site.yml` and `home-site.yml` run `vercel deploy` on every push that touches their project, with `--prod` on `main`, and pkmn's build runs `npm run db:migrate` against Neon (`pkmn/site/vercel.json`). So the first ported commit that reaches `main` would replace production with code that cannot run there. _(found by the agent in the workflows, 2026-12-07)_
- **Q: How does the port land before each app's cutover?** **A:** On `main`, with that app's Vercel deployments frozen: the first ported commit of an app also stops its Vercel deploy workflow, so production keeps its last Vercel build, which keeps working against Neon, until the cutover resumes the workflow as a frontend-only deploy. Changes made to the app in between reach production at its cutover, so the stretch from port to cutover is kept short and away from a live series. A long-lived branch per app, merged at its cutover, was the alternative. _(owner, 2026-12-07)_

### The Sign-in Split

- **Q: Do the sign-in tables leave pkmn's database?** **A:** Yes. With one database per app, they must ([Storage](#storage)).
  - Home's own database owns `user`, `session`, `account` and `verification`, with identity columns only.
  - pkmn keeps a `user` table of its own with the same IDs. It holds its own fields (`allowed`, `pkmn_requested_at`) and a copy of the name and image, so its foreign keys stay as they are. The `admin` flag is home's, shared by every app ([pkmn's Own Sign-in Paths](#pkmns-own-sign-in-paths)).
  - pkmn learns who the reader is from home's `/api/me`, as zombies does, through an in-cluster call on `tom`. It creates its local row the first time it sees a reader.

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
- **An admin session is already a home session.** By reading the code, not by a probe: an admin's cookie has home's prefix and domain, and home's `/api/me` would answer it with `discordId: null`. Zombies turns away a reader without a Discord ID (`zombies/site/api/_lib/viewer.ts`).
- **Home's Better Auth carries pkmn's fields today.** `home/site/api/_lib/auth.ts` declares `admin` and `allowed` as additional fields and refuses a non-password account for an admin by reading `user.admin`. After the split those fields are pkmn's, so that hook goes or changes with the admin sign-in answer. _(found by the agent in the code, 2026-12-07)_
- **32 foreign keys stay.** Of the 34 references to `user.id` in `pkmn/site/api/_lib/schema.ts`, two belong to `session.user_id` and `account.user_id`, which leave with their tables.

### Jobs

- **Q: What replaces the Vercel cron `sweep-files`?** **A:** An in-process daily timer in pkmn's API container, calling `sweepFiles()` (`pkmn/site/api/_lib/sweep.ts`) directly at 04:00 UTC. The `/api/cron` route and `CRON_SECRET` go with Vercel. **Why:** SQLite makes the API exactly one process, so a timer in it runs once with no lock; `sweepFiles()` is already a plain function, so the timer needs no HTTP call, no secret and no CronJob manifest. A run missed by a restart at 04:00 is harmless: the sweep only removes objects older than a day that no row names, and the next day's run catches them. The timer starts in the container's entry point, never in `scripts/dev-api.ts`. _(the agent's choice from the code, 2026-12-07)_

### Files

- **Q: Do pkmn's files move to `tom`?** **A:** Yes, eventually, to a bucket store on `tom` with B2 as its backup, but not necessarily in this migration. The database port and the cutover must not depend on it: `S3_*` keeps pointing at B2 until the bucket entry runs, after the cutover. _(owner, 2026-12-07; refines the morning's "the buckets move to `tom`")_
- **Q: Does the code keep its file store variables?** **A:** Yes. The bucket store on `tom` is S3-compatible, so `S3_*` stays. _(owner, 2026-12-07)_
- **Q: Do browsers still upload and download straight from the bucket?** **A:** Yes. The bucket store gets its own public hostname behind Pangolin, for example `files.pkmn.enbraile.vip`. The code leaves one workable option without rewriting uploads. Save and game uploads are multipart with presigned part URLs (`partUrl`, parts of at least 16 MiB, four at once, `shared/upload.ts`), and downloads are presigned too (`downloadUrl` in `api/_lib/files.ts`), so a browser must reach the bucket. Any global size cap on `casper` must let a whole part through. The store needs B2's CORS rule ([How to Run and Deploy the Site](../../pkmn/site/how-to/run-and-deploy-the-site.md), step 6). _(the agent's choice, forced by the code, 2026-12-07)_
  - **Still to settle in the bucket entry:** SigV4 signs the `host` header ([storage → A. An S3-compatible Store on tom](storage.md#a-an-s3-compatible-store-on-tom)), and `S3_ENDPOINT` is one variable. So either the API's own reads and writes go out through `casper` and back, or a second variable names the public endpoint for signing alone.

## Cluster Facts

Read off the cluster on 2026-12-07 ([storage → The Cluster as Measured](storage.md#the-cluster-as-measured)):

- `worker1` is the only node that takes workloads and the only Longhorn node; `controlplane1` is tainted. So every volume has one copy. When this was read the default class, `longhorn`, asked for three replicas; since later that day the default is `longhorn-encrypted`, one replica and encrypted, and new volumes use it ([Backups](#backups)).
- `worker1`'s drive is a DRAM-less QLC NVMe that stalls under sustained writes, which can take every Longhorn volume read-only at once.
- Nothing on `tom` was backed up: Longhorn's backup target had no URL and no recurring jobs ran.
- Capacity is ample: about 11.5 GiB of memory free on `worker1` and 877 GB on its Longhorn data disk.
- The Metrics API is not installed, so `kubectl top` fails; pod memory is read from the kubelet's `/stats/summary`.

## What the Docs Already Say

These findings narrow or contradict parts of the conversation.

- **Neon was the limit hit during the cup.** Its free tier stopped answering after the site sent out its 5 GB of monthly transfer in five days. The site has been on Neon's paid Launch plan since 2026-12-05, and it was then optimised to read only what each page needs ([The pkmn Site → Data and Storage](../../pkmn/site/explanation/site.md#data-and-storage), and its Performance section's "Database transfer (2026-12-05)" and Decisions).
- **A December decision said no to the database on `tom`.** The pkmn site's decision on the league clock (2026-12-05) records that the owner "would not run a WebSocket hub or the database on `tom`", and it chose a Postgres sequence moved by statement triggers. This plan supersedes both: the database moves, and SQLite has neither sequences nor statement triggers, so the spike settles the clock's new form. The decision is rewritten when pkmn's port lands.
- **The private Showdown's queue wants the server off the owner's hardware** ([Private Showdown → tasks → Choose a cloud host for the server](../private-showdown/tasks.md#choose-a-cloud-host-for-the-server)). This plan leaves the server on `tom` behind Funnel, and moving it behind `casper` later is the other direction. That entry is left as it is; the owner reconciles the two.
- **The DJ panel's live socket does not go through the panel's API.** It runs from the browser straight to the bot through Funnel ([The DJ Panel](../../dj/panel/explanation/panel.md)). Moving the panel's API alone needs no proxied WebSockets. `casper` carries them (101 in the front door's test), which matters only if the bot moves behind it.
- **More buckets than pkmn's.** Besides `pkmn-site-enbraile` and `pkmn-site-preview-enbraile`, B2 holds:
  - the public `showdown-assets-enbraile`, the private Showdown's sprite and sound mirror, served through the client's Vercel rewrites ([How to Mirror Showdown's Sprites and Sounds](../../pkmn/showdown/how-to/mirror-showdown-assets.md));
  - the bot's `discord-voice-transcriptions-enbraile` ([The Enbraile Bot → Transcripts](../../home/bot/explanation/bot.md#transcripts)).

  See [Scope Edges](#scope-edges).

## Anchor Areas

- **Goal & success:** see [Goal](#goal).
- **Scope edges:** see [Scope Edges](#scope-edges).
- **Surfaces:**
  - In this repository:
    - `pkmn/site/`: the SQLite port (schema, a new migration baseline, transactions, raw SQL, the league clock), the split, the API's container and its entry point, its env, CORS, `vercel.json`, `src/lib/api.ts` and `src/lib/auth-client.ts` for the API's base URL, `api/_lib/oauth.ts`, `.env.example`, `compose.yaml`, and a conversion script from Postgres;
    - `home/site/`: the SQLite port with its own schema and migrations, a container for its API, the internal route pkmn writes through, and a conversion script;
    - `zombies/site/`: its port, container and env; `dj/panel/`: its container and env;
    - `.github/workflows/`: an image workflow per API, mirroring `home-bot.yml`, and the Vercel deploy workflows;
    - `pkmn/showdown/client/vercel.json`, if its rewrites are repointed;
    - `.mcp.json`, if the MCP's URL changes;
    - `pkmn/site/CLAUDE.md`, whose API rule names the one Vercel Function;
    - `.claude/skills/verify-site/`, whose local stack changes;
    - the docs listed in each entry.
  - In `dloez`, by the owner: per API a namespace, a `longhorn-encrypted` volume, the secret from 1Password, the Deployment and its image automation; a blueprint entry per hostname and its DNS line; Longhorn's recurring backups to B2; the bucket store later.
- **Dependencies & ordering:** the order is the one in [tasks](tasks.md).
  - Everything after the spike follows its findings on the driver, transactions and migrations.
  - Home's staging API comes before pkmn's port, because pkmn learns its reader from home.
  - The cutover needs staging to pass its checks, and Longhorn's backups with one tested restore ([Backups](#backups)).
  - The bucket store needs only the cutover; nothing before the cutover needs it.
  - Retiring Neon needs every app moved and two quiet weeks.
  - **External:** the owner's monitoring for `tom` (logs, alerts, an outside uptime check) is built in parallel, outside this queue ([The Cutover and Monitoring](#the-cutover-and-monitoring)). Nothing here waits for it, but the cutover is safer once it exists.
- **Data, secrets & config:**
  - Secrets go to `tom` as the private Showdown's do: a 1Password item in the `Homelab - Tom` vault per app, read by the manifests ([How to Deploy the Private Showdown](../../pkmn/showdown/how-to/deploy-showdown.md), step 3).
  - pkmn needs a database file path in place of `DATABASE_URL`, plus `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `AUTH_COOKIE_DOMAIN`, `DISCORD_*`, `S3_*` and `SHOWDOWN_*` (`pkmn/site/.env.example`), home's in-cluster URL and the shared secret of home's internal route. `CRON_SECRET` goes ([Jobs](#jobs)). The frontend needs a new build-time variable naming the API's host.
  - `BETTER_AUTH_SECRET` must stay the same through the cutover, and the same in home and pkmn. Sessions and the MCP's client IDs are signed with it.
  - Production data moves by a conversion script per app from Postgres to SQLite, repeatable from a `pg_dump`: a rehearsal copy for staging, then the final copy in a write freeze at the cutover. The split happens in that conversion: home's file gets the four sign-in tables, pkmn's file its own `user` rows.
  - Each app's migrations run at its process start, as the spike settles; there is no second process to run them.
- **Interfaces:**
  - New DNS-only names under `enbraile.vip` that point at `casper`: home's API and its staging name, pkmn's API, its staging name and a staging frontend, zombies' and the DJ panel's APIs, and later the bucket store. They are never proxied, for the LaLiga reason ([The pkmn Site → Hosting and Deploys](../../pkmn/site/explanation/site.md#hosting-and-deploys)).
  - Calls between apps on `tom` stay in the cluster: pkmn and zombies to home's `/api/me`, pkmn to home's internal route, and later the DJ panel to the bot.
- **Reuse:**
  - The bot's deploy pattern: image on GitHub's arm64 runner to `ghcr.io`, then Flux image automation ([The Enbraile Bot → Deploying](../../home/bot/explanation/bot.md#deploying), `.github/workflows/home-bot.yml`, `home/bot/Dockerfile`).
  - The bot's SQLite precedent: one process, `journal_mode = WAL`, a file on a `longhorn-single-replica` volume (`home/bot/src/db.ts`).
  - The Hono app as `scripts/dev-api.ts` serves it on Node with `@hono/node-server`.
  - The bundled handler of home and zombies (`scripts/build-api.ts`, `api/_lib/handler.ts`).
  - `api/_lib/files.ts` unchanged against B2, and later against the new store.
  - Zombies' `viewerOf` for reading the reader from `/api/me`.
- **Idempotency & rollback:**
  - Images are tagged per commit, so a rollback of code is Flux pinning an older tag; a migration that already ran stays, since migrations are forward only.
  - A Deployment on a `ReadWriteOnce` volume rolls out with the `Recreate` strategy: the old pod stops before the new one opens the file, so each deploy has a short gap.
  - **No rollback to Vercel** ([The Cutover and Monitoring](#the-cutover-and-monitoring)).
  - The conversion scripts are repeatable: each writes a fresh file from a dump.
- **Portability:**
  - Every image is built for `linux/arm64` (Raspberry Pi CM5); the SQLite driver must ship or build arm64 binaries (the spike checks).
  - Zombies hands its bot request to Vercel's `waitUntil` through the request context and simply runs it where there is none ([The Zombies Site → Decisions](../../zombies/site/explanation/site.md#decisions)), which a long-lived Node process does.
  - Zombies' map images rely on Vercel's CDN keeping `immutable` answers. On `tom` only the browser caches them.
- **Observability:**
  - Today: Vercel's function logs, and nothing else ([The pkmn Site → Hosting and Deploys](../../pkmn/site/explanation/site.md#hosting-and-deploys)).
  - On `tom`: the pods' stdout through `kubectl logs`, and Pangolin's and CrowdSec's own views on `casper`.
  - Logs, alerts and an outside uptime check are the owner's parallel work outside this queue ([The Cutover and Monitoring](#the-cutover-and-monitoring)).
- **Verification:**
  - The load check's profile is a league night: six players at once for 10 minutes, each on a match page asking the league clock, games recorded meanwhile, and one save upload; the quiz with every player answering is run as a second pass. _(owner, 2026-12-07; the quiz pass the agent's addition)_
  - The gates stay as they are: `npm run gate` per project, and each image build.
  - The pkmn flows run through `verify-site`, on the local stack and against the staging hostname.
  - A load check covers the pages that hurt during the cup, against staging, with timings against Postgres from the spike.
  - The human-run checks are the owner's: everything in `dloez`, a check during a LaLiga match, the tested restore, and a game night after the cutover.
  - Previews and staging: none after the migration. The owner: for this group's size, localhost and production are enough. Changes are checked on the local stack through `verify-site`; the staging run on `tom` (home at `api-staging.enbraile.vip`, pkmn at `staging.pkmn.enbraile.vip` and `api-staging.pkmn.enbraile.vip`, the scratch bucket `dloez-tom-pkmn-staging`) exists only to prove the migration and is taken down after the cutover, in the clean-up entry. _(owner, 2026-12-07)_

## Risks

- **Two Pis at home become a single point of failure** for every app and for sign-in. A power cut, a home internet outage or a failed `worker1` takes down every API at once, and the sign-in with them, while the frontends on Vercel still load.
- **One copy on a stall-prone drive.** Every volume has one replica on `worker1`, whose drive is documented to stall ([Cluster Facts](#cluster-facts)). Longhorn's backups to B2 are the only second copy, and they count only once a restore is tested.
- **Neon's point-in-time restore goes away.** Today a mistake is undone with Neon's restore ([The pkmn Site → Data and Storage](../../pkmn/site/explanation/site.md#data-and-storage), and zombies' `delete-run`). After the move a mistake is undone only to the last Longhorn backup, so the backup frequency sets how much can be lost.
- **Longhorn backs up a live file.** A backup of a SQLite database in WAL mode taken while the API writes is crash-consistent, which SQLite recovers from on open; the tested restore's integrity check is what proves it.
- **The SQLite port's own risks:** async transactions with the pinned Drizzle, and drizzle-kit's table rebuild wiping child rows ([Storage](#storage)). The spike proves the first; every later migration that rebuilds a parent table is read by hand for the second.
- **The site secret on `tom` can rewrite the front door.** The connector's credentials in 1Password can declare or overwrite any public resource of the Pangolin organization, so whoever holds them can publish or repoint any hostname `casper` serves.
- **No per-resource limits at the proxy.** One signed-in reader is limited only by the API's own per-user limits ([Protection](#protection)).
- **`casper` can be flooded.** An application-level flood can exhaust it (accepted, see [Protection](#protection)).
- **The front door adds a detour.** Requests go from the player to Madrid, then to `tom` through the tunnel: about 0.28 s for a first request from the owner's home, TLS included.

## Scope Edges

- Out: the static frontends, which stay on Vercel.
- Out for now: the bot and the private Showdown server, which stay on Funnel.
- Out: any CDN or Cloudflare proxying in front of an API.
- Out: B2 as a whole. It stays for the backups and, until the bucket entry, pkmn's files. The apps' file buckets are `pkmn-site-enbraile` and `pkmn-site-preview-enbraile`; the public `showdown-assets-enbraile` mirror and the bot's transcripts bucket stay on B2 unless the owner adds them. _(the agent's reading, 2026-12-07)_
- Out: changing the sign-in itself (Discord, the shared cookie, the root site's redirect) beyond where its tables live.
- Out: monitoring, which the owner builds in parallel ([The Cutover and Monitoring](#the-cutover-and-monitoring)), and a global rate limit or size cap on `casper`, an open question in `dloez`'s backlog.

## References

- `CLAUDE.md`, `pkmn/site/CLAUDE.md`, `docs/general/how-to/write-documentation.md`, `docs/work-in-progress/backlog.md`, `docs/work-in-progress/private-showdown/`.
- [Storage, Postgres and Files on tom](storage.md), and the spike's findings in [SQLite Spike](sqlite-spike.md).
- In `dloez` (named, not linked): `docs/homelab/how-to/expose-service-through-casper.md`, `docs/homelab/explanation/architecture.md`, `homelab/apps/tom/pangolin.yaml`, `casper`'s `dns.tf`.
- Docs:
  - `docs/general/how-to/deploy-vercel-projects.md`;
  - `docs/pkmn/site/explanation/site.md` (Accounts, Data and Storage, Hosting and Deploys, League, Performance, Decisions);
  - `docs/pkmn/site/how-to/run-and-deploy-the-site.md`;
  - `docs/pkmn/site/how-to/verify-the-site.md`;
  - `docs/home/site/explanation/site.md`;
  - `docs/home/bot/explanation/bot.md`;
  - `docs/pkmn/showdown/explanation/showdown.md`;
  - `docs/pkmn/showdown/how-to/deploy-showdown.md`;
  - `docs/pkmn/showdown/how-to/mirror-showdown-assets.md`;
  - `docs/zombies/site/explanation/site.md`;
  - `docs/dj/panel/explanation/panel.md`.
- Code:
  - in `pkmn/site/`: `vercel.json`, `.env.example`, `compose.yaml`, `scripts/dev-api.ts`, `scripts/accounts.ts`, `api/_lib/schema.ts`, `db.ts`, `auth.ts`, `access.ts`, `app.ts`, `oauth.ts`, `mcp.ts`, `showdown.ts`, `showdown-admin.ts`, `series-data.ts`, `players.ts`, `dev-sign-in.ts`, `files.ts`, `sweep.ts`, `snapshot-parts.ts`, `shared/upload.ts`, `src/lib/api.ts` and `src/lib/auth-client.ts`;
  - `home/site/api/_lib/` (`app.ts`, `auth.ts`, `handler.ts`, `schema.ts`), `home/site/scripts/build-api.ts` and `home/site/vercel.json`;
  - `home/bot/Dockerfile`, `home/bot/src/db.ts`;
  - `zombies/site/api/_lib/viewer.ts`, `coach.ts`, `runs.ts`, `maps.ts`;
  - `.github/workflows/` (`home-bot.yml`, `pkmn-site.yml`, `home-site.yml`, `zombies-site.yml`);
  - `.mcp.json`.
