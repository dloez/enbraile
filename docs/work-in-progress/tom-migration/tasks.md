# tom Migration — Tasks

The order is the agent's proposal of 2026-12-07, reasoned from what each entry needs ([Discovery → Where Things Run](discovery.md#where-things-run)); the owner can reorder it. The front door is built and verified ([Discovery → The Front Door as Built](discovery.md#the-front-door-as-built)). Exposing a new hostname below is one blueprint entry in `dloez`'s `homelab/apps/tom/pangolin.yaml` and one line in `casper`'s `dns.tf`, in one pull request, as `docs/homelab/how-to/expose-service-through-casper.md` in `dloez` says. Never look a new name up before its record exists. Since 2026-12-08 `dns.tf` holds a wildcard `*.enbraile.vip` pointing at `casper` ([Hosting → Decisions](../../general/explanation/hosting.md#decisions)), and no name points at Vercel any more: the owner deleted the `dj` and `showdown` records, so each of those names already resolves to `casper` and needs only its blueprint entry once its app runs on `tom`. Moving a name off a record of its own was done with Cloudflare's batch request ([Discovery → The Production Names Today](discovery.md#the-production-names-today)). `dloez` is the owner's repository, and another session works in it: every entry that changes it prepares pull requests for the owner to merge, and says to the owner which files they touch before opening them.

## Move Pangolin's dashboard to pangolin.dloez.dev

Pangolin's dashboard and API are `casper`'s own, not an app of the group's, so they leave `enbraile.vip` for the owner's `dloez.dev`; the apps keep their names, since Pangolin's resource domain (`domains.domain1.base_domain` in `config.yml`) stays `enbraile.vip` (owner, 2026-12-09; first thing on 2026-12-09's session). Coordinate with the owner's `hardening` session, which also works on Pangolin's admin side.

**Do:**
- [ ] DNS: public A and AAAA records for `pangolin.dloez.dev` to `casper` in its OpenTofu root. An explicit record wins over `*.dloez.dev`, which points at `192.168.1.19` on the LAN. `casper`'s token and root cover only `enbraile.vip`: extend the token to `dloez.dev` (DNS:Edit, Zone:Read) or add one, the owner's call.
- [ ] `dloez` PR 1, `casper` answers on both names: the dashboard and API routers in `dynamic_config.yml` for `pangolin.dloez.dev` beside the old ones; `config.yml`'s `dashboard_url`, CORS origin and gerbil's `base_endpoint` (read in Pangolin 1.27.2's source what each needs, and whether gerbil's change makes `casper-apply` restart everything).
- [ ] `dloez` PR 2: the connector's Pangolin endpoint in `homelab/apps/tom/pangolin.yaml` points at `pangolin.dloez.dev`; check it reconnects.
- [ ] `dloez` PR 3: the old `pangolin.enbraile.vip` routers and records go; every doc's `X-Casper-Revision` check and dashboard link moves to the new name, in both repositories.

**Acceptance:**
- Claude-run: `curl -sI https://pangolin.dloez.dev/` shows `X-Casper-Revision` under a Let's Encrypt certificate; the connector logs `Websocket connected` to the new name; every app answers 200 throughout; `pangolin.enbraile.vip` answers the 404 of unknown names after PR 3.
- Human-run: the owner signs in to the dashboard at its new address.
- Forbidden: removing the old name before the connector uses the new one (the tunnel, and every app, would go down).

**Touches:** `docs/general/`, `docs/work-in-progress/tom-migration/`

## Check the first nightly backup of home's and pkmn's volumes

Home and pkmn run on `tom` since the cutover of 2026-12-08 ([How to Cut Home and pkmn Over to tom](../../general/how-to/cut-home-and-pkmn-over-to-tom.md)). Their volumes were backed up by hand as `cutover-home` and `cutover-pkmn`; Longhorn's nightly job at 05:00 UTC takes them for the first time on 2026-12-09.

**Do:**
- [ ] After 05:00 UTC on 2026-12-09, run [Check the Backups](../../general/how-to/cut-home-and-pkmn-over-to-tom.md#check-the-backups) with `home/home-api-data` and `pkmn/pkmn-api-data` included.

**Acceptance:**
- Claude-run: each of `home-api-data`, `pkmn-api-data` and `dj-data` shows a `lastBackupAt` after 05:00 UTC of 2026-12-09, and its backup reads `Completed`.
- Human-run: none.

## Cache the immutable files on casper

`casper` plays the CDN's part for static files ([Discovery → How the Frontends Leave Vercel](discovery.md#how-the-frontends-leave-vercel)). A cache on it keeps the hashed, immutable files, so after the first request they no longer cross the home uplink and the tunnel. Traefik 3.7.20, which `casper` pins, has no cache of its own: the open-source middleware reference lists none (AddPrefix, BasicAuth, Buffering, Chain, CircuitBreaker, Compress, ContentType, DigestAuth, EncodedCharacters, Errors, ForwardAuth, GrpcWeb, Headers, IPAllowList, InFlightReq, PassTLSClientCert, RateLimit, RedirectScheme, RedirectRegex, ReplacePath, ReplacePathRegex, Retry, StripPrefix, StripPrefixRegex, Tap; read 2026-12-07). A caching plugin loaded through `experimental.plugins` would reach Pangolin's routers only through `traefik.additional_middlewares`, which applies to every router at once (`dloez`'s `docs/homelab/explanation/tom-casper-tunnel.md`, Rate limits and request size caps), and would run interpreted on every request on one CPU. The agent's proposal is the simplest thing that fits the stack: an nginx cache container in casper's Compose stack, reached by a router of its own for the immutable paths. The work is mostly a pull request in `dloez` (`homelab/apps/casper/`), with the docs here.

**Read from Pangolin's source instead of on `casper`** (2026-12-08, `server/lib/traefik/getTraefikConfig.ts` and `rule.ts` at tag 1.27.2, the OSS build): each blueprint resource without a path gets a router on `websecure` with ``Host(`<name>`)``, an explicit `priority: 100`, middlewares `[badger]` (no `additional_middlewares` in `config.yml`), `tls.certResolver: letsencrypt` and its service, plus a `-redirect` twin on `web`. So no SSH was opened, and `df -h` stays unread; the owner reads the disk after a game night.

**Scope** (owner, 2026-12-08): pkmn's `/assets/`, and every path of `showdown.enbraile.vip` except `/~~<id>/action.php` and `/replays/<id>`, which takes in the mirror's `/sprites/` and `/audio/` and the client's own files, since players saw the page unstyled while every file crossed the tunnel. Safe because the client's nginx sends `public, max-age=86400` only for a request with its version query and `no-cache` for the page and unversioned files, the cache keeps only what the origin allows, and the key holds the query ([Hosting → Decisions](../../general/explanation/hosting.md#decisions)).

**Do:**
- [x] One draft pull request in `dloez`, [#70](https://github.com/dloez/dloez/pull/70), merged 2026-12-08 19:41 UTC. Checked the same evening on production: `/assets/index-Bt3JhGOv.js` gzipped and plain each `MISS` then `HIT`, and `pkmn-web` logged it twice, once per copy; `/` and `/api/health` carry no `X-Casper-Cache`, a missing asset answers `404` `MISS` every time; Showdown's `battle.css?5b186392` `MISS` then `HIT`, its `/` `MISS` every time (`no-cache`), and `action.php` carries no `X-Casper-Cache`. `casper`'s disk: 7.4 GB of 20 GB used.
  - `homelab/apps/casper/docker-compose.yml`: a `cache` service, the official `nginx:1.29.8-alpine` pinned by tag and digest (not `nginx-unprivileged`: `casper-render` installs config files root-owned `0600`), its config directory mounted read-only, a named volume at `/var/cache/nginx`, and a health check on a non-proxying port bound to `127.0.0.1`.
  - `config/cache/cache.conf`: `proxy_cache_path` with `max_size=2g`, `inactive=30d`, a 10 MB `keys_zone` and `use_temp_path=off`; fills to `https://$traefik:443` with `$traefik` set to `gerbil` and resolved at run time by Docker's DNS, over IPv4, with SNI and `Host` set to `$host`, `X-Casper-Cache-Fill: 1`, and no `Cookie` or `Authorization`. Only `200` is kept (`proxy_no_cache` on any other upstream status) and there is no `proxy_cache_valid`, so lifetimes come from the origin's `Cache-Control` alone and an answer without one is never stored. Accept-Encoding is reduced to `gzip` or nothing and put in the key, with `Vary` ignored, so each file has a gzipped and a plain copy whatever string a browser sends. No fill lock: with one, simultaneous requests for the uncacheable Showdown page queued by half a second each (owner, 2026-12-08). Also `proxy_cache_revalidate`, stale answers while `tom` is unreachable, and `X-Casper-Cache $upstream_cache_status always`.
  - `config/traefik/dynamic_config.yml`: two routers on `websecure`, one host each so Traefik never asks for a two-name certificate, at `priority: 200` with `certResolver: letsencrypt`, GET and HEAD only, and `!Header(X-Casper-Cache-Fill, 1)`, to the service `http://cache:8080`: ``Host(pkmn.enbraile.vip) && PathPrefix(/assets/)`` and ``Host(showdown.enbraile.vip) && !PathPrefix(/~~) && !PathPrefix(/replays/)``.
  - `docs/homelab/explanation/casper.md`: the cache, and that a hit skips `badger`.
  - Checked first in a local harness: the same Traefik and nginx images, the real `pkmn/site/nginx.conf` and `pkmn/showdown/client/web.conf.template` as origins.
- [ ] The DJ panel's path is added by its entry ([Move the DJ panel to tom](#move-the-dj-panel-to-tom)). Never cached: pkmn's `index.html`, `/`, `/.well-known/`, home and `/api/`. A deploy invalidates nothing, because a new build names its files anew.
- [x] In this repository, before the merge (`6e80388`, live 2026-12-08): the Showdown client's nginx marks as cacheable only the `path?version` pairs its own build wrote (`client/versions.mjs`, `/etc/nginx/versions.map`), and sends `no-cache` for any other. Its nginx serves a file whatever version is asked, so without the map a rolling update could leave an old file in the cache for a day under a new version. The owner turned down `Recreate` (2026-12-08).
- [x] Docs here: [Hosting](../../general/explanation/hosting.md) (The Front Door and two decisions) and [The Private Showdown → In Production](../../pkmn/showdown/explanation/showdown.md#in-production).

**Acceptance:**
- Claude-run:
  - `docker compose config` of the changed stack (the check `casper-sync` runs).
  - After the merge, `curl -sI` of one `/assets/` file named by `https://pkmn.enbraile.vip/` twice answers `x-casper-cache: MISS`, then `HIT`. `kubectl -n pkmn logs deploy/pkmn-web` shows that path requested once. Check whether the connector (`pangolin-cli`) logs requests; if it does, it shows one too.
  - The same file asked with and without `Accept-Encoding: gzip` gives two copies, each `HIT` the second time.
  - `/`, `/api/health` and a missing `/assets/` path answer with no `HIT`, every time; on `showdown.enbraile.vip`, `/` never `HIT`s, `/~~enbraile/action.php` carries no `X-Casper-Cache`, and a versioned file (`?<hash>`) goes `MISS` then `HIT`.
  - After a deploy of `pkmn-web`, the page loads its new chunks.
- Human-run: the owner merges the pull request in `dloez` and, after a game night, reads the cache's size on disk and `docker stats` on `casper`.
- Reuse: nginx as the frontends use it; `casper-sync`'s deploy; the file routers already in `dynamic_config.yml`.
- Neighbors: `pangolin.enbraile.vip`'s routers in `dynamic_config.yml`.
- Forbidden: caching `index.html`, any API answer, or any status but `200`; a cache with no size bound; a commercial CDN; a middleware added to every router for this.

**Touches:** `docs/general/explanation/hosting.md`, `docs/work-in-progress/tom-migration/`

## Remove zombies

The owner dropped the zombies part, which did not work as intended, and the bot's stored transcripts and Claude helper with it (owner, 2026-12-08; [Discovery → Does zombies move?](discovery.md#decisions)). What is left is the owner's check of the redeployed bot.

**Do:**
- [x] Listed what goes with where each piece lives, and the owner approved the list (2026-12-08).
- [x] Removed the code, docs, skills and local data in `enbraile`, kept hearing, speech and the wake word generic in the bot's base and `home/voice` (the worker's start script moved to `home/voice/start`), and took zombies out of this plan, [Hosting](../../general/explanation/hosting.md) and the cutover runbook; every remaining project's gate passed (2026-12-08).
- [x] A draft pull request in `dloez`, [#72](https://github.com/dloez/dloez/pull/72), takes `https://zombies.enbraile.vip` out of home's `TRUSTED_ORIGINS` and the transcripts' and Anthropic key's `remoteRef`s and env out of `dj.yaml`.
- [x] The owner deleted the Vercel project and its domain, the Neon project, the DNS record, the repository secret `VERCEL_TOKEN`, the B2 bucket `discord-voice-transcriptions-enbraile` and its key, and the 1Password items, and revoked the Anthropic API key (owner, 2026-12-08).

**Acceptance:**
- Claude-run: done (2026-12-08).
- Human-run: the owner merges the `dloez` pull request, pushes `enbraile` so the bot is redeployed, and checks that the DJ still plays and that a sign-in from pkmn still works.
- Forbidden: touching the DJ.

**Touches:** `home/bot/`, `dloez`'s `homelab/apps/tom/`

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

## Retire Neon

Neon's projects are deleted: pkmn's and home's store `pkmn-site`, on 2026-12-08 (owner, with no quiet period). What is left is the code that only the conversion used, and the docs. The migration's outcome is folded into the owning docs.

**Do:**
- [ ] Remove what only the conversion used: the `from-postgres.ts` scripts and any Postgres driver left for them.
- [ ] Fold in the outcome:
  - Make sure the pkmn site's league clock decision (2026-12-05) says what is true now ([Discovery → What the Docs Already Say](discovery.md#what-the-docs-already-say)).
  - Make sure every doc grep finds says the right thing: `grep -rn -i 'neon\|postgres\|vercel function' docs`.

**Acceptance:**
- Claude-run: the gates of every project; the grep above leaves only true statements; every link in the changed docs resolves.
- Human-run: the owner checks Neon's billing page a month later.
- Reuse: none.
- Neighbors: none.
- Forbidden: deleting a B2 bucket.

**Touches:** `*`

## Move the DJ panel to tom

The owner decided on 2026-12-07 that the DJ panel's API moves too, and when: after pkmn is migrated and its clean-up is fully done, renames included (Clean up after pkmn's cutover (done 2026-12-08)). It is the last app to move. Its frontend moves with its API to `dj.enbraile.vip` on `casper` ([Discovery → How the Frontends Leave Vercel](discovery.md#how-the-frontends-leave-vercel)). Whatever it leaves behind of its own is cleaned up in it, and what is left of the Vercel account goes in the last clean-up after it.

The live socket went from the browser to the bot through Funnel when this entry was written, so it needed no proxied WebSockets. Since 2026-12-09 the bot is behind `casper` too, at `bot.dj.enbraile.vip`, outside this entry (`dloez` PRs #80 and #81; [Hosting → Decisions](../../general/explanation/hosting.md#decisions)).

Since 2026-12-08 the panel is down: its `dj` record, its Vercel project `enbraile-dj`, `.github/workflows/dj-panel.yml` and `dj/panel/vercel.json` are gone, and `dj.enbraile.vip` falls under the wildcard `*.enbraile.vip` to `casper`.

**Do:**
- [x] A container for `dj/panel`'s API and a frontend image like pkmn's, same-origin, both built by one image workflow. `BOT_URL` and `ROOT_URL` point in-cluster. Done 2026-12-08, on `main`, not yet pushed: `dj/panel/Dockerfile`, `web.Dockerfile`, `nginx.conf`, `api/_lib/server.ts` with `/api/health`, and `.github/workflows/dj-panel.yml` for `enbraile-dj-panel-api` and `enbraile-dj-panel-web`. Checked locally on amd64, both containers read-only and not root, with a stub for home and the bot: `/` `no-cache`, a hashed asset `immutable` and gzipped, `/playlists/1` the page, `/api/health` `200`, `/api/me` `401` signed out and the reader with a live ticket signed in, and in a browser the page made one call, `/api/me`, on its own origin.
- [x] Manifests in `dloez`, as a pull request, with the blueprint entry `dj` for `dj.enbraile.vip`: [#77](https://github.com/dloez/dloez/pull/77), merged 2026-12-08 23:29 UTC. Live at 23:33: the panel's pods ran on `main-20261208233015-54a0fcb`, `dj.enbraile.vip` got its own certificate once the connector resent the blueprint after `casper`'s restart for #76, and `/`, `/api/health` and `/api/me` answered 200, 200 and 401 signed out, every request on the panel's own origin.
- [x] Add the panel's `/assets/` to the cache on `casper`: `dloez` PR #84, router `casper-cache-dj`, merged and deployed in place on 2026-12-09; a panel asset answered `MISS`, then `HIT`, and `/` does not go through the cache.
- [x] Update [The DJ Panel](../../dj/panel/explanation/panel.md): how it runs, and the decisions that name Vercel Hobby's limits and Vercel with `dj` as a DNS-only record. Done 2026-12-08, with [How to Run the Panel on tom](../../dj/panel/how-to/run-on-tom.md) and [Hosting](../../general/explanation/hosting.md).

**Acceptance:**
- Claude-run: the gate in `dj/panel/`; `dig +short dj.enbraile.vip` answers `casper`; the panel loads through the browser, every `/api/` call on its own origin, and `/api/me` answers.
- Human-run: the owner plays, skips and queues a song from the panel during a call, and the live socket stays open.
- Reuse: the bot's `INTERNAL_SECRET` pattern as it stands; the other apps' containers, frontend images and workflows.
- Neighbors: none.
- Forbidden: moving the bot or its Funnel in this entry (the bot moved behind `casper` on its own on 2026-12-09).

**Touches:** `dj/panel/`, `home/bot/`, `.github/workflows/`, `docs/dj/panel/`, `docs/home/bot/`, `docs/general/`
**After:** Cache the immutable files on casper

## Clean up what the rest of the migration left behind

The last clean-up: what the files' move, Neon's retirement and the DJ panel's move leave, after Clean up after pkmn's cutover (done 2026-12-08) took everything of home's and pkmn's (owner, 2026-12-07). It also closes what is left of the Vercel account ([Discovery → Where Things Run](discovery.md#where-things-run): no Vercel at the end). Every Vercel project, its workflow and its `vercel.json` were deleted on 2026-12-08, and the owner deleted the repository secret `VERCEL_TOKEN` the same day; what is left of Vercel is listed below. Each item is listed with where it lives before anything is deleted, so the owner sees the list first.

**Do:**
- [ ] List, then remove with the owner's yes:
  - B2: `pkmn-site-enbraile` and `pkmn-site-preview-enbraile` once the files are on `tom`, with no quiet period, and their keys. `pkmn-site-enbraile` never followed `dloez`'s naming (`dloez-<location>-<resource>`); it is not renamed, it goes.
  - DNS: records under `enbraile.vip` that nothing serves any more, and the external-dns TXT records beside them. Every name that serves is in casper's `dns.tf`.
  - 1Password items and the keys behind them that nothing reads: Neon's and the retired buckets' keys.
  - Vercel: the token `enbraile-github-actions` that `VERCEL_TOKEN` held, any integration left on the team (the Neon integration if `Retire Neon` left it), and any domain left. The owner decides whether the account itself goes.
  - GitHub: every secret, variable and workflow that only Vercel or Neon used.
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
