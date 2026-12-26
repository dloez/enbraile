# How to Run the Site's API on tom

Run the site's API and frontend from their containers and work with production on `tom`: the namespace `pkmn`, where the API (`pkmn-api`) and the frontend (`pkmn-web`) serve `pkmn.enbraile.vip` behind the front door `casper`, since the cutover of 2026-12-08 ([How to Cut Home and pkmn Over to tom](../../../general/how-to/cut-home-and-pkmn-over-to-tom.md)). Why it is built this way is in [The pkmn Site → Hosting and Deploys](../explanation/site.md#hosting-and-deploys) and [Hosting](../../../general/explanation/hosting.md); home's side is [How to Run the Root Site's API on tom](../../../home/site/how-to/run-the-api-on-tom.md). Day-to-day deploys are a push to `main` ([How to Run and Deploy the Site](run-and-deploy-the-site.md), step 7).

## Prerequisites

- Node 24 and Docker.
- `pkmn/site/` and `home/site/` installed (`npm ci --ignore-scripts` in each).
- For the cluster steps: `kubectl` pointed at `tom`, and the `dloez` repository, which holds production's manifest `homelab/apps/tom/pkmn.yaml`, the image automation `enbraile-production` (`homelab/clusters/tom/enbraile-image-automation.yaml`) and the front door's blueprint entry `pkmn` (`homelab/apps/tom/pangolin.yaml`).

## Steps

### 1. Run the container locally

From the repository root:

```sh
(cd pkmn/site && npm run build:api && VITE_ROOT_URL=http://localhost:58780 npm run build:web)
docker build -t pkmn-api -f pkmn/site/Dockerfile .
docker build -t home-api -f home/site/Dockerfile .
docker build -t pkmn-web -f pkmn/site/web.Dockerfile .
```

`npm run build:api` bundles `api/_lib/server.ts` and `map-art-worker.ts` with esbuild into `dist-api/`, and `pkmn/site/Dockerfile` ships it with the driver's prebuilt binaries and `drizzle/` on `node:24-slim`, as `node`, listening on 8080, with the file at `/data/pkmn.db`. `server.ts` opens and migrates the file, logs `file sweep scheduled for <time>` and `pkmn api listening on 8080`, runs `sweepFiles()` every day at 04:00 UTC, answers `GET /api/health` with `{"ok":true}` without credentials, and on `SIGTERM` stops listening, ends the open feed streams and closes the file. `npm start` runs the same entry point from source, on `PORT`.

`pkmn/site/web.Dockerfile` is the frontend: the Vite build (`npm run build:web`, into `dist/`), made with `docs/pkmn/series/` beside it for the [bundled rulebooks](../explanation/series.md), served by `nginx-unprivileged` on 8080 with `pkmn/site/nginx.conf`, which answers every path but `/assets/` with `index.html`, serves the text files the build gzipped beside themselves (`gzip_static`, the `.gz` copies `build:web` makes) and gzips any other text on the fly, and passes `/api/` and `/.well-known/` on to `http://pkmn-api:8080` untouched, the API compressing its own answers, so the container needs a host or Service of that name beside it, resolvable when nginx starts. The page calls only its own origin and nginx passes the calls on, so the browser makes no cross-origin call and the API answers no CORS. One variable shapes the build, optional: `VITE_ROOT_URL`, the root site's origin, where a signed-out reader is sent with `?return=`. Production's image is built with `https://enbraile.vip`; without it the site's own sign-in page stands.

Run them on one Docker network, the frontend's published port the one origin of the page, `/api/` and `/.well-known/`:

- home with `--read-only`, a volume at `/data`, `--network-alias home-api`, its port published (here `58780`, the root site's address that `VITE_ROOT_URL` names) and its `.env.example`'s variables, `BETTER_AUTH_URL` that address, `TRUSTED_ORIGINS` the frontend's origin, or home refuses its sign-ins, and `AUTH_COOKIE_DOMAIN` unset, so its cookie belongs to `localhost` and reaches every port;
- the API with `--read-only`, a volume at `/data`, `--network-alias pkmn-api` and the variables of `.env.example`: `SITE_URL` the frontend's origin, `HOME_API_URL` and `HOME_INTERNAL_URL` home's in-network address, and `S3_ENDPOINT` an address both the container and the browser reach, such as the Docker bridge's gateway and MinIO's published port, since the browser uploads to the URLs the API signs;
- the frontend with `--read-only --tmpfs /tmp`, started once the API is.

Signed out, a page on the frontend lands on home's page with `?return=`; home's page sends a signed-in reader back only to an `https` address under `enbraile.vip`, so locally it shows its links instead. Every image runs as a user that is not root: `node` for the APIs, nginx's own for the frontend.

### 2. Get the images

A push to `main` touching `pkmn/site/` or a series' rulebook (`docs/pkmn/series/*/reference/rules*.md`) runs `.github/workflows/pkmn-api.yml` on GitHub's arm64 runner: the gate and both builds, then two images with the same tag `main-<UTC timestamp>-<short sha>`, both for `linux/arm64`:

| Image | Built from | Build variables | Serves |
|-------|-----------|-----------|--------|
| `ghcr.io/dloez/enbraile-pkmn-api` | `Dockerfile` | none | the API |
| `ghcr.io/dloez/enbraile-pkmn-web` | `web.Dockerfile` | `VITE_ROOT_URL=https://enbraile.vip` | the frontend, on the API's origin |

Both packages are public, so the cluster pulls them without credentials. Flux's image automation `enbraile-production` in `dloez` picks the newest tag of each within minutes, writes it into `pkmn.yaml` on `dloez`'s `main` (a commit `deploy enbraile <images>` by `fluxcdbot`) and rolls it out, the API's Deployment with `Recreate`.

The API's image carries the same driver as home's (`better-sqlite3` 13.2.0, its `prebuilds/linux-arm64.node`) on the same base, which [home's probe](../../../home/site/how-to/run-the-api-on-tom.md#2-build-the-image) loads on `tom`; the same probe with the pkmn image checks it again.

### 3. Production's configuration

The variables are in `homelab/apps/tom/pkmn.yaml` in `dloez`: `SITE_URL` `https://pkmn.enbraile.vip`, `HOME_API_URL` and `HOME_INTERNAL_URL` home's in-cluster addresses (`http://home-api.home.svc.cluster.local:8080` and `:8081`), `S3_ENDPOINT` the file store's Service (`http://pkmn-files.pkmn.svc.cluster.local:9000`), `S3_PUBLIC_ENDPOINT` `https://files.pkmn.enbraile.vip`, `S3_REGION` `us-east-1`, `S3_BUCKET` `pkmn-site-enbraile`, `SHOWDOWN_CLIENT_URL` and `SHOWDOWN_SERVER_URL`. The secrets come from the 1Password item `Enbraile - Pkmn API` in the `Homelab - Tom` vault through an ExternalSecret refreshed once a day, `SHOWDOWN_SECRET` from `Enbraile - Showdown` and `HOME_INTERNAL_SECRET` from `Enbraile - Home API`'s `internal-secret`, never copied; the file store's keys come from `Enbraile - Pkmn Files`'s `api-key-id` and `api-secret-key`, the store's own user ([How to Run and Deploy the Site](run-and-deploy-the-site.md), step 6). How the items were made is in [How to Cut Home and pkmn Over to tom → Before the Window: Owner](../../../general/how-to/cut-home-and-pkmn-over-to-tom.md#before-the-window-owner). After changing an item, sync it at once with `kubectl -n pkmn annotate externalsecret pkmn-api-enbraile force-sync=$(date +%s) --overwrite` and restart the API (`kubectl -n pkmn rollout restart deploy/pkmn-api`).

### 4. Replace the database file

Only to replace production's data with a file made elsewhere, as the cutover did with its converted files; any other change to the file goes through the API. Home's file first, then pkmn's, as [home's step 4](../../../home/site/how-to/run-the-api-on-tom.md#4-replace-the-database-file) does: scale to 0, wait for the pod to go, start a one-off pod of the Deployment's image mounting the volume, remove the old file with its `-wal` and `-shm`, `kubectl cp` the new one, delete the pod, scale to 1. For pkmn the namespace is `pkmn`, the Deployment `pkmn-api`, the claim `pkmn-api-data`, the file `pkmn.db`. Back the volume up first ([How to Cut Home and pkmn Over to tom → Back Up a Volume Now](../../../general/how-to/cut-home-and-pkmn-over-to-tom.md#back-up-a-volume-now)): the file it replaces is gone otherwise.

While a Deployment is at 0, and for a few seconds after it is back, the front door answers `503` until its health check sees the new pod; a deploy with one pod looks the same.

## Verification

```sh
curl -sS -w ' %{http_code}\n' https://pkmn.enbraile.vip/api/health
kubectl -n pkmn logs deploy/pkmn-api
```

The first answers `{"ok":true} 200`. The log shows `file sweep scheduled for <the next 04:00 UTC>` and `pkmn api listening on 8080`. Then, signed in as an admin, Sweep now on the admin overview reads "Deleted <n> files, kept <m>" or "Nothing to delete" ([How to Run and Deploy the Site → Sweep the bucket now](run-and-deploy-the-site.md#sweep-the-bucket-now)): the sweep reaches both the database and the file store.

Then, in a browser on `https://pkmn.enbraile.vip`, signed in, the series page, a player's PC, the match page and a team load, every `/api/` call going to the page's own origin. `curl -sS -D - -o /dev/null -X OPTIONS -H 'Origin: https://example.com' -H 'Access-Control-Request-Method: GET' https://pkmn.enbraile.vip/api/series` shows no `access-control-allow-origin` header: the API answers no CORS.
