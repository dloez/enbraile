# tom Migration — Tasks

The order is the agent's proposal of 2026-12-07, reasoned from what each entry needs ([Discovery → Where Things Run](discovery.md#where-things-run)); the owner can reorder it. The front door is built and verified ([Discovery → The Front Door as Built](discovery.md#the-front-door-as-built)). Exposing a new hostname below is one blueprint entry in `dloez`'s `homelab/apps/tom/pangolin.yaml` and one line in `casper`'s `dns.tf`, in one pull request, as `docs/homelab/how-to/expose-service-through-casper.md` in `dloez` says. Never look a new name up before its record exists. Since 2026-12-08 `dns.tf` holds a wildcard `*.enbraile.vip` pointing at `casper` ([Hosting → Decisions](../../general/explanation/hosting.md#decisions)), and no name points at Vercel any more: the owner deleted the `dj` and `showdown` records, so each of those names already resolves to `casper` and needs only its blueprint entry once its app runs on `tom`. Moving a name off a record of its own was done with Cloudflare's batch request ([Discovery → The Production Names Today](discovery.md#the-production-names-today)). `dloez` is the owner's repository, and another session works in it: every entry that changes it prepares pull requests for the owner to merge, and says to the owner which files they touch before opening them.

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
- Neighbors: the dashboard's routers in `dynamic_config.yml` (`pangolin.dloez.dev` since 2026-12-09).
- Forbidden: caching `index.html`, any API answer, or any status but `200`; a cache with no size bound; a commercial CDN; a middleware added to every router for this.

**Touches:** `docs/general/explanation/hosting.md`, `docs/work-in-progress/tom-migration/`

## Serve pkmn's files from a bucket store on tom

pkmn's files move from B2 to a bucket store on `tom`, with B2 as their backup through Longhorn's backups of the store's volume ([Discovery → Files](discovery.md#files)). Nothing before this entry depends on it, so it runs whenever the owner wants it after the cutover. Browsers keep uploading and downloading straight from the bucket with presigned URLs, and the code keeps its `S3_*` variables.

Until 2026-12-09 production read `pkmn-site-enbraile` on B2, a bucket made by hand before `dloez`'s `sully` root, whose name breaks that repository's naming convention. `sully` only read it to restrict production's key `dloez-tom-pkmn-site` to it; the move made the `dloez` backlog task about importing or replacing it moot, and the key leaves `sully` in `dloez` PR #98 before the owner deletes the bucket (the last clean-up). B2's deletes only hid files, so whichever store follows needs a rule that removes hidden versions: the store on `tom` keeps its bucket unversioned, so a delete removes the file, and its `setup` container refuses to go on if versioning is ever turned on. Deleted files still live in the volume's Longhorn backups for their 14 nights.

**Prepared 2026-12-09** (the agent; nothing applied to the cluster):

- **The store: PGSTY Silo, as [storage → A](storage.md#a-an-s3-compatible-store-on-tom) proposed, checked fit.** `pgsty/silo` is the maintained MinIO fork (AGPL-3.0, not archived, pushed 2026-12-09). Its latest release is `RELEASE.2026-12-07T07-00-00Z` (Helm chart 7.3.0, "a security … release"), published as a multi-arch image with `linux/arm64` (`docker.io/pgsty/silo@sha256:03a0c8c4…a293`, arm64 manifest `sha256:9087dbea…7c7d`). Per-bucket CORS is real: `PutBucketCors` in `cmd/api-router.go`, applied before the global fallback in `corsHandler`. Its `mc` has `mc cors set`, and buckets are unversioned unless asked. Nothing is declarative beyond the Helm chart's post-install jobs, which have no CORS key. So a `setup` container in the pod runs an idempotent `mc` script at every start instead. Run locally on amd64 only; arm64 was not run.
- **[`dloez` #93](https://github.com/dloez/dloez/pull/93)** (merged 2026-12-09), all in `homelab/`:
  - `apps/tom/pkmn-files.yaml`: the store in namespace `pkmn`, beside its only user. It holds the ExternalSecret `pkmn-files`; the PVC `pkmn-files-data`, 20 Gi on `longhorn-encrypted`, which `nightly-backup` covers through Longhorn's `default` group with no label; the Deployment `pkmn-files`, `Recreate`, running Silo as uid 1000 with a read-only root, console off, global CORS fallback limited to `https://pkmn.enbraile.vip`, data under `/data/store` and probes on `/minio/health/ready` and `/live`; and the Service on 9000.
  - `apps/tom/pkmn-files-setup.sh`, a ConfigMap generated in `kustomization.yaml`: it makes the bucket `pkmn-site-enbraile` (named like production's, so `S3_BUCKET` does not change) and the policy `pkmn-site-enbraile`, which covers only the calls `files.ts` makes: list the bucket and its multipart uploads; get, put, delete and abort under it. It also adds and attaches the API's user and sets B2's CORS rule.
  - `apps/tom/pangolin.yaml`: the resource `pkmn-files` for `files.pkmn.enbraile.vip` on 9000, SSO off, with the two Spain-only rules after a first `deny` for path `/minio/*`, because the S3 port also serves Silo's admin API. The agent added that rule; the owner may drop it. Also the connector's egress to the pods on 9000.
  - `dloez`'s docs (`architecture.md`, `tom-casper-tunnel.md`).
  - The wildcard `*.enbraile.vip` answers the name, and it gets an HTTP-01 certificate of its own, since pkmn is not in the wildcard-certificate list.
  - The size is the agent's guess: no doc records the B2 bucket's size, so the move's first step reads it.
- **[`dloez` #94](https://github.com/dloez/dloez/pull/94)** (merged in the middle of the move, 2026-12-09): `pkmn-api` gets the store's keys from `Enbraile - Pkmn Files`, `S3_ENDPOINT=http://pkmn-files.pkmn.svc.cluster.local:9000`, `S3_PUBLIC_ENDPOINT=https://files.pkmn.enbraile.vip` and `S3_REGION=us-east-1`.
- **Size caps on `casper`: none blocks a part, and no change is needed.** Pangolin 1.27.2 and Traefik as configured set no body limit, and Badger never reads the body. CrowdSec works like this:
  - The bouncer plugin v1.8.1 reads exactly `crowdsecAppsecBodyLimit` (10485760) bytes into AppSec's request and passes the whole body on (`appsecQuery` in `bouncer.go`).
  - AppSec v1.8.2 drops a request only when the body it gets is larger than its `max_body_size`, 10 MiB by default (`readRequestBody`, `pkg/appsec/request.go`).
  - Locally, behind casper's Traefik v3.7.20, plugin settings and CrowdSec v1.8.2: four parallel 16 MiB parts, of random bytes and of a real save zip, each answered `200` in under a second, with no decision.
  - With the plugin's limit raised to 20 MiB, every part answered `403`, AppSec logging `request body exceeds limit 10485760 bytes, will drop request`. So raising one limit without the other would break uploads.
  - Not measured: the same on casper's one CPU against the plugin's 10 s timeout. Step 2 below checks it.
  - CrowdSec on `casper` belongs to the hardening session, so any change there is the owner's call.
- **Signing host:** one variable, `S3_PUBLIC_ENDPOINT`, signs only `partUrl` and `downloadUrl`, recorded in [The pkmn Site → Decisions](../../pkmn/site/explanation/site.md#decisions). Its measurement: a URL signed for the store's own name answered `403 SignatureDoesNotMatch` through a proxy on another name, and a URL signed for the proxy's name answered `200`.
- **Local proof (2026-12-09):** the store, the same setup script and the limited key, behind the CrowdSec Traefik above on another host. The site in a scratch worktree on `http://localhost:5181` (5173 was taken by another process) had `S3_ENDPOINT=http://localhost:9100` and `S3_PUBLIC_ENDPOINT=http://127.0.0.1:9101`, and the bucket's CORS rule allowed `http://localhost:5181`. What it showed:
  - Seeding uploaded the stand-in game through the public endpoint.
  - Red uploaded `MIRAMEEE-save.zip` (2.1 MB, one part) as Hall of Fame and a 42 MB copy padded to three parts (16, 16 and 10 MiB). Every `PUT` went to `127.0.0.1:9101` and answered `200` with its `ETag`, and both were ingested.
  - Red downloaded the series' game zip and the rolled save from the same host.
  - `mc cat` of each object matched its source byte for byte, and the snapshot row names the save's key.
  - A preflight from another origin got `403` with no CORS headers.
  - The limited key could not make a bucket or read admin info.
  - A deleted object left no version behind.

**Do:**
- [x] The store, its key and CORS rule, on a `longhorn-encrypted` volume: prepared in `dloez` #93.
- [x] The hostname `files.pkmn.enbraile.vip` to its S3 port, with no cap on `casper` in a part's way: #93, and the CrowdSec finding above.
- [x] The signing host: `S3_PUBLIC_ENDPOINT` in `pkmn/site/api/_lib/files.ts`, `.env.example` and the docs.
- [x] Owner: create the 1Password item `Enbraile - Pkmn Files` in `Homelab - Tom` with four fields of your own values (`openssl rand -hex 24` each for the secrets): `root-user`, `root-password` (the store's admin), `api-key-id` and `api-secret-key` (the API's user).
- [x] Owner: merge #93 (merged 2026-12-09; the checks below were not recorded one by one). Then check:
  - `kubectl -n pkmn get pods -l app=pkmn-files` shows `2/2`.
  - `kubectl -n pkmn logs deploy/pkmn-files -c setup` ends `store/pkmn-site-enbraile is set up`.
  - Pangolin's log shows the blueprint applied.
  - `curl -sI https://files.pkmn.enbraile.vip/minio/health/live` answers `403` (the path rule).
  - A preflight answers `200` for the allowed origin and `403` for any other:

    ```sh
    curl -s -o /dev/null -w '%{http_code}\n' -X OPTIONS -H 'Origin: https://pkmn.enbraile.vip' -H 'Access-Control-Request-Method: PUT' https://files.pkmn.enbraile.vip/pkmn-site-enbraile/x
    ```
- [x] The move, below, with #94 at its step 5. Done 2026-12-09 (The move as run, below).
- [x] After the switch, rewrite the docs that still say B2 serves pkmn's files (done 2026-12-09): [The pkmn Site → Data and Storage](../../pkmn/site/explanation/site.md#data-and-storage), Hosting's Files row ([What Runs Where](../../general/explanation/hosting.md#what-runs-where)), and [How to Run and Deploy the Site](../../pkmn/site/how-to/run-and-deploy-the-site.md), step 6 (B2's CORS rule becomes the store's, set by its `setup` container).
- [x] Afterwards, an upload and a download against production. Done 2026-12-09: the owner uploaded a save on production, and the game zip downloaded through the store (The move as run, below); not through `verify-site`.
- [ ] The morning after the move, `kubectl -n pkmn logs deploy/pkmn-api` shows the 04:00 UTC sweep of 2026-12-10 against the store, deleting only unreferenced keys (step 8).
- [ ] Owner: after the nightly backup of 05:00 UTC on 2026-12-10, restore `pkmn-files-data` once from its Longhorn backup, as the restore drill below says. Until it passes, B2's copy is the files' only copy off `tom`, so `dloez` PR #98 waits for it.

**The move** (owner and agent together; not before #93 runs and the `enbraile` commit with `S3_PUBLIC_ENDPOINT` is deployed). Run it from the owner's machine, signed in to 1Password (`op`), with `kubectl` on `tom`. Keep it away from the 04:00 UTC sweep and the 05:00 UTC backup, and do it when nobody is uploading: an upload that starts on B2 cannot finish on the store. B2's key is the one production uses now, `sully`'s `dloez-tom-pkmn-site` (read and list only matter here), from the `b2-key-id`, `b2-application-key` and `b2-region` fields of `Enbraile - Pkmn API`. The store's key is the API's user from `Enbraile - Pkmn Files`.

1. **Reach the store and set up rclone** (rclone 1.76.0, pinned by digest, in Docker on the host network). The copy goes straight from B2 to the store's port-forward on the home LAN, never through `casper`. `--transfers 2` and `--bwlimit 20M` spare `worker1`'s drive, which stalls under sustained writes:

   ```sh
   kubectl -n pkmn port-forward svc/pkmn-files 19000:9000 &
   V='op://Homelab - Tom'
   region=$(op read "$V/Enbraile - Pkmn API/b2-region")
   cat >/tmp/rclone.env <<ENV
   RCLONE_CONFIG_B2_TYPE=s3
   RCLONE_CONFIG_B2_PROVIDER=Other
   RCLONE_CONFIG_B2_ENDPOINT=https://s3.$region.backblazeb2.com
   RCLONE_CONFIG_B2_REGION=$region
   RCLONE_CONFIG_B2_ACCESS_KEY_ID=$(op read "$V/Enbraile - Pkmn API/b2-key-id")
   RCLONE_CONFIG_B2_SECRET_ACCESS_KEY=$(op read "$V/Enbraile - Pkmn API/b2-application-key")
   RCLONE_CONFIG_TOM_TYPE=s3
   RCLONE_CONFIG_TOM_PROVIDER=Minio
   RCLONE_CONFIG_TOM_ENDPOINT=http://127.0.0.1:19000
   RCLONE_CONFIG_TOM_REGION=us-east-1
   RCLONE_CONFIG_TOM_ACCESS_KEY_ID=$(op read "$V/Enbraile - Pkmn Files/api-key-id")
   RCLONE_CONFIG_TOM_SECRET_ACCESS_KEY=$(op read "$V/Enbraile - Pkmn Files/api-secret-key")
   RCLONE_S3_NO_CHECK_BUCKET=true
   ENV
   chmod 600 /tmp/rclone.env
   rc() { docker run --rm --network host --env-file /tmp/rclone.env docker.io/rclone/rclone:1.76.0@sha256:7cbeec24a44f206067597c0368be4de90ae19a64d5113c7d1938bd737a81e466 "$@"; }
   ```

2. **Size it, and check the parts on the real path.** `rc size b2:pkmn-site-enbraile` lists current versions only, so hidden (deleted) files are neither counted nor copied. If it is over about 15 GiB, raise the PVC's request in `pkmn-files.yaml` first. Then check that four parallel 16 MiB parts pass `casper`'s CrowdSec on its one CPU, by sending a multipart upload through the public name as the browsers will. It must log four `wrote chunk` lines and `Copied (new)`, with no `403`, and `cscli decisions list` on `casper` must stay empty:

   ```sh
   head -c 64M /dev/urandom >/tmp/parts.bin
   docker run --rm --network host --env-file /tmp/rclone.env \
     -e RCLONE_CONFIG_PUB_TYPE=s3 -e RCLONE_CONFIG_PUB_PROVIDER=Minio -e RCLONE_CONFIG_PUB_REGION=us-east-1 \
     -e RCLONE_CONFIG_PUB_ENDPOINT=https://files.pkmn.enbraile.vip \
     -e RCLONE_CONFIG_PUB_ACCESS_KEY_ID="$(op read "$V/Enbraile - Pkmn Files/api-key-id")" \
     -e RCLONE_CONFIG_PUB_SECRET_ACCESS_KEY="$(op read "$V/Enbraile - Pkmn Files/api-secret-key")" \
     -v /tmp/parts.bin:/parts.bin:ro \
     docker.io/rclone/rclone:1.76.0@sha256:7cbeec24a44f206067597c0368be4de90ae19a64d5113c7d1938bd737a81e466 \
     copyto /parts.bin pub:pkmn-site-enbraile/scratch/parts.bin --s3-upload-cutoff 16M --s3-chunk-size 16M --s3-upload-concurrency 4 -vv
   rc delete tom:pkmn-site-enbraile/scratch
   rm /tmp/parts.bin
   ```
3. **First copy**, with the API still on B2: `rc sync b2:pkmn-site-enbraile tom:pkmn-site-enbraile --transfers 2 --bwlimit 20M --progress`. The bucket on the store is new, so `sync` deletes nothing there.
4. **Compare:** `rc size b2:pkmn-site-enbraile` and `rc size tom:pkmn-site-enbraile` give the same object count and total size, and `rc check b2:pkmn-site-enbraile tom:pkmn-site-enbraile --one-way --size-only` reports no differences. B2's large files carry SHA-1 and the store's MD5, so sizes are what can be compared.
5. **Switch:** merge #94. Check that `kubectl -n pkmn get externalsecret pkmn-api-enbraile` synced after the merge, then run `kubectl -n pkmn rollout restart deploy/pkmn-api` and `kubectl -n pkmn rollout status deploy/pkmn-api`. A few seconds of `503`.
6. **Second copy, never sync:** `rc copy b2:pkmn-site-enbraile tom:pkmn-site-enbraile --transfers 2 --progress` picks up anything uploaded to B2 since step 3. From here the store is the source of truth, and a `sync` would delete what players upload to it. A file deleted on B2 between steps 3 and 5 stays on the store, and the next sweep removes it once it is a day old and no row names it.
7. **Compare again** as in step 4. The store may now hold more than B2, never less. Then `kill %1`, `rm /tmp/rclone.env`.
8. **Check production:** a new upload's part `PUT` goes to `files.pkmn.enbraile.vip` and answers `200`, and a series' game download works (`verify-site` against production). The next morning, `kubectl -n pkmn logs deploy/pkmn-api` shows the 04:00 sweep against the store, deleting only unreferenced keys.

**The recipe as run** (2026-12-09, locally): steps 1 to 7 ran as written against the harness, with local endpoints and keys in the env file, a second bucket on the store standing in for B2 and the API's limited key on the target. Results: `size`, `sync`, `check` (`0 differences found`, 8 matching files, 174 MiB), `copy` and `delete`, and step 2's `copyto` through the CrowdSec proxy (four 16 MiB chunks, no decision). The limited key also listed open multipart uploads and ran `npm run sweep` (`{"deleted":[],"kept":8}`). Not run: `op`, the port-forward and B2 itself.

**Rollback** (ended 2026-12-09, when B2 was retired; kept as the record) until B2 is retired: revert #94 and restart `pkmn-api`. B2 holds every file up to the second copy; anything uploaded to the store after it is copied back with `rc copy tom:pkmn-site-enbraile b2:pkmn-site-enbraile`. It needs B2's key `dloez-tom-pkmn-site`, so it ends when `dloez` PR #98 is applied (merging it applies it); after that a bad store is fixed by restoring `pkmn-files-data` from its Longhorn backup.

**The move as run** (2026-12-09, the owner and the agent): #93 and #94 merged, and the `enbraile` commits b0b2180 and aa68d73 (`S3_PUBLIC_ENDPOINT`) pushed and live.

- Step 2: B2's `pkmn-site-enbraile` held 35 objects, 626.407 MiB. The multipart upload of four 16 MiB parts through `casper` passed (12:21).
- Steps 3 and 4: `rc sync`, then `rc check … --one-way --size-only` found 0 differences (12:23).
- Steps 5 to 7: #94 merged and `pkmn-api` restarted; the second `rc copy`, then the same check, again 0 differences.
- Step 8: `/api/series/1/download` signed a URL on `files.pkmn.enbraile.vip` with the store's key `pkmn-api`, and the 633 MB game zip downloaded with `200` in 18 s through `casper`. The owner uploaded a save on production, and it worked. The sweep's first run against the store is the morning of 2026-12-10.

**The restore drill** (written 2026-12-09, not yet run). It follows `dloez`'s [Test a restore of tom's backups](https://github.com/dloez/dloez/blob/main/docs/homelab/how-to/test-tom-restore.md) for an encrypted volume. The restore goes to a new volume in a throwaway namespace, read by a throwaway Silo, and is compared with the live store. Production's volume, pod and Service are only read. The owner runs it from their machine, signed in to `op`, with `kubectl` on `tom`, after 05:00 UTC on 2026-12-10.

1. **Find the backup.** Take the newest `Completed` backup of `pkmn-files-data`'s volume:

   ```sh
   V=$(kubectl -n pkmn get pvc pkmn-files-data -o jsonpath='{.spec.volumeName}')
   kubectl -n longhorn-system get backups.longhorn.io -l backup-volume=$V --sort-by=.status.backupCreatedAt
   # set B to the newest Completed one
   URL=$(kubectl -n longhorn-system get backups.longhorn.io $B -o jsonpath='{.status.url}')
   ```

2. **Make the restoring class.** Use the `longhorn-encrypted` variant of step 2 of `dloez`'s how-to, with `fromBackup: '$URL'`. A restore without the `longhorn-crypto` parameters does not mount.
3. **Restore it into `restore-test` and start a Silo on it.** Use the same image as production, with the store's admin from `Enbraile - Pkmn Files`:

   ```sh
   I='op://Homelab - Tom/Enbraile - Pkmn Files'
   kubectl create ns restore-test
   kubectl -n restore-test create secret generic silo \
     --from-literal=MINIO_ROOT_USER="$(op read "$I/root-user")" \
     --from-literal=MINIO_ROOT_PASSWORD="$(op read "$I/root-password")"
   kubectl apply -f - <<EOF
   apiVersion: v1
   kind: PersistentVolumeClaim
   metadata: {name: restored, namespace: restore-test}
   spec:
     accessModes: [ReadWriteOnce]
     storageClassName: restore-test
     resources: {requests: {storage: 20Gi}}
   ---
   apiVersion: v1
   kind: Pod
   metadata: {name: silo, namespace: restore-test}
   spec:
     securityContext: {runAsNonRoot: true, runAsUser: 1000, runAsGroup: 1000, fsGroup: 1000, seccompProfile: {type: RuntimeDefault}}
     containers:
       - name: silo
         image: docker.io/pgsty/silo:RELEASE.2026-12-07T07-00-00Z@sha256:03a0c8c46c8d171499b7a7765aaea4e868b1efa6c2706b792f863ceffcf3a293
         args: [server, /data/store]
         env: [{name: MINIO_BROWSER, value: 'off'}]
         envFrom: [{secretRef: {name: silo}}]
         readinessProbe: {httpGet: {path: /minio/health/ready, port: 9000}, periodSeconds: 10}
         securityContext: {allowPrivilegeEscalation: false, capabilities: {drop: [ALL]}}
         volumeMounts: [{name: d, mountPath: /data}]
     volumes: [{name: d, persistentVolumeClaim: {claimName: restored}}]
   EOF
   kubectl -n restore-test wait pod/silo --for=condition=Ready --timeout=10m
   kubectl -n restore-test logs silo
   ```

   The image is the one `homelab/apps/tom/pkmn-files.yaml` pins; if it has changed since, use the manifest's. If the pod never gets ready, the log says why. That is a failed drill, not something to fix on production's volume.
4. **Compare it with the live store,** through two port-forwards and the move's `rc` function from its step 1, over a new `/tmp/rclone.env` with the live store's `TOM` remote and the restored `RESTORED` one:

   ```sh
   kubectl -n pkmn port-forward svc/pkmn-files 19000:9000 &
   kubectl -n restore-test port-forward pod/silo 19001:9000 &
   cat >/tmp/rclone.env <<ENV
   RCLONE_CONFIG_TOM_TYPE=s3
   RCLONE_CONFIG_TOM_PROVIDER=Minio
   RCLONE_CONFIG_TOM_ENDPOINT=http://127.0.0.1:19000
   RCLONE_CONFIG_TOM_REGION=us-east-1
   RCLONE_CONFIG_TOM_ACCESS_KEY_ID=$(op read "$I/api-key-id")
   RCLONE_CONFIG_TOM_SECRET_ACCESS_KEY=$(op read "$I/api-secret-key")
   RCLONE_CONFIG_RESTORED_TYPE=s3
   RCLONE_CONFIG_RESTORED_PROVIDER=Minio
   RCLONE_CONFIG_RESTORED_ENDPOINT=http://127.0.0.1:19001
   RCLONE_CONFIG_RESTORED_REGION=us-east-1
   RCLONE_CONFIG_RESTORED_ACCESS_KEY_ID=$(op read "$I/root-user")
   RCLONE_CONFIG_RESTORED_SECRET_ACCESS_KEY=$(op read "$I/root-password")
   RCLONE_S3_NO_CHECK_BUCKET=true
   ENV
   chmod 600 /tmp/rclone.env
   rc size restored:pkmn-site-enbraile
   rc size tom:pkmn-site-enbraile
   rc check restored:pkmn-site-enbraile tom:pkmn-site-enbraile --one-way --download
   ```

   `--download` reads every object from both stores, about 630 MiB each over the LAN, so the bytes are compared, not just the sizes. The restored store may hold fewer objects than the live one (uploads since 05:00), never more, except a file deleted on the live store since 05:00, which `check` names.
5. **Delete everything.** Never delete a `Backup` or `BackupVolume` here:

   ```sh
   kill %1 %2; rm /tmp/rclone.env
   kubectl delete ns restore-test
   kubectl delete storageclass restore-test
   ```

Passes when: the restored Silo starts, `check` reports `0 differences found` (or names only files deleted live since the backup), and the steps of `dloez`'s Verification hold (no `restore-test` namespace, class or PV left, and `pkmn-files` kept running throughout). Record the result here and as a row of that how-to's Record table, in a `dloez` pull request.

**Acceptance:**
- Claude-run:
  - On the local stack with a scratch bucket on the store whose CORS rule allows the dev origin (production's bucket never allows it), upload a save zip as Red and download a game zip, then read both back in the bucket. Done 2026-12-09, above.
  - `rclone size` of B2 and of the store match after the move. Done 2026-12-09.
  - Against production: an upload and a download. Done 2026-12-09 by the owner's upload and a download of the game zip.
- Human-run: the owner creates the 1Password item, merges #93 and #94 (done 2026-12-09), and restores the store's volume once from its Longhorn backup (the restore drill above).
- Reuse: `pkmn/site/api/_lib/files.ts`; the CORS rule above.
- Neighbors: the local MinIO in `pkmn/site/compose.yaml`, which plays the same role. It stays: the image `pgsty/minio` stopped at `RELEASE.2026-08-04T00-00-00Z` with the rename, and moving the local stack to `pgsty/silo` is a separate change.
- Forbidden: a public-read bucket; routing uploads through the API; deleting the B2 buckets in this entry.

**Touches:** `pkmn/site/api/_lib/files.ts`, `pkmn/site/scripts/target.ts`, `pkmn/site/.env.example`, `docs/pkmn/site/explanation/site.md`, `docs/pkmn/site/how-to/run-and-deploy-the-site.md`, `docs/general/explanation/hosting.md`

## Retire Neon

Neon's projects are deleted: pkmn's and home's store `pkmn-site`, on 2026-12-08 (owner, with no quiet period). On 2026-12-09 the code only the conversion used left the repository, and the owning docs were brought up to date. What is left is the owner's check of the bill.

**Do:**
- [x] Remove what only the conversion used. Done 2026-12-09: `home/site/scripts/from-postgres.ts`, `pkmn/site/scripts/from-postgres.ts` and `pkmn/site/scripts/drop-neon-options.ts`, both sites' `from-postgres` npm scripts and `SOURCE_DATABASE_URL` lines, and `pg` and `@types/pg` from both sites, lockfiles updated by npm. Nothing else imported them.
- [x] Fold in the outcome. Done 2026-12-09: the league clock decision says that Neon's transfer limit and the Vercel Functions' limits no longer apply ([The pkmn Site → Decisions](../../pkmn/site/explanation/site.md#decisions)), the conversion steps and "Read Neon from the shell" left the how-tos, and every statement `grep -rn -i 'neon\|postgres\|vercel function' docs` finds is history or true.
- [ ] The owner checks Neon's billing page.

**Acceptance:**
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

The last clean-up: what the files' move, Neon's retirement and the DJ panel's move leave, after Clean up after pkmn's cutover (done 2026-12-08) took everything of home's and pkmn's (owner, 2026-12-07). It also closes what is left of the Vercel account ([Discovery → Where Things Run](discovery.md#where-things-run): no Vercel at the end). Every Vercel project, its workflow and its `vercel.json` were deleted on 2026-12-08, and the owner deleted the repository secret `VERCEL_TOKEN` the same day; what is left of Vercel is listed below. Each item is listed with where it lives before anything is deleted, so the owner sees the list first. Retire Neon's code and docs are done since 2026-12-09, and its billing check a month later holds nothing here up.

**Done on 2026-12-09:**
- The list, read-only, before any removal: the agent's inventory of 2026-12-09, which the items below and the checklist hold.
- Vercel (owner): the Neon integration uninstalled, the team domains `enbraile.vip` and `enbraile.vipo` removed (`enbraile.vip` is registered at Cloudflare, so Vercel held only a team domain entry; `.vipo` is not a real TLD), and the token `GITHUB` (the one `VERCEL_TOKEN` held, not `enbraile-github-actions` as planned) and the CLI tokens deleted. The account stays, empty ([Hosting → Decisions](../../general/explanation/hosting.md#decisions)).
- Tailscale (owner): the devices `dj` and `showdown`, the `tag:dj` and `tag:showdown` tagOwners and funnel nodeAttrs, and their auth keys removed.
- `dloez` (owner): external-dns removed from `tom` (#95) and the Cert Manager token narrowed to `dloez.dev`; the public `*.dloez.dev` record deleted, LAN names now from Blocky (#96).
- B2: `pkmn-site-preview-enbraile` and the keys `pkmn-site`, `pkmn-preview-site` and `showdown-assets-mirror` were already deleted on 2026-12-08 (the first clean-up), as was `discord-voice-transcriptions-enbraile` with its key (the zombies removal).
- DNS: every `*.enbraile.vip` name in either repository's history resolves to `casper` through `dns.tf`'s records, and none has a record of its own besides `server.showdown`; no external-dns TXT record is left. Nothing to remove found.
- GitHub `dloez/enbraile`: no secret (`VERCEL_TOKEN` gone), one variable, `SHOWDOWN_SERVER_HOST`, kept for the Showdown client's image; only the image workflows remain.
- The repository: no `.vercel/` folder or `.env.production.local` file is left, and the `.vercel` lines left `home/site/.gitignore` and `pkmn/site/.gitignore`.
- `dloez` PR #98 took the B2 key `dloez-tom-pkmn-site` and its data source on `pkmn-site-enbraile` out of `sully`; merged and applied on 2026-12-09 (`1 destroyed`).
- The merged branches of `dloez` were deleted.

**Kept, and why:** [Hosting → Decisions](../../general/explanation/hosting.md#decisions) (what the migration keeps outside `tom`). B2 keeps `dloez-tom-backups`, the state bucket and the public `showdown-assets-enbraile`, with their keys (`dloez-tom-longhorn`, the casper and sully state keys, `Backblaze - Sully IaC`).

**Do:**
- [ ] The owner, by console, in this order where it says so:
  - **Backblaze:**
    - [x] `dloez` PR #98 merged on 2026-12-09, before the restore drill, at the owner's choice (owner, 2026-12-09); its apply destroyed the key `dloez-tom-pkmn-site`. A manual Longhorn backup of `pkmn-files-data`, `files-before-b2-delete`, was taken first (`Completed`, 12:55:20 UTC, 1.4 GB), so the files kept a copy off `tom`.
    - [x] The bucket `pkmn-site-enbraile` emptied, hidden versions included, and deleted by the owner on 2026-12-09, after #98. pkmn kept serving its files from the store (a signed download answered `206` right after).
    - [ ] Confirm that `pkmn-site-preview-enbraile`, `discord-voice-transcriptions-enbraile` and the keys `pkmn-site`, `pkmn-preview-site` and `showdown-assets-mirror` are absent.
    - [ ] Compare the key list with the set above. Any other key is a candidate, for example the one the B2 CLI login on the owner's machine holds (see local leftovers below): revoke it if nothing else uses it.
  - **1Password:**
    - [ ] First list the fields left. This prints labels, never values:

      ```sh
      for i in 'Enbraile - Discord Bot' 'Enbraile - Showdown' 'Enbraile - Pkmn API'; do echo "$i: $(op item get "$i" --vault 'Homelab - Tom' --format json | jq -r '[.fields[]|select(.label!="notesPlain")|.label]|sort|join(" ")')"; done
      ```
    - [ ] `Enbraile - Pkmn API`: delete `b2-key-id`, `b2-application-key` and `b2-region`, after the bucket.
    - [ ] `Enbraile - Discord Bot`: delete `ts-authkey`, `anthropic-api-key`, the `b2-*` fields, and any `tunnel-token` left from the Cloudflare Tunnel of 2026-11-07.
    - [ ] `Enbraile - Showdown`: delete `ts-authkey`. Its key is gone with Tailscale's.
    - [ ] The private vault: delete `Enbraile - Cutover Data`, if it was made.
    - [ ] Every vault: delete any Neon, Vercel or zombies item (zombies' were recorded deleted on 2026-12-08). `Cloudflare - External DNS Token` is not in 1Password (owner, 2026-12-09): planned on 2026-11-30 and dropped the same day when external-dns reused cert-manager's token.
  - **Cloudflare:**
    - [ ] Check My Profile → API Tokens for any token besides the Casper DNS and cert-manager ones (a token made for `Cloudflare - External DNS Token` on 2026-11-30 may exist without its item), and revoke it.
    - [ ] Delete the `dj` Tunnel in Zero Trust, unused since 2026-11-07, if it still exists.
    - [ ] Check that `Cloudflare - Casper DNS Token` is Zone:Read and DNS:Edit on `enbraile.vip` and `dloez.dev`, and nothing more.
    - [ ] In the `enbraile.vip` zone, look for any record without the comment `OpenTofu: dloez homelab/infrastructure/terraform/casper`. Each one is a candidate.
  - **GitHub:**
    - [ ] Settings → Applications → Installed GitHub Apps: remove "Vercel" if it is there (not readable with the agent's token).
    - [ ] Optional, on the owner's yes: the agent deletes the run history of the deleted deploy workflows with `gh run delete`.
  - **Local leftovers** on the owner's machine (deleted 2026-12-09):
    - [x] `~/.local/share/com.vercel.cli/auth.json`: run `npx vercel logout`.
    - [x] `~/.config/neon/` (neonctl's credentials).
    - [x] `~/.config/b2/account_info` (the B2 CLI login).
    - [x] `home/site/.env.local`, which holds only a `VERCEL_OIDC_TOKEN`: delete the file.
    - [x] The `VERCEL_OIDC_TOKEN` lines in `pkmn/site/.env.local` and `dj/panel/.env.local`, and `pkmn/site/.env.local`'s `DATABASE_URL`, which nothing reads since the SQLite port.
    - [ ] `~/.config/vercel-plugin` (the Claude Code Vercel plugin), the owner's call.
- [ ] Any item or field created since the first clean-up follows the naming rules of that entry; rename what does not. `Enbraile - Pkmn Files`' fields (`root-user`, `root-password`, `api-key-id`, `api-secret-key`) hold no Backblaze value, so `b2-` does not apply.
- [ ] Once the boxes above are ticked, the acceptance greps below, then close the entry.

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
**After:** Serve pkmn's files from a bucket store on tom; Move the DJ panel to tom
