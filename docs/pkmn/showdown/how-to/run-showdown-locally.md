# How to Run the Private Showdown Locally

Run the private Showdown's server and client beside the site's local stack, and sign in to it with a site account. How it works is in [The Private Showdown](../explanation/showdown.md).

## Prerequisites

- The site's local stack set up as [How to Run and Deploy the Site](../../site/how-to/run-and-deploy-the-site.md) steps 1 to 3 say, with `.env.local` in `pkmn/site/`.
- Docker with Compose and Buildx, and network access to GitHub for the first build.
- Port 443 free on the machine, and the server's port (8000, or `SHOWDOWN_PORT`).

## Steps

### 1. Make the login key pair

From `pkmn/site/`, once per checkout:

```sh
openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:2048 -out /tmp/showdown-login.pem
openssl pkey -in /tmp/showdown-login.pem -pubout -out /tmp/showdown-login.pub
printf 'SHOWDOWN_LOGIN_KEY=%s\nSHOWDOWN_LOGIN_PUBLIC_KEY=%s\n' \
  "$(awk '{printf "%s\\n", $0}' /tmp/showdown-login.pem)" \
  "$(awk '{printf "%s\\n", $0}' /tmp/showdown-login.pub)" >> .env.local
rm /tmp/showdown-login.pem /tmp/showdown-login.pub
printf 'SHOWDOWN_SECRET=%s\nSHOWDOWN_CLIENT_URL=https://localhost\nSHOWDOWN_SERVER_URL=http://localhost:8000\n' "$(openssl rand -hex 24)" >> .env.local
```

Each key goes on one line, with its newlines written as `\n`. The site signs with `SHOWDOWN_LOGIN_KEY`; the server checks with `SHOWDOWN_LOGIN_PUBLIC_KEY`. `SHOWDOWN_SECRET` is the secret the server sends when it asks the site for a player's league game, read by both from the same file, and the secret the site sends when it asks the server (`SHOWDOWN_SERVER_URL`, the server's port, `SHOWDOWN_PORT` for a second stack) about who is online and its battles ([The Site's Reach into the Server](../explanation/showdown.md#the-sites-reach-into-the-server)). `SHOWDOWN_CLIENT_URL` gives the match page its Play and Watch links ([League Battles](../explanation/showdown.md#league-battles)). All of it stays in `.env.local`, which git ignores; without the secret, signing in works but no league battle starts.

### 2. Start the server and the client

From `pkmn/site/`:

```sh
docker compose --env-file .env.local --profile showdown up -d --wait --build
```

The first build fetches both upstream repositories at their pinned commits and builds the client's dex data, a few minutes; later builds reuse the cache. It starts the site's MinIO too, and adds:

- `showdown`, the server, on `SHOWDOWN_PORT` (8000), checking assertions against the site's key, with `SHOWDOWN_CLIENT_HOST` `localhost` so an uploaded replay's link is `https://localhost/replays/<id>`;
- `showdown-client`, the client at `https://localhost`, on port 443, whose `/~~enbraile/action.php` goes to the site's `/api/showdown/action.php` on `API_PORT` (8787) on the host, and whose `/sprites/` and `/audio/` go to MinIO's `showdown-assets` bucket.

At start the server asks the site's API for every series' formats ([Series Formats](../explanation/showdown.md#series-formats)); started before `npm run dev` (step 3), it starts with none and asks again every 30 s.

The bucket starts empty. Fill it once per stack with [How to Mirror Showdown's Sprites and Sounds](mirror-showdown-assets.md) step 2; until then battles and replays play without sprites or sound. Deleting the stack's data with `down -v` empties it again.

`--env-file .env.local` hands Compose the public key, and the ports when `.env.local` sets them: for a second stack, put `COMPOSE_PROJECT_NAME`, `MINIO_PORT`, `MINIO_CONSOLE_PORT` and `SHOWDOWN_PORT` in `.env.local`. The client is built for its server's port, so changing `SHOWDOWN_PORT` needs `--build`. The client has to stay on port 443 ([why](../explanation/showdown.md#the-client)).

### 3. Run the site

Start the site with `npm run dev` ([How to Run and Deploy the Site](../../site/how-to/run-and-deploy-the-site.md) step 4). The client's sign-in calls go to its API, so the site has to be running for anyone to take a name.

### 4. Sign in

Sign in on the site in a browser, as a test player (`http://localhost:5173/api/auth/dev/sign-in?username=red`) or as the admin ([How to Verify the Site](../../site/how-to/verify-the-site.md) step 1), then open `https://localhost` in the same browser and accept its certificate. The client names itself after the site name. Two players need two browser profiles, or two Playwright contexts, since one browser holds one site session.

### 5. Stop it

```sh
docker compose --env-file .env.local --profile showdown down
```

Add `-v` to delete the site's data as well.

## Verification

- Signed in as Red, `https://localhost` shows "Red" at the top right; signed in as Blue in another context, "Blue".
- The format list's Enbraile section lists "Liga", "Liga abierta" and "Amistoso" for every series on the site, newest first ("[Gen 9] Serie 1 Liga" for the seeded Series 1), and `docker compose logs showdown` reads "Showdown formats: <n> from the site". Red challenges Blue in "[Gen 9] Serie 1 Liga"; the battle's first lines name the format and Species Clause, Sleep Clause Mod, OHKO Clause, Evasion Moves Clause and Terastal Clause, and it plays to "Red won the battle!" or Blue's.
- Signed in as `admin`, the client shows "admin", and `/whois admin` answers "Global Administrator (~)".
- Signed in as Leaf, who waits for an admin, the name box says "An admin has not let you in on the site yet." Signed out, the client stays on "Choose name", and choosing one says "Sign in on the site first, then reload Showdown."
- Signed in as Red, the client's Teambuilder lists "Seed team" and "Series 2 tournament" (a box of eight) under `[gen9serie1liga]`, and opening Seed team shows its three Pokémon with their nicknames, Level 50 and the league's 1 EVs; signed in as Blue, only Blue's own "Series 2 tournament". Red challenges Blue in "[Gen 9] Serie 1 Liga" with Seed team, Blue accepts with Series 2 tournament, and the battle's team preview shows those Pokémon; after a reload, picking Seed team again fetches it with `getteam`. In a fresh browser, opening Series 2 tournament and then changing Seed team's species on the site, a reload lists one Seed team, which opens with its nicknames and items, not a bare "Seed team" beside "Seed team (server version)".
- With a seeded league game whose sixes are in (the seeded tournament final's game 2 after both players ban and pick on its match page), Red and Blue each press Play on Showdown there: once both are connected the battle opens in both clients, no challenge sent, each side's Pokémon those of its six, and a reload of either tab rejoins that battle rather than starting another. A third allowed player's Watch on Showdown opens it too, except on a closed round's pair hidden from them, where the client answers that the room is invite-only.
- The seeded tournament final is open, so its game 2's battle is "[Gen 9] Serie 1 Liga abierta": at team preview hovering a Pokémon of the other side shows its item, ability and moves, and the battle log holds two `|showteam|` lines with no nature, EVs or IVs. A closed round's game starts in "[Gen 9] Serie 1 Liga", with no `|showteam|`.
- With a series' format changed and saved on its admin page while a draft (Generation, Battle, Brought, the clauses and gimmicks), the next connection's format list shows its new formats with no restart, and `npm run dev`'s output has no "Showdown formats: …" warning. With the seeded Series 2's format switched to Gen 7 doubles bringing four, with Z-Moves banned (in the local database, `update series set showdown = json_set(showdown, '$.gen', 7, '$.gameType', 'doubles', '$.brought', 4, '$.gimmicks.zMove', json('false')) where number = 2`, since the form changes the format only on a draft, then `POST /api/showdown/admin/formats/reload` as the admin), its tournament final's game 2, once both players ban and pick, starts in "[Gen 7] Serie 2 Liga abierta (Doubles)": the log reads `|gametype|doubles`, `|gen|7` and Z-Move Clause, each side picks four at team preview (`|teamsize|p1|4`), and a forfeit records the game with each side's fainted counted of the four it brought. Red's Teambuilder then lists "Series 2 tournament" under `[gen7serie2ligadoubles]`. With a Gen 6 or 7 series' Mega Evolution off (its settings' Mega Evolution, or the format's own switch with "Use the game settings" off), its battles log "Mega Clause: You cannot Mega Evolve" and offer no Mega Evolution.
- With Red and Blue connected to `https://localhost` first, both banning and picking the seeded tournament final's game 2 on its match page opens the battle in both clients with no reload. With the server stopped (`docker compose --env-file .env.local --profile showdown stop showdown`), a pick still saves, and `npm run dev`'s output reads "Showdown game of match <id>: fetch failed".
- Played to its end, a seeded round game's card on the match page shows its winner, each side's fainted (as many as the battle's `|faint|` lines for that side) and a Replay link, which opens `https://localhost/replays/<battle id>` and plays the battle; a round match's next game then opens in both clients with no reload. A player who forfeits loses, with only the Pokémon that fainted counted. Signed in as Red, the seeded Gym 1 game 1's Replay opens the seed's stand-in battle, Red beating Blue.
- After a free battle between Red and Blue (Red challenges Blue in "[Gen 9] Random Battle", Blue forfeits), Red's Upload and share replay pops up `https://localhost/replays/gen9randombattle-<n>`, which plays the battle for Red and Blue, and `showdown_battle` holds a row with that id, no match, and its players and format; `GET /api/admin/battles/<id>/log` gives its log to the admin. On a league battle the same button gives the game's own replay link and adds no row. Signed in as Red, `https://localhost/replays/gen9serie1amistoso-1` opens the seed's free replay, Blue beating Red, on a stack seeded since 2026-12-15 (`gen9leaguecustomgame-1` before).
- Signed in as the admin, `GET /api/showdown/admin/users` lists Red and Blue while both are connected, and `GET /api/showdown/admin/rooms` lists their league battle with `"league": true`. `GET /api/showdown/admin/battles/<room>` gives its log so far; `POST …/battles/<room>/end` closes it in both clients with no game recorded, and `POST …/battles/<room>/start` opens it again in both. Once a league battle has ended, `POST …/battles/<room>/resend` answers with the site's `{"ok":true,"stored":false}`, and the game is unchanged. As Red, each of these answers 403.
- With Red and Blue connected to the lobby, signed in as the admin: `POST /api/showdown/admin/users/red/kick` with `{"room":"lobby","reason":"Read the rules"}` shows Red the warn overlay and the lobby "red was warned by admin. (Read the rules)"; `…/users/red/lock` shows Red the lock popup and marks Red, and Blue on the same address, `"locked": true` in `GET /api/showdown/admin/users`; `…/users/red/unlock` clears both, and a second answers 409, "User 'red' is not locked."; `POST …/rooms/lobby/settings` with `{"setting":"modchat","value":"+"}` refuses Red's next message, and `{"setting":"modchat","value":"off"}` lets it through; `POST …/rooms/lobby/announce` with `{"message":"Game night starts at 21:00"}` shows "~admin: Game night starts at 21:00". The server's log has a "Moderation from the site: admin runs …" line for each. As Red, each answers 403.
- `curl -sk -X POST https://localhost/~~enbraile/action.php --data 'act=upkeep&challstr=1|abc'` prints `]{"loggedin":false,"username":"","assertion":""}`.

## Troubleshooting

| Symptom | Fix |
|---------|-----|
| The format list has no Enbraile section, and `docker compose logs showdown` reads "Showdown formats: …; keeping the formats held" | The site's API was not running when the server started, or the secrets differ: the server asks again every 30 s, or `POST /api/showdown/admin/formats/reload` as the admin loads them at once. |
| `docker compose up` stops with "set SHOWDOWN_LOGIN_PUBLIC_KEY" | Pass `--env-file .env.local`, after step 1. |
| The client stays on "Loading..." | It is not at `https://localhost` on port 443; the client works nowhere else. |
| Every name answers "Your verification signature was invalid." | The two keys in `.env.local` are not a pair, or the server started with an old one: redo step 1 and `up -d` again. |
| The name box says "The site has no Showdown login key." | `SHOWDOWN_LOGIN_KEY` was added after `npm run dev` started; restart it. |
| Sign-in calls answer 502 | The site's API is not running on `API_PORT`, or `.env.local`'s `API_PORT` differs from the one the stack was started with. |
| A ready league game's battle never starts, and `docker compose logs showdown` reads "League game for <id>: the site answered 401" | `SHOWDOWN_SECRET` was added after the server or `npm run dev` started: `up -d` again and restart `npm run dev`. |
| A battle ended but its game was not recorded, and `docker compose logs showdown` reads "League battle <room>: …" | The site's API is not running, or it refused the finish: the log line names its status. A tie or a game an admin recorded first is stored and not recorded; as an admin, `GET /api/admin/league/1` lists it under its match's `battles`, whose `outcome` says which, and `GET /api/admin/battles/<id>/log` gives its log. |
| `/api/showdown/admin/…` answers 503 naming `SHOWDOWN_SERVER_URL` | Add it to `.env.local` (step 1) and restart `npm run dev`. |
| `/api/showdown/admin/…` answers 502 "The Showdown server did not answer" | The server is not running on `SHOWDOWN_SERVER_URL`'s port, or the server was built before its admin endpoint: `up -d --build` again. |
| Upload and share replay pops up "This server's request IP … is not a registered server." | The server's `SHOWDOWN_SECRET` is not the site's, or one of them started before it was set: `up -d` again and restart `npm run dev`. |
| Upload and share replay pops up a link ending in `undefined` | The site's API is not running, failed (`npm run dev`'s output names the error), or answered "The replay does not read." for a battle id or players it could not read ([Free Replays](../explanation/showdown.md#free-replays)). |
| Sprites and sounds are missing, and `/sprites/…` answers `404` | The local mirror is empty: run [How to Mirror Showdown's Sprites and Sounds](mirror-showdown-assets.md) step 2. |
