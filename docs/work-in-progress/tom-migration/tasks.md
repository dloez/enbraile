# tom Migration — Tasks

The order is the agent's proposal of 2026-12-07, reasoned from what each entry needs ([Discovery → Where Things Run](discovery.md#where-things-run)); the owner can reorder it. The front door is built and verified ([Discovery → The Front Door as Built](discovery.md#the-front-door-as-built)). Exposing a new hostname below is one blueprint entry in `dloez`'s `homelab/apps/tom/pangolin.yaml` and one line in `casper`'s `dns.tf`, in one pull request, as `docs/homelab/how-to/expose-service-through-casper.md` in `dloez` says. Never look a new name up before its record exists. Since 2026-12-08 `dns.tf` holds a wildcard `*.enbraile.vip` pointing at `casper` ([Hosting → Decisions](../../general/explanation/hosting.md#decisions)), and no name points at Vercel any more: the owner deleted the `dj`, `zombies` and `showdown` records, so each of those names already resolves to `casper` and needs only its blueprint entry once its app runs on `tom`. Moving a name off a record of its own was done with Cloudflare's batch request ([Discovery → The Production Names Today](discovery.md#the-production-names-today)). `dloez` is the owner's repository, and another session works in it: every entry that changes it prepares pull requests for the owner to merge, and says to the owner which files they touch before opening them.

## Cut home and pkmn over to tom

**State on 2026-12-08: the switch is done; what is listed here is what remains of this entry.** Home and pkmn run on `tom` from their converted files (final dump of 2026-12-08, every table `same`, both volumes backed up by hand as `cutover-home` and `cutover-pkmn` before any API opened them), `enbraile.vip` and `pkmn.enbraile.vip` are A/AAAA records in `casper`'s `dns.tf` pointing at `casper`, both serve Let's Encrypt certificates, and the owner found both sites working and still signed in. What went differently from the runbook below: the owner had the old site paused with no usage, so no freeze on Neon and no TTL lowering were done and the old hand-made records were deleted rather than edited (the owner also deleted `dj` and `zombies`, on purpose: the DJ panel's page is down until its own move); the blueprint entries were merged before the DNS records existed, so Traefik's one certificate attempt failed and only a restart of Traefik on `casper` made it try again (the fix for a name stuck on Traefik's default certificate); and 1Password's daily cap for service accounts (1,000 requests a day for the whole account on a personal plan) was exhausted by the cluster reading 38 fields every hour, which made every ExternalSecret fail to refresh and the `casper` workflow's plan fail, so the DNS change was applied from the owner's machine.

Remaining:

- [ ] The first league battle recorded from `tom`: Series 2's first league or cup game shows the server's finish reaching `pkmn.enbraile.vip/api/showdown/battles` through `casper` (a `showdown_battle` row `recorded`). The rest of the Showdown checks passed on 2026-12-08 (owner): signing in with the new key from a match page's Play link, and the client on `tom`. Series 1 had no game left to play, and the last recorded battle is the cup final's of 2026-12-06. The swap itself was done on 2026-12-08: `login-public-key` in `Enbraile - Showdown` holds the public half of pkmn's `showdown-login-key` (same fingerprint, checked in the cluster), the server restarted with it, and the copy in `Enbraile - Pkmn API` was deleted.
- [ ] The rest of Acceptance below: the 05:00 UTC backup of 2026-12-09 including `home-api-data` and `pkmn-api-data`. The game night and the LaLiga match checks were dropped (owner, 2026-12-08). The admin flows ran against production on 2026-12-08 (series page, a PC, the cup final's match page, a download, and an upload as a Gym 8 snapshot of `dloez` then deleted); the 04:00 UTC sweep of 2026-12-10 deletes any object of that upload left in the bucket, which `pkmn-api`'s `file sweep` line shows.

Production moves in one window. Home's and pkmn's APIs and their data move to `tom` together, each to its own database, with the sign-in split done in the conversion. Their frontends move with them, so `enbraile.vip` and `pkmn.enbraile.vip` stop pointing at Vercel and point at `casper`. Each page then shares its origin with its API: no CORS, no API hostname of its own and no Vercel rewrite ([Discovery → How the Frontends Leave Vercel](discovery.md#how-the-frontends-leave-vercel), [Discovery → Calling the API](discovery.md#calling-the-api)). Fixing forward is the plan. Until [Clean up after pkmn's cutover](#clean-up-after-pkmns-cutover) deletes the Vercel projects, putting the two records back is a rollback, at the cost of every write made on `tom` since the freeze ([Discovery → The Cutover and Monitoring](discovery.md#the-cutover-and-monitoring)).

**Precondition, met on 2026-12-07 and checked again before the freeze:** Longhorn backs up every unlabelled volume of `tom` to B2 nightly at 05:00 UTC, and a restore has been tested ([Discovery → Backups](discovery.md#backups)). Production data does not land on `tom` unless last night's backup of every volume is in B2.

**Do:**
- [ ] Before the window, production's 1Password items, in the `Homelab - Tom` vault, titled `<Service> - <Purpose>` with descriptive fields ([Clean up after pkmn's cutover](#clean-up-after-pkmns-cutover)). Vercel's sensitive variables cannot be read back, so nothing is copied out of Vercel:
  - `Enbraile - Home API`: `better-auth-secret` and `discord-client-secret`, production's own values, from the untracked `home/site/.env.production.local`; `discord-client-id` (`1563596205026443535`); `internal-secret`, new (`openssl rand -base64 32`).
  - `Enbraile - Pkmn API`: `oauth-client-secret`, production's `BETTER_AUTH_SECRET` value, so registered MCP clients keep their IDs ([The Site's MCP Server → Decisions](../../pkmn/site/explanation/mcp.md#decisions); corrected 2026-12-08, it said new); `b2-key-id`, `b2-application-key` and `b2-region`, from `sully`'s new key `dloez-tom-pkmn-site`, limited to `pkmn-site-enbraile` with `listAllBucketNames`, `listFiles`, `readFiles` and `writeFiles` ([Hosting → Decisions](../../general/explanation/hosting.md#decisions); the old key is deleted in the clean-up); `showdown-login-key` and `showdown-login-public-key`, a new login key pair made as step 1 of [How to Deploy the Private Showdown](../../pkmn/showdown/how-to/deploy-showdown.md) makes it, since the old private key lives only in Vercel's sensitive variables. `SHOWDOWN_SECRET` is read from `Enbraile - Showdown`'s `site-secret` (the item `showdown-enbraile`, renamed before the window with its `remoteRef`s in a pull request of its own), and `HOME_INTERNAL_SECRET` from home's `internal-secret`, never copied, as staging reads them.
- [ ] The manifests, in `dloez`, modelled on `homelab/apps/tom/home-api-staging.yaml` and `pkmn-staging.yaml` and listed in `homelab/apps/tom/kustomization.yaml`:
  - `homelab/apps/tom/home.yaml`: the namespace `home`; the ExternalSecret from `Enbraile - Home API`; the claim `home-api-data` on `longhorn-encrypted` with no recurring-job label, so the nightly backup covers it; the Deployment `home-api` with `Recreate`, its image under production's own policy's marker (`flux-system:enbraile-home-api`; staging's marker would let staging's automation deploy production); and the Service `home-api` naming 8080 and 8081. Its environment is `BETTER_AUTH_URL=https://enbraile.vip`, `AUTH_COOKIE_PREFIX=enbraile`, `AUTH_COOKIE_DOMAIN=enbraile.vip`, `TRUSTED_ORIGINS=https://enbraile.vip,https://pkmn.enbraile.vip,https://dj.enbraile.vip,https://zombies.enbraile.vip` (corrected 2026-12-08: with pkmn's alone, a Discord sign-in started from zombies or the DJ panel is refused, [Hosting → Decisions](../../general/explanation/hosting.md#decisions)), `INTERNAL_SECRET`, `DISCORD_*` and `BETTER_AUTH_SECRET`, with no `DEV_SIGN_IN`.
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
  - The switch edits both `CNAME`s in place to `pangolin.enbraile.vip`, `proxied: false`, TTL 60, in one `POST /zones/<zone>/dns_records/batch` of two patches; the rollback patches the old targets back (the agent's choice of 2026-12-08, replacing the delete of each `CNAME` and the post of `A` and `AAAA`: [Hosting → Decisions](../../general/explanation/hosting.md#decisions)).
  - At least an hour before the window, lower both records' TTL from Auto (300 s) to 60 s, or to the lowest the zone accepts (check it in Cloudflare's editor), so the switch, and a rollback, spread within a minute.
- [ ] Before the window, check that what the names carry needs no change. The Discord redirect `https://enbraile.vip/api/auth/callback/discord` was registered on 2026-11-06 and stays right, since `BETTER_AUTH_URL` stays `https://enbraile.vip`. The production cookie keeps its prefix `enbraile` and domain `enbraile.vip`, so with home's secret and the converted sessions nobody is signed out. `.mcp.json`'s `https://pkmn.enbraile.vip/api/mcp` and the Showdown server's `SHOWDOWN_LOGIN_SERVER` (`https://pkmn.enbraile.vip/api/showdown/`) stay as they are and reach `tom` once the name moves. Zombies' and the DJ panel's `ROOT_URL` stay `https://enbraile.vip` ([Discovery → Calling the API](discovery.md#calling-the-api)).
- [ ] Write the window's runbook as a how-to beside the hosting doc, before the window, and rehearse its freeze on Neon's `dev` branch. Written 2026-12-08: [How to Cut Home and pkmn Over to tom](../../general/how-to/cut-home-and-pkmn-over-to-tom.md), which supersedes the steps below where they differ (the precondition leaves out production's own detached volumes and each is backed up when its file is loaded; the Showdown key is swapped after the certificates, not before the names move). Its steps:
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
  - a name's record replaced in two requests;
  - an API hostname of its own in production, or `VITE_API_URL` in the production build;
  - a secret copied out of Vercel.

**Touches:** `pkmn/site/`, `home/site/`, `.github/workflows/`, `docs/pkmn/site/`, `docs/home/site/`, `docs/pkmn/showdown/`, `docs/general/`, `docs/index.md`

## Serve the Showdown client from tom

The private Showdown's client has not been served since 2026-12-08, when the owner deleted its Vercel project `enbraile-showdown`; this entry brings it back from `tom`. It is served from the `showdown` namespace beside the server, and its nginx sends `/~~enbraile/action.php` and `/replays/<id>` to pkmn's API inside the cluster. The rest is files ([The Private Showdown → In Production](../../pkmn/showdown/explanation/showdown.md#in-production)). Why it was planned for straight after the cutover: [Discovery → How the Frontends Leave Vercel](discovery.md#how-the-frontends-leave-vercel). The Showdown server is unchanged and stays on Funnel.

Already done on 2026-12-08: the Vercel project, its workflow `.github/workflows/pkmn-showdown-client.yml`, `pkmn/showdown/client/vercel.json` and the repository variable `SHOWDOWN_VERCEL_PROJECT_ID` are deleted. The owner removed the `DNSEndpoint` for `showdown.enbraile.vip` from `dloez`'s `homelab/apps/tom/showdown.yaml` and deleted its `CNAME` and TXT records by hand, so the wildcard `*.enbraile.vip` already points the name at `casper`, which answers `404` until the blueprint entry exists. No Cloudflare batch request, TTL change or `dns.tf` import is needed.

**Do:**
- [x] `pkmn/showdown/Dockerfile` gains a target `client-web` (done 2026-12-08, checked on amd64 with a read-only root): the `client` build served by `nginxinc/nginx-unprivileged`, the version pkmn's web image pins, on 8080, from a template its image renders at start (`/etc/nginx/templates/`). The server block reproduces every rewrite `client/vercel.json` had, a file that exists being served first:
  - `/~~enbraile/action.php` (`/~~<id>/action.php`) to `${SITE_API_URL}/api/showdown/action.php`, and `/replays/<id>` to `${SITE_API_URL}/api/showdown/replays/<id>`, as `client/default.conf.template` sends them, with `Host`, the cookie, and `X-Forwarded-For` as `$proxy_add_x_forwarded_for`;
  - `/sprites/<path>` and `/audio/<path>` that the build does not ship to the mirror at `${SHOWDOWN_ASSETS_URL}/sprites/<path>` and `${SHOWDOWN_ASSETS_URL}/audio/<path>`, with `proxy_ssl_server_name on`, the bucket's own `Host`, and `Cache-Control: public, max-age=86400` so the cache on `casper` can keep them. The mirror is a copy of files Showdown never changes in place;
  - every other path gets `index.html`, as `vercel.json`'s last rewrite (`/(.*)` to `/index.html`) gave it;
  - text files are pre-compressed as pkmn's web image does.
- [x] A new workflow, `.github/workflows/pkmn-showdown-web.yml`, builds that target on the arm64 runner on pushes to `main` touching `pkmn/showdown/client/`, the Dockerfile or `pkmn/site/shared/showdown.ts` (the server's workflow now runs only on `pkmn/showdown/server/`, the Dockerfile and that file), and pushes `ghcr.io/dloez/enbraile-showdown-web:main-<UTC timestamp>-<short sha>` with `CLIENT_HOST=showdown.enbraile.vip`, `SERVER_HOST` from the repository variable `SHOWDOWN_SERVER_HOST` and `SERVER_PORT=443`. `SHOWDOWN_ASSETS_URL` is the Deployment's, beside `SITE_API_URL`; the repository variable of that name was deleted (2026-12-08). Done 2026-12-08.
- [x] (done 2026-12-08, `dloez` #65, live at `showdown.enbraile.vip` with its own certificate) In `dloez`, `homelab/apps/tom/showdown.yaml` gains the Deployment and Service `showdown-web` and its image automation, and `homelab/apps/tom/pangolin.yaml` the blueprint entry `showdown-web` (`sso-enabled: false`, health check `/`), whenever the image runs; the name already points at `casper`.
- [ ] Retire, once the owner's check passes: any TXT record external-dns left beside `showdown.enbraile.vip`, if one survived the deletion by hand.
- [ ] Update [The Private Showdown](../../pkmn/showdown/explanation/showdown.md) (In Production, The Client, Sprites and Sounds, and the decisions on the client's workflow and its repository variables), [How to Deploy the Private Showdown](../../pkmn/showdown/how-to/deploy-showdown.md) (step 6, the verification and troubleshooting that wait for the client), [How to Mirror Showdown's Sprites and Sounds](../../pkmn/showdown/how-to/mirror-showdown-assets.md) (step 3) and [Hosting](../../general/explanation/hosting.md) (What Runs Where) to say the client is served from `tom`.

**Acceptance:**
- Claude-run:
  - `docker buildx build --target client-web --platform linux/arm64` with the three arguments, and `nginx -t` in the image.
  - `dig +short showdown.enbraile.vip` answers `casper`, and after the blueprint entry `curl -sI https://showdown.enbraile.vip/` answers `200`.
  - `curl` of `/~~enbraile/action.php` with a session cookie answers `"loggedin":true`, and `/replays/<a stored battle>` with one answers the replay page.
  - A sprite and a sound the build does not ship answer `200` from the mirror.
  - `kubectl -n showdown logs deploy/showdown-web` shows the agent's public address forwarded.
- Human-run: the owner opens the client from a match page's Play link, takes their name, plays a free battle, uploads its replay and opens the link; a league game is recorded.
- Reuse: the Dockerfile's `client` target; `client/default.conf.template`; pkmn's web image's nginx base and pre-compression.
- Neighbors: the `client-local` target.
- Forbidden: the blueprint entry before the name points at `casper`; a `DNSEndpoint` or any record of its own for `showdown.enbraile.vip`; a proxied record; moving the Showdown server off Funnel.

**Touches:** `pkmn/showdown/`, `.github/workflows/`, `docs/pkmn/showdown/`, `docs/general/`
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

**The door is closed (owner, 2026-12-08), before the game night:** nobody wants to go back to Vercel and Neon, so nothing is kept for a rollback, and the owner approved tearing down everything below. The list as approved, by where it lives:

- `enbraile`, one change: `VITE_API_URL` with `apiUrl`'s base, its `.env.example` line and `web.Dockerfile` argument; the API's `cors()`; `.github/workflows/pkmn-site.yml` and `home-site.yml`; `pkmn/site/vercel.json` and `home/site/vercel.json`; `pkmn/site/api/index.ts` and what only it used; the staging frontend image's build in `.github/workflows/pkmn-api.yml` (`enbraile-pkmn-web-staging`); `previewBucket` in `pkmn/site/scripts/target.ts` and what only it used; the docs that name any of them.
- `dloez`, one pull request: `homelab/apps/tom/home-api-staging.yaml` and `pkmn-staging.yaml` with their lines in `kustomization.yaml`; `homelab/clusters/tom/home-api-image-automation.yaml` and `pkmn-staging-image-automation.yaml` (staging's alone: `enbraile-image-automation.yaml` is production's and stays); the blueprint entries `home-api-staging`, `pkmn-api-staging` and `pkmn-web-staging`; `sully`'s bucket `dloez-tom-pkmn-staging` and its key; their docs.
- `tom`: the staging volumes go with their namespaces; their Longhorn backups in `dloez-tom-backups` are deleted too, being copies of production data; any test pod left.
- The owner's accounts: in Pangolin, the three staging resources; on `casper`, their certificates; in B2, the bucket `dloez-tom-pkmn-staging` emptied before the `sully` apply, `pkmn-site-preview-enbraile` and its keys, and Vercel's old key to `pkmn-site-enbraile`; in Vercel, the Neon store disconnected from `enbraile-pkmn` and `enbraile-home`, then both projects deleted; in Discord, staging's redirect; in Hetzner, the project `casper` and its token, with `Hetzner - IaC token`; in 1Password, `Enbraile - Home API Staging` and `Enbraile - Pkmn API Staging`; locally, `home/site/.env.production.local` and both `.vercel/` folders.
- Neon's store `pkmn-site`, deleted in Vercel's Storage (its delete disconnects both projects), since no quiet period is kept (owner, 2026-12-08); the final dump stays in 1Password as `Enbraile - Cutover Data` until "Retire Neon".
- Added with the owner's yes, 2026-12-08: the Vercel projects `enbraile-dj` and `enbraile-zombies` with zombies' Neon project (deleted by the owner), and their workflows and `vercel.json` files. The DJ panel is down until its move. The owner deleted the last project, `enbraile-showdown`, the same day, before the Showdown client moved, with its workflow and `client/vercel.json`; the client is down until its move.
- **Done on 2026-12-08**, each checked: the `enbraile` and `dloez` changes above (`dloez` #60, #62); staging's namespaces, volumes, Longhorn backups, Pangolin resources, bucket, key and 1Password items; all five Vercel projects, Neon's store `pkmn-site` and zombies' Neon project; the GitHub secret `VERCEL_TOKEN` and variable `SHOWDOWN_VERCEL_PROJECT_ID`; the B2 keys `pkmn-site`, `pkmn-preview-site` and `showdown-assets-mirror`, the bucket `pkmn-site-preview-enbraile`, the old `casper` state bucket and key, and the emptied snapshot bucket (Backblaze keeps it); the Hetzner project and its item; the Discord redirects but production's; the `showdown` CNAME and its TXT record; every local `.vercel/` and `.env.production.local`. Left: the staging certificates on `casper` (`dloez`'s backlog), the renames below, and the Vercel token, GitHub app and account (owner).
- The renames below, done on 2026-12-08 (`dloez` #69): `discord-bot-enbraile` is `Enbraile - Discord Bot`, `Discord webhook` is `Discord - Flux Alerts`, and every Backblaze field is `b2-<what>`; the three ExternalSecrets synced, and the `casper` and `sully` plans read the new fields with no changes.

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
- [x] (done 2026-12-08: only `https://enbraile.vip/api/auth/callback/discord` is left) Discord, in the `Enbraile` application's OAuth2 redirects: remove every redirect nothing signs in through any more (owner, 2026-12-07). After the cutover that is staging's `https://api-staging.enbraile.vip/api/auth/callback/discord` once staging is taken down, and any older callback still listed beside production's. List what is registered first, and keep production's, `https://enbraile.vip/api/auth/callback/discord`. The copies of the client secret and of `BETTER_AUTH_SECRET` in the untracked `home/site/.env.production.local` go too, once 1Password holds them, and staging's own 1Password item when staging goes.
- [x] (done 2026-12-08, `dloez` #69) Give every 1Password item a normal title, `<Service> - <Purpose>` as `dloez`'s conventions name them, in place of the hyphenated ones (owner, 2026-12-07: do it at the end of the migration, or whenever one is touched before then, even if it costs a commit that only renames).
  - Known today in `Homelab - Tom`: `discord-bot-enbraile` and `showdown-enbraile`. Any item this migration adds is created with a normal title from the start (`Enbraile - Home API Staging` was).
  - A rename is one change in two places at once: the item's title in 1Password and the `remoteRef` keys that read it in `dloez`'s manifests. Then the docs here that name it change: [How to Run and Deploy the Bot](../../home/bot/how-to/run-and-deploy-the-bot.md) and [How to Deploy the Private Showdown](../../pkmn/showdown/how-to/deploy-showdown.md).
- [x] (done 2026-12-08, `dloez` #69) Name secret fields for what they are, as the items are (owner, 2026-12-07).
  - A field holding a Backblaze value is `b2-<what>` (`b2-key-id`, `b2-application-key`, `b2-region`), as the bot's item already names them. It is never a bare `key-id` or `application-key`, which could be anything in an item that is not about Backblaze.
  - New items and fields follow this from now on. Existing ones are renamed here, after the unused secrets are cleared, or earlier whenever one is touched during the migration: today `key-id`, `application-key` and `region` in `Enbraile - Pkmn API Staging` (staging's item goes with staging, so only if it outlives it), and any other field found the same way.
  - A rename changes the field in 1Password and the `remoteRef` that reads it in `dloez` in the same moment.
- [ ] Say what was kept and why, in the owning docs.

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

## Remove zombies

The owner is dropping the zombies part: it did not work as intended (owner, 2026-12-08). So zombies is not ported to SQLite and does not move to `tom`; it is taken out, and what the migration planned for it goes with it. Since 2026-12-08 nothing serves zombies: its record, its Vercel project, its workflow and its Neon project are deleted. What is left is its code, its docs, its part of the bot, and `https://zombies.enbraile.vip` in home's production `TRUSTED_ORIGINS`.

The owner's answers (2026-12-08):

- **Everything of zombies goes**, with git history as the record: `zombies/` (site, bot module, maps, calibration), `docs/zombies/`, the idea `docs/work-in-progress/zombies-coach/`, the skills `ee-coach` and `watch-run`, `.github/workflows/zombies-site.yml`, and their rows in `docs/index.md`, the work-in-progress index and the root `CLAUDE.md`.
- **The bot's voice code stays**, since the group will probably use it again, and it must not reference zombies, as it should not have from the start: the bot's base is generic and gives every module voice, transcriptions, the wake word and the like; a module holds what is specific. So hearing, speech and transcripts stay in `home/` (the bot and `home/voice`), made module-neutral wherever they name zombies, its routes or its characters, and the zombies module itself goes with its logic, its wake words and the Richtofen voice.
- **Nothing is kept:** no export of the maps, hint ladders, recorded runs or calibration notes before the database is deleted.
- Outside the repository, by the owner: the Vercel project `enbraile-zombies` and its domain, zombies' Neon project, the `zombies.enbraile.vip` DNS record, and its secrets in 1Password, Vercel and GitHub. The Anthropic API key and the voice worker stay only if the kept voice code needs them: say which does.
- Then `https://zombies.enbraile.vip` leaves home's `TRUSTED_ORIGINS` in `dloez`, and the link to zombies leaves home's page, if it has one.

**Do:**
- [ ] List what goes, with where each piece lives, before deleting anything; remove the code, docs, skills and workflow in one change whose gate is every remaining project's gate; hand the owner the list of what only their accounts reach.
- [ ] Take zombies out of this plan's remaining text: the clean-up entries, "Retire Neon" (zombies' project is deleted here, not converted), [Discovery](discovery.md) (one database per app, the callers of home, the steps), [Hosting](../../general/explanation/hosting.md) and the cutover runbook's caller table.

**Acceptance:**
- Claude-run: every remaining project's gate; `grep -rn -i zombies` over the repository finds only history-neutral mentions the owner agreed to keep (a dated decision that it was dropped); the bot still builds and its remaining modules load, with its voice code still reachable by a module (shown by the DJ or a minimal check that hearing and speech start) and `grep -rn -i 'zombies\|richtofen' home/` finding nothing; home's page and sign-in work without the zombies origin.
- Human-run: the owner deletes the Vercel project, the Neon project, the DNS record and the secrets, and confirms each; the bot is redeployed and the DJ still plays.
- Reuse: none.
- Neighbors: "Clean up after pkmn's cutover", which removes things the same way: list first, then delete with the owner's yes.
- Forbidden: deleting anything before the list is approved; removing the bot's generic voice code (hearing, speech, transcripts, wake word); a mention of zombies, its routes or its characters left in the bot's base or in `home/voice`; touching the DJ.

**Touches:** `*`
**After:** Cut home and pkmn over to tom

## Serve pkmn's files from a bucket store on tom

pkmn's files move from B2 to a bucket store on `tom`, with B2 as their backup through Longhorn's backups of the store's volume ([Discovery → Files](discovery.md#files)). Nothing before this entry depends on it, so it runs whenever the owner wants it after the cutover. Browsers keep uploading and downloading straight from the bucket with presigned URLs, and the code keeps its `S3_*` variables.

Until then production reads `pkmn-site-enbraile`, a bucket made by hand before `dloez`'s `sully` root, whose name breaks that repository's naming convention. `sully` only reads it to restrict production's key `dloez-tom-pkmn-site` to it; importing it into `sully` or copying it to a `dloez-tom-pkmn-site` bucket is the owner's call after the cutover, a backlog task in `dloez` that this entry may make moot. Its deletes only hide files, so whichever store follows needs a rule that removes hidden versions.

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

Neon goes as soon as no app reads it, with no quiet period (owner, 2026-12-08: the migration waits for no quiet period anywhere). pkmn's and home's store `pkmn-site` is deleted with the clean-up after their cutover; zombies' project goes with zombies. The migration's outcome is folded into the owning docs.

**Do:**
- [ ] Delete the Neon projects (`pkmn-site`, `zombies`) through the Vercel Marketplace, where they are stores of the Vercel team, and remove their integration and any variable left that names them. pkmn's and home's projects are gone by now; zombies' may still stand until the last clean-up, with nothing connected. The cutover's data, the 1Password document `Enbraile - Cutover Data` in the owner's Private vault (the final dump, both converted files and their logs, stored 2026-12-08), is deleted then, or kept if the owner says so when confirming.
- [ ] Remove what only the conversion used: the `from-postgres.ts` scripts and any Postgres driver left for them.
- [ ] Fold in the outcome:
  - Make sure the pkmn site's league clock decision (2026-12-05) says what is true now ([Discovery → What the Docs Already Say](discovery.md#what-the-docs-already-say)).
  - Make sure every doc grep finds says the right thing: `grep -rn -i 'neon\|postgres\|vercel function' docs`.

**Acceptance:**
- Claude-run: the gates of every project; the grep above leaves only true statements; every link in the changed docs resolves.
- Human-run: the owner deletes the Neon projects, and checks Neon's billing page a month later.
- Reuse: none.
- Neighbors: none.
- Forbidden: deleting a B2 bucket.

**Touches:** `*`
**After:** Cut home and pkmn over to tom; Remove zombies

## Move the DJ panel to tom

The owner decided on 2026-12-07 that the DJ panel's API moves too, and when: after pkmn is migrated and its clean-up is fully done, renames included ([Clean up after pkmn's cutover](#clean-up-after-pkmns-cutover)). It is the last app to move. Its frontend moves with its API to `dj.enbraile.vip` on `casper` ([Discovery → How the Frontends Leave Vercel](discovery.md#how-the-frontends-leave-vercel)). Whatever it leaves behind of its own is cleaned up in it, and what is left of the Vercel account goes in the last clean-up after it.

The live socket keeps going from the browser to the bot through Funnel, so this entry needs no proxied WebSockets.

Since 2026-12-08 the panel is down: its `dj` record, its Vercel project `enbraile-dj`, `.github/workflows/dj-panel.yml` and `dj/panel/vercel.json` are gone, and `dj.enbraile.vip` falls under the wildcard `*.enbraile.vip` to `casper`. With this move the bot stops storing voice transcripts (owner, 2026-12-08): the transcripts bucket `discord-voice-transcriptions-enbraile` and its B2 key go, with the bot's `b2-*` fields in `Enbraile - Discord Bot`.

**Do:**
- [ ] A container for `dj/panel`'s API and a frontend image like pkmn's, same-origin, both built by one image workflow. `BOT_URL` and `ROOT_URL` point in-cluster.
- [ ] Manifests in `dloez`, as a pull request, with the blueprint entry `dj` for `dj.enbraile.vip`; the wildcard already points the name at `casper`, so no DNS change.
- [ ] Add the panel's `/assets/` to the cache on `casper`.
- [ ] Stop storing transcripts: the bot's code that uploads them to B2 goes, keeping hearing, speech and the wake word in the bot's base; then, with the owner's yes, the bucket `discord-voice-transcriptions-enbraile`, its key `discord-voice-transcriptions-enbraile` and the `b2-*` fields of `Enbraile - Discord Bot` (with their `remoteRef`s in `dloez`'s `dj.yaml`). Update [The Enbraile Bot → Transcripts](../../home/bot/explanation/bot.md#transcripts).
- [ ] Update [The DJ Panel](../../dj/panel/explanation/panel.md): how it runs, and the decisions that name Vercel Hobby's limits and Vercel with `dj` as a DNS-only record.

**Acceptance:**
- Claude-run: the gate in `dj/panel/`; `dig +short dj.enbraile.vip` answers `casper`; the panel loads through the browser, every `/api/` call on its own origin, and `/api/me` answers.
- Human-run: the owner plays, skips and queues a song from the panel during a call, and the live socket stays open.
- Reuse: the bot's `INTERNAL_SECRET` pattern as it stands; the other apps' containers, frontend images and workflows.
- Neighbors: the zombies entry before.
- Forbidden: moving the bot or its Funnel in this entry; removing the bot's hearing, speech or wake word with the transcripts.

**Touches:** `dj/panel/`, `home/bot/`, `.github/workflows/`, `docs/dj/panel/`, `docs/home/bot/`, `docs/general/`
**After:** Clean up after pkmn's cutover; Cache the immutable files on casper

## Clean up what the rest of the migration left behind

The last clean-up: what zombies' move, the files' move, Neon's retirement and the DJ panel's move leave, after [Clean up after pkmn's cutover](#clean-up-after-pkmns-cutover) took everything of home's and pkmn's (owner, 2026-12-07). It also closes what is left of the Vercel account ([Discovery → Where Things Run](discovery.md#where-things-run): no Vercel at the end). Every Vercel project, its workflow and its `vercel.json` were deleted on 2026-12-08, and the owner deletes the repository secret `VERCEL_TOKEN` the same day; what is left of Vercel is listed below. Each item is listed with where it lives before anything is deleted, so the owner sees the list first.

**Do:**
- [ ] List, then remove with the owner's yes:
  - B2: `pkmn-site-enbraile` and `pkmn-site-preview-enbraile` once the files are on `tom`, with no quiet period, and their keys. `pkmn-site-enbraile` never followed `dloez`'s naming (`dloez-<location>-<resource>`); it is not renamed, it goes.
  - DNS: records under `enbraile.vip` that nothing serves any more, and the external-dns TXT records beside them. Every name that serves is in casper's `dns.tf` (`zombies.enbraile.vip` brought in with `import` blocks if its entry did not).
  - 1Password items and the keys behind them that nothing reads: Neon's, the retired buckets' keys, and zombies' staging secrets if it had any.
  - Vercel: the token `enbraile-github-actions` that `VERCEL_TOKEN` held, any integration left on the team (the Neon integration if `Retire Neon` left it), and any domain left. The owner decides whether the account itself goes.
  - GitHub: `VERCEL_TOKEN` if it is still there, and every secret, variable and workflow that only Vercel or Neon used.
  - Cloudflare and Backblaze: API tokens and application keys with no user left.
  - The untracked `.vercel/` folders and `.env.production.local` files of every app.
- [ ] Any item or field created since the first clean-up follows the naming rules of that entry; rename what does not.
- [ ] Say what was kept and why, in the owning docs.

**Acceptance:**
- Claude-run:
  - The list is written before any removal.
  - After it, every hostname the docs name resolves to `casper` and answers.
  - `grep -rn -i vercel` over the repository and the docs finds only history and true statements, and `gh secret list` has no `VERCEL_TOKEN`.
  - `grep -rn` over the docs finds no name that was removed, and every link in the changed docs resolves.
- Human-run: the owner removes what only their accounts reach (1Password, Cloudflare, Backblaze, Vercel) and confirms each, and sees the Vercel team hold no project, token or integration.
- Reuse: none.
- Neighbors: "Retire Neon".
- Forbidden: deleting anything not on the list the owner approved; removing a backup bucket, the state bucket or their keys.

**Touches:** `*`
**After:** Retire Neon; Serve pkmn's files from a bucket store on tom; Move the DJ panel to tom
