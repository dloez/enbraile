# How to Run the Site's API on tom

Run the site's API from its container, convert production's Postgres into its SQLite file, and run it on `tom` at staging: the API at `api-staging.pkmn.enbraile.vip`, a frontend for it at `staging.pkmn.enbraile.vip`, its sign-in home's staging at `api-staging.enbraile.vip`. Production has run on `tom` since the cutover of 2026-12-08 ([How to Cut Home and pkmn Over to tom](../../../general/how-to/cut-home-and-pkmn-over-to-tom.md)); staging stays until the clean-up. Why it is built this way is in [The pkmn Site → Hosting and Deploys](../explanation/site.md#hosting-and-deploys) and [Hosting](../../../general/explanation/hosting.md); home's side is [How to Run the Root Site's API on tom](../../../home/site/how-to/run-the-api-on-tom.md).

## Prerequisites

- Node 24 and Docker. Every Postgres tool below runs inside a `postgres:18.6` container, so none is installed.
- `pkmn/site/` and `home/site/` installed (`npm ci --ignore-scripts` in each), with a `.env.local` in `home/site/` copied from its `.env.example` (its values only need to be set; `admin:create` reads them, step 3).
- For production's data: Neon's direct connection string of the production branch, `main` ([How to Run and Deploy the Site → Inspect deployments and the database from the shell](run-and-deploy-the-site.md#inspect-deployments-and-the-database-from-the-shell)).
- For the cluster steps: `kubectl` pointed at `tom`, write access to the `Homelab - Tom` vault in 1Password, `rclone`, and the `dloez` repository, whose `docs/homelab/how-to/expose-service-through-casper.md` is followed below.

## Steps

### 1. Run the container locally

From the repository root:

```sh
docker build -t pkmn-api -f pkmn/site/Dockerfile .
docker build -t home-api -f home/site/Dockerfile .
docker build -t pkmn-web --build-arg VITE_ROOT_URL=http://localhost:58780 -f pkmn/site/web.Dockerfile .
```

`pkmn/site/Dockerfile` bundles `api/_lib/server.ts` and `scripts/sweep.ts` with esbuild (`npm run build:api`, into `dist-api/`) and ships them with the driver's prebuilt binaries and `drizzle/` on `node:24-slim`, as `node`, listening on 8080, with the file at `/data/pkmn.db`. `server.ts` opens and migrates the file, logs `file sweep scheduled for <time>` and `pkmn api listening on 8080`, runs `sweepFiles()` every day at 04:00 UTC, answers `GET /api/health` with `{"ok":true}` without credentials, and on `SIGTERM` stops listening and closes the file. `npm start` runs the same entry point from source, on `PORT`.

`pkmn/site/web.Dockerfile` is the frontend: the Vite build served by `nginx-unprivileged` on 8080 with `pkmn/site/nginx.conf`, which answers every path but `/assets/` with `index.html`, serves the text files the build gzipped beside themselves (`gzip_static`, the `.gz` copies made in the image) and gzips any other text on the fly, and passes `/api/` and `/.well-known/` on to `http://pkmn-api:8080` untouched, the API compressing its own answers, so the container needs a host or Service of that name beside it, resolvable when nginx starts. Two build arguments shape it, both optional:

- `VITE_ROOT_URL`, the root site's origin: a signed-out reader is sent there with `?return=`. Production's image is built with `https://enbraile.vip`; without it the site's own sign-in page stands.
- `VITE_API_URL`, staging's alone: the API's origin when it has a host of its own, so the page calls it across origins with CORS. Without it, as in production, the page calls its own origin and nginx passes the calls on, so the browser makes no cross-origin call and sends no preflight.

Run them on one Docker network, the frontend's published port the one origin of the page, `/api/` and `/.well-known/`:

- home with `--read-only`, a volume at `/data`, `--network-alias home-api`, its port published (here `58780`, the root site's address that `VITE_ROOT_URL` names) and its `.env.example`'s variables, `BETTER_AUTH_URL` that address, `TRUSTED_ORIGINS` the frontend's origin, or home refuses its sign-ins, and `AUTH_COOKIE_DOMAIN` unset, so its cookie belongs to `localhost` and reaches every port;
- the API with `--read-only`, a volume at `/data`, `--network-alias pkmn-api` and the variables of `.env.example`: `SITE_URL` the frontend's origin, `HOME_API_URL` and `HOME_INTERNAL_URL` home's in-network address, and `S3_ENDPOINT` an address both the container and the browser reach, such as the Docker bridge's gateway and MinIO's published port, since the browser uploads to the URLs the API signs;
- the frontend with `--read-only --tmpfs /tmp`, started once the API is.

Signed out, a page on the frontend lands on home's page with `?return=`; home's page sends a signed-in reader back only to an `https` address under `enbraile.vip`, so locally it shows its links instead. Every image runs as a user that is not root: `node` for the APIs, nginx's own for the frontend.

### 2. Make the converted copies

Both files come from one `pg_dump` of production, through a throwaway local Postgres, never from Neon directly. From `pkmn/site/`, with the connection string read without echo and kept out of the shell's history (zsh):

```sh
read -rs "NEON?Neon's direct connection string: "; echo; export NEON
docker run --rm -e NEON -v "$PWD:/out" postgres:18.6 sh -c 'pg_dump --format=custom --no-owner --file=/out/pkmn.dump "$NEON"'
unset NEON
docker run -d --name pkmn-convert -e POSTGRES_PASSWORD=postgres -p 56713:5432 postgres:18.6
until docker exec pkmn-convert pg_isready -q -U postgres -h 127.0.0.1; do sleep 1; done
docker exec -i pkmn-convert pg_restore --no-owner --no-acl -f - < pkmn.dump | npx tsx scripts/drop-neon-options.ts | docker exec -i pkmn-convert psql -q -v ON_ERROR_STOP=1 -U postgres -d postgres
(cd ../../home/site && SOURCE_DATABASE_URL=postgres://postgres:postgres@localhost:56713/postgres npm run from-postgres -- home.db --identities-only)
SOURCE_DATABASE_URL=postgres://postgres:postgres@localhost:56713/postgres npm run from-postgres -- pkmn.db --home ../../home/site/home.db
docker rm -f pkmn-convert
```

- **Neon's dump does not restore into plain Postgres as it is:** it follows a table's `CREATE TABLE` with one `ALTER TABLE ONLY … ALTER COLUMN … SET (pg_attver=<number>);` per column Neon has rewritten (71 lines in production's dump of 2026-12-07, over 14 tables), which plain Postgres refuses (`unrecognized parameter "pg_attver"`), and every table so refused takes its data, keys and indexes with it. So the dump is restored as SQL: `pg_restore -f -` writes it out, `scripts/drop-neon-options.ts` takes `pg_attver=…` out of every line outside the tables' data, dropping a `WITH ()` it leaves empty, and `psql` with `ON_ERROR_STOP=1` stops at the first statement that fails, so a restore that finishes has every table and every row. The filter changes nothing else: on a dump without the parameter its output is byte for byte its input. On its way it prints the dump's own row count per table (`dump rows  public.<table>: <n>`) and how many lines it changed. `--no-acl` leaves out Neon's grants to roles plain Postgres lacks.
- If `psql` stops on another statement Neon wrote, read it: a further Neon-only clause goes into the filter the same way; anything else is a real error.
- `from-postgres` refuses to write over a file that exists, applies the migrations to the new file, and copies every table of the source into the table of the same name, column by column, failing before it writes anything if a source table or column has no place in the new schema or a column of the schema is missing from the source. It leaves out the sign-in tables (`session`, `account`, `verification`) and `user`'s `email`, `email_verified`, `username` and `display_username`, which are home's. `user` keeps its IDs, `allowed`, `pkmn_requested_at`, and copies of the name, image and `admin` flag. The MCP's `oauth_code` and `oauth_token` start empty: production's MCP sessions are not carried, so a client signs in again. The league clock starts one past the source's sequence. Times convert to milliseconds as UTC under any `TZ`; `snapshot.data`, `world`, `missing` and `tm_rolls` are written as SQLite JSONB.
- It prints, per table, `same` or `DIFFERENT` with the source's count and the file's, where `same` means equal counts and equal checksums of the rows read back through the schema; then how the four snapshot documents are stored (`blob`, or `null` for an empty one); then the file's size, `foreign_key_check`, `integrity_check`, and, with `--home`, every pkmn user ID missing from home's file. It reads home's file from a copy in memory, marked as a rollback-journal file, so it never opens the file itself and leaves no `-wal` or `-shm` beside it to be loaded by mistake. It exits non-zero on any of them. The file is closed with its write-ahead log folded in, so `pkmn.db` alone is the database.
- Home's file must come from the same dump, so every pkmn `user` has its identity at home; `--home` checks it. Delete `pkmn.dump` once both files are loaded.

### 3. Make the staging-only admin

Admins live at home. On home's converted file, before it is loaded, from `home/site/`:

```sh
SQLITE_PATH=home.db npm run admin:create <name>
```

It asks for the password twice. `admin:create` loads home's Better Auth, so it needs home's variables set, but the password hash depends on none of them: a `.env.local` with placeholder values is enough, and a variable set in the shell wins over the file. The admin's row in pkmn's file is made on their first visit, and an admin passes the allowlist without one. No test sign-in is on at staging.

### 4. Get the images

A push to `main` touching `pkmn/site/` runs `.github/workflows/pkmn-api.yml` on GitHub's arm64 runner: the gate, then three images with the same tag `main-<UTC timestamp>-<short sha>`, all for `linux/arm64`:

| Image | Built from | Arguments | Serves |
|-------|-----------|-----------|--------|
| `ghcr.io/dloez/enbraile-pkmn-api` | `Dockerfile` | none | the API, staging and production |
| `ghcr.io/dloez/enbraile-pkmn-web` | `web.Dockerfile` | `VITE_ROOT_URL=https://enbraile.vip`, no `VITE_API_URL` | production's frontend on its own origin |
| `ghcr.io/dloez/enbraile-pkmn-web-staging` | `web.Dockerfile` | `VITE_API_URL=https://api-staging.pkmn.enbraile.vip` | staging's frontend, until staging goes |

The first time, make each package public: on GitHub, the repository's Packages, each package, Package settings, Change visibility, Public.

The API's image carries the same driver as home's (`better-sqlite3` 13.2.0, its `prebuilds/linux-arm64.node`) on the same base, which [home's probe](../../../home/site/how-to/run-the-api-on-tom.md#3-build-the-image) loaded on `tom`; the same probe with the pkmn image checks it again.

### 5. Store staging's secrets and make the bucket

1. In `dloez`, `sully`'s OpenTofu root makes the scratch bucket `dloez-tom-pkmn-staging` with its CORS rule for `https://staging.pkmn.enbraile.vip` and a key limited to it; after its apply, copy the key from `sully`'s sensitive outputs `tom_pkmn_staging_application_key_id` and `tom_pkmn_staging_application_key`.
2. In the `Homelab - Tom` vault, create the item `Enbraile - Pkmn API Staging`:

   | Field | Value |
   |-------|-------|
   | `oauth-client-secret` | a new value, `openssl rand -base64 32`. Never production's |
   | `key-id` | the bucket key's ID, `tom_pkmn_staging_application_key_id` |
   | `application-key` | the bucket key, `tom_pkmn_staging_application_key` |
   | `region` | the bucket's region, the part between `s3.` and `.backblazeb2.com` in its S3 endpoint on B2's Buckets page |

   The fields are named as in `Backblaze - Tom Backups`. The manifest's ExternalSecret turns them into `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `S3_REGION` and `S3_ENDPOINT` (`https://s3.<region>.backblazeb2.com`). `HOME_INTERNAL_SECRET` is read from the `internal-secret` field of `Enbraile - Home API Staging`, so it is never copied.
3. Copy the production files into the scratch bucket with `rclone`, a remote for each bucket's key:

   ```sh
   rclone copy --progress b2-pkmn:pkmn-site-enbraile b2-staging:dloez-tom-pkmn-staging
   rclone size b2-pkmn:pkmn-site-enbraile && rclone size b2-staging:dloez-tom-pkmn-staging
   ```

   Both print the same count and size. The staging API never holds the production bucket's key, so its sweep sees only the copy.

### 6. Expose them through casper

In `dloez`, as its how-to for exposing a service says, with the images of step 4 written into both Deployments:

1. The records first: `api-staging.pkmn.enbraile.vip` and `staging.pkmn.enbraile.vip` in `casper`'s `dns.tf`, merged and applied.
2. Then `homelab/apps/tom/pkmn-staging.yaml` (the namespace, the volume, the secret, both Deployments and Services), listed in `homelab/apps/tom/kustomization.yaml`, the image automation `homelab/clusters/tom/pkmn-staging-image-automation.yaml`, the `pkmn-api-staging` and `pkmn-web-staging` entries in `homelab/apps/tom/pangolin.yaml` with Pangolin's SSO off, and home's manifest's internal port, `INTERNAL_SECRET` and `TRUSTED_ORIGINS` (`https://staging.pkmn.enbraile.vip`). The `internal-secret` field exists in home's item before this merges.

Never look either hostname up before its records exist.

### 7. Load the converted copies

Home's file first, then pkmn's, each with its Deployment running once so its volume exists, as [home's step 7](../../../home/site/how-to/run-the-api-on-tom.md#7-load-the-converted-copy) does: scale to 0, wait for the pod to go, start a one-off pod of the Deployment's image mounting the volume, remove the old file with its `-wal` and `-shm`, `kubectl cp` the new one, delete the pod, scale to 1. For pkmn the namespace is `pkmn-staging`, the Deployment `pkmn-api`, the claim `pkmn-api-data`, the file `pkmn.db`.

While a Deployment is at 0, and for a few seconds after it is back, the front door answers `503` until its health check sees the new pod; a deploy with one pod looks the same.

## Verification

```sh
curl -sS -w ' %{http_code}\n' https://api-staging.pkmn.enbraile.vip/api/health
kubectl -n pkmn-staging logs deploy/pkmn-api
kubectl -n pkmn-staging exec deploy/pkmn-api -- node dist/sweep.mjs
```

The first answers `{"ok":true} 200`. The log shows `file sweep scheduled for <the next 04:00 UTC>` and `pkmn api listening on 8080`. The sweep by hand prints `{"deleted":[…],"kept":<n>}`: the keys it deleted, none older than a day that a row names, and how many objects it kept.

Then, in a browser on `https://staging.pkmn.enbraile.vip`, through [How to Verify the Site](verify-the-site.md) and signed in at `/admin` as the staging-only admin:

- the series page, a player's PC, the match page and a team load with production's data, every `/api/` call going to `api-staging.pkmn.enbraile.vip` with the session cookie;
- an upload at `/admin/games` or a player's save, and a download, work against `dloez-tom-pkmn-staging`;
- the MCP signs in through `/admin/mcp` with `https://staging.pkmn.enbraile.vip/api/mcp` as its URL, and its `site_get` of `series` answers;
- with production's `__Secure-enbraile.session_token` in the browser, staging answers as signed out until its own sign-in, which sets `__Secure-enbraile-staging.session_token` beside it; signing out of staging removes only the staging cookies.

`curl -sS -o /dev/null -w '%{http_code}\n' -X OPTIONS -H 'Origin: https://example.com' -H 'Access-Control-Request-Method: GET' https://api-staging.pkmn.enbraile.vip/api/series` answers without an `access-control-allow-origin` header (`-D -` shows it), and the same with `Origin: https://staging.pkmn.enbraile.vip` names that origin.
