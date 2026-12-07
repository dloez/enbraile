# How to Run the Root Site's API on tom

Run the sign-in API from `home/site/` locally, convert its tables from pkmn's Postgres, and run it on `tom` at `api-staging.enbraile.vip`. How it is built and configured is in [The Root Site](../explanation/site.md); where it sits among the other services is in [Hosting](../../../general/explanation/hosting.md).

## Prerequisites

- Node 24 and Docker.
- For the cluster steps: `kubectl` pointed at `tom`, write access to the `Homelab - Tom` vault in 1Password, the Discord application (`1563596205026443535`) in the Discord developer portal, and the `dloez` repository, whose `docs/homelab/how-to/expose-service-through-casper.md` is followed below.

## Steps

### 1. Run it locally

From `home/site/`:

```sh
npm ci --ignore-scripts
cp .env.example .env.local   # set BETTER_AUTH_SECRET and INTERNAL_SECRET (openssl rand -base64 32) and any DISCORD_* values
npm run gate
npm start
curl -sS localhost:8080/api/health
```

`npm start` makes `data/home.db` and runs the migrations on the first start, and listens on 8080 and, with `INTERNAL_SECRET` set, on 8081 for pkmn's internal calls. With `AUTH_COOKIE_DOMAIN` unset the cookie belongs to `localhost`. Beside pkmn, pkmn's `npm run dev` starts this server itself ([How to Run and Deploy the Site](../../../pkmn/site/how-to/run-and-deploy-the-site.md), step 4).

To make an admin in a file, run `npm run admin:create <name>` with `SQLITE_PATH` naming it; on `tom`, only on a converted file before step 7 loads it. It loads Better Auth, so home's variables must be set, but none of them enters the password's hash: `.env.local`'s placeholder values do, and an admin made that way signs in under staging's own secret.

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

- `--identities-only` copies `user` and `account` and leaves out `session` and `verification`, as staging needs: nobody's production session works there. The cutover's copy leaves the flag off.
- Beside pkmn's staging, home's file comes from the same dump as pkmn's, so every pkmn user has its identity here; the steps are in [How to Run the Site's API on tom](../../../pkmn/site/how-to/run-the-api-on-tom.md), steps 2 and 3, which also make the staging-only admin on this file before it is loaded.
- Sessions with the user agent `pkmn-site MCP`, the MCP's old access tokens, are never copied ([The Root Site → Decisions](../explanation/site.md#decisions)).
- The script refuses to write over a file that exists, applies the migrations to the new file, copies the rows with their IDs in one transaction, then runs `foreign_key_check` and `integrity_check` and prints each table's count beside the source's. It exits non-zero if `user` or `account` differ.
- Times convert to the same milliseconds under any `TZ`: Postgres's zone-less timestamps are read as UTC.
- The file is closed with its write-ahead log folded in, so `home.db` alone is the whole database. `home.db` here is relative to `home/site/`, where step 7 copies it from; `data/` is the local server's.

### 3. Build the image

A push to `main` touching `home/site/` runs `.github/workflows/home-api.yml` on GitHub's arm64 runner: the gate, then `ghcr.io/dloez/enbraile-home-api:main-<UTC timestamp>-<short sha>` for `linux/arm64`. The first time, make the package public: on GitHub, the repository's Packages, `enbraile-home-api`, Package settings, Change visibility, Public. The cluster pulls it without credentials, as it does the bot's.

To build it by hand from the repository root: `docker buildx build --platform linux/arm64 -f home/site/Dockerfile .`

Before the image goes into a Deployment, check on `tom` that the driver loads on arm64:

```sh
kubectl run home-api-probe --rm -i --restart=Never --image=ghcr.io/dloez/enbraile-home-api:<tag> --command -- node -e "console.log(new (require('/app/node_modules/better-sqlite3'))(':memory:').prepare('select sqlite_version() as v').get())"
```

It prints `{ v: '3.54.1' }`. An error loading `linux-arm64.node` means the prebuilt binary does not fit the base image, and the driver has to be compiled in the image instead.

### 4. Store staging's secrets

In the `Homelab - Tom` vault, create the item `Enbraile - Home API Staging` with four fields:

| Field | Value |
|-------|-------|
| `better-auth-secret` | a new value, `openssl rand -base64 32`. Never production's |
| `discord-client-id` | the Discord application's client ID |
| `discord-client-secret` | the Discord application's client secret |
| `internal-secret` | a new value, `openssl rand -base64 32`, read as `INTERNAL_SECRET` here and as `HOME_INTERNAL_SECRET` by pkmn's staging |

### 5. Register staging's Discord redirect

In the Discord developer portal, the application's OAuth2 redirects gain `https://api-staging.enbraile.vip/api/auth/callback/discord`, beside production's.

### 6. Expose it through casper

In `dloez`, as its how-to for exposing a service says, and with the image of step 3 written into the Deployment:

1. The records first: the hostname line in `casper`'s `dns.tf`, merged and applied.
2. Then the app and its blueprint entry: `homelab/apps/tom/home-api-staging.yaml`, listed in `homelab/apps/tom/kustomization.yaml`, the image automation `homelab/clusters/tom/home-api-image-automation.yaml`, and the `home-api-staging` entry in `homelab/apps/tom/pangolin.yaml`, with Pangolin's SSO off.
3. The Service names both ports, 8080 and 8081; the blueprint entry names 8080 alone, so the internal API stays inside the cluster. `INTERNAL_SECRET` comes from the item's `internal-secret`, and `TRUSTED_ORIGINS` names each frontend whose sign-ins are relayed here: `https://staging.pkmn.enbraile.vip` for pkmn's staging.

Never look the hostname up before its records exist.

### 7. Load the converted copy

With the Deployment running once, so its volume exists:

```sh
kubectl -n home-staging scale deploy/home-api --replicas=0
kubectl -n home-staging wait --for=delete pod -l app=home-api --timeout=60s
kubectl -n home-staging run home-load --restart=Never --image=<the Deployment's image> --overrides='{"spec":{"securityContext":{"runAsNonRoot":true,"runAsUser":1000,"runAsGroup":1000,"fsGroup":1000,"seccompProfile":{"type":"RuntimeDefault"}},"containers":[{"name":"home-load","image":"<the Deployment's image>","command":["sleep","3600"],"securityContext":{"allowPrivilegeEscalation":false,"capabilities":{"drop":["ALL"]}},"volumeMounts":[{"name":"data","mountPath":"/data"}]}],"volumes":[{"name":"data","persistentVolumeClaim":{"claimName":"home-api-data"}}]}}'
kubectl -n home-staging wait --for=condition=Ready pod/home-load
kubectl -n home-staging exec home-load -- rm -f /data/home.db /data/home.db-wal /data/home.db-shm
kubectl -n home-staging cp home.db home-load:/data/home.db
kubectl -n home-staging exec home-load -- ls -l /data
kubectl -n home-staging delete pod home-load
kubectl -n home-staging scale deploy/home-api --replicas=1
```

The old `-wal` and `-shm` files must go with the old file: SQLite would otherwise replay the old log into the new database.

## Verification

```sh
curl -sS -w ' %{http_code}\n' https://api-staging.enbraile.vip/api/health
```

answers `{"ok":true} 200`, and the pod's log (`kubectl -n home-staging logs deploy/home-api`) shows `home api listening on 8080` and `home internal api listening on 8081`. `curl -sS -X POST -w ' %{http_code}\n' https://api-staging.enbraile.vip/internal/identities` answers 404: the internal API is not behind the front door. After the first sign-in the log must not say `Rate limiting could not determine a client IP`: Better Auth's limiter keys on a single address in `X-Forwarded-For`, and if the front door sends a chain instead, every reader shares one bucket until `advanced.ipAddress` is set in `api/_lib/auth.ts`.

Then, in a browser on `https://api-staging.enbraile.vip/start`, a plain `404 Not Found` page of the same origin, run in the console (not on `/api/me` itself: Firefox shows JSON in its own viewer, whose page blocks every request made from its console):

```js
fetch('/api/auth/sign-in/social',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({provider:'discord',callbackURL:'https://api-staging.enbraile.vip/api/me'})}).then(r=>r.json()).then(j=>location=j.url)
```

After Discord, `/api/me` answers the same user ID and Discord ID as production's. The browser's `__Secure-enbraile.session_token` cookie is unchanged, a `__Secure-enbraile-staging.session_token` cookie sits beside it, and `enbraile.vip` still signs in.
