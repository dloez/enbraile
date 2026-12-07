# tom Migration — Tasks

The order is the agent's proposal of 2026-12-07, reasoned from what each entry needs ([Discovery → Where Things Run](discovery.md#where-things-run)); the owner can reorder it. The front door is built and verified ([Discovery → The Front Door as Built](discovery.md#the-front-door-as-built)). Exposing a new hostname below is one blueprint entry in `dloez`'s `homelab/apps/tom/pangolin.yaml` and one line in `casper`'s `dns.tf`, in one pull request, as `docs/homelab/how-to/expose-service-through-casper.md` in `dloez` says. Never look a new name up before its record exists. A name that moves from Vercel already exists. It is replaced in place by Cloudflare's batch request, the blueprint entry follows once the name points at `casper`, and the name is imported into `dns.tf` once its rollback is over ([Discovery → The Production Names Today](discovery.md#the-production-names-today)). `dloez` is the owner's repository, and another session works in it: every entry that changes it prepares pull requests for the owner to merge, and says to the owner which files they touch before opening them.

## Run the load check against pkmn's staging API

Staging runs the agreed profile, on `tom` through `casper`, with test players.

The profile the owner agreed to (2026-12-07): a league night. Six players at once for 10 minutes, each with a match page open asking the league clock at the page's own pace and reloading it when the clock moves, while games are recorded; one save upload during it. The agent adds the quiz with every player answering, the busiest thing the site does, as a second pass, since a heavier check costs nothing ([Discovery → Anchor Areas](discovery.md#anchor-areas)).

**Do:**
- [x] Test players added to a copy of series 1 on copies of staging's files: their identities made at home by `npm run player:create` with passwords, their pkmn rows beside them, loaded onto staging's volumes as before ([Discovery → Storage](discovery.md#storage)). They signed in with their passwords, so the test sign-in was never turned on ([Hosting → Decisions](../../general/explanation/hosting.md#decisions)).
- [x] Run the profile (2026-12-07), then load staging's files from before back.
- [x] Record medians, failures and each pod's memory and CPU in the hosting doc, beside the spike's timings against Postgres ([Hosting → The Load Check](../../general/explanation/hosting.md#the-load-check)).

**Acceptance:**
- Claude-run:
  - The run's medians and failure count, per route.
  - Each pod's memory and CPU from the kubelet's `/stats/summary` (the Metrics API is not installed, so `kubectl top` fails).
  - After the run, the test sign-in answers `404` on staging.
- Human-run: the owner reads `casper`'s load during a run. Still open: the run of 2026-12-07 was not watched from `casper`; `load.mjs` and `clone.cjs` from it are not kept, so a second run copies the files and makes the players as [Hosting → The Load Check](../../general/explanation/hosting.md#the-load-check) describes. The test sign-in needs no change: it answered `404` on staging before and after.
- Reuse: `scripts/accounts.ts`; the profile from the entry before.
- Neighbors: [The pkmn Site → Performance](../../pkmn/site/explanation/site.md#performance).
- Forbidden: the test sign-in left on; running it against production.

**Touches:** `docs/general/explanation/hosting.md`

## Build the same-origin frontend images for home and pkmn

Production serves each page from `tom`, on its app's own name and the API's origin ([Discovery → How the Frontends Leave Vercel](discovery.md#how-the-frontends-leave-vercel)). This entry builds what the cutover deploys, and proves it on the local stack and at home's staging name. pkmn's frontend is staging's image built for its own origin. Home's page comes from home's API container, never from an nginx in front of it, so Better Auth's limiter keeps seeing one address.

**Do:**
- [ ] `pkmn/site/web.Dockerfile`: drop the `test -n "$VITE_API_URL"` guard, so a build without it calls its own origin (`apiUrl` in `src/lib/api.ts`), and take `ARG VITE_ROOT_URL` beside it. Production's signed-out reader is then sent to `https://enbraile.vip` as on Vercel (`RootRedirect` in `src/components/site-shell.tsx`); the image passes no such argument today. `pkmn/site/nginx.conf` stays as it is: it already passes `/api/` and `/.well-known/` on to `http://pkmn-api:8080`, a Service production's namespace names the same.
- [ ] `.github/workflows/pkmn-api.yml` builds a third image with the same tag, `ghcr.io/dloez/enbraile-pkmn-web`, from `web.Dockerfile` with `VITE_ROOT_URL=https://enbraile.vip` and no `VITE_API_URL`. The staging image stays until staging goes ([Clean up after pkmn's cutover](#clean-up-after-pkmns-cutover)).
- [ ] Home's API serves its page. `home/site/api/_lib/server.ts` answers `GET` and `HEAD /` with `home/site/public/index.html`, read once at start, as `text/html; charset=utf-8` with `Cache-Control: no-cache`. It sits outside the app's `/api` base path, and every other path outside `/api` answers 404 as today. `home/site/Dockerfile` copies `home/site/public`, and `home/site/Dockerfile.dockerignore` lets it in (`!home/site/public`); today it lets in only `api`, `scripts`, `drizzle` and the package files. `npm start` serves the page locally too.
- [ ] Update [The Root Site](../../home/site/explanation/site.md) and [How to Run the Root Site's API on tom](../../home/site/how-to/run-the-api-on-tom.md) (the page on `/`), [How to Run the Site's API on tom](../../pkmn/site/how-to/run-the-api-on-tom.md) steps 1 and 4 (the production web image, built without `VITE_API_URL`), and [Hosting](../../general/explanation/hosting.md) where it says which images a workflow builds.

**Acceptance:**
- Claude-run:
  - `npm run gate` in `pkmn/site/` and `home/site/`.
  - Both images built for `linux/arm64` (`docker buildx build --platform linux/arm64`).
  - Locally, both run with home's container on one Docker network as step 1 of the pkmn how-to says, pkmn's frontend built with `VITE_ROOT_URL=http://localhost:<home's port>` and no `VITE_API_URL`. `curl -sI` of home's `/` answers `200` with `text/html` and `cache-control: no-cache`; `grep -r api-staging` over the built `dist/` finds nothing.
  - Driven through `verify-site`'s browser against pkmn's container, every `/api/` call goes to the page's own origin, and a signed-out load lands on home's page with `?return=`.
  - After the push, `pkmn-api.yml` pushes three images and `home-api.yml` one. On staging, once Flux rolls home's image, `curl -sI https://api-staging.enbraile.vip/` answers `200` with the page.
- Human-run: the owner opens `https://api-staging.enbraile.vip/`, signs in with Discord, and lands back on that page greeted by name with the app links (staging's Discord redirect is registered).
- Reuse: `pkmn/site/web.Dockerfile` and `nginx.conf`; the build steps already in `pkmn-api.yml`; `@hono/node-server` as `server.ts` uses it.
- Neighbors: staging's web image (`ghcr.io/dloez/enbraile-pkmn-web-staging`).
- Forbidden: an nginx in front of home's API; `VITE_API_URL` in the production build; a second API hostname for production.

**Touches:** `pkmn/site/web.Dockerfile`, `home/site/api/_lib/server.ts`, `home/site/Dockerfile`, `home/site/Dockerfile.dockerignore`, `.github/workflows/pkmn-api.yml`, `docs/home/site/`, `docs/pkmn/site/how-to/run-the-api-on-tom.md`, `docs/general/explanation/hosting.md`

## Cut home and pkmn over to tom

Production moves in one window. Home's and pkmn's APIs and their data move to `tom` together, each to its own database, with the sign-in split done in the conversion. Their frontends move with them, so `enbraile.vip` and `pkmn.enbraile.vip` stop pointing at Vercel and point at `casper`. Each page then shares its origin with its API: no CORS, no API hostname of its own and no Vercel rewrite ([Discovery → How the Frontends Leave Vercel](discovery.md#how-the-frontends-leave-vercel), [Discovery → Calling the API](discovery.md#calling-the-api)). Fixing forward is the plan. Until [Clean up after pkmn's cutover](#clean-up-after-pkmns-cutover) deletes the Vercel projects, putting the two records back is a rollback, at the cost of every write made on `tom` since the freeze ([Discovery → The Cutover and Monitoring](discovery.md#the-cutover-and-monitoring)).

**Precondition, met on 2026-12-07 and checked again before the freeze:** Longhorn backs up every unlabelled volume of `tom` to B2 nightly at 05:00 UTC, and a restore has been tested ([Discovery → Backups](discovery.md#backups)). Production data does not land on `tom` unless last night's backup of every volume is in B2.

**Do:**
- [ ] Before the window, production's 1Password items, in the `Homelab - Tom` vault, titled `<Service> - <Purpose>` with descriptive fields ([Clean up after pkmn's cutover](#clean-up-after-pkmns-cutover)). Vercel's sensitive variables cannot be read back, so nothing is copied out of Vercel:
  - `Enbraile - Home API`: `better-auth-secret` and `discord-client-secret`, production's own values, from the untracked `home/site/.env.production.local` ([How to Deploy the Root Site](../../home/site/how-to/deploy-the-site.md), step 3); `discord-client-id` (`1563596205026443535`); `internal-secret`, new (`openssl rand -base64 32`).
  - `Enbraile - Pkmn API`: `oauth-client-secret`, new; `b2-key-id`, `b2-application-key` and `b2-region`, from a new Backblaze application key limited to `pkmn-site-enbraile` (the old key is deleted in the clean-up); `showdown-login-key` and `showdown-login-public-key`, a new login key pair made as step 1 of [How to Deploy the Private Showdown](../../pkmn/showdown/how-to/deploy-showdown.md) makes it, since the old private key lives only in Vercel's sensitive variables. `SHOWDOWN_SECRET` is read from `showdown-enbraile`'s `site-secret`, and `HOME_INTERNAL_SECRET` from home's `internal-secret`, never copied, as staging reads them.
- [ ] The manifests, in `dloez`, modelled on `homelab/apps/tom/home-api-staging.yaml` and `pkmn-staging.yaml` and listed in `homelab/apps/tom/kustomization.yaml`:
  - `homelab/apps/tom/home.yaml`: the namespace `home`; the ExternalSecret from `Enbraile - Home API`; the claim `home-api-data` on `longhorn-encrypted` with no recurring-job label, so the nightly backup covers it; the Deployment `home-api` with `Recreate`, its image under the marker staging's uses; and the Service `home-api` naming 8080 and 8081. Its environment is `BETTER_AUTH_URL=https://enbraile.vip`, `AUTH_COOKIE_PREFIX=enbraile`, `AUTH_COOKIE_DOMAIN=enbraile.vip`, `TRUSTED_ORIGINS=https://pkmn.enbraile.vip`, `INTERNAL_SECRET`, `DISCORD_*` and `BETTER_AUTH_SECRET`, with no `DEV_SIGN_IN`.
  - `homelab/apps/tom/pkmn.yaml`: the namespace `pkmn`; the ExternalSecret from `Enbraile - Pkmn API`; the claim `pkmn-api-data` on `longhorn-encrypted` with no recurring-job label; the Deployment `pkmn-api` with `Recreate`; the Deployment `pkmn-web` (`ghcr.io/dloez/enbraile-pkmn-web`, stateless); and the Services `pkmn-api` and `pkmn-web`. The API's environment:
    - `SITE_URL=https://pkmn.enbraile.vip`;
    - `HOME_API_URL=http://home-api.home.svc.cluster.local:8080` and `HOME_INTERNAL_URL=http://home-api.home.svc.cluster.local:8081`;
    - `S3_BUCKET=pkmn-site-enbraile`, with `S3_ENDPOINT=https://s3.<b2-region>.backblazeb2.com`;
    - `SHOWDOWN_CLIENT_URL=https://showdown.enbraile.vip`;
    - `SHOWDOWN_SERVER_URL=http://showdown.showdown.svc.cluster.local:8000`, in the cluster, where on Vercel it named the Funnel address: calls between apps on `tom` stay in the cluster ([Hosting](../../general/explanation/hosting.md));
    - the secrets above.
  - Image automation of production's own: an `ImagePolicy` per image (`enbraile-home-api`, `enbraile-pkmn-api`, `enbraile-pkmn-web`) and an `ImageUpdateAutomation` selecting them by a production label, beside `homelab/clusters/tom/pkmn-staging-image-automation.yaml` and `home-api-image-automation.yaml`. They do not reuse staging's: the clean-up deletes those, and production would stop deploying.
  - These merge before the window with `home-api` and `pkmn-api` at `replicas: 0`. The load step's one-off pod is the first to mount each claim. An API started over an empty file would run the 04:00 UTC sweep against the production bucket and delete every file older than a day, since an empty file names none (`sweepFiles` in `api/_lib/sweep.ts`). `pkmn-web` may run; nothing reaches it until its blueprint entry exists.
- [ ] The blueprint entries, in a pull request of their own, prepared now and merged only in the window, after the names point at `casper`. Each has `sso-enabled: false`:
  - `home`, `full-domain: enbraile.vip`, targeting `home-api.home.svc.cluster.local:8080` with its health check on `/api/health`;
  - `pkmn`, `full-domain: pkmn.enbraile.vip`, targeting `pkmn-web.pkmn.svc.cluster.local:8080` with its health check on `/api/health`, which the frontend's nginx passes to the API.
- [ ] The DNS change, prepared with the owner. Both names are records made by hand in Cloudflare, outside `dloez` ([Discovery → The Production Names Today](discovery.md#the-production-names-today)).
  - Read from Cloudflare each record's ID, type and content: the apex's flattened `CNAME` and `pkmn.enbraile.vip`'s `CNAME` to Vercel. They are the rollback's targets.
  - Write two bodies for `POST /zones/<zone>/dns_records/batch`. The switch deletes each `CNAME` and posts its `A` and `AAAA` with `pangolin.enbraile.vip`'s addresses, `proxied: false`, TTL 60. The rollback is its reverse. An apex takes `A` and `AAAA` like any name; nothing else lives at the apex.
  - At least an hour before the window, lower both records' TTL from Auto (300 s) to 60 s, or to the lowest the zone accepts (check it in Cloudflare's editor), so the switch, and a rollback, spread within a minute.
- [ ] Before the window, check that what the names carry needs no change. The Discord redirect `https://enbraile.vip/api/auth/callback/discord` was registered on 2026-11-06 and stays right, since `BETTER_AUTH_URL` stays `https://enbraile.vip`. The production cookie keeps its prefix `enbraile` and domain `enbraile.vip`, so with home's secret and the converted sessions nobody is signed out. `.mcp.json`'s `https://pkmn.enbraile.vip/api/mcp` and the Showdown server's `SHOWDOWN_LOGIN_SERVER` (`https://pkmn.enbraile.vip/api/showdown/`) stay as they are and reach `tom` once the name moves. Zombies' and the DJ panel's `ROOT_URL` stay `https://enbraile.vip` ([Discovery → Calling the API](discovery.md#calling-the-api)).
- [ ] Write the window's runbook as a how-to beside the hosting doc, before the window, and rehearse its freeze on Neon's `dev` branch. Its steps:
  1. Announce the window.
  2. Check the precondition.
  3. Freeze writes on Neon. Run `ALTER ROLE … SET default_transaction_read_only = on` for the role the apps use, then end that role's open connections (`pg_terminate_backend`), since the setting applies only to new sessions and the functions keep pooled ones. Reads still answer and every write fails. In pkmn's Vercel project, press **Disable Cron Jobs**: no deploy is needed, and the frozen build's daily sweep would otherwise delete from B2 every file uploaded on `tom` ([Discovery → Landing the Ported Code](discovery.md#landing-the-ported-code)).
  4. Take the final `pg_dump` and restore it into a throwaway local Postgres through `scripts/drop-neon-options.ts`, as step 2 of [How to Run the Site's API on tom](../../pkmn/site/how-to/run-the-api-on-tom.md) does. Then run home's `from-postgres` without `--identities-only`, which carries sessions and the admins' `credential` accounts and leaves the MCP's old tokens out, and pkmn's with `--home`. Both print `same` for every table and pass their checks. No admin is made; production's come with their accounts.
  5. Load home's file, then pkmn's, onto their volumes as the staging how-tos' load step does, in the namespaces `home` and `pkmn`. Then merge the pull request that sets both Deployments to `replicas: 1`, since Flux would undo a `kubectl scale`. Check them in the cluster: `kubectl -n pkmn port-forward svc/pkmn-web 18080:8080`, then `/` and `/api/health` on it, and the same for home.
  6. Swap the Showdown key. Write the new public key line into `showdown-enbraile`'s `login-public-key`, keeping the old line from the item's history for a rollback. Once the ExternalSecret has synced, run `kubectl -n showdown rollout restart deploy/showdown`.
  7. Move both names with the switch's batch request. Wait until `dig +short @kinsley.ns.cloudflare.com` and `dig +short @1.1.1.1` both answer `casper`'s addresses for each name, then 60 s more.
  8. Merge the blueprint pull request, then run `flux reconcile kustomization apps --with-source` and check that the connector resent the blueprint. Traefik makes one attempt at each certificate, which now succeeds; check each name with `openssl s_client`. A failed attempt is not retried until Traefik's configuration changes ([Discovery → The Production Names Today](discovery.md#the-production-names-today)). Any change to a Pangolin resource, or a restart of Traefik on `casper`, makes it try again, within Let's Encrypt's five failed validations per name an hour.
  9. Verify as in Acceptance, then announce the end.

  The first minutes: between steps 7 and 8, a reader whose resolver already follows the new record meets Traefik's default certificate and a browser warning. A minute or two after step 8, the real one is in place: Flux applies the change, the kubelet refreshes the blueprint's ConfigMap, the connector resends it, Traefik polls Pangolin every 5 s, and the ACME exchange runs.

  The rollback, while the door is open:
  - set `home-api` and `pkmn-api` to `replicas: 0` in `dloez` first, so `tom`'s sweep cannot delete files that Neon names and `tom`'s file does not;
  - if the Showdown client has already moved, point its `SITE_API_URL` back at `https://pkmn.enbraile.vip`;
  - run the reverse batch;
  - run `ALTER ROLE … RESET default_transaction_read_only`;
  - re-enable the project's cron jobs;
  - put back the old `login-public-key` and restart Showdown;
  - remove the blueprint entries.

  Writes made on `tom` since the freeze are lost. The door closes at the first write the group would not redo, and for good when the clean-up deletes the Vercel projects.
- [ ] pkmn's and home's Vercel projects stay as they are until the clean-up: no deploy, their domains still attached, their variables untouched, pkmn's cron disabled. Their deploy workflows stay frozen; they are not resumed ([Discovery → Landing the Ported Code](discovery.md#landing-the-ported-code)).
- [ ] Update every doc that says the APIs or the frontends run on Vercel, or that data lives on Neon:
  - [The pkmn Site](../../pkmn/site/explanation/site.md): intro, Stack, Data and Storage, and Hosting and Deploys, with its decision of Vercel at `pkmn.enbraile.vip`;
  - [How to Run and Deploy the Site](../../pkmn/site/how-to/run-and-deploy-the-site.md);
  - [The Root Site](../../home/site/explanation/site.md) and [How to Deploy the Root Site](../../home/site/how-to/deploy-the-site.md);
  - [Hosting](../../general/explanation/hosting.md): What Runs Where, and its decisions that the frontends stay on Vercel and that there is no rollback;
  - [The Private Showdown → In Production](../../pkmn/showdown/explanation/showdown.md#in-production) and step 1 of [How to Deploy the Private Showdown](../../pkmn/showdown/how-to/deploy-showdown.md), for the key that now lives in 1Password;
  - [How to Deploy the Vercel Projects](../../general/how-to/deploy-vercel-projects.md);
  - `pkmn/site/CLAUDE.md`'s API rule.

**Acceptance:**
- Claude-run:
  - `npm run gate` in `pkmn/site/` and `home/site/`.
  - In the rehearsal on Neon's `dev` branch and again in the window, after the freeze a write through the live site fails, and a row count per table taken right after the freeze equals the one in the final dump.
  - Every table of both converted files prints `same`, and every pkmn `user` ID exists in home's file.
  - After the window:
    - `dig +short` of both names answers `casper`'s addresses, and each serves a Let's Encrypt certificate for itself.
    - `curl -sI https://pkmn.enbraile.vip/` answers `200` with `cache-control: no-cache`.
    - An `/assets/` file named in that page answers with `immutable`, and with `content-encoding: gzip` when asked.
    - `https://enbraile.vip/` serves the sign-in page.
    - `/api/health` on both names answers `{"ok":true}`.
    - `kubectl -n pkmn logs deploy/pkmn-web` shows the agent's own public address as the forwarded address of its requests.
  - Through `verify-site`'s flows, driven against production as an admin: the series page, a PC, the match page, an upload and a download. Then the `pkmn-site` MCP signs in again at `/admin/mcp` (its old tokens were not converted) and its `site_get` of `series` answers.
  - `curl` of `https://showdown.enbraile.vip/~~enbraile/action.php` with a session cookie answers `"loggedin":true`: the Vercel rewrite now reaches `tom`.
  - Vercel's logs show no function call for pkmn or home after the window, and pkmn's project lists its cron job as disabled.
- Human-run:
  - The precondition holds, checked before the freeze.
  - The owner and a second player stay signed in across the window. They sign in from Discord on `enbraile.vip`, and open pkmn, zombies and DJ (the last two still on Vercel, asking `https://enbraile.vip/api/me` as before).
  - They play a league game on the private Showdown, signed by the new key, and see it recorded.
  - They do a game night.
  - During a LaLiga match, both names load.
- Reuse: staging's manifests, images and conversion scripts with `scripts/drop-neon-options.ts`; the staging how-tos' load step; `dloez`'s how-to for exposing a service.
- Neighbors: the private Showdown's production setup ([How to Deploy the Private Showdown](../../pkmn/showdown/how-to/deploy-showdown.md)).
- Forbidden:
  - production data on `tom` before the precondition holds;
  - deleting Neon, the final dump or a Vercel project;
  - the Vercel cron left enabled after the freeze;
  - changing home's `BETTER_AUTH_SECRET`;
  - a proxied DNS record;
  - a blueprint entry merged before its name resolves to `casper`;
  - an API running on `tom` with the production bucket's key over any file but the converted one;
  - production's image automation reusing staging's policies;
  - a `CNAME` deleted and its `A` records created in two requests;
  - an API hostname of its own in production, or `VITE_API_URL` in the production build;
  - a secret copied out of Vercel.

**Touches:** `pkmn/site/`, `home/site/`, `.github/workflows/`, `docs/pkmn/site/`, `docs/home/site/`, `docs/pkmn/showdown/`, `docs/general/`, `docs/index.md`
**After:** Run the load check against pkmn's staging API; Build the same-origin frontend images for home and pkmn

## Serve the Showdown client from tom

The private Showdown's client leaves Vercel straight after the cutover. It is served from the `showdown` namespace beside the server, and its nginx sends `/~~enbraile/action.php` and `/replays/<id>` to pkmn's API inside the cluster, where the Vercel rewrite sent them from Vercel's addresses. Why here and not in the window, and what the days between cost: [Discovery → How the Frontends Leave Vercel](discovery.md#how-the-frontends-leave-vercel).

**Do:**
- [ ] `pkmn/showdown/Dockerfile` gains a target `client-web`: the `client` build served by `nginxinc/nginx-unprivileged`, the version pkmn's web image pins, on 8080, from a template its image renders at start (`/etc/nginx/templates/`). The server block:
  - `/~~<id>/action.php` and `/replays/<id>` go to `${SITE_API_URL}` as `client/default.conf.template` sends them, with `Host`, the cookie, and `X-Forwarded-For` as `$proxy_add_x_forwarded_for`;
  - `/sprites/` and `/audio/` go to the mirror at `${SHOWDOWN_ASSETS_URL}`, with `proxy_ssl_server_name on`, the bucket's own `Host`, and `Cache-Control: public, max-age=86400` so the cache on `casper` can keep them. The mirror is a copy of files Showdown never changes in place;
  - every other path gets `index.html`;
  - text files are pre-compressed as pkmn's web image does.
- [ ] `.github/workflows/pkmn-showdown-client.yml` builds that target on the arm64 runner and pushes `ghcr.io/dloez/enbraile-showdown-web:main-<UTC timestamp>-<short sha>`, with `CLIENT_HOST=showdown.enbraile.vip`, `SERVER_HOST` from `SHOWDOWN_SERVER_HOST` (the server stays on Funnel) and `SERVER_PORT=443`. `vercel deploy` goes. The manifest sets `SITE_API_URL=http://pkmn-api.pkmn.svc.cluster.local:8080` and `SHOWDOWN_ASSETS_URL`.
- [ ] In `dloez`, `homelab/apps/tom/showdown.yaml` gains the Deployment and Service `showdown-web` and its image automation. The name moves from Vercel, in this order:
  1. A pull request removes the `DNSEndpoint` for `showdown.enbraile.vip`. external-dns is upsert-only, so it leaves the record alone from then on and stops rewriting it.
  2. Cloudflare's batch request replaces the `CNAME` with `A` and `AAAA` at `casper`, TTL lowered beforehand as in the cutover.
  3. Once the name answers `casper`, the blueprint entry `showdown-web` (`sso-enabled: false`, health check `/`) and, after the owner's check, the name in `dns.tf` with `import` blocks for its two records. The rollback is the reverse batch.
- [ ] Retire, once the owner's check passes:
  - the Vercel project `enbraile-showdown`;
  - `pkmn/showdown/client/vercel.json`;
  - the repository variable `SHOWDOWN_VERCEL_PROJECT_ID`;
  - the TXT records external-dns left beside `showdown.enbraile.vip`.
- [ ] Update [The Private Showdown](../../pkmn/showdown/explanation/showdown.md): In Production, The Client, and the decisions that name Vercel or `client/vercel.json`. Update [How to Deploy the Private Showdown](../../pkmn/showdown/how-to/deploy-showdown.md), steps 4, 5 and 7, [How to Deploy the Vercel Projects](../../general/how-to/deploy-vercel-projects.md) and [Hosting](../../general/explanation/hosting.md).

**Acceptance:**
- Claude-run:
  - `docker buildx build --target client-web --platform linux/arm64` with the three arguments, and `nginx -t` in the image.
  - After the move, `dig +short showdown.enbraile.vip` answers `casper`, and `curl -sI https://showdown.enbraile.vip/` answers `200`.
  - `curl` of `/~~enbraile/action.php` with a session cookie answers `"loggedin":true`, and `/replays/<a stored battle>` with one answers the replay page.
  - A sprite the build does not ship answers `200` from the mirror.
  - `kubectl -n showdown logs deploy/showdown-web` shows the agent's public address forwarded.
- Human-run: the owner opens the client from a match page's Play link, takes their name, plays a free battle, uploads its replay and opens the link; a league game is recorded.
- Reuse: the Dockerfile's `client` target; `client/default.conf.template`; pkmn's web image's nginx base and pre-compression.
- Neighbors: the `client-local` target.
- Forbidden: a Vercel rewrite left carrying `action.php`; the blueprint entry before the name points at `casper`; the `DNSEndpoint` kept while the record moves; a proxied record; moving the Showdown server off Funnel.

**Touches:** `pkmn/showdown/`, `.github/workflows/pkmn-showdown-client.yml`, `docs/pkmn/showdown/`, `docs/general/`
**After:** Cut home and pkmn over to tom

## Cache the immutable files on casper

`casper` plays the CDN's part for static files ([Discovery → How the Frontends Leave Vercel](discovery.md#how-the-frontends-leave-vercel)). A cache on it keeps the hashed, immutable files, so after the first request they no longer cross the home uplink and the tunnel. Traefik 3.7.20, which `casper` pins, has no cache of its own: the open-source middleware reference lists none (AddPrefix, BasicAuth, Buffering, Chain, CircuitBreaker, Compress, ContentType, DigestAuth, EncodedCharacters, Errors, ForwardAuth, GrpcWeb, Headers, IPAllowList, InFlightReq, PassTLSClientCert, RateLimit, RedirectScheme, RedirectRegex, ReplacePath, ReplacePathRegex, Retry, StripPrefix, StripPrefixRegex, Tap; read 2026-12-07). A caching plugin loaded through `experimental.plugins` would reach Pangolin's routers only through `traefik.additional_middlewares`, which applies to every router at once (`dloez`'s `docs/homelab/explanation/tom-casper-tunnel.md`, Rate limits and request size caps), and would run interpreted on every request on one CPU. The agent's proposal is the simplest thing that fits the stack: an nginx cache container in casper's Compose stack, reached by a router of its own for the immutable paths. The work is mostly a pull request in `dloez` (`homelab/apps/casper/`), with the docs here.

**Do:**
- [ ] Read one router that Pangolin generates, on `casper`, through Traefik's API (`api.insecure` is on; it answers on 8080 inside Gerbil's network namespace, which Traefik shares): `GET /api/http/routers`, for `pkmn.enbraile.vip`. Note its rule, priority, entry points, middlewares and service. The steps below assume a `Host(...)` rule at Traefik's default priority, the rule's length; adjust them to what is read. Read the free disk too (`df -h`): the server has 20 GB in all.
- [ ] A `cache` service in `homelab/apps/casper/docker-compose.yml`: nginx pinned by tag and digest as every image there is, with a health check, since `casper-sync` waits on them, and a named volume for the cache. Its configuration in `config/`:
  - `proxy_cache_path` with `max_size=2g`, `inactive=30d`, `keys_zone` 10 MB and `use_temp_path=off`; the key is `$host$request_uri`;
  - `proxy_pass https://gerbil:443`, back into Traefik, with `proxy_ssl_server_name on`, `proxy_ssl_name $host`, `Host $host` and the header `X-Casper-Cache-Fill: 1`;
  - only `200` is kept (`proxy_cache_valid 200`), so a `404` for a chunk asked during a rollout is never stored. The origin's own `Cache-Control` sets the time; `private`, `no-store` and `Set-Cookie` are never stored, as nginx does by default. `Vary: Accept-Encoding` keeps a gzipped and a plain copy apart, and `proxy_cache_lock` sends one fill per file;
  - `add_header X-Casper-Cache $upstream_cache_status always`.
- [ ] A router in `config/traefik/dynamic_config.yml` on `websecure`, with `certResolver: letsencrypt`, a priority above the generated router's, and the service `http://cache:8080`. Its rule:
  - `Host(pkmn.enbraile.vip) && PathPrefix(/assets/)`;
  - or `Host(showdown.enbraile.vip)` with `PathPrefix(/sprites/)` or `PathPrefix(/audio/)`;
  - and in either case `!Header(X-Casper-Cache-Fill, 1)`.

  A fill carries the header, so it misses this router, falls to Pangolin's router and goes through the tunnel to `tom`. A client that sends the header itself only skips the cache. CrowdSec stays on the entry point for both.
- [ ] Cached: pkmn's `/assets/` (Vite's hashed names, `immutable` in `pkmn/site/nginx.conf`) and the Showdown mirror's `/sprites/` and `/audio/`. Zombies' and the DJ panel's paths are added by their entries. Never cached: `index.html`, `/`, `/.well-known/`, home's page and `/api/`, with one exception: zombies' `/api/images/<sha-256>`, which its entry adds, a public route keyed by its content. A deploy invalidates nothing, because a new build names its files anew; old files drop out after 30 days unused, or earlier when the 2 GB bound is reached.
- [ ] Docs: the cache in [Hosting](../../general/explanation/hosting.md) (The Front Door, and a decision), and in `dloez`'s `docs/homelab/explanation/casper.md` within its pull request.

**Acceptance:**
- Claude-run:
  - `docker compose config` of the changed stack (the check `casper-sync` runs).
  - After the merge, `curl -sI` of one `/assets/` file named by `https://pkmn.enbraile.vip/` twice answers `x-casper-cache: MISS`, then `HIT`. `kubectl -n pkmn logs deploy/pkmn-web` shows that path requested once. Check whether the connector (`pangolin-cli`) logs requests; if it does, it shows one too.
  - The same file asked with and without `Accept-Encoding: gzip` gives two copies, each `HIT` the second time.
  - `/`, `/api/health` and a missing `/assets/` path answer with no `HIT`, every time.
  - After a deploy of `pkmn-web`, the page loads its new chunks.
- Human-run: the owner merges the pull request in `dloez` and, after a game night, reads the cache's size on disk and `docker stats` on `casper`.
- Reuse: nginx as the frontends use it; `casper-sync`'s deploy; the file routers already in `dynamic_config.yml`.
- Neighbors: `pangolin.enbraile.vip`'s routers in `dynamic_config.yml`.
- Forbidden: caching `index.html`, an API answer other than zombies' public images, or any status but `200`; a cache with no size bound; a commercial CDN; a middleware added to every router for this.

**Touches:** `docs/general/explanation/hosting.md`, `docs/work-in-progress/tom-migration/`
**After:** Serve the Showdown client from tom

## Clean up after pkmn's cutover

What home's and pkmn's move made obsolete, removed straight after their cutover rather than at the end of the migration, so staging, Vercel's projects and the oddly named secrets do not linger while zombies is ported (the agent's split, left to it by the owner, 2026-12-07). It starts once the owner closes the cutover's rollback door, after its game night: the first removal below closes it for good. Each item is listed with where it lives before anything is deleted, so the owner sees the list first.

**Do:**
- [ ] List, then remove with the owner's yes:
  - DNS: bring `enbraile.vip` and `pkmn.enbraile.vip` under casper's `dns.tf`, adding both to `local.app_hostnames` with `import` blocks for their `A` and `AAAA` records, so the plan shows only their comment and TTL changing. The import ID takes the form the pinned provider (`cloudflare/cloudflare` 5.30.0) documents for `cloudflare_dns_record`, `<zone_id>/<record_id>` in v5; check it there. Any record under `enbraile.vip` still pointing at Vercel for home or pkmn goes.
  - Vercel: the projects `enbraile-pkmn` and `enbraile-home`, with their domains, variables and functions. Both are connected to the Neon store `pkmn-site`, which is retired in its own entry. Disconnect it first, and check in Vercel's Storage tab that it survives before deleting either project.
  - The repository: `.github/workflows/pkmn-site.yml` and `home-site.yml`; `pkmn/site/vercel.json` and `home/site/vercel.json`; `pkmn/site/api/index.ts` and whatever only it used; the untracked `.vercel/` folders of both projects.
  - GitHub: repository secrets, variables and workflow steps that only home's and pkmn's Vercel projects used, and the staging frontend image's build in `.github/workflows/pkmn-api.yml`.
  - B2: the old key to `pkmn-site-enbraile` that Vercel held.
  - UpCloud and Pangolin: test resources, throwaway servers or backups, firewall rules opened for a test.
  - Hetzner: the project `casper` and its API token, left from the first choice of provider, with their 1Password item.
  - `tom`: test pods and copies of production data made for the staging runs.
  - 1Password: staging secrets, and tokens made for one-off copies, in the `Homelab - Tom` and `Homelab - Casper` vaults and the owner's own.
- [ ] Take staging down, since nothing keeps it after the cutover (owner, 2026-12-07: localhost and production are enough):
  - in `dloez`: the namespaces `home-staging` and `pkmn-staging` with their volumes and image automation (staging's alone: production's policies stay), their blueprint entries, their three hostnames in casper's `dns.tf`, the scratch bucket `dloez-tom-pkmn-staging` (emptied first) and its key, and the staging frontend image's build in `.github/workflows/pkmn-api.yml`;
  - the certificates Traefik holds for those hostnames, as `dloez`'s how-to for removing a hostname says;
  - the 1Password items `Enbraile - Home API Staging` and `Enbraile - Pkmn API Staging`.
- [ ] With staging goes the separate API host it alone used ([Discovery → Calling the API](discovery.md#calling-the-api)):
  - `VITE_API_URL`, with `apiUrl`'s base in `src/lib/api.ts`, its line in `.env.example` and its argument in `web.Dockerfile`;
  - the API's `cors()` for `SITE_URL` in `api/_lib/app.ts`.

  The decision in [The pkmn Site → Decisions](../../pkmn/site/explanation/site.md#decisions) that the page calls the API on its own host when `VITE_API_URL` names one is rewritten to say what is true now, as is its staging frontend decision.
- [ ] Discord, in the `Enbraile` application's OAuth2 redirects: remove every redirect nothing signs in through any more (owner, 2026-12-07). After the cutover that is staging's `https://api-staging.enbraile.vip/api/auth/callback/discord` once staging is taken down, and any older callback still listed beside production's. List what is registered first, and keep production's, `https://enbraile.vip/api/auth/callback/discord`. The copies of the client secret and of `BETTER_AUTH_SECRET` in the untracked `home/site/.env.production.local` go too, once 1Password holds them, and staging's own 1Password item when staging goes.
- [ ] Give every 1Password item a normal title, `<Service> - <Purpose>` as `dloez`'s conventions name them, in place of the hyphenated ones (owner, 2026-12-07: do it at the end of the migration, or whenever one is touched before then, even if it costs a commit that only renames).
  - Known today in `Homelab - Tom`: `discord-bot-enbraile` and `showdown-enbraile`. Any item this migration adds is created with a normal title from the start (`Enbraile - Home API Staging` was).
  - A rename is one change in two places at once: the item's title in 1Password and the `remoteRef` keys that read it in `dloez`'s manifests. Then the docs here that name it change: [How to Run and Deploy the Bot](../../home/bot/how-to/run-and-deploy-the-bot.md) and [How to Deploy the Private Showdown](../../pkmn/showdown/how-to/deploy-showdown.md).
- [ ] Name secret fields for what they are, as the items are (owner, 2026-12-07).
  - A field holding a Backblaze value is `b2-<what>` (`b2-key-id`, `b2-application-key`, `b2-region`), as the bot's item already names them. It is never a bare `key-id` or `application-key`, which could be anything in an item that is not about Backblaze.
  - New items and fields follow this from now on. Existing ones are renamed here, after the unused secrets are cleared, or earlier whenever one is touched during the migration: today `key-id`, `application-key` and `region` in `Enbraile - Pkmn API Staging` (staging's item goes with staging, so only if it outlives it), and any other field found the same way.
  - A rename changes the field in 1Password and the `remoteRef` that reads it in `dloez` in the same moment.
- [ ] Say what was kept and why, in the owning docs. [How to Deploy the Vercel Projects](../../general/how-to/deploy-vercel-projects.md) loses pkmn and home.

Not ours: the test resource's certificate left on `casper` is a task in `dloez`'s backlog.

**Acceptance:**
- Claude-run:
  - The list is written before any removal.
  - After it, every hostname the docs name resolves and answers, and casper's `Casper OpenTofu` plan after the import shows no change.
  - `grep -rn` over the docs of both repositories finds no name that was removed, and `grep -rn VITE_API_URL pkmn/site` finds nothing.
  - No manifest in `dloez` reads a hyphenated item title or a bare Backblaze field name.
  - `npm run gate` in `pkmn/site/`.
- Human-run: the owner removes what only their accounts reach (1Password, Cloudflare, UpCloud, Hetzner, Backblaze, Vercel, Discord) and confirms each. After each rename, the cluster's ExternalSecrets still read `SecretSynced`.
- Reuse: `dloez`'s how-to for removing a hostname.
- Neighbors: "Cut home and pkmn over to tom".
- Forbidden:
  - deleting anything not on the list the owner approved;
  - starting before the owner closes the cutover's rollback door;
  - deleting a Vercel project while the Neon store is still connected to it;
  - removing a backup bucket, the state bucket or their keys;
  - Neon, which zombies still uses.

**Touches:** `*`
**After:** Cut home and pkmn over to tom

## Run zombies on SQLite on the local stack

Zombies moves to its own SQLite file, the same port as pkmn's ([Discovery → Storage](discovery.md#storage)). With one process, its six `pg_advisory_xact_lock` sites (`maps.ts`, `runs.ts`, `coach.ts`) and the coach's lease row (`acquire` and `release` in `coach.ts`) become in-process locks keyed the same way. Map images move from `bytea` to blobs.

**Do:**
- [ ] In the same change as the first ported commit, stop zombies's Vercel deployments: take the `push` trigger out of `.github/workflows/zombies-site.yml`, keeping `workflow_dispatch`, and make `zombies/site/vercel.json`'s build command refuse, as home's does. Production keeps its last Vercel build until the cutover; the workflow is never resumed and goes with the project ([Discovery → Landing the Ported Code](discovery.md#landing-the-ported-code)).
- [ ] `api/_lib/db.ts` and `schema.ts` on the spike's driver, with a new migration baseline run at process start; the 12 transactions, the `for("update")` in `runs.ts`, the identity keys and the raw SQL (`runs.ts`'s `jsonb` unions) ported.
- [ ] One in-process lock per key in place of each advisory lock and of the lease; a reply still waits at most as long as today ([The Zombies Site → Decisions](../../zombies/site/explanation/site.md#decisions)).
- [ ] `compose.yaml` drops Postgres; the scripts keep going through the API.
- [ ] Update [The Zombies Site](../../zombies/site/explanation/site.md) where it names Postgres, advisory locks or the lease.

**Acceptance:**
- Claude-run: `npm run gate` in `zombies/site/`; on the local stack with `DEV_USER_ID`, the maps page and a run's page load, two members asking at once get one reply each in turn, and an import of a map replaces its images.
- Human-run: none; nothing is deployed.
- Reuse: pkmn's port and `sqlite-spike.md`.
- Neighbors: `pkmn/site/api/_lib/db.ts` after its port.
- Forbidden: a lock kept in the database; a change to production on Vercel.

**Touches:** `zombies/site/`, `.github/workflows/zombies-site.yml`, `docs/zombies/site/`
**After:** Cut home and pkmn over to tom

## Move zombies to tom and cut it over

Zombies runs on `tom`, staging first, then a cutover with the same freeze as pkmn's. Its frontend moves with its API to `zombies.enbraile.vip` on `casper`, same-origin, as pkmn's did ([Discovery → How the Frontends Leave Vercel](discovery.md#how-the-frontends-leave-vercel)).

**Do:**
- [ ] A container for the API with the entry point pattern of home and pkmn, and a frontend image like pkmn's: nginx with pre-compressed files, passing `/api/` to the API's Service, built without an API host. Both are built by `.github/workflows/zombies-api.yml`.
- [ ] Manifests in `dloez`, prepared as pull requests with what they touch announced:
  - a `longhorn-encrypted` volume with no backup label, `Recreate`, a 1Password item titled `Enbraile - Zombies API` with descriptive fields;
  - a staging name first, a new name added as the how-to says;
  - then production, where `zombies.enbraile.vip` moves from Vercel. As at pkmn's cutover: TTL lowered beforehand, Cloudflare's batch request, the blueprint entry only once the name answers `casper`, and the import into `dns.tf` once the rollback is over.
- [ ] `zombies/site/scripts/from-postgres.ts`, as pkmn's, `bytea` to blobs.
- [ ] `ROOT_URL` stays `https://enbraile.vip`, now home on `tom`, or the in-cluster `http://home-api.home.svc.cluster.local:8080`, as pkmn's `HOME_API_URL` is. Point the bot's URL in-cluster too. Check that the `waitUntil` fallback lets the bot request finish on Node ([The Zombies Site → Decisions](../../zombies/site/explanation/site.md#decisions)).
- [ ] `GET /api/images/<sha-256>` loses Vercel's CDN. Read the route first: today it asks for no reader and answers `public, max-age=31536000, s-maxage=31536000, immutable` (`images.get` in `api/_lib/app.ts`), so a shared cache may keep it. If the port changed that, it stays out of the cache. Add zombies' `/assets/` and `/api/images/` to the cache on `casper` ([Cache the immutable files on casper](#cache-the-immutable-files-on-casper)). Check that a second load is a `HIT`, and measure a map page's first load against today's figures ([The Zombies Site → Load Time](../../zombies/site/explanation/site.md#load-time)).
- [ ] The cutover: freeze zombies' Neon role read-only and end its open connections as pkmn's runbook does, convert the final dump, load it, then move the name. Zombies' Vercel project stays as it is, a rollback by DNS while writes on `tom` are few, until the last clean-up deletes it.
- [ ] Update [The Zombies Site → Hosting](../../zombies/site/explanation/site.md#hosting) and every other part of it that names Vercel Functions or Neon, `delete-run`'s note on Neon's restore included, and [How to Run and Deploy the Site](../../zombies/site/how-to/run-and-deploy-the-site.md)'s domain step.

**Acceptance:**
- Claude-run:
  - `npm run gate` in `zombies/site/`.
  - After the freeze, a write through the live site fails.
  - `dig +short zombies.enbraile.vip` answers `casper`.
  - The maps page and a run's page load through the browser against production, every `/api/` call on the page's own origin.
  - `npm run runs` lists the attempts, and row counts match the final dump.
  - A map image's second request answers `x-casper-cache: HIT`.
- Human-run: the owner plays a coached run on production and hears the coach's spoken lines.
- Reuse: pkmn's workflow, manifests, frontend image, conversion script and runbook.
- Neighbors: `pkmn/site`'s containers.
- Forbidden: deleting the Neon project or the Vercel project in this entry; a separate API hostname in production; the blueprint entry before the name points at `casper`.

**Touches:** `zombies/site/`, `.github/workflows/zombies-api.yml`, `docs/zombies/site/`, `docs/general/explanation/hosting.md`
**After:** Run zombies on SQLite on the local stack; Cache the immutable files on casper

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
- [ ] Delete the Neon projects (`pkmn-site`, `zombies`) through the Vercel Marketplace, where they are stores of the Vercel team, and remove their integration and any variable left that names them. pkmn's and home's projects are gone by now; zombies' may still stand until the last clean-up, with nothing connected. The freeze-time dumps are kept or deleted as the owner says when confirming.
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
**After:** Cut home and pkmn over to tom; Move zombies to tom and cut it over

## Move the DJ panel to tom

The owner decided on 2026-12-07 that the DJ panel's API moves too, and when: after pkmn is migrated and its clean-up is fully done, renames included ([Clean up after pkmn's cutover](#clean-up-after-pkmns-cutover)). It is the last app to move. Its frontend moves with its API to `dj.enbraile.vip` on `casper` ([Discovery → How the Frontends Leave Vercel](discovery.md#how-the-frontends-leave-vercel)). Whatever it leaves behind of its own is cleaned up in it, and what is left of the Vercel account goes in the last clean-up after it.

The live socket keeps going from the browser to the bot through Funnel, so this entry needs no proxied WebSockets.

**Do:**
- [ ] A container for `dj/panel`'s API and a frontend image like pkmn's, same-origin, both built by one image workflow. `BOT_URL` and `ROOT_URL` point in-cluster.
- [ ] Manifests in `dloez`, prepared as pull requests with what they touch announced. `dj.enbraile.vip` moves from Vercel as pkmn's name did: TTL lowered beforehand, Cloudflare's batch request, the blueprint entry only once the name answers `casper`, and the import into `dns.tf` after the owner's check.
- [ ] Add the panel's `/assets/` to the cache on `casper`.
- [ ] Retire, after the owner's check: the Vercel project `enbraile-dj`, `.github/workflows/dj-panel.yml` and `dj/panel/vercel.json`.
- [ ] Update [The DJ Panel](../../dj/panel/explanation/panel.md): how it runs, and the decisions that name Vercel Hobby's limits and Vercel with `dj` as a DNS-only record.

**Acceptance:**
- Claude-run: the gate in `dj/panel/`; `dig +short dj.enbraile.vip` answers `casper`; the panel loads through the browser, every `/api/` call on its own origin, and `/api/me` answers.
- Human-run: the owner plays, skips and queues a song from the panel during a call, and the live socket stays open.
- Reuse: the bot's `INTERNAL_SECRET` pattern as it stands; the other apps' containers, frontend images and workflows.
- Neighbors: the zombies entry before.
- Forbidden: moving the bot or its Funnel in this entry; the blueprint entry before the name points at `casper`.

**Touches:** `dj/panel/`, `.github/workflows/`, `docs/dj/panel/`, `docs/general/`
**After:** Clean up after pkmn's cutover; Cache the immutable files on casper

## Clean up what the rest of the migration left behind

The last clean-up: what zombies' move, the files' move, Neon's retirement and the DJ panel's move leave, after [Clean up after pkmn's cutover](#clean-up-after-pkmns-cutover) took everything of home's and pkmn's (owner, 2026-12-07). It also closes what is left of the Vercel account, since the DJ panel was its last user ([Discovery → Where Things Run](discovery.md#where-things-run): no Vercel at the end). Each item is listed with where it lives before anything is deleted, so the owner sees the list first.

**Do:**
- [ ] List, then remove with the owner's yes:
  - B2: `pkmn-site-enbraile` and `pkmn-site-preview-enbraile` once the files have lived two quiet weeks on `tom`, and their keys. `pkmn-site-enbraile` never followed `dloez`'s naming (`dloez-<location>-<resource>`); it is not renamed, it goes.
  - DNS: records under `enbraile.vip` that nothing serves any more, and the external-dns TXT records beside them. Every name that serves is in casper's `dns.tf` (`zombies.enbraile.vip` brought in with `import` blocks if its entry did not).
  - 1Password items and the keys behind them that nothing reads: Neon's, the retired buckets' keys, and zombies' staging secrets if it had any.
  - Vercel: the project `enbraile-zombies`, with `.github/workflows/zombies-site.yml` and `zombies/site/vercel.json`, and every other project, domain, integration and token left on the team. That includes the token `enbraile-github-actions` and the Neon integration if `Retire Neon` left it. The owner decides whether the account itself goes.
  - GitHub: the repository secret `VERCEL_TOKEN`, and every secret, variable and workflow that only Vercel or Neon used.
  - Cloudflare and Backblaze: API tokens and application keys with no user left.
  - The untracked `.vercel/` folders and `.env.production.local` files of every app.
- [ ] Delete [How to Deploy the Vercel Projects](../../general/how-to/deploy-vercel-projects.md), its row in `docs/index.md`, and every link to it (`grep -rn deploy-vercel-projects docs .claude`); rewrite [Repository Layout → Decisions](../../general/explanation/repository-layout.md#decisions)' entry on deploying through GitHub Actions to say what is true now.
- [ ] Any item or field created since the first clean-up follows the naming rules of that entry; rename what does not.
- [ ] Say what was kept and why, in the owning docs.

**Acceptance:**
- Claude-run:
  - The list is written before any removal.
  - After it, every hostname the docs name resolves to `casper` and answers.
  - `grep -rn -i vercel` over the repository and the docs finds only history and true statements, and `gh secret list` has no `VERCEL_TOKEN`.
  - `grep -rn` over the docs finds no name that was removed, and every link in the changed docs resolves.
- Human-run: the owner removes what only their accounts reach (1Password, Cloudflare, Backblaze, Vercel) and confirms each, and sees the Vercel team hold no project.
- Reuse: none.
- Neighbors: "Retire Neon".
- Forbidden: deleting anything not on the list the owner approved; removing a backup bucket, the state bucket or their keys.

**Touches:** `*`
**After:** Retire Neon; Serve pkmn's files from a bucket store on tom; Move the DJ panel to tom
