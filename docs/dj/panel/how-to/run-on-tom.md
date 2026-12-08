# How to Run the Panel on tom

Run the panel's API and frontend from their containers, and work with them on `tom`: the namespace `dj`, where the API (`dj-panel-api`) and the frontend (`dj-panel-web`) sit beside the bot and serve `dj.enbraile.vip` behind the front door `casper`. Why it is built this way: [The DJ Panel → How It Runs](../explanation/panel.md#how-it-runs) and [Hosting](../../../general/explanation/hosting.md). The panel has no database, so there is nothing to convert or load.

## Prerequisites

- Node 24 and Docker.
- `dj/panel/` installed (`npm ci --ignore-scripts`).
- For the cluster steps: `kubectl` pointed at `tom`, and the `dloez` repository. It holds the manifest `homelab/apps/tom/dj.yaml`, the image automation `enbraile-production` (`homelab/clusters/tom/enbraile-image-automation.yaml`) and the front door's blueprint entry `dj` (`homelab/apps/tom/pangolin.yaml`).

## Steps

### 1. Run the containers locally

From the repository root:

```sh
docker build -t dj-panel-api -f dj/panel/Dockerfile .
docker build -t dj-panel-web -f dj/panel/web.Dockerfile .
```

The two images:

- **`dj/panel/Dockerfile`** bundles `api/_lib/server.ts` with esbuild (`npm run build:api`, into `dist-api/`) into one file with Hono in it. It ships that file alone on `node:24-slim`, runs as `node` and listens on 8080. The server logs `dj panel api listening on 8080`, answers `GET /api/health` with `{"ok":true}` without credentials, and stops listening on `SIGTERM`. `npm run dev:api` runs the same entry point from source, on `PORT` or 8788, which `npm run dev` proxies `/api` to.
- **`dj/panel/web.Dockerfile`** is the frontend: the Vite build served by `nginx-unprivileged` on 8080 with `dj/panel/nginx.conf`. nginx answers every path but `/assets/` with `index.html` and serves the gzipped copies made in the image (`gzip_static`). It passes `/api/` to `http://dj-panel-api:8080` and gzips the JSON that comes back. So the container needs a host or Service of that name beside it, resolvable when nginx starts. The image takes no build argument: a signed-out reader is always sent to `https://enbraile.vip/?return=`.

Run them on one Docker network:

- The API with `--read-only`, `--network-alias dj-panel-api`, and the variables of `.env.example`:
  - `ROOT_URL`: an address whose `/api/me` answers for the cookie, either home's container from [How to Run the Root Site's API on tom](../../../home/site/how-to/run-the-api-on-tom.md) or a stub.
  - `BOT_URL`: the bot's API, either the bot run locally ([How to Run and Deploy the Bot](../../../home/bot/how-to/run-and-deploy-the-bot.md)) or a stub answering `/dj/<path>`.
  - `INTERNAL_SECRET`: the bot's.
  - `DEV_USER_ID` instead of a session if wanted.
- The frontend with `--read-only --tmpfs /tmp` and its port published, once the API is up.

On the frontend's port, `/api/health` answers `{"ok":true}`. `/api/me` answers `{"error":"signedOut"}` with `401` without a session, and with a session it gives the reader's access, the player's state and a live ticket. The ticket's `url` is the bot's `PUBLIC_URL`. Signed out, the page sends the reader to `https://enbraile.vip`, which sends them back only to an `https` address under `enbraile.vip`.

### 2. Get the images

A push to `main` touching `dj/panel/` runs `.github/workflows/dj-panel.yml` on GitHub's arm64 runner. It runs the gate, then builds two images with the same tag `main-<UTC timestamp>-<short sha>`, both for `linux/arm64`:

| Image | Built from | Serves |
|-------|-----------|--------|
| `ghcr.io/dloez/enbraile-dj-panel-api` | `Dockerfile` | the API |
| `ghcr.io/dloez/enbraile-dj-panel-web` | `web.Dockerfile` | the frontend, on the API's origin |

Both packages must be public so the cluster pulls them without credentials. The owner makes a new package public once, after its first build. Flux's image automation `enbraile-production` in `dloez` picks the newest tag of each within minutes, writes it into `dj.yaml` on `dloez`'s `main` (a commit `deploy enbraile <images>` by `fluxcdbot`), and rolls it out.

### 3. Production's configuration

The variables are in `homelab/apps/tom/dj.yaml` in `dloez`:

- `ROOT_URL` is `http://home-api.home.svc.cluster.local:8080`.
- `BOT_URL` is `http://dj.dj.svc.cluster.local:8080`.
- `INTERNAL_SECRET` comes from the bot's Secret `discord-bot-enbraile`, which the ExternalSecret of the same name reads from the 1Password item `Enbraile - Discord Bot`'s `internal-secret` in the `Homelab - Tom` vault.

After changing that field, sync the Secret with `kubectl -n dj annotate externalsecret discord-bot-enbraile force-sync=$(date +%s) --overwrite`. Then restart the bot and the panel's API: `kubectl -n dj rollout restart deploy/dj deploy/dj-panel-api`. Home must trust the panel's origin: `https://dj.enbraile.vip` is in its `TRUSTED_ORIGINS` ([The Root Site → Configuration](../../../home/site/explanation/site.md#configuration)).

## Verification

```sh
dig +short dj.enbraile.vip
curl -sS -w ' %{http_code}\n' https://dj.enbraile.vip/api/health
curl -sS -w ' %{http_code}\n' https://dj.enbraile.vip/api/me
kubectl -n dj logs deploy/dj-panel-api
```

- `dig` prints `casper`'s address.
- The health check answers `{"ok":true} 200`.
- `/api/me` signed out answers `{"error":"signedOut"} 401`.
- The log shows `dj panel api listening on 8080`.

Then, in a browser on `https://dj.enbraile.vip`, signed in:

- The player loads.
- Every `/api/` call goes to the page's own origin.
- The live socket opens to `wss://bot.dj.enbraile.vip/dj/live`.
- A search lists songs.
