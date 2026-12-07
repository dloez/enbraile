# tom Migration — Tasks

The order is the agent's proposal of 2026-12-07, reasoned from what each entry needs ([Discovery → Where Things Run](discovery.md#where-things-run)); the owner can reorder it. The front door is built and verified ([Discovery → The Front Door as Built](discovery.md#the-front-door-as-built)). Exposing any hostname below is one blueprint entry in `dloez`'s `homelab/apps/tom/pangolin.yaml` and one line in `casper`'s `dns.tf`, in one pull request, as `docs/homelab/how-to/expose-service-through-casper.md` in `dloez` says. Never look a new name up before its record exists.

## Decide where admin sign-in and the MCP's tokens live after the split

The split moves `user`, `session`, `account` and `verification` into home's own database. pkmn's admin sign-in and the MCP's OAuth both use those tables through Better Auth features home does not run ([Discovery → pkmn's Own Sign-in Paths](discovery.md#pkmns-own-sign-in-paths)):

- Admin sign-in uses `emailAndPassword` and the `username` plugin, with `credential` accounts.
- The MCP keeps codes in `verification`, makes its access tokens as sessions, and reads them with the `bearer` plugin.

The Showdown login server and the player routes only read the reader, so they follow the plan as written. The answer shapes home's port (whether it gains password sign-in, and what becomes of its admin hook) as well as pkmn's.

**Needs the author:**
- Where do admins sign in, and where do the MCP's tokens live? Recommended: home holds every identity, and pkmn drops Better Auth.
  - Home's Better Auth gains `emailAndPassword` (sign-up off) and `username`, and the admins' `credential` accounts move there.
  - pkmn's `/admin` form signs in against home.
  - The MCP keeps its codes and tokens in two small pkmn tables of its own, checked against pkmn's `admin` flag.

  This matches today, where an admin's cookie is already a home-shaped session. The alternative: pkmn keeps a small Better Auth of its own for admins and the MCP, with its own session table and a cookie of its own on the API's host. Players still come from home. Less code moves, but pkmn ends up with two ways to know a reader.

**Do:**
- [ ] Record the answer, dated, in [Discovery → The Sign-in Split](discovery.md#the-sign-in-split), and update the Do of the home and pkmn entries below to match.

**Acceptance:**
- Claude-run: none.
- Human-run: the owner answers.
- Reuse: none.
- Neighbors: [The Root Site → Decisions](../../home/site/explanation/site.md#decisions) (a shared cookie, not an OAuth provider of our own).
- Forbidden: none.

**Touches:** `docs/work-in-progress/tom-migration/discovery.md`

## Run home's API on SQLite on tom at a staging hostname

Home is the smallest app and the one every other app's sign-in depends on, so it moves first ([Discovery → The Sign-in Split](discovery.md#the-sign-in-split)). Its Better Auth gets a SQLite database of its own with the four sign-in tables, and runs as a container on `tom` at a staging name, with a copy of production's identities. Production sign-in stays on Vercel and Neon.

**Do:**
- [ ] In the same change as the first ported commit, stop home's Vercel deployments by taking the `push` trigger out of `.github/workflows/home-site.yml` (keeping `workflow_dispatch`), so production keeps its last Vercel build until the cutover ([Discovery → Landing the Ported Code](discovery.md#landing-the-ported-code)).
- [ ] Port `home/site/` to SQLite with the driver and transaction model of `sqlite-spike.md`: `api/_lib/schema.ts` owns `user` (identity columns only), `session`, `account` and `verification`, with a migration baseline of its own (home has none today; pkmn's migrations made its tables). Better Auth's adapter runs with `provider: "sqlite"`. Admin sign-in as the decision above says; the `admin` and `allowed` fields and the admin hook in `api/_lib/auth.ts` go or change with it.
- [ ] Make what differs on staging configurable, production's values unchanged: Better Auth's `baseURL`, the cookie prefix and domain, and `trustedOrigins` (all fixed in `api/_lib/auth.ts` today).
- [ ] A server entry point that runs the migrations, then serves `app.fetch` with `@hono/node-server`, plus `GET /api/health`. A `home/site/Dockerfile` for `linux/arm64` and `.github/workflows/home-api.yml` mirroring `home-bot.yml` (gate, then `ghcr.io/dloez/enbraile-home-api:main-<UTC timestamp>-<short sha>`, package public).
- [ ] `home/site/scripts/from-postgres.ts`: reads the four tables from any Postgres (`SOURCE_DATABASE_URL`) and writes a fresh SQLite file with the same IDs. A flag leaves out `session` and `verification`, for staging copies. It is repeatable from a `pg_dump` of pkmn's Neon database restored into a throwaway local Postgres.
- [ ] Manifests (owner, in `dloez`): a namespace, a `longhorn-single-replica` volume, the secret from 1Password, a Deployment with the `Recreate` strategy, resource limits, readiness on the health route, and the image automation. A staging name such as `api-staging.enbraile.vip`.
- [ ] Staging's sign-in stays apart from production's: a `BETTER_AUTH_SECRET` of its own, and a cookie prefix of its own on `enbraile.vip` (for example `enbraile-staging`), so pkmn's staging hosts later receive it and production's `enbraile` cookie is never read or written. Discord sign-in on staging uses a redirect URL the owner adds to the Discord application.
- [ ] Load the converted copy: scale the Deployment to 0, copy the file onto the volume from a one-off pod, scale back to 1.
- [ ] Apply the [Discovery → Landing the Ported Code](discovery.md#landing-the-ported-code) answer to `home-site.yml`.
- [ ] Create `docs/general/explanation/hosting.md`, listed in `docs/index.md`: what runs where (`casper`, the connector, each API on `tom`), the protection layers, the storage and backup decisions, with dates, from [Discovery → Decisions](discovery.md#decisions). Name `dloez` in prose and link nothing in it by path. The front door's entry left this undone.

**Acceptance:**
- Claude-run:
  - `npm run gate` in `home/site/`; the image builds in the workflow.
  - `curl -sS https://api-staging.enbraile.vip/api/health` answers `200`.
  - Row counts per table in the converted file match the source Postgres for `user` and `account`.
  - Every link in the hosting doc resolves.
- Human-run:
  - The owner applies the manifests and the hostname, and adds the staging redirect to the Discord application.
  - In a browser on `https://api-staging.enbraile.vip/api/me`, the owner runs in the console `fetch('/api/auth/sign-in/social',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({provider:'discord',callbackURL:'https://api-staging.enbraile.vip/api/me'})}).then(r=>r.json()).then(j=>location=j.url)`, signs in with Discord, and `/api/me` answers their own user ID and Discord ID, the same ID as in production.
  - The browser's production `enbraile` cookie is unchanged afterwards, and `enbraile.vip` still signs them in.
- Reuse: `home/site/api/_lib/app.ts` as the one app; `home/bot/Dockerfile` and `.github/workflows/home-bot.yml`; `home/bot/src/db.ts`'s WAL setup.
- Neighbors: `home/site/scripts/build-api.ts` for bundling the Hono app.
- Forbidden: production's `BETTER_AUTH_SECRET` or cookie prefix on staging; the staging API reading Neon; copied sessions on staging; a volume without `longhorn-single-replica`; a Funnel address.

**Touches:** `home/site/`, `.github/workflows/home-api.yml`, `.github/workflows/home-site.yml`, `docs/general/explanation/hosting.md`, `docs/index.md`, `docs/home/site/`
**After:** Decide where admin sign-in and the MCP's tokens live after the split

## Run pkmn's API on SQLite on the local stack

pkmn moves from Postgres to SQLite, still with its own Better Auth over its own sign-in tables, and every flow keeps working on the local stack. The split follows in the next entry. The port follows `sqlite-spike.md` for each point it settled.

**Do:**
- [ ] In the same change as the first ported commit, stop pkmn's Vercel deployments by taking the `push` trigger out of `.github/workflows/pkmn-site.yml` (keeping `workflow_dispatch`), so production keeps its last Vercel build until the cutover ([Discovery → Landing the Ported Code](discovery.md#landing-the-ported-code)).
- [ ] `api/_lib/db.ts` opens a SQLite file through the spike's driver; `api/_lib/schema.ts` in `sqlite-core`, with a new migration baseline in `drizzle/` replacing the 44 Postgres migrations, run at process start.
- [ ] Port the transactions, locks, raw SQL (`snapshot-parts.ts`, `series-data.ts`, `spends.ts`, `league.ts`, `overrides.ts`, `item-icons.ts`, `wrapped.ts`, `teams.ts`, `showdown.ts`), the enums and the league clock as the spike settled them.
- [ ] Before porting, capture the Postgres answers the byte-for-byte check compares against: on the local stack as it stands, after `npm run seed`, save the match page's, the team list's and the spending ledger's API answers to files outside the repo.
- [ ] `compose.yaml` keeps MinIO and drops Postgres; `npm run seed`, `admin:create`, `league-import` and `wipe-imports` write the SQLite file (`scripts/target.ts` keeps its guard).
- [ ] Apply the [Discovery → Landing the Ported Code](discovery.md#landing-the-ported-code) answer to `pkmn-site.yml`.
- [ ] Update `pkmn/site/CLAUDE.md`'s API rule, [The pkmn Site](../../pkmn/site/explanation/site.md) (Stack, Data and Storage, League, and the league clock decision of 2026-12-05), [How to Run and Deploy the Site](../../pkmn/site/how-to/run-and-deploy-the-site.md), [How to Verify the Site](../../pkmn/site/how-to/verify-the-site.md) and the `verify-site` skill.

**Acceptance:**
- Claude-run:
  - `npm run gate` in `pkmn/site/`.
  - `grep -rn 'pgTable\|pgEnum\|drizzle-orm/node-postgres\|for("update")' pkmn/site/api pkmn/site/scripts` finds nothing.
  - Through `verify-site` on the local stack: Red, Blue and Leaf sign in, Leaf waits and is let in; an admin invites and deletes a player; a save upload and a game download; a league match played through ban, pick and result while a second page's clock moves; the quiz; the MCP signs in and `site_get` of `series` answers.
  - The match page's, team list's and spending ledger's answers match the captured Postgres answers byte for byte, for the same seed.
- Human-run: none; nothing is deployed.
- Reuse: `sqlite-spike.md`'s patterns; `scripts/accounts.ts`; `home/bot/src/db.ts`'s WAL setup.
- Neighbors: the home entry before, the same driver and migration setup.
- Forbidden: a second copy of a route for SQLite; Postgres-only SQL left behind; a migration that rebuilds a parent table without the guard the spike names; a change to production on Vercel.

**Touches:** `pkmn/site/`, `.github/workflows/pkmn-site.yml`, `.claude/skills/verify-site/`, `docs/pkmn/site/`

## Learn pkmn's reader from home and keep pkmn's own user table

The sign-in tables leave pkmn's database ([Discovery → The Sign-in Split](discovery.md#the-sign-in-split)). pkmn keeps its own `user` rows with the same IDs, so its 32 remaining foreign keys do not change, and learns the reader from home's `/api/me`.

**Do:**
- [ ] pkmn's `user` keeps `id`, its own fields (`admin`, `allowed`, `pkmn_requested_at`) and a copy of `name` and `image`; `session`, `account` and `verification` leave pkmn's schema.
- [ ] pkmn reads the reader from home's `/api/me`, as `zombies/site/api/_lib/viewer.ts` does, at a home URL from a variable (in-cluster on `tom`). It makes its local row on first sight, and refreshes the name and image when they differ. This replaces every `getSession` call (`access.ts`, `admin.ts`, `series-data.ts`, `app.ts`, `showdown.ts`, `showdown-admin.ts`), and the page's session read (`src/lib/auth-client.ts`).
- [ ] A small internal home route behind a shared secret, called by pkmn in-cluster, for what pkmn writes into identity:
  - an invite, which makes the `user` and `discord` `account` with the same ID as pkmn's row;
  - "Invited", which comes from the account's missing token;
  - deleting a player (`pkmn/site/api/_lib/players.ts`).
- [ ] Admin sign-in and the MCP as [Decide where admin sign-in and the MCP's tokens live after the split](#decide-where-admin-sign-in-and-the-mcps-tokens-live-after-the-split) settled.
- [ ] Keep the local stack and `verify-site` working: home's API beside pkmn's in `npm run dev` or `compose.yaml`, the test sign-in moved to home behind `DEV_SIGN_IN`, and `npm run seed`, `admin:create` and `league-import` making their users where they now live.
- [ ] Update [The pkmn Site → Accounts](../../pkmn/site/explanation/site.md#accounts) and Data and Storage, [The Root Site](../../home/site/explanation/site.md), [How to Verify the Site](../../pkmn/site/how-to/verify-the-site.md), [How to Run and Deploy the Site](../../pkmn/site/how-to/run-and-deploy-the-site.md) and the `verify-site` skill.

**Acceptance:**
- Claude-run:
  - `npm run gate` in `pkmn/site/` and `home/site/`.
  - `grep -rn 'better-auth' pkmn/site/api` matches only what the admin decision allows.
  - Through `verify-site` on the local stack: Red, Blue and Leaf sign in, Leaf waits and is let in, an admin invites and deletes a player and the deleted player's identity is gone from home's file, the MCP signs in, and `/~~enbraile/action.php` with a session cookie answers `"loggedin":true`.
- Human-run: none; nothing is deployed.
- Reuse: zombies' `viewerOf`; home's `/api/me`; `pkmn/site/api/_lib/dev-sign-in.ts`, moved rather than rewritten.
- Neighbors: `zombies/site/api/_lib/viewer.ts`.
- Forbidden: pkmn opening home's file; changing any foreign key of pkmn's other tables; an internal route reachable from outside the cluster.

**Touches:** `pkmn/site/`, `home/site/`, `.claude/skills/verify-site/`, `docs/pkmn/site/`, `docs/home/site/`
**After:** Run pkmn's API on SQLite on the local stack; Run home's API on SQLite on tom at a staging hostname; Decide where admin sign-in and the MCP's tokens live after the split

## Run pkmn's API on tom at a staging hostname against converted production data

The ported API runs on Node in a container on `tom`, at a staging name, against a converted copy of production data and a scratch copy of the files, and reads its reader from home's staging API in-cluster. Production stays on Vercel and Neon.

**Do:**
- [ ] A container for the API in `pkmn/site/`: a server entry point that runs the migrations, starts the daily sweep timer and serves `site.fetch` with `@hono/node-server`, plus `GET /api/health`. The timer calls `sweepFiles()` (`api/_lib/sweep.ts`) at 04:00 UTC; the `/api/cron` route and `CRON_SECRET` go ([Discovery → Jobs](discovery.md#jobs)).
- [ ] `.github/workflows/pkmn-api.yml` mirroring `home-bot.yml`: gate, then `linux/arm64` to `ghcr.io/dloez/enbraile-pkmn-api:main-<UTC timestamp>-<short sha>`, package public.
- [ ] `pkmn/site/scripts/from-postgres.ts`: reads pkmn's Postgres (`SOURCE_DATABASE_URL`, a `pg_dump` of Neon production restored into a throwaway local Postgres) and writes a fresh SQLite file in the new schema: `jsonb` to text, timestamps and enums as the port stores them, pkmn's `user` rows with only pkmn's fields, no sign-in tables. Repeatable; it refuses to write over a file that exists.
- [ ] Manifests (owner, in `dloez`): a namespace, a `longhorn-single-replica` volume, the secret from 1Password (every variable in `.env.example`), a Deployment with the `Recreate` strategy, resource limits, readiness on the health route, and the image automation. A staging name such as `api-staging.pkmn.enbraile.vip`.
- [ ] Files: a scratch B2 bucket for staging (owner, by IaC in `dloez`), copied from `pkmn-site-enbraile` with `rclone`, with B2's CORS rule for the staging origin ([How to Run and Deploy the Site](../../pkmn/site/how-to/run-and-deploy-the-site.md), step 6). The staging sweep only ever sees that bucket.
- [ ] A staging frontend at a name under `enbraile.vip` such as `staging.pkmn.enbraile.vip`: a Vite build of the same commit with the API's host in a new build-time variable (for example `VITE_API_URL`), read by `src/lib/api.ts` and `src/lib/auth-client.ts` and empty, meaning same origin, everywhere else. Either a prebuilt static deploy aliased to that name, or served from `tom`; pick the one that leaves production's Vercel setup untouched and say which. It must not be a `vercel.app` URL or localhost: the cookies are `SameSite=Lax`.
- [ ] The API answers CORS with credentials for the staging frontend's origin alone. This is the [Discovery → Calling the API](discovery.md#calling-the-api) proposal, tried here first.
- [ ] Staging's sign-in is home's staging: pkmn's staging API calls home's staging API in-cluster, and the staging cookie prefix from the home entry reaches both staging hosts.
- [ ] A staging-only admin for the checker, made with `npm run admin:create` on the converted files before they are loaded, where the admin decision put admins ([Discovery → Storage](discovery.md#storage): scripts never run against a live database). The admin signs in with the password form; no test sign-in is on.
- [ ] Load the converted copies of home and pkmn (scale to 0, copy from a one-off pod, scale to 1, as the home entry did), and record in the hosting doc how pkmn runs on `tom`.

**Acceptance:**
- Claude-run:
  - `npm run gate` in `pkmn/site/`; the image builds in the workflow.
  - `curl` of the staging health route answers `200`.
  - Row counts per table match between the source Postgres and the converted file.
  - Through `verify-site` against the staging frontend, signed in as the staging-only admin: the series page, a player's PC, the match page and a team load with production's data; an upload and a download work against the scratch bucket; the MCP's `site_get` of `series` answers when pointed at staging.
  - The pod's log shows the sweep timer scheduled, and calling `sweepFiles()` once by hand in the pod answers the keys it kept.
  - With a production session cookie in the browser, staging does not accept it, and signing in or out on staging leaves the production cookie as it was.
- Human-run: the owner applies the manifests, the hostnames and the scratch bucket; plays a match on the staging frontend with a second player.
- Reuse: `scripts/dev-api.ts`'s `serve` of `site.fetch`; the home entry's Dockerfile, workflow and file loading; `api/_lib/sweep.ts`'s `sweepFiles()` unchanged.
- Neighbors: the home staging entry; `home/bot/Dockerfile`.
- Forbidden:
  - the staging API reaching Neon production or the production B2 bucket;
  - production's `BETTER_AUTH_SECRET` or cookie prefix on staging;
  - a sweep timer in `scripts/dev-api.ts`;
  - a Funnel address;
  - a second copy of the API's routes for the container.

**Touches:** `pkmn/site/`, `.github/workflows/pkmn-api.yml`, `docs/general/explanation/hosting.md`, `docs/pkmn/site/how-to/run-and-deploy-the-site.md`
**After:** Learn pkmn's reader from home and keep pkmn's own user table

## Limit each reader's requests to pkmn's API

Pangolin 1.27.2 has no per-resource rate limit, so the API's own per-user limit is the only one a single signed-in reader meets ([Discovery → Protection](discovery.md#protection)). The API is one process, so the counts can live in memory.

**Do:**
- [ ] A Hono middleware beside `requireAllowed` in `api/_lib/access.ts`, keyed by the reader's user ID, answering `429` with `Retry-After` over the limit. Set the limit from the pages' own rates in the code, well above them: the league clock's ask every 5 to 20 s, the quiz's `quiz/clock` every second, and the reads each page makes on load. Record the figures and their reasoning in [The pkmn Site → Decisions](../../pkmn/site/explanation/site.md#decisions).
- [ ] The same for the routes a reader reaches before sign-in, keyed by address, if any are not already behind Better Auth's limiter.

**Acceptance:**
- Claude-run:
  - `npm run gate` in `pkmn/site/`.
  - On the local stack, a burst from one session above its limit gets `429`s, while another session's reads still answer.
  - Through `verify-site`, a league match and the quiz played at their normal pace never meet the limit.
- Human-run: none beyond the staging deploy, which Flux rolls out.
- Reuse: `api/_lib/access.ts`'s reader.
- Neighbors: Better Auth's built-in limiter on `/api/auth/*`.
- Forbidden: a limit shared across readers; a limit kept in the database.

**Touches:** `pkmn/site/api/_lib/`, `docs/pkmn/site/explanation/site.md`
**After:** Run pkmn's API on tom at a staging hostname against converted production data

## Decide what the load check must cover

The load check proves staging stands a game night before production moves. It needs a profile the owner agrees to. The question of whether Vercel or B2 came near a limit during the cup no longer decides anything: the API moves either way and the files stay on B2 through the cutover, so it was dropped on 2026-12-07.

**Needs the author:**
- What load should staging stand? Recommended: the cup's busiest hour: every player on the match page, asking the league clock ([The pkmn Site → League](../../pkmn/site/explanation/site.md#league)), plus the quiz with every player answering each second. Repeat it for 10 minutes against staging. The alternative: a lighter check, one match page per player for a few minutes, trusting the spike's timings for the rest.

**Do:**
- [ ] Record the profile, dated, in [Discovery → Anchor Areas](discovery.md#anchor-areas) (Verification), and put it into the next entry.

**Acceptance:**
- Claude-run: none.
- Human-run: the owner answers.
- Reuse: none.
- Neighbors: [The pkmn Site → Performance](../../pkmn/site/explanation/site.md#performance), whose measuring passes the load check mirrors.
- Forbidden: a load profile no one agreed to.

**Touches:** `docs/work-in-progress/tom-migration/discovery.md`

## Run the load check against pkmn's staging API

Staging runs the agreed profile, on `tom` through `casper`, with test players.

**Do:**
- [ ] Test players added to the copied series with `scripts/accounts.ts`'s `createTestPlayer` on freshly converted files, which are then loaded onto staging's volumes as before ([Discovery → Storage](discovery.md#storage): scripts never run against a live database). They sign in through home's staging test sign-in, turned on (`DEV_SIGN_IN=1`) for the run only.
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
**After:** Decide what the load check must cover; Limit each reader's requests to pkmn's API

## Decide what replaces preview deployments for the API

Today each branch's push gets a Vercel preview with its own function. The preview's build migrates and seeds Neon's `dev` branch and the preview bucket, and it signs in with the test sign-in ([The pkmn Site → Hosting and Deploys](../../pkmn/site/explanation/site.md#hosting-and-deploys)). The SQLite code cannot run in a Vercel function, so API previews end with the port, whatever is chosen ([Discovery → Storage](discovery.md#storage)).

**Needs the author:**
- What do previews become? Recommended: no API previews. Checks run on the local stack through `verify-site`, which is how changes are checked today, and the staging name stays for checks against production-shaped data. Frontend previews could only call an API under `enbraile.vip` from a name under `enbraile.vip`, since a `vercel.app` page's fetches carry no `SameSite=Lax` cookie, so they end too. The alternative: a per-branch API on `tom`, with a seeded file per branch.

**Do:**
- [ ] Record the answer in [The pkmn Site → Decisions](../../pkmn/site/explanation/site.md#decisions), and update the cutover entry to match.

**Acceptance:**
- Claude-run: none.
- Human-run: the owner answers.
- Reuse: none.
- Neighbors: [How to Deploy the Vercel Projects](../../general/how-to/deploy-vercel-projects.md).
- Forbidden: none.

**Touches:** `docs/pkmn/site/explanation/site.md`

## Cut home and pkmn over to tom

Production moves in one window: home's and pkmn's APIs and data move to `tom` together, each to its own database, the sign-in split done in the conversion. There is no rollback to Vercel ([Discovery → Anchor Areas](discovery.md#anchor-areas), Idempotency & rollback): what remains, for as long as Neon is kept, is the final Neon dump and Neon's own state at the freeze.

**Before it, outside this queue (owner, in `dloez`):** Longhorn's recurring backups of `tom`'s volumes to B2 run, and one restore has been tested: restored to a spare volume, the database opened, its integrity check passed ([Discovery → Backups](discovery.md#backups)). Production data must not land on `tom` before that.

**Do:**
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
**After:** Run the load check against pkmn's staging API; Decide what replaces preview deployments for the API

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
- [ ] A container with the entry point pattern of home and pkmn, `.github/workflows/zombies-api.yml`, manifests in `dloez` (a `longhorn-single-replica` volume, `Recreate`), a staging name and then a production name behind Pangolin.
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

## Decide whether the DJ panel's API moves to tom

The panel's function forwards calls to the bot and reads `/api/me` ([The DJ Panel](../../dj/panel/explanation/panel.md)); it holds no data, so nothing forces it to move.

**Needs the author:**
- Does the DJ panel's API move to `tom`, after zombies? Recommended: yes. Both of its calls would stay in the cluster instead of going out to Vercel and back, and it frees its share of Vercel's function calls. The alternative: leave it on Vercel, pointed at home's new name.

**Do:**
- [ ] Record the answer, dated, in [Discovery → Where Things Run](discovery.md#where-things-run); drop the next entry if the answer is no.

**Acceptance:**
- Claude-run: none.
- Human-run: the owner answers.
- Reuse: none.
- Neighbors: none.
- Forbidden: none.

**Touches:** `docs/work-in-progress/tom-migration/discovery.md`

## Move the DJ panel's API to tom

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
**After:** Decide whether the DJ panel's API moves to tom; Cut home and pkmn over to tom

## Serve pkmn's files from a bucket store on tom

pkmn's files move from B2 to a bucket store on `tom`, with B2 as their backup through Longhorn's backups of the store's volume ([Discovery → Files](discovery.md#files)). Nothing before this entry depends on it, so it runs whenever the owner wants it after the cutover. Browsers keep uploading and downloading straight from the bucket with presigned URLs, and the code keeps its `S3_*` variables.

**Do:**
- [ ] The store (owner, in `dloez`): PGSTY Silo, as [storage → A. An S3-compatible Store on tom](storage.md#a-an-s3-compatible-store-on-tom) proposes, on a `longhorn-single-replica` volume that Longhorn's recurring backups cover. A bucket named like production's, a key limited to it, and the CORS rule B2 has: `PUT`, `GET` and `HEAD`, headers `*`, `ETag` exposed, max age 3600, for origin `https://pkmn.enbraile.vip` ([How to Run and Deploy the Site](../../pkmn/site/how-to/run-and-deploy-the-site.md), step 6).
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

## Clean up what the migration left behind

The last entry: everything made for the migration, or made obsolete by it, that no step above removes (owner, 2026-12-07). Each item is listed with where it lives before anything is deleted, so the owner sees the list first.

**Do:**
- [ ] List, then remove with the owner's yes:
  - B2: `pkmn-site-enbraile` and `pkmn-site-preview-enbraile` once the files have lived two quiet weeks on `tom`, the staging scratch bucket, and their keys.
  - DNS records under `enbraile.vip` nothing serves any more: staging names, records pointing at Vercel for APIs that moved, and their external-dns TXT records.
  - 1Password items and the keys behind them that nothing reads: Neon and B2 keys of retired buckets, staging secrets, tokens made for one-off copies, in the `Homelab - Tom` and `Homelab - Casper` vaults and the owner's own.
  - Vercel: environment variables of moved APIs (`DATABASE_URL`, `S3_*`, `CRON_SECRET` and the like), unused projects and tokens.
  - GitHub: repository secrets, variables and workflows that only the Vercel Functions or Neon used.
  - UpCloud and Pangolin: test resources, throwaway servers or backups, firewall rules opened for a test.
  - Hetzner: the project `casper` and its API token, left from the first choice of provider, with their 1Password item.
  - `tom`: staging namespaces and their volumes, test pods, copies of production data made for the staging runs.
  - Cloudflare and Backblaze: API tokens and application keys with no user left.
- [ ] Say what was kept and why, in the owning docs.

Not ours: the test resource's certificate left on `casper` is a task in `dloez`'s backlog.

**Acceptance:**
- Claude-run: the list written before any removal; after it, every hostname the docs name resolves and answers, and `grep -rn` over the docs finds no name that was removed.
- Human-run: the owner removes what only their accounts reach (1Password, Cloudflare, UpCloud, Hetzner, Backblaze, Vercel) and confirms each.
- Reuse: none.
- Neighbors: "Retire Neon".
- Forbidden: deleting anything not on the list the owner approved; removing a backup bucket, the state bucket or their keys.

**Touches:** `*`
**After:** Retire Neon; Serve pkmn's files from a bucket store on tom
