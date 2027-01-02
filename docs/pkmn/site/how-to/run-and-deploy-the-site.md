# How to Run and Deploy the Site

Run `pkmn/site/` locally, check it, and get a change to `pkmn.enbraile.vip`. Why it is built and hosted this way is in [The pkmn Site](../explanation/site.md). Running the API and the frontend from their containers and working with production on `tom` is [How to Run the Site's API on tom](run-the-api-on-tom.md).

## Prerequisites

- Node.js with npm.
- Docker with Compose, for the local MinIO.
- The root site's API installed beside it: `npm ci --ignore-scripts` in `home/site/` ([How to Run the Root Site's API on tom](../../../home/site/how-to/run-the-api-on-tom.md), step 1); the site learns every reader from it.
- For production, which runs on `tom` since 2026-12-08 ([The pkmn Site → Hosting and Deploys](../explanation/site.md#hosting-and-deploys)): `kubectl` pointed at `tom`, and the `dloez` repository.

## Steps

### 1. Install

From `pkmn/site/`:

```sh
npm install
```

`allowScripts` in `package.json` records which dependencies' install scripts are reviewed (esbuild's, approved per version); npm warns about any other until it is approved with `npm approve-scripts <pkg>` or denied with `npm deny-scripts <pkg>`.

### 2. Start the local stack

From `pkmn/site/`:

```sh
SHOWDOWN_LOGIN_PUBLIC_KEY=x docker compose run --rm bucket
```

`compose.yaml` runs MinIO (user and password `minioadmin`) on 9000, with its console on 9001; a one-shot `bucket` service makes the `pkmn-site` bucket, and the private Showdown's public `showdown-assets` sprite mirror ([The Private Showdown → Sprites and Sounds](../../showdown/explanation/showdown.md#sprites-and-sounds)), and exits. `run` starts MinIO in the background, waits for it to be healthy, runs `bucket` once, removes its container and exits with its code, so it returns 0 with MinIO left running and both buckets made. Compose reads the whole file, the Showdown services' variables included, so a plain run without `--env-file .env.local` needs `SHOWDOWN_LOGIN_PUBLIC_KEY` set to anything. The database is not a service: it is the SQLite file at `SQLITE_PATH` (step 3), which the API makes and migrates when it starts. To run a second checkout beside it, set `COMPOSE_PROJECT_NAME`, `MINIO_PORT` and `MINIO_CONSOLE_PORT` in the shell for every `docker compose` command, and give home's API ports of its own (step 3).

`docker compose down -v` stops it and deletes the bucket's files; deleting the SQLite file (step 3) clears the database.

The private Showdown's server and client are in the same file, in its `showdown` profile, which a plain `docker compose up` leaves out; [How to Run the Private Showdown Locally](../../showdown/how-to/run-showdown-locally.md) starts them, with `--env-file .env.local` and the profile on every `docker compose` command, and `SHOWDOWN_PORT` among a second stack's ports.

### 3. Set up the database

Copy `.env.example` to `.env.local` (untracked), and `home/site/.env.example` to `home/site/.env.local`. Their values fit the local stack; fill in home's `BETTER_AUTH_SECRET`, one random value as home's `INTERNAL_SECRET` and this file's `HOME_INTERNAL_SECRET`, and `OAUTH_CLIENT_SECRET`. Home's variables are in [The Root Site → Configuration](../../../home/site/explanation/site.md#configuration); locally its `TRUSTED_ORIGINS` is this site's URL and its `DEV_SIGN_IN` is `1`. This file's:

- `SQLITE_PATH`: the database file, `data/pkmn.db` (ignored by git); the API and every script make and migrate it when they open it.
- `SITE_URL`: `http://localhost:5173`, the Vite dev URL, the origin the MCP's OAuth names and checks ([The Site's MCP Server](../explanation/mcp.md)). The page calls only its own origin's `/api`, which Vite's proxy passes to the API locally and nginx on `tom`, so the API answers no CORS.
- `API_PORT`: the port the API listens on behind Vite, 8787.
- `PORT`: the port `npm start` and the container listen on (`api/_lib/server.ts`), the entry point that also runs the daily sweep; 8788 locally, so it clears home's and Vite's, and 8080 in the container. `npm run dev` does not use it.
- `DEV_SIGN_IN`: `1` lets a tournament's finalists bet on their own final in the quiz, for testing; the test sign-in itself is home's ([How to Verify the Site](verify-the-site.md)). Never set in production.
- `HOME_API_URL`: home's public API, `http://localhost:8080` locally, home's in-cluster address on `tom`. The site asks its `/api/me` and relays the page's sign-in to it ([The pkmn Site → Accounts](../explanation/site.md#accounts)).
- `HOME_INTERNAL_URL`, `HOME_INTERNAL_SECRET`: home's internal API, `http://localhost:8081` locally, and home's `INTERNAL_SECRET`. Invites, deletes, the allowlist's "Invited", the admin users read, the MCP's admin check and the scripts' users go through it.
- `HOME_SITE_DIR`: `../../home/site`, where `npm run dev` finds home's API to start beside the site. Left empty, `npm run dev` starts only the site, and home's API must be running already.
- `OAUTH_CLIENT_SECRET`: the key that signs the MCP's client IDs, a random secret of at least 32 characters; production's takes the old `BETTER_AUTH_SECRET`'s value so registered clients keep working.
- `S3_ENDPOINT`, `S3_REGION`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`: the file store; the example's point at the local MinIO and its `pkmn-site` bucket. With a second stack's `MINIO_PORT`, match the port in `S3_ENDPOINT`.
- `S3_PUBLIC_ENDPOINT`: the file store as browsers reach it, which only the presigned upload part and download URLs are signed for; empty, they are signed for `S3_ENDPOINT`, as locally ([The pkmn Site → Data and Storage](../explanation/site.md#data-and-storage)). Seeding refuses it unless it is local too.
- `SHOWDOWN_LOGIN_KEY`, `SHOWDOWN_LOGIN_PUBLIC_KEY`: the private Showdown's login key pair, PEM with newlines written as `\n` ([How to Run the Private Showdown Locally](../../showdown/how-to/run-showdown-locally.md) step 1). The site signs with the private key; the Showdown server reads the public one. Left empty, the site refuses every Showdown name.
- `SHOWDOWN_SECRET`: the secret the Showdown server sends when it asks the site for a player's league game (`/api/showdown/players/<id>`), and as its `servertoken` when it uploads a replay, the same value as the server's. Left empty, the site refuses every such ask and no league battle starts; locally, any random string, e.g. from `openssl rand -hex 24`, in the `.env.local` both read.
- `SHOWDOWN_CLIENT_URL`: the private Showdown's client, which the match page's Play and Watch links open (`https://localhost` locally). Left empty, the match page shows neither.
- `SHOWDOWN_SERVER_URL`: the private Showdown's server, which the admin routes under `/api/showdown/admin/` ask with `SHOWDOWN_SECRET` (`http://localhost:8000` locally, or the stack's `SHOWDOWN_PORT`; [The Private Showdown → The Site's Reach into the Server](../../showdown/explanation/showdown.md#the-sites-reach-into-the-server)). Left empty, those routes answer 503.

Then seed the known state:

```sh
npm run seed
```

`seed` needs home's API running (step 4 starts it; or `npm start` in `home/site/`). It makes the admin `admin` with the password `admin-password` and the test players Red and Blue, allowed, and Leaf, waiting for an admin, as identities at home through its test-user route and as rows here with the same IDs, the game "Pokémon Añil + Randomlocke" with a small stand-in zip put in the bucket, holding the game's item icons from `pkmn/games/anil/game/base/es-v4.14/Graphics/Items/` when [`anil install`](../../games/anil/how-to/install-the-game.md) has fetched the game, so its icon sheet is built as an upload's is, the game "Pokémon Z + Randomlocke" with a stand-in zip, `es-v2.19-package-v1-stand-in.zip`, under one `Pokemon Z v2.19/` folder, shaped as `z release` builds one, holding a five-item `PBS/items.txt` (Flor Rep. Pequeña, Poción, Mini Seta, Perla, Caramelo Raro), read as an upload's is so the gym reward builder lists them, six small maps and their wild tables the seed writes in Ruby's Marshal format (`Data/MapInfos.rxdata`, `Data/Map001.rxdata` to `Map006.rxdata` and `Data/encounters.dat`: Pueblo Lienzo with an item ball, a TM and a hidden item, a Casa inside it with a Mega Stone and an NPC's gift, Ruta 1 with two item balls, a touch-triggered pickup and a wild table, Cueva Pasaje with a wild table alone, Ruta 2 with an event's wild battle alone, and Torre with an empty table) read as an upload's are, so `/series/3/items` shows 6 items on 3 maps and 3 maps with wild Pokémon, and, as its stand-in package release, a `mkxp.json`, series 2's default `z_settings.json` and a `z_release.json` naming build `es-v2.19`, package version 1 and both files with their hashes and sizes (skipped when that game exists), Series 1 running on the Añil game, on the daytime route, with Red and Blue as its players, eleven milestones, the rules of `docs/pkmn/series/1/reference/rules.md` and two league rounds, Red beating Blue 2–1 at Gym 1, its three games recorded through the match module, game 1 with a stored Showdown battle: a small stand-in log of Red beating Blue in the bucket, its `showdown_battle` row, and the game's replay link to it when `SHOWDOWN_CLIENT_URL` is set (the row and log are skipped when that battle is stored), and an uploaded free replay, `gen9serie1amistoso-1`, a stand-in log of Blue beating Red with its row and no match (skipped when stored), and Blue against Red to play at Gym 2 (skipped when series 1 has a round), a Pokémon League try of Red's with 2 combats won (skipped when Red has a try in series 1), on three fixed species with no team, and, when `pkmn/site/saves/` (gitignored) holds a save zip, a snapshot for Red from the first one, at the milestone its save suggests or else Hall of Fame, through the same pipeline as an upload, and beside it, at the milestone before, a copy of that snapshot with its last permafainted Pokémon alive again and an hour less play time, so Red's series page shows a Pokémon fallen between two milestones; it skips both when Red already has a snapshot. Then Series 2, finished, on the night sky, with Red and Blue as its players and the same milestones and rules, with no settings, so its tournament is played as series 1's is, holding, when Red has a Series 1 snapshot, a copy of the latest at its Tournament with two hours more play time and the lives clause on at 2 of 3 lives, so Red's profile sums two series, and, when Red has that Tournament snapshot, its tournament: Blue gets a copy of the snapshot at Tournament, the tournament is opened with Red and Blue, each player's "Series 2 tournament" is filled with their snapshot's first eight Pokémon (fewer when it holds fewer), the first given another of its abilities and the Adamant nature (Modest when it is Adamant), and locked, so the spending Series 2 keeps on the site (Series 1 keeps it in the game) shows, and the tournament is started, their final to play; it skips Series 2 when it exists, and its tournament when it has one. When that Tournament snapshot holds eight Pokémon or more, it also plays the final to game 2's bans: in game 1 Red bans the first of Blue's eight and Blue the second of Red's, each brings the first six left, and Red wins it through the match module, so game 2's bans are open with Red barred from banning Blue's first again; it skips this when the final has a ban or a six. Red's locked tournament team is then marked fixed by `admin` at the seed's time, so a team page shows an admin's fix; it skips this when that team is already marked. When Red has a Series 1 snapshot and no team, it also makes Red a "Seed team" of that snapshot's Pokémon that were the save's first three party members (the export shuffles them, so the seed reads the party from the zip). With the Seed team and no set of Red's, it gives Red a "Seed set" for that team's first member, its current ability, in-game nature and moves, and links the member to it, and, with no custom tag of Red's, a "Seed tag" that it puts with Lead and Hazard setter on that member. When Red has a Series 1 snapshot and Series 2 has no live quiz yet, it also adds Ethan, Lyra and Kris, allowed test players, to Series 2, gives Red, Blue, Ethan, Lyra and Kris snapshots at Gym 2, Gym 5, Gym 7, Victory Road, Hall of Fame and Tournament made from Red's with play time, battles, Pokédex, badges, money, fallen, friendship, balls, mints, catch levels and bag varied per player (keeping any that exist), and plays Series 2 a finished live quiz from them with every player answering, so its Wrapped is open, its series page names a quiz champion, and a new quiz can be hosted on varied data; and, for the [feed](../explanation/feed.md), events of every kind for Red and Blue in Series 1 over the last eleven days, enough for four of the feed's pages, with Red's gyms 1 to 4 and Blue's 1 to 3, a shiny Swablu and an Absolite not yet owned among the older ones, a trainer beaten, El Arma Definitiva entered, a Pokémon League fight won and one lost, and the credits among them, which the feed does not draw, though it draws the lost fight's blackout and Red's PC submitted for the tournament, counted back from the seed's run (a group of five captures with another player's interleaved, a capture after a death and one after a gap over 45 minutes), with reactions from Blue, Red and the admin, so `/` shows the feed. Last, Series 3, finished, on the daytime route, on the Pokémon Z game, its league on Showdown's Gen 7 doubles, four brought and Z-Moves banned (`series.showdown`), its ingestion `automatic`, so it takes [the sync](../explanation/games.md)'s uploads, with Red and Blue as its players, the milestones Gym 1, Gym 2, Cámaras de Reflexión (the checkpoint), El Arma Definitiva (the League's door), Epílogo and Tournament (the tournament), where the game's milestones land, with no milestone marked Round, so it has no round, Series 1's rules and pool, series 2's default settings as its versions 1 and 2, so a player's zip carries version 2 where the release holds 1, Red's key (`player_key`, its id `seed-key-red-id` and its secret `seed-key-red`) with a small synced state of Red's in `player_state`, Ruta 1 and Ruta 2 among its used maps, on package version 1 and no minimum, flagged as running settings version 1 after an answer named version 2, so Red's admin page for their game shows the old-settings flag, and Red's extra file `Graphics/Characters/follower.txt` under `extras/<series id>/<Red's id>/`, so Red's download from `/series/3` carries both and Blue's makes Blue's key (skipped when Series 3 exists), Hidden test, series 4, a [hidden test series](../explanation/series.md) running beside Series 1 on the night sky, on the Pokémon Z game, its ingestion `automatic`, with Red alone as its player, the milestones Gym 1, Gym 2, Cámaras de Reflexión, El Arma Definitiva and Epílogo, Series 1's rules and pool, series 2's default settings as its version 1, Red's key (its id `seed-key-red-hidden-id` and its secret `seed-key-red-hidden`) with the same small synced state, one capture of Pikachu and Red's gyms 1 to 4 over the last four days, which the feed draws with Pokémon Z's own badges and, like the series' pages, shows Red and the admins alone, so Blue's feed leaves it out and `GET /api/series/4` answers Blue 404 (skipped when series 4 exists), and Exam test, series 5, another hidden one on the same game with the [rules exam](../explanation/series.md) on, two questions, rules of its own in both languages, series 2's default settings as its version 1, and Red alone, who has not passed it (skipped when series 5 exists). The seed refuses a `SQLITE_PATH` outside `pkmn/site/data/` and an `S3_ENDPOINT` whose host is not `localhost` or `127.0.0.1`, and so does the league import unless `LEAGUE_TARGET` is `production` (`requireLocal` in `scripts/target.ts`). To make a real admin instead, `npm run admin:create <name>` in `home/site/` asks for the password twice; it refuses a name already taken and a password under 8 characters, and the admin's row here is made on their first visit. Every script reads `.env.local`; a variable already set in the shell wins over it.

After changing `DEFAULT_SETTINGS` in `shared/series-settings.ts`, run `npm run default-settings` to write the package's default settings file again ([Site Series](../explanation/series.md#settings), "Settings"). After changing the package's `official.json`, run `npm run draw-totals` to write `shared/draw-totals.ts` again, which needs the game's scripts extracted by `z install` ([Site Series](../explanation/series.md#settings), "Settings"). After changing a Mega Stone in the package's `official.json`, run `npm run mega-stones` to write `shared/mega-stones.ts` again ([Site Feed](../explanation/feed.md)). After changing its `legendaries`, run `npm run legendaries` to write `shared/z-legendaries.ts` again and press Re-read items on the Pokémon Z game's card ([Site Games](../explanation/games.md#items-on-maps), "Items on maps"). When `@pkmn/img` or `@pkmn/dex` changes version, run `npm run sprite-feet` to measure every Gen 5 sprite's feet into `src/feed/sprite-feet.json` again, which fetches each sprite from Showdown's host ([Site Feed](../explanation/feed.md)), and `npm run base-forms` to write `src/analysis/base-forms.json`, the base-form IDs `@pkmn/img` has no sprite for, again ([The pkmn Site → Decisions](../explanation/site.md#decisions)). After changing `TRAINERS_BY_STRETCH` in `shared/trainer-stretches.ts`, run `npm run trainer-stretches` to write the package's copy, `pkmn/games/z/src/z/package/data/trainer_stretches.json`, again ([Package Design → The Points Left](../../games/z/explanation/package-design.md#the-points-left)). After changing what the package's random Pokémon, items, moves or TMs can be, run `z check random-items`, which fails and names the `z-draws.json` it wrote, and `npm run z-draws -- <that file>` to write `shared/z-draws.ts` again. After the package closes or shuts another event (`ZClosed::EVENTS`, `ZClosed::STATUES` or `SHUT_EVENTS` in `pkmn/games/z/`), change `shared/z-closed.ts` to match, run `z check closed` to see that they agree, and press Re-read items on the Pokémon Z game's card ([Site Games](../explanation/games.md#items-on-maps), "Items on maps").

After changing `api/_lib/schema.ts`, write the next migration with `npm run db:generate`, check the migrations with `npx drizzle-kit check`, read the new SQL, and commit the new files in `drizzle/`. A migration holding `__new_` rebuilds a table: read it for what its rebuild drops (its triggers, which the API recreates at start for the league clock) and for child rows. The API applies new migrations to its file when it starts, with foreign keys off, and refuses to start if one leaves a broken foreign key. Never run `drizzle-kit migrate` or `drizzle-kit push` against a real file: they rebuild with foreign keys on and delete child rows ([The pkmn Site → Decisions](../explanation/site.md#decisions)). A migration only goes forward: to undo a change, generate another.

### 4. Run it locally

```sh
npm run dev
```

Vite starts the API itself (`scripts/dev-api.ts` under `tsx watch`, on `API_PORT`, restarting on changes) and, with `HOME_SITE_DIR` set, home's API from that folder with home's own `.env.local` (`home api listening on` and `home internal api listening on` in its output), proxies `/api` to the site's API, prints the local URL, and stops both when it stops. Every page but `/admin` asks a signed-out reader to sign in, and players sign in locally with the test sign-in ([How to Verify the Site](verify-the-site.md)). A signed-in player lands on the feed at `/`, a series is at `/series/<n>`, every series is at `/series`, a player's profile at `/players/<player id>` (the header's name opens one's own), their journey and fallen at `/players/<player id>/series/<n>`, their PC at `/players/<player id>/series/<n>/pc` (the header's PC tab opens one's own), a series' ability and move search at `/series/<n>/search`, a finished series' live quiz at `/series/<n>/quiz`, the teams at `/teams` and each team at `/teams/<id>`, admins sign in at `/admin`, the allowlist is at `/admin/players`, the games are at `/admin/games` and the series are at `/admin/series`. A series page's Upload button takes a save zip as a snapshot.

### 5. Run the gate

```sh
npm run gate
```

It runs `tsc -b` and then oxlint over `api/`, `scripts/` and `shared/` (`.oxlintrc.json`), which refuses a database query that is never run, and must pass before a change is done; the site has no tests, so check a change by running it (step 4), driving it in a browser as [How to Verify the Site](verify-the-site.md) says.

### 6. Set up production (once)

Production runs on `tom`, in the namespace `pkmn`: its manifest, image automation, secrets and data are in [How to Run the Site's API on tom](run-the-api-on-tom.md), and admins live at home ([How to Run the Root Site's API on tom](../../../home/site/how-to/run-the-api-on-tom.md), step 1). The file store is on `tom` too.

Production's files are in the bucket `pkmn-site-enbraile` of `pkmn-files`, the store beside the API in the namespace `pkmn`, at `files.pkmn.enbraile.vip` for browsers ([The pkmn Site → Data and Storage](../explanation/site.md#data-and-storage)). Its manifest, `homelab/apps/tom/pkmn-files.yaml` in `dloez`, sets everything: a `setup` container makes the bucket, the API's user limited to it, and its CORS rule, which lets browsers upload to it and download from it straight: `PUT`, `GET` and `HEAD`, any header, exposed header `ETag`, max age 3600, origin `https://pkmn.enbraile.vip`, and nothing else. Its keys are in the 1Password item `Enbraile - Pkmn Files`. A preflight answers `200` for the allowed origin and `403` for any other:

```sh
curl -s -o /dev/null -w '%{http_code}\n' -X OPTIONS -H 'Origin: https://pkmn.enbraile.vip' -H 'Access-Control-Request-Method: PUT' https://files.pkmn.enbraile.vip/pkmn-site-enbraile/x
```

### 7. Deploy

Push to `main`. A push touching `pkmn/site/` or a series' rulebook (`docs/pkmn/series/*/reference/rules*.md`) runs `.github/workflows/pkmn-api.yml`: the gate, then the API's and the frontend's images, which Flux's image automation `enbraile-production` in `dloez` rolls out within minutes ([How to Run the Site's API on tom → Get the images](run-the-api-on-tom.md#2-get-the-images)). The API's new pod applies any new migration and becomes ready before the old one ends, so a deploy has no gap and a migration must work with the previous release's code ([The pkmn Site → Decisions](../explanation/site.md#decisions)). `kubectl -n pkmn rollout status deploy/pkmn-api` and `deploy/pkmn-web` follow it. A branch other than `main` builds nothing and has no preview: check it on the local stack.

The rules page updates in two ways. "What the game enforces" is the site's own text (`pkmn/site/src/rules/text.ts`), so a deploy is enough, and a package rule changed in `rules.md` has to be written there too. "What you must respect" is stored on the series, for series 2 the Player Rules alone, and a deploy never changes it: when that text changed, once the deploy is out, open the series at `/admin/series/<id>`, press "Load the rulebook" in Rules, then Save and confirm ([Site Series](../explanation/series.md#the-bundled-rulebooks), "The bundled rulebooks").

### Import series 1's league

Series 1's rounds, results, league round teams, Pokémon League tries and hatched eggs come across once from the Trainer League app's dump ([Site League](../explanation/league.md)). Unzip the dump the owner handed over into `pkmn/site/saves/league-export/` (gitignored), then from `pkmn/site/`:

```sh
npm run league-import
```

On the local stack, it makes the accounts Vicky, Dloez, Javi, Inop, Tole and Elfo as allowed test players where they are missing, adds them to series 1, replaces series 1's rounds, matches and Pokémon League tries with the dump's, makes a game of each replay from its Showdown log in the dump, a locked Any Pokémon team for each side of each match from its league round paste (Elfo, with no team for the unplayed Elfo v Javi, gets his league round team once his Gym 7 snapshot exists), and an Any Pokémon team of each try's paste, writes each player's hatched count from the app as an override that a snapshot they upload afterwards takes over, leaving alone a count an admin set, and prints what it wrote, the hatched counts and whose admin-set count it kept, the standings, any player whose points, wins, losses or games differ from the app's, anything a try's paste or a match team leaves out (nothing in the dump's: every try keeps its randomized abilities and moves), and any replay or match whose replays disagree with the app (today only round 3's Elfo v Dloez, whose fainted read 17–11 from its replays against the app's 0–0). Running it again replaces series 1's league with the dump's: every round and Pokémon League try of series 1, and with the rounds their matches, games and teams, so what the site has made of them since is gone, tries logged there, an admin's try edits, fixes to a league round team or an imported try's team, and round games recorded or fixed; series 1's tournament, its snapshots and an admin-set hatched count stay. That makes it a full import only. On the local stack, where nothing the site made needs keeping, a rerun is also how a stack's matches get their games after the league's games migration drops the old replay links. It refuses any database or store off the local stack, unless `LEAGUE_TARGET` is `production`, its production mode below. Each imported player signs in on the local stack through the test sign-in, `/api/auth/dev/sign-in?username=<name>` with `vicky`, `dloez`, `javi`, `inop`, `tole` or `elfo`.

For production, the import runs a single time (it ran on 2026-10-29, and once more on 2026-10-30, by the owner's word, to bring the league round teams across from their pastes, [Site League](../explanation/league.md)), after that deploy has migrated the production branch: it is not run again, since a rerun would wipe the league the site has kept since. Elfo v Javi, unplayed in the dump, is entered on its match page by an admin once the owner says it is played. It makes no account there: it maps the six to their own Discord accounts.

1. Write `pkmn/site/saves/league-users.json` (gitignored) with each app player's Discord user ID, the one an admin invites by (Discord's Copy User ID, with Developer Mode on):

   ```json
   {
     "Vicky": "<Discord user ID>",
     "Dloez": "<Discord user ID>",
     "Javi": "<Discord user ID>",
     "Inop": "<Discord user ID>",
     "Tole": "<Discord user ID>",
     "Elfo": "<Discord user ID>"
   }
   ```

2. From `pkmn/site/`, with `LEAGUE_TARGET=production` set in the shell, against production's database: in 2026-10 that was the direct connection string of Neon's production branch, in `DATABASE_URL`. Production is a SQLite file on `tom` since 2026-12-08 and Neon's projects were deleted the same day; the script opens `SQLITE_PATH`, and the API's image carries no league import.

It prints what the local run prints, the import "through the production map". It stops before writing anything, naming the player, when the map leaves one out or no account has their Discord user ID: invite them at `/admin/players` with that ID, or fix the map, and run it again. The import writes no file to the bucket and makes no session, so the `S3_*` variables and `BETTER_AUTH_SECRET`, which the script needs set to start, can stay the local ones from `.env.local`. Then check series 1's league against the app (rounds, results, replays, standings, Pokémon League tries, eggs and every league round team) before retiring the Trainer League app.

### Rebuild a game's item icons

A game's item icon sheet and its item list (`game.items`, which the settings form's gym reward builder and the rules page's reward names read) are built when its zip is uploaded ([Site Games](../explanation/games.md)). For a zip uploaded before the sheet or the list existed (every game uploaded before 2026-12-15 has no list until this runs, so run it once on production after deploying that change; run it once more after deploying the change that gave each item its English name, the same day, since a list read before it holds only the Spanish names and the English site shows those until it runs), or to rebuild them all, run from `pkmn/site/` with the environment's `SQLITE_PATH` and `S3_*` variables set in the shell (a shell variable wins over `.env.local`):

On production, use the game card's **Re-read items** ("Releer objetos") at `/admin/games`, below, which rebuilds the sheet, the item list and the list of Pokémon, moves and abilities from the stored zip as an admin action; locally the same runs for every game with:

```sh
npm run item-icons
```

It prints each game's icon count, or that its zip holds no item icons; the item list is rebuilt beside it. Each game gets a new icon sheet, so a browser that cached the old sheet's index (five minutes) asks for the deleted sheet and draws no item icons until it reloads after that.

### Read a game's items on maps again

Where a game's items lie is read when its zip is uploaded ([Site Games](../explanation/games.md#items-on-maps), "Items on maps"). Read them again for every game whose zip is of a known base build after deploying the change that added the maps with wild Pokémon (2026-12-15): rows read before it lack each map's `wild`, and the items page refuses them. For a zip uploaded before that was read, such as production's Pokémon Z, or to read one again:

1. Sign in as an admin and open `/admin/games` (`https://pkmn.enbraile.vip/admin/games` in production).
2. On the game's card, press **Re-read items** ("Releer objetos", "Re-read maps" until 2026-12-15, when it took on the item list and icon sheet too). It reads the items on maps again, and the item list and icon sheet, and starts drawing the listed maps' art after it answers ([Site Games](../explanation/games.md#map-art), "Map art"). It is off on a game whose zip is of no known base build, which holds no items on maps.

The button then reads "Read again" for four seconds and the count shows under "Items on maps", its box green meanwhile. When the read fails it says "No maps could be read from the game's zip" and the count reads "None found": the game's items page is down until a read succeeds, so press it again once the zip is readable, or upload the zip again. The card's Map art reads "Drawing…" while the art is drawn, over a minute for Pokémon Z on `tom`, or about a second when nothing the art is drawn from changed, and then the maps drawn; reload the page to see it change. Until it is drawn, or if it fails, which the API logs as "map art for game <id> failed", each map shows its grid of tiles. Read the items again once after deploying the change that added map art (2026-12-18), so production's games get their art and each item its event's id.

### Refresh the Spanish game text

After an `@pkmn/dex` upgrade, or to pick up PokeAPI's newer names, refresh the Spanish game data in `src/i18n/es/` ([The pkmn Site → Languages](../explanation/site.md#languages)). From `pkmn/site/`, with a network connection:

```sh
npm run dex-es -- names                   # rebuilds names.json from PokeAPI's CSVs and names.extra.json
npm run dex-es -- pending pending.json    # writes every description that is new or whose English changed
```

`names` prints, per kind, how many names stay English; add a missing official name to `names.extra.json` and run it again. Translate `pending.json`'s values into Spanish, keeping its shape, IDs and every mechanic, and with the official names from `names.json`, then fold them in, which also records the hash of each English source:

```sh
npm run dex-es -- apply translated.json
```

`apply` drops descriptions the dex no longer has. Run `pending` again to see zero left, then the gate, and commit `src/i18n/es/`.

### Sweep the bucket now

The API's own process runs the sweep every day at 04:00 UTC ([The pkmn Site → Data and Storage](../explanation/site.md#data-and-storage)). To run it at once:

1. Sign in as an admin and open the admin overview, `/admin` (`https://pkmn.enbraile.vip/admin` in production).
2. On the File store card, press **Sweep now**.

The card reads "Deleted <n> files, kept <m>" over the keys it deleted, or "Nothing to delete; kept <m> files". It deletes only objects over a day old that no row names, as the daily run does. Locally, `npm run sweep` from `pkmn/site/` runs the same sweep from a shell against the environment's `SQLITE_PATH` and `S3_*` variables and prints the same answer as JSON.

### Wipe the imported data

When the snapshot format changes in a way old snapshots cannot follow, the imported data is wiped and players upload again. From `pkmn/site/`, with the environment's `SQLITE_PATH` and `S3_*` variables set in the shell:

```sh
npm run wipe-imports            # prints the database file and bucket it would wipe
npm run wipe-imports -- --yes   # deletes every team, save and snapshot, and every file under saves/
```

It keeps the accounts, the allowlist, the games with their zips and icons, and the series with their players and milestones. For production that is the file on `pkmn-api-data` and the store's `pkmn-site-enbraile`, though the production image does not carry this script. It cannot be undone, short of restoring Longhorn's nightly backups of `pkmn-api-data` and `pkmn-files-data`.

### 8. Roll back

Revert the commit and push, which builds the images again and Flux rolls them out. A migration is not rolled back: a schema change is undone by a new forward migration, and lost data comes back from Longhorn's nightly backup of `pkmn-api-data` (`dloez`'s `docs/homelab/how-to/test-tom-restore.md` shows the restore).

### Refresh the export's data

Only when the game build, the mod's data (`pkmn/games/anil/src/anil/mod/`) or Showdown's item list changes, the owner regenerates the save export's `api/_lib/export/data.json` ([Save Export → Data Shipped With the Export](../explanation/save-export.md#data-shipped-with-the-export)). It reads the mod and the game files in `pkmn/games/anil/game/`, which [How to Install the Game](../../games/anil/how-to/install-the-game.md) fetches, and downloads Showdown's `data/items.ts`, so it needs a network connection. From the repository root:

```sh
uv run pkmn/games/anil/generate_export_data.py
```

It prints its counts and whether it wrote `data.json`, which it rewrites only when it changed. Commit and push it: it reaches the site with the next deploy.

## Verification

- Signed in, `https://pkmn.enbraile.vip` shows the feed, and `/teams` lists the teams.
- At `/admin/series`, an admin creates a draft, sees its checklist list what is missing, fills it in until Start enables, and starts it; its players then open it at `/series/<n>`, read its rules and download its game, and an allowed player outside it sees no Download. `curl -s -o /dev/null -w '%{http_code}' https://pkmn.enbraile.vip/api/admin/series` prints `401`.
- `/admin` signs an admin in with the password `admin:create` set, refuses a wrong one with "Wrong username or password", and signs out.
- `curl -s -o /dev/null -w '%{http_code}' 'https://pkmn.enbraile.vip/api/auth/dev/sign-in?username=x'` prints `404`.
- At `/admin/games`, an admin creates a game, uploads its zip, sees its size and date after a reload, and downloads a file of the same size; with the zip `uv run z release` builds as Pokémon Z's, the card's "Package release" box shows its package version, build, commit and package files, while a zip whose `z_release.json` names another build, or gives a file a hash its bytes do not have, is refused; `curl -s -o /dev/null -w '%{http_code}' https://pkmn.enbraile.vip/api/games` prints `401`.
- Signed out, `https://pkmn.enbraile.vip` shows the sign-in page. Signing in with Discord as someone new shows the waiting page; an admin allows them at `/admin/players`, and their reload shows the feed; removed, their reload shows the waiting page again. Let in and added to the running series at its form, `/series/<n>` opens on the series for them straight away, with no upload asked first. Invited at `/admin/players` by their Discord user ID before they sign in, someone new lands straight on the feed instead, under the name Discord gives them. `curl -s -o /dev/null -w '%{http_code}' https://pkmn.enbraile.vip/api/players` prints `401`.
- `curl -sI https://pkmn.enbraile.vip` answers `200` with `cache-control: no-cache`, from nginx on `tom`, and `curl -sS https://pkmn.enbraile.vip/api/health` answers `{"ok":true}`.
- After a push, the page loads a new `/assets/index-*.js` bundle carrying the change.
