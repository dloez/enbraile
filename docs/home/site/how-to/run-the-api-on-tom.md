# How to Run the Root Site's API on tom

Run the sign-in API from `home/site/` locally and from its image, convert its tables from pkmn's Postgres, and work with production on `tom`: the namespace `home`, where `home-api` serves `enbraile.vip`, page and API, behind the front door `casper`, since the cutover of 2026-12-08 ([How to Cut Home and pkmn Over to tom](../../../general/how-to/cut-home-and-pkmn-over-to-tom.md)). How it is built and configured is in [The Root Site](../explanation/site.md); where it sits among the other services is in [Hosting](../../../general/explanation/hosting.md); day-to-day deploys are in [How to Deploy the Root Site](deploy-the-site.md).

## Prerequisites

- Node 24 and Docker.
- For the cluster steps: `kubectl` pointed at `tom`, and the `dloez` repository, which holds production's manifest `homelab/apps/tom/home.yaml`, the image automation `enbraile-production` (`homelab/clusters/tom/enbraile-image-automation.yaml`) and the front door's blueprint entry `home` (`homelab/apps/tom/pangolin.yaml`).

## Steps

### 1. Run it locally

From `home/site/`:

```sh
npm ci --ignore-scripts
cp .env.example .env.local   # set BETTER_AUTH_SECRET and INTERNAL_SECRET (openssl rand -base64 32) and any DISCORD_* values
npm run gate
npm start
curl -sS localhost:8080/api/health
curl -sI localhost:8080/
```

`npm start` makes `data/home.db` and runs the migrations on the first start, and listens on 8080, where `/` is the page (`200`, `text/html`, `cache-control: no-cache`) and `/api/` the API, and, with `INTERNAL_SECRET` set, on 8081 for pkmn's internal calls. With `AUTH_COOKIE_DOMAIN` unset the cookie belongs to `localhost`. Beside pkmn, pkmn's `npm run dev` starts this server itself ([How to Run and Deploy the Site](../../../pkmn/site/how-to/run-and-deploy-the-site.md), step 4).

To make an admin in a file, run `npm run admin:create <name>` with `SQLITE_PATH` naming it; for `tom`, only on a converted file before step 5 loads it, never against the live file. It loads Better Auth, so home's variables must be set, but none of them enters the password's hash: `.env.local`'s placeholder values do, and the admin signs in under whatever secret the server runs with.

### 2. Make a converted copy

The copy comes from pkmn's Postgres, through a throwaway local one, never from Neon directly:

```sh
pg_dump --format=custom --no-owner --file=pkmn.dump "<Neon's direct connection URL, sslmode=verify-full>"
docker run -d --name home-convert -e POSTGRES_PASSWORD=postgres -p 56713:5432 postgres:18.6
until docker exec home-convert pg_isready -q -U postgres -h 127.0.0.1; do sleep 1; done
docker exec -i home-convert pg_restore --no-owner -U postgres -d postgres < pkmn.dump
SOURCE_DATABASE_URL=postgres://postgres:postgres@localhost:56713/postgres npm run from-postgres -- home.db --identities-only
docker rm -f home-convert
```

- Without flags it copies `user`, `account`, `session` and `verification`, as the cutover's copy did, so nobody was signed out. `--identities-only` copies `user` and `account` alone, for a copy where no production session should work.
- Beside pkmn's, home's file comes from the same dump as pkmn's, so every pkmn user has its identity here; the steps are in [How to Run the Site's API on tom](../../../pkmn/site/how-to/run-the-api-on-tom.md#2-make-the-converted-copies).
- Sessions with the user agent `pkmn-site MCP`, the MCP's old access tokens, are never copied ([The Root Site → Decisions](../explanation/site.md#decisions)).
- The script refuses to write over a file that exists, applies the migrations to the new file, copies the rows with their IDs in one transaction, then runs `foreign_key_check` and `integrity_check` and prints each table's count beside the source's. It exits non-zero if `user` or `account` differ.
- Times convert to the same milliseconds under any `TZ`: Postgres's zone-less timestamps are read as UTC.
- The file is closed with its write-ahead log folded in, so `home.db` alone is the whole database. `home.db` here is relative to `home/site/`, where step 5 copies it from; `data/` is the local server's.

### 3. Build the image

A push to `main` touching `home/site/` runs `.github/workflows/home-api.yml` on GitHub's arm64 runner: the gate, then `ghcr.io/dloez/enbraile-home-api:main-<UTC timestamp>-<short sha>` for `linux/arm64`, the API with the page in it; home has no frontend image. The package is public, so the cluster pulls it without credentials, as it does the bot's. Flux's image automation `enbraile-production` in `dloez` picks the newest tag within minutes, writes it into `homelab/apps/tom/home.yaml` on `dloez`'s `main` and rolls it out with `Recreate` ([How to Deploy the Root Site](deploy-the-site.md)).

To build it by hand from the repository root: `docker buildx build --platform linux/arm64 -f home/site/Dockerfile .`

Before the image goes into a Deployment, check on `tom` that the driver loads on arm64:

```sh
kubectl run home-api-probe --rm -i --restart=Never --image=ghcr.io/dloez/enbraile-home-api:<tag> --command -- node -e "console.log(new (require('/app/node_modules/better-sqlite3'))(':memory:').prepare('select sqlite_version() as v').get())"
```

It prints `{ v: '3.54.1' }`. An error loading `linux-arm64.node` means the prebuilt binary does not fit the base image, and the driver has to be compiled in the image instead.

### 4. Production's configuration

The variables are in `homelab/apps/tom/home.yaml` in `dloez`, with the values [The Root Site → Configuration](../explanation/site.md#configuration) gives. The secrets come from the 1Password item `Enbraile - Home API` in the `Homelab - Tom` vault through the ExternalSecret `home-api-enbraile`, refreshed once a day:

| Field | Read as |
|-------|---------|
| `better-auth-secret` | `BETTER_AUTH_SECRET`, production's own since the Vercel project, so the cookies it signed stay valid |
| `discord-client-id` | `DISCORD_CLIENT_ID`, `1563596205026443535` |
| `discord-client-secret` | `DISCORD_CLIENT_SECRET` |
| `internal-secret` | `INTERNAL_SECRET` here, and pkmn's `HOME_INTERNAL_SECRET` |

How the item was made is in [How to Cut Home and pkmn Over to tom → Before the Window: Owner](../../../general/how-to/cut-home-and-pkmn-over-to-tom.md#before-the-window-owner). After changing it, sync it at once with `kubectl -n home annotate externalsecret home-api-enbraile force-sync=$(date +%s) --overwrite` and restart the API (`kubectl -n home rollout restart deploy/home-api`); a new `internal-secret` restarts pkmn's API too.

The Discord application's OAuth2 redirects hold `https://enbraile.vip/api/auth/callback/discord` (registered 2026-11-06). The Service names both ports, 8080 and 8081; the blueprint entry names 8080 alone, so the internal API stays inside the cluster.

### 5. Load a converted copy

Only to replace production's data, as the cutover did. Back the volume up first ([How to Cut Home and pkmn Over to tom → Back Up a Volume Now](../../../general/how-to/cut-home-and-pkmn-over-to-tom.md#back-up-a-volume-now)): the file it replaces is gone otherwise. Then:

```sh
kubectl -n home scale deploy/home-api --replicas=0
kubectl -n home wait --for=delete pod -l app=home-api --timeout=60s
kubectl -n home run home-load --restart=Never --image=<the Deployment's image> --overrides='{"spec":{"securityContext":{"runAsNonRoot":true,"runAsUser":1000,"runAsGroup":1000,"fsGroup":1000,"seccompProfile":{"type":"RuntimeDefault"}},"containers":[{"name":"home-load","image":"<the Deployment's image>","command":["sleep","3600"],"securityContext":{"allowPrivilegeEscalation":false,"capabilities":{"drop":["ALL"]}},"volumeMounts":[{"name":"data","mountPath":"/data"}]}],"volumes":[{"name":"data","persistentVolumeClaim":{"claimName":"home-api-data"}}]}}'
kubectl -n home wait --for=condition=Ready pod/home-load
kubectl -n home exec home-load -- rm -f /data/home.db /data/home.db-wal /data/home.db-shm
kubectl -n home cp home.db home-load:/data/home.db
kubectl -n home exec home-load -- ls -l /data
kubectl -n home delete pod home-load
kubectl -n home scale deploy/home-api --replicas=1
```

The old `-wal` and `-shm` files must go with the old file: SQLite would otherwise replay the old log into the new database.

## Verification

```sh
curl -sS -w ' %{http_code}\n' https://enbraile.vip/api/health
```

answers `{"ok":true} 200`, and the pod's log (`kubectl -n home logs deploy/home-api`) shows `home api listening on 8080` and `home internal api listening on 8081`. `curl -sS -X POST -w ' %{http_code}\n' https://enbraile.vip/internal/identities` answers 404: the internal API is not behind the front door. After a sign-in the log must not say `Rate limiting could not determine a client IP`: Better Auth's limiter keys on a single address in `X-Forwarded-For`, and if the front door sends a chain instead, every reader shares one bucket until `advanced.ipAddress` is set in `api/_lib/auth.ts`.

`curl -sI https://enbraile.vip/` answers `200` with `content-type: text/html; charset=utf-8` and `cache-control: no-cache`: the page.

Then, in a browser, open `https://enbraile.vip/` and sign in with Discord: the page comes back greeted by name with the app links, and `/api/me` answers the reader's user ID and Discord ID.
