# How to Run the Site's API on tom

Run the site's API and frontend from their containers, convert Postgres into the SQLite file, and work with production on `tom`: the namespace `pkmn`, where the API (`pkmn-api`) and the frontend (`pkmn-web`) serve `pkmn.enbraile.vip` behind the front door `casper`, since the cutover of 2026-12-08 ([How to Cut Home and pkmn Over to tom](../../../general/how-to/cut-home-and-pkmn-over-to-tom.md)). Why it is built this way is in [The pkmn Site → Hosting and Deploys](../explanation/site.md#hosting-and-deploys) and [Hosting](../../../general/explanation/hosting.md); home's side is [How to Run the Root Site's API on tom](../../../home/site/how-to/run-the-api-on-tom.md). Day-to-day deploys are a push to `main` ([How to Run and Deploy the Site](run-and-deploy-the-site.md), step 7).

## Prerequisites

- Node 24 and Docker. Every Postgres tool below runs inside a `postgres:18.6` container, so none is installed.
- `pkmn/site/` and `home/site/` installed (`npm ci --ignore-scripts` in each).
- For a conversion: Neon's direct connection string of the production branch, `main` ([How to Run and Deploy the Site → Read Neon from the shell](run-and-deploy-the-site.md#read-neon-from-the-shell)).
- For the cluster steps: `kubectl` pointed at `tom`, and the `dloez` repository, which holds production's manifest `homelab/apps/tom/pkmn.yaml`, the image automation `enbraile-production` (`homelab/clusters/tom/enbraile-image-automation.yaml`) and the front door's blueprint entry `pkmn` (`homelab/apps/tom/pangolin.yaml`).

## Steps

### 1. Run the container locally

From the repository root:

```sh
docker build -t pkmn-api -f pkmn/site/Dockerfile .
docker build -t home-api -f home/site/Dockerfile .
docker build -t pkmn-web --build-arg VITE_ROOT_URL=http://localhost:58780 -f pkmn/site/web.Dockerfile .
```

`pkmn/site/Dockerfile` bundles `api/_lib/server.ts` and `scripts/sweep.ts` with esbuild (`npm run build:api`, into `dist-api/`) and ships them with the driver's prebuilt binaries and `drizzle/` on `node:24-slim`, as `node`, listening on 8080, with the file at `/data/pkmn.db`. `server.ts` opens and migrates the file, logs `file sweep scheduled for <time>` and `pkmn api listening on 8080`, runs `sweepFiles()` every day at 04:00 UTC, answers `GET /api/health` with `{"ok":true}` without credentials, and on `SIGTERM` stops listening and closes the file. `npm start` runs the same entry point from source, on `PORT`.

`pkmn/site/web.Dockerfile` is the frontend: the Vite build served by `nginx-unprivileged` on 8080 with `pkmn/site/nginx.conf`, which answers every path but `/assets/` with `index.html`, serves the text files the build gzipped beside themselves (`gzip_static`, the `.gz` copies made in the image) and gzips any other text on the fly, and passes `/api/` and `/.well-known/` on to `http://pkmn-api:8080` untouched, the API compressing its own answers, so the container needs a host or Service of that name beside it, resolvable when nginx starts. The page calls only its own origin and nginx passes the calls on, so the browser makes no cross-origin call and the API answers no CORS. One build argument shapes it, optional: `VITE_ROOT_URL`, the root site's origin, where a signed-out reader is sent with `?return=`. Production's image is built with `https://enbraile.vip`; without it the site's own sign-in page stands.

Run them on one Docker network, the frontend's published port the one origin of the page, `/api/` and `/.well-known/`:

- home with `--read-only`, a volume at `/data`, `--network-alias home-api`, its port published (here `58780`, the root site's address that `VITE_ROOT_URL` names) and its `.env.example`'s variables, `BETTER_AUTH_URL` that address, `TRUSTED_ORIGINS` the frontend's origin, or home refuses its sign-ins, and `AUTH_COOKIE_DOMAIN` unset, so its cookie belongs to `localhost` and reaches every port;
- the API with `--read-only`, a volume at `/data`, `--network-alias pkmn-api` and the variables of `.env.example`: `SITE_URL` the frontend's origin, `HOME_API_URL` and `HOME_INTERNAL_URL` home's in-network address, and `S3_ENDPOINT` an address both the container and the browser reach, such as the Docker bridge's gateway and MinIO's published port, since the browser uploads to the URLs the API signs;
- the frontend with `--read-only --tmpfs /tmp`, started once the API is.

Signed out, a page on the frontend lands on home's page with `?return=`; home's page sends a signed-in reader back only to an `https` address under `enbraile.vip`, so locally it shows its links instead. Every image runs as a user that is not root: `node` for the APIs, nginx's own for the frontend.

### 2. Make the converted copies

Production's files were made this way from the final dump at the cutover of 2026-12-08, and a file is made again this way only while Neon holds data worth converting. Both files come from one `pg_dump` of production, through a throwaway local Postgres, never from Neon directly. From `pkmn/site/`, with the connection string read without echo and kept out of the shell's history (zsh):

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
- Home's file must come from the same dump, so every pkmn `user` has its identity at home; `--home` checks it. `--identities-only` leaves out home's sessions, so everyone signs in again; the cutover's conversion left it off, so nobody was signed out ([How to Cut Home and pkmn Over to tom](../../../general/how-to/cut-home-and-pkmn-over-to-tom.md)). Delete `pkmn.dump` once both files are loaded.

### 3. Get the images

A push to `main` touching `pkmn/site/` runs `.github/workflows/pkmn-api.yml` on GitHub's arm64 runner: the gate, then two images with the same tag `main-<UTC timestamp>-<short sha>`, both for `linux/arm64`:

| Image | Built from | Arguments | Serves |
|-------|-----------|-----------|--------|
| `ghcr.io/dloez/enbraile-pkmn-api` | `Dockerfile` | none | the API |
| `ghcr.io/dloez/enbraile-pkmn-web` | `web.Dockerfile` | `VITE_ROOT_URL=https://enbraile.vip` | the frontend, on the API's origin |

Both packages are public, so the cluster pulls them without credentials. Flux's image automation `enbraile-production` in `dloez` picks the newest tag of each within minutes, writes it into `pkmn.yaml` on `dloez`'s `main` (a commit `deploy enbraile <images>` by `fluxcdbot`) and rolls it out, the API's Deployment with `Recreate`.

The API's image carries the same driver as home's (`better-sqlite3` 13.2.0, its `prebuilds/linux-arm64.node`) on the same base, which [home's probe](../../../home/site/how-to/run-the-api-on-tom.md#3-build-the-image) loads on `tom`; the same probe with the pkmn image checks it again.

### 4. Production's configuration

The variables are in `homelab/apps/tom/pkmn.yaml` in `dloez`: `SITE_URL` `https://pkmn.enbraile.vip`, `HOME_API_URL` and `HOME_INTERNAL_URL` home's in-cluster addresses (`http://home-api.home.svc.cluster.local:8080` and `:8081`), `S3_BUCKET` `pkmn-site-enbraile`, `SHOWDOWN_CLIENT_URL` and `SHOWDOWN_SERVER_URL`. The secrets come from the 1Password item `Enbraile - Pkmn API` in the `Homelab - Tom` vault through an ExternalSecret refreshed once a day, `SHOWDOWN_SECRET` from `Enbraile - Showdown` and `HOME_INTERNAL_SECRET` from `Enbraile - Home API`'s `internal-secret`, never copied. How the items were made is in [How to Cut Home and pkmn Over to tom → Before the Window: Owner](../../../general/how-to/cut-home-and-pkmn-over-to-tom.md#before-the-window-owner). After changing an item, sync it at once with `kubectl -n pkmn annotate externalsecret pkmn-api-enbraile force-sync=$(date +%s) --overwrite` and restart the API (`kubectl -n pkmn rollout restart deploy/pkmn-api`).

### 5. Load a converted file

Only to replace production's data, as the cutover did; any other change to the file goes through the API. Home's file first, then pkmn's, as [home's step 5](../../../home/site/how-to/run-the-api-on-tom.md#5-load-a-converted-copy) does: scale to 0, wait for the pod to go, start a one-off pod of the Deployment's image mounting the volume, remove the old file with its `-wal` and `-shm`, `kubectl cp` the new one, delete the pod, scale to 1. For pkmn the namespace is `pkmn`, the Deployment `pkmn-api`, the claim `pkmn-api-data`, the file `pkmn.db`. Back the volume up first ([How to Cut Home and pkmn Over to tom → Back Up a Volume Now](../../../general/how-to/cut-home-and-pkmn-over-to-tom.md#back-up-a-volume-now)): the file it replaces is gone otherwise.

While a Deployment is at 0, and for a few seconds after it is back, the front door answers `503` until its health check sees the new pod; a deploy with one pod looks the same.

## Verification

```sh
curl -sS -w ' %{http_code}\n' https://pkmn.enbraile.vip/api/health
kubectl -n pkmn logs deploy/pkmn-api
kubectl -n pkmn exec deploy/pkmn-api -- node dist/sweep.mjs
```

The first answers `{"ok":true} 200`. The log shows `file sweep scheduled for <the next 04:00 UTC>` and `pkmn api listening on 8080`. The sweep by hand prints `{"deleted":[…],"kept":<n>}`: the keys it deleted, none older than a day that a row names, and how many objects it kept.

Then, in a browser on `https://pkmn.enbraile.vip`, signed in, the series page, a player's PC, the match page and a team load, every `/api/` call going to the page's own origin. `curl -sS -D - -o /dev/null -X OPTIONS -H 'Origin: https://example.com' -H 'Access-Control-Request-Method: GET' https://pkmn.enbraile.vip/api/series` shows no `access-control-allow-origin` header: the API answers no CORS.
