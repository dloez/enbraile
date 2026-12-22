# How to Verify the Site

Check a change to `pkmn/site/` end to end on the local stack: drive the real site in a browser through the Playwright MCP server, signed in as a test player or an admin, then read what landed in the SQLite database and in the MinIO bucket. A change to the API, the schema or shared logic alone skips the browser: call its routes with `curl` as a test player (the test sign-in's cookie) or an admin, then read the database and the bucket the same way. This is a driver, not a test runner: nothing it does is saved as a test or runs in the gate. Why the site is checked this way is in [The pkmn Site → Decisions](../explanation/site.md#decisions); the `verify-site` skill (`.claude/skills/verify-site/SKILL.md`) points an agent here.

## Prerequisites

- The local stack running, migrated and seeded, and `npm run dev` serving the site and, beside it, the root site's API, with `DEV_SIGN_IN=1` in `home/site/.env.local` ([How to Run and Deploy the Site](run-and-deploy-the-site.md), steps 2 to 4).
- Claude Code started from the repository root, so it loads the root `.mcp.json`, which pins `@playwright/mcp` and runs it headless and isolated, with `WAYLAND_DISPLAY` empty so Chromium on WSL never waits on a wedged Wayland compositor.
- The browser binary, downloaded once per machine into `~/.cache/ms-playwright/`, with the version `.mcp.json` pins:

  ```sh
  npx @playwright/mcp@0.0.83 install-browser chrome-for-testing
  ```

## Steps

### 1. Sign in

- **As an admin:** open `http://localhost:5173/admin` and sign in as `admin` with the password `admin-password`, typing into the Username and Password boxes and pressing "Sign in"; the page shows "Admin" and "Sign out".
- **As a test player:** open `http://localhost:5173/api/auth/dev/sign-in?username=<name>` with `red`, `blue` or `leaf`. The site relays it to home's test sign-in, which starts a session for that player and redirects to the site's `/`. Red and Blue are allowed and land on the feed, the home page; Leaf is not, and lands on the waiting page until an admin allows them at `/admin/players`. It refuses an admin or an unknown name with 404, and does not exist at all unless home's `DEV_SIGN_IN` is `1`.
- **Signed out:** every page but `/admin` shows the sign-in page. Discord sign-in works only with home's `DISCORD_*` variables set to the real application and home's callback registered in it, so locally a player signs in with the test sign-in.

Each sign-in replaces the browser's session cookie, so one browser is one user at a time. For two users at once, such as two players on the [private Showdown](../../showdown/how-to/run-showdown-locally.md), open a second context with `browser_run_code_unsafe` (`page.context().browser().newContext({ ignoreHTTPSErrors: true })`, which also accepts the local client's certificate), and sign each one in. The browser's profile lives in memory and starts empty whenever the MCP server restarts.

### 2. Drive the flow

Navigate to the page, read it with `browser_snapshot` (the accessibility tree, with a `ref` per element), and act on elements by passing that `ref` as the `target` of `browser_click`, `browser_type` or `browser_fill_form`. Wait for content with `browser_wait_for` before reading a page that loads data. Take `browser_take_screenshot` only when the question is visual, always with a `filename` under `.playwright-mcp/` (gitignored), and use `browser_resize` to 390×844 for the phone layout. `browser_console_messages` and `browser_network_requests` show errors and the API calls a page made.

### 3. Read the database

From `pkmn/site/`, with Node and the site's own driver, since no `sqlite3` command is installed:

```sh
node -e 'console.table(new (require("better-sqlite3"))("data/pkmn.db").prepare(process.argv[1]).all())' '<SQL>'
```

It reads the file the running API has open; a write (an `update`) goes through `.run()` in place of `.all()`. Identities, sessions and accounts are in home's file, `../../home/site/data/home.db`, read the same way; the site's `user` has `name`, `admin` and `allowed` but no `username`. Times are milliseconds since 1970, booleans `0` or `1`, and a snapshot's `data`, `world`, `missing` and `tm_rolls` are JSONB, read as text through `json(data)`.

For example, the sessions and whose they are, in home's file:

```sh
node -e 'console.table(new (require("better-sqlite3"))("../../home/site/data/home.db").prepare(process.argv[1]).all())' 'select u.name, u.admin, s.created_at from session s join "user" u on u.id = s.user_id order by s.created_at'
```

### 4. Read the bucket

```sh
docker compose exec -T minio sh -c 'mc alias set l http://localhost:9000 minioadmin minioadmin >/dev/null && mc ls --recursive l/pkmn-site'
```

`mc stat` and `mc cat` on a `l/pkmn-site/<key>` path show one object. A game's zip is under `games/<game id>/`, and the `game` table's `file_key` names the current one; a zip `z release` built carries its package release inside it, kept as `release_manifest`. A player's extra files are under `extras/<series id>/<player id>/`, named by no row. A save zip is under `saves/<series id>/<player id>/`, and each `snapshot` row's `file_key` names the one it holds and its `rolled_key` the rolled zip it hands back, beside it as `<uuid>-rolled.zip`; the snapshots and whose they are:

```sh
node -e 'console.table(new (require("better-sqlite3"))("data/pkmn.db").prepare(process.argv[1]).all())' 'select u.name, m.name, s.pokemon, s.fainted, s.file_key, s.rolled_key from snapshot s join save v on v.id = s.save_id join "user" u on u.id = v.user_id join milestone m on m.id = s.milestone_id'
``` `mc ls --incomplete --recursive l/pkmn-site` lists the multipart uploads still open, which a finished or abandoned upload leaves none of. MinIO drops open uploads when its container is killed, so read this before restarting it.

### 5. Reset

Stop `npm run dev` first: an API left running keeps serving the deleted file. Then, from `pkmn/site/`:

```sh
rm -f data/pkmn.db data/pkmn.db-wal data/pkmn.db-shm ../../home/site/data/home.db ../../home/site/data/home.db-wal ../../home/site/data/home.db-shm
docker compose down -v
SHOWDOWN_LOGIN_PUBLIC_KEY=x docker compose run --rm bucket
```

Then start `npm run dev` again, which starts home's API too, and run `npm run seed` once it prints `API on` (the seed makes its users through home). This wipes both databases and the bucket and brings back the seeded state. Wiping only one of the two files would leave the site's rows and home's identities with different IDs.

## Verification

Read only the page of the area the change touches, and check the items the change can reach.

| Area | Covers |
|------|--------|
| [Accounts](verify-accounts.md) | Sign-in, admins, the allowlist and players |
| [The Feed](verify-feed.md) | The home page's feed |
| [The Items Page](verify-items.md) | A series' items page and what is read from the game's zip |
| [Games and the Sync](verify-games.md) | Uploads, the package release, each player's build, the sync and admin actions |
| [Series](verify-series.md) | The series pages, rules, exam, gates, hidden series, settings and Wrapped |
| [PCs and Players](verify-pc.md) | Snapshots, the PC, player pages and search |
| [Teams](verify-teams.md) | The team list, the team page, saved sets, tags and Compare |
| [The League](verify-league.md) | Rounds, matches, bans and picks, the tournament and Pokémon League tries |

## Troubleshooting

| Problem | Fix |
|---------|-----|
| `Browser "chrome-for-testing" is not installed` | Run the install command in Prerequisites; a new `@playwright/mcp` pin needs its own browser build. |
| Every browser call hangs, screenshots above all | `.mcp.json`'s `WAYLAND_DISPLAY` was dropped; restore it and reconnect with `/mcp`. `wsl --shutdown` from Windows repairs a wedged compositor. |
| `browser_type` or `browser_click` says the input is invalid | They take the element as `target`, the `ref` from the latest snapshot; refs change whenever the page re-renders. |
| A snapshot taken right after navigating is empty | The page had not rendered yet; `browser_wait_for` its heading first. |
| Going offline (Chrome DevTools Protocol's `Network.emulateNetworkConditions`) does not break an upload's part already on its way | Offline only fails requests that start while it lasts. To cut parts mid-way, slow the upload with the same call's `uploadThroughput` and run `docker compose restart -t 0 minio` while it runs; `docker compose stop -t 0 minio` leaves a port that accepts no connection, as a dropped network does. |
| `browser_file_upload` refuses a file "outside allowed roots" (a save zip in another checkout's `pkmn/site/saves/`) | Serve the folder over HTTP (`python3 -m http.server <port> --bind 127.0.0.1` in it), then in `browser_run_code_unsafe` fetch the file and pass it to `setInputFiles` as `{ name, mimeType, buffer }` on the dialog's `input[aria-label="Save zip or export"]`; the code runs in Playwright's process, which has `fetch` but no `import`. |
| A `page.route` stub keeps answering after `page.unroute` | `unroute` only removes a route given the same matcher object; `page.unrouteAll()` removes every one. |
| Port 9000, 8787, 8080, 8081 or 5173 is taken | Run a second stack as [How to Run and Deploy the Site](run-and-deploy-the-site.md) step 2 says, and start Vite with `npm run dev -- --port <port> --strictPort`, with `SITE_URL`, home's `TRUSTED_ORIGINS` and the URLs above on that port, and home's `PORT` and `INTERNAL_PORT` matched by the site's `HOME_API_URL` and `HOME_INTERNAL_URL`. |
| Every page says sign-in is unavailable, or `npm run seed` fails with `fetch failed` | Home's API is not running: `npm run dev` starts it only when `HOME_SITE_DIR` names `home/site/` and that folder has a `.env.local` and its `node_modules`. |
| The admin sign-in or the test sign-in answers 403 `Invalid origin` | Home's `TRUSTED_ORIGINS` does not list the page's origin, such as `http://localhost:5173`. |
