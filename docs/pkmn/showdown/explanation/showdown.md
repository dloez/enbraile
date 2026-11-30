# The Private Showdown

The group's own Pokémon Showdown: the pinned upstream server and client, built in `pkmn/showdown/`, with the [pkmn site](../../site/explanation/site.md) as their login server. A reader signed in to the site opens the client and is named by their site name; nobody else can take a name. It runs on the local stack, and its production deploy is built but goes live only once the owner has done [How to Deploy the Private Showdown](../how-to/deploy-showdown.md). A league or cup game's battle starts on it by itself ([League Battles](#league-battles)). Recording a finished battle, stored replays and the site's reach into the server are the [private Showdown queue](../../../work-in-progress/private-showdown/tasks.md) ([discovery](../../../work-in-progress/private-showdown/discovery.md)).

## What Is in `pkmn/showdown/`

Nothing upstream is forked or copied into the repository. The `Dockerfile` fetches `smogon/pokemon-showdown` and `smogon/pokemon-showdown-client` at the commits its `SERVER_COMMIT` and `CLIENT_COMMIT` arguments pin, and lays our files over them:

| File | Becomes | Holds |
|------|---------|-------|
| `server/config.js` | the server's `config/config.js` | Settings read from the environment, the login filter that gives site admins their rank, and the handler that starts league battles |
| `server/custom-formats.ts` | the server's `config/custom-formats.ts` | The league preset |
| `pkmn/site/shared/showdown.ts` | the server's `config/enbraile.ts`, and the client build's input | The league's format and clauses, the preset's name, the server id and the signing algorithm |
| `client/configure.mjs` | run before the client build | Writes the client's `config/config.js` (`Config.defaultserver`) and its `config/routes.json` (`client` host) from build arguments |
| `client/default.conf.template`, `client/local-cert.sh` | the local client's nginx | The local client over HTTPS, and its proxy to the site |
| `client/vercel.json` | the deployed client's `vercel.json` | The production client's rewrites |
| `Dockerfile.dockerignore` | | Sends only these files and `shared/showdown.ts` to the build |

The build context is the repository root, since the image needs `pkmn/site/shared/showdown.ts`. The Dockerfile's targets:

- `server`: the server, on Node 24, started with `node pokemon-showdown start --skip-build` on `PORT` (8000). It is meant to build for amd64 and arm64 alike: `npm ci --ignore-scripts` installs the optional native SQLite packages without building them, which the server only loads when its config turns SQLite on and ours does not, and esbuild ships a binary per platform. Only the amd64 build has been run so far; the arm64 one first runs in the image workflow ([In Production](#in-production)).
- `client`: the built client's static files alone (`FROM scratch`), for a host that serves files. Built with `CLIENT_HOST`, `SERVER_HOST` and `SERVER_PORT`.
- `client-local`: the same files behind nginx, for the local stack.

The server needs `SHOWDOWN_LOGIN_SERVER` (the site's `/api/showdown/` URL), `SHOWDOWN_LOGIN_KEY_ALGO` (`RSA-SHA256`, the site's `SHOWDOWN_KEY_ALGORITHM`) and `SHOWDOWN_LOGIN_PUBLIC_KEY` (PEM, newlines written as `\n`), and refuses to start without them.

## Signing In

Showdown names a connection only through an assertion, `challenge,userid,usertype,time,host;<hex signature>`, signed by a login server and checked by the server against its public key (upstream `server/users.ts`, `validateToken`). The site is that login server: `GET` or `POST /api/showdown/action.php` (`pkmn/site/api/_lib/showdown.ts`), the path the server itself uses under `SHOWDOWN_LOGIN_SERVER`, signs with `SHOWDOWN_LOGIN_KEY`, in the format of the client repository's reference login server (`api/src/user.ts`), with `host` set to the server id, `enbraile`, and `time` in seconds. The client calls `/~~enbraile/action.php` on its own origin, and whatever serves the client sends that path to the site's route with the reader's cookie.

The route reads the reader from the site's session and answers three acts:

The client sends the server's challenge as `<key id>|<challenge>`; the route signs only for key id `SHOWDOWN_KEY_ID` (1, which the server's config reads from the same file as `loginserverpublickeyid`) and a challenge of lower-case letters and digits alone, so nothing can slip a field into the signed data.

- `upkeep`, sent when the client connects: signed out, no name; otherwise the reader's Showdown name and an assertion for it, which the client uses to name itself.
- `getassertion`, sent when the reader picks a name: an assertion only for their own Showdown name.
- `getteams`: an empty list, until the site's teams are served there.

A reader who may not have a name gets `;;` and the reason, which the client shows in its name box: signed out ("Sign in on the site first"), not allowed by an admin, asking for a name not their own, a name with no letter, a name starting with `guest`, or a name another allowed player or admin also has on Showdown. Every message is in the reader's site language. Anything else answers `actionerror`. The route sits outside the site's allowlist check (`access.ts`) so it can answer in Showdown's shapes, and does the check itself.

A reader's **Showdown name** is their site name without `|`, `,` and `;`, cut to 18 characters; its user id is that name lower-cased with everything but letters and digits removed, as Showdown's `toID` does.

**Admins.** The assertion's user type is `3` for a site admin and `2` for a player. The server's login filter (`loginfilter` in `server/config.js`) puts a user signed in with type `3` in the global Administrator group (`~`), and takes it off one signed in with any other type, so the site's admin flag is the only source of the rank. The rank is kept in the server's `config/usergroups.csv`, which a new container starts without and refills at each admin's sign-in.

## The Server's Settings

Besides the login server, `server/config.js` sets:

- `noguestsecurity` off, so no name is taken without an assertion; the site never signs an unregistered (type `1`) name.
- `backdoor` off and `consoleips` empty: Showdown's own staff have no access, and nobody runs the `>>` console.
- `subprocesses`: one network, simulator, validator and verifier process, and none for the rest, which then run in the main process.
- `watchconfig` off: the config only changes with the image.
- `proxyip` from `SHOWDOWN_PROXY_IPS`, a comma-separated list of addresses or CIDRs whose `X-Forwarded-For` the server trusts; unset, it trusts none. Behind a proxy that does not send the header, setting it leaves every player's address empty.

**The league preset.** `server/custom-formats.ts` adds "[Gen 9] League Custom Game" (`SHOWDOWN_PRESET`) in an "Enbraile" section: Gen 9, its rules those of `SHOWDOWN_FORMAT`, "[Gen 9] Custom Game", plus Showdown's rule for each of `SHOWDOWN_CLAUSES` (Species Clause, Sleep Clause Mod, OHKO Clause, Evasion Moves Clause). It is not in the ladder search; players challenge each other in it, and league battles start in it ([League Battles](#league-battles)). Every format the server ships stays available.

## League Battles

A league or cup game is played on the server with no challenge: once its sixes are in and both its players are connected, the server starts the battle with them ([The pkmn Site → League](../../site/explanation/site.md#league), the match page's Playing on the private Showdown).

**The site's side.** `GET /api/showdown/players/<user id>` (`pkmn/site/api/_lib/showdown.ts`) answers the server alone: it takes `Authorization: Bearer <SHOWDOWN_SECRET>`, refuses everything with 401 while the site has no `SHOWDOWN_SECRET`, and sits outside the site's allowlist check as the login route does. The user id is a Showdown one, matched to the allowed player or admin whose Showdown name it is ([Signing In](#signing-in)). It answers:

- `games`: each match of the player's without a result whose next game is ready (`readyGame` in `pkmn/site/api/_lib/match.ts`: both round teams locked, or both of a cup game's sixes picked), each holding the battle's room id, `battle-<preset id>-<match id>g<game>` (`showdownBattleRoom` in `pkmn/site/shared/showdown.ts`), its format, the preset's name (`SHOWDOWN_PRESET`), each player's Showdown id and six as Showdown text, and `watchers`. The text is the team page's own Showdown export of the six, read through the team's page as its owner reads it (`teamPageOf` in `api/_lib/teams.ts`, `showdownTeam` in `shared/showdown-team.ts`), so it is exactly what Copy my 6 for Showdown gives the player. `watchers` is `null` when every allowed player may open the match page (`matchOf` in `api/_lib/league.ts`), and otherwise the Showdown ids of those who may.
- `watch`: the room ids of every other ready game whose match page the player may open.

**The server's side.** Showdown has no hook for a connection; a reader takes their name by an assertion, which renames the connection, on every load of the client. So `handlers.onRename` in `server/config.js` asks the site about the new name with `SHOWDOWN_LOGIN_SERVER` + `players/<id>`. For each game whose two players are both connected, it creates the battle in the answer's format, "[Gen 9] League Custom Game", with `Rooms.createBattle`, under the site's room id, unrated, each team `Teams.pack(Teams.import(text))`. A player who was already connected when the last six went in starts it by opening Play, which connects again. Then:

- **One battle per game.** A room that already has the id is never made again, nor one the server has made since it started, so a reload, a second tab or both players arriving together start one battle. The next game has its own id once its predecessor's result is recorded.
- **Who watches.** A game with `watchers` (a closed round's hidden pair) is created hidden, out of the battle list, with `modjoin` at `%`, so only its players, the global admins and those given a rank in the room may join; each watcher gets the room's `+`, as Showdown's own `/invite` gives. Its privacy and invite-only setter is `~site`, which no user can be, so the players cannot make it public or lift the invite. A reader who may open the match page later, such as a player who locks their own round team after the battle starts, is given the `+` when they next connect, from `watch`; opening Watch is such a connection, and on 2026-11-30 its first press joined the battle. A join sent before the site's answer lands is refused as invite-only, and joining again works.
- **Failures.** A site that does not answer or refuses the secret is logged as "League game for <id>: …", and a game whose team Showdown cannot read as "League game <room>: …"; either leaves the server as it was and starts no battle. A game whose six the site cannot write, its text empty, is left out of the site's answer and starts nothing, unlogged.

The server reads `SHOWDOWN_SECRET` from its environment; without it, the handler does nothing.

## The Client

The client is the one `play.pokemonshowdown.com` serves, `index-old.html`; the rewrite in the client repository's `src/` is the beta. The build runs `node build full --no-update` with the pinned server placed in `caches/pokemon-showdown`, so the dex data comes from the same commit as the server, and keeps `play.pokemonshowdown.com/` with `index-old.html` as `index.html`.

The client assumes it is served at `https://<routes.client>/` with no port: it loads its scripts from `//<routes.client>/…`, and only treats itself as the main client when the page's scheme and host are `https://<routes.client>` (upstream `src/oldclient/storage.js`). Elsewhere it waits on a cross-domain frame that never answers. So the local client is served over HTTPS on port 443 of `localhost`, with a certificate made by the container at start.

**Locally**, the `showdown` and `showdown-client` services of `pkmn/site/compose.yaml`, in its `showdown` profile, run the server on `SHOWDOWN_PORT` (8000) and the client at `https://localhost`, on port 443. nginx sends `/~~<id>/action.php` to the site's API on the host (`SITE_API_URL`, port `API_PORT`), and `/sprites/` and `/audio/`, which are not in the client repository, to `play.pokemonshowdown.com`. The site at `http://localhost:5173` and the client at `https://localhost` share the `localhost` cookie, since cookies are not split by port or scheme. The client reaches a server on `localhost` by a plain WebSocket. [How to Run the Private Showdown Locally](../how-to/run-showdown-locally.md) has the steps.

## In Production

Two GitHub Actions workflows deploy it, both on a push to `main` touching `pkmn/showdown/` or `pkmn/site/shared/showdown.ts`, or by hand:

- **`pkmn-showdown.yml` ("showdown image")** builds the `server` target on GitHub's arm64 runner and pushes `ghcr.io/dloez/enbraile-showdown:main-<UTC timestamp>-<short sha>`. The build is the project's gate. Flux on `tom` picks the newest tag and rolls the pod in the `showdown` namespace, as it does for the [Enbraile bot](../../../home/bot/explanation/bot.md#deploying). A Tailscale Funnel pod publishes the server at `https://showdown.<tailnet>.ts.net`, over an outbound connection. The server keeps no volume: admin ranks come back at each admin's sign-in, and logs go to the pod's output and its own disk. Its manifests live in the owner's `dloez` repository.
- **`pkmn-showdown-client.yml` ("showdown client deploy")** builds the `client` target with `CLIENT_HOST=showdown.enbraile.vip`, `SERVER_HOST` from the repository variable `SHOWDOWN_SERVER_HOST` (the Funnel address) and `SERVER_PORT=443`, exported as files. It adds `client/vercel.json` and runs `vercel deploy` on that folder to production in the Vercel project named by the repository variable `SHOWDOWN_VERCEL_PROJECT_ID`. Vercel serves the files as they are. The build was 57 MB in 379 files on 2026-11-30, inside the Hobby plan's 100 MB and 15,000 files for a CLI upload.

`client/vercel.json` does on Vercel what nginx does locally. A file that exists is served first. Otherwise, `/~~enbraile/action.php` goes to `https://pkmn.enbraile.vip/api/showdown/action.php`, and whatever under `/sprites/` and `/audio/` the build does not ship goes to `play.pokemonshowdown.com`. Every other path gets `index.html`. A rewrite to another origin is a reverse proxy: Vercel forwards the request and adds the visitor's address in `X-Forwarded-For`. Vercel's rewrites page (read 2026-11-30) lists the headers it adds but does not name `Cookie`, so the deploy how-to's second `curl` checks that the cookie arrives. The site's session cookie is set for `enbraile.vip` in Production (`AUTH_COOKIE_DOMAIN`), so the browser sends it to `showdown.enbraile.vip` too, and the site reads the reader from it as it would on its own domain. `showdown.enbraile.vip` has a DNS-only CNAME to Vercel, for the reason every app's has ([The pkmn Site → Decisions](../../site/explanation/site.md#decisions)).

The production key pair is its own: the private key is the `enbraile-pkmn` project's Production `SHOWDOWN_LOGIN_KEY`, and the public key is in the server's secret. [How to Deploy the Private Showdown](../how-to/deploy-showdown.md) has the owner's steps.

## Decisions

- **The site signs assertions with its own RSA key, `RSA-SHA256`, key id 1 (`SHOWDOWN_KEY_ID`), with the server id `enbraile` as the assertion's host; the server sets no `legalhosts`.** The key is the site's alone, so an assertion can only be for our server. Both keys are PEM in environment variables, newlines written as `\n`; locally they live in `.env.local`, never in the repository. _(the agent's choice, 2026-11-30)_
- **A Showdown name is the site name without `|,;`, cut to 18 characters, and a name another allowed player or admin shares on Showdown is refused** rather than renamed, so one player can never sign in as another; an empty or `guest…` id is refused too. _(the agent's choice, 2026-11-30)_
- **A site admin is signed as user type `3`, and the config's login filter grants and removes the global `~` group from it.** Type `3` alone only marks a Showdown system operator, which grants nothing with `backdoor` off; the group comes from `usergroups.csv` (upstream `server/users.ts`, `updateGroup`), so the filter writes it there. _(the agent's choice, 2026-11-30)_
- **The league's Showdown constants moved from `shared/league.ts` to the dependency-free `shared/showdown.ts`,** and each clause carries its Showdown rule name. The image copies that file in, so the preset is fed from the site's constants rather than restated; `league.ts` imports zod and could not be compiled inside the server. _(the agent's choice, 2026-11-30)_
- **The preset is its own format, "[Gen 9] League Custom Game", whose rules include "[Gen 9] Custom Game"** rather than a `@@@` rule string typed per challenge, so players pick it from the format list. _(the agent's choice, 2026-11-30)_
- **The client served is the old one, `index-old.html`,** the one `play.pokemonshowdown.com` serves; the rewrite is still in beta. _(the agent's choice, 2026-11-30)_
- **The local client is served over HTTPS on `localhost:443` with a self-signed certificate made by its container.** Forced by the client's code: it compares its scheme and host with `https://<routes.client>` and loads scripts without a port, so plain HTTP or another port leaves it waiting on a frame that never answers. A browser checking it must accept the certificate (Playwright's `ignoreHTTPSErrors`). _(evidence, 2026-11-30)_
- **The upstream sources are pinned by commit in the Dockerfile and fetched at build time;** the client build gets the pinned server in its cache and `--no-update`, since its default pulls the server's latest commit. _(the agent's choice, 2026-11-30)_
- **The Showdown services sit in a `showdown` compose profile and read the public key through `--env-file .env.local`,** so the site's own stack starts as before without building the images or holding a key. _(the agent's choice, 2026-11-30)_
- **`getteams` answers an empty list** until the site serves its teams there, so the client does not show an error on every load. _(the agent's choice, 2026-11-30)_
- **`pkmn/showdown`'s gate is building its image;** its only TypeScript, `custom-formats.ts`, is compiled by the server's own build. _(the agent's choice, 2026-11-30)_
- **The client is built in GitHub Actions and uploaded to Vercel as finished files,** not built by Vercel from the repository as the other projects are. Vercel's build has no Docker, and the client build is the Dockerfile's `client` target, with the server's pinned source. _(the agent's choice, 2026-11-30)_
- **The client deploys from `main` only, with no previews.** The client only works at the host it was built for, `routes.client`, so a preview URL would never connect ([The Client](#the-client)). _(evidence, 2026-11-30)_
- **The Vercel project's ID and the server's Funnel host are repository variables (`SHOWDOWN_VERCEL_PROJECT_ID`, `SHOWDOWN_SERVER_HOST`),** not written in the workflow as the other projects' IDs are. Neither exists until the owner creates it, and the tailnet's name is not kept in the repository. The workflow fails, naming the variable, while either is unset. _(the agent's choice, 2026-11-30)_
- **The server trusts `X-Forwarded-For` only from the addresses in `SHOWDOWN_PROXY_IPS`, unset by default.** Behind the Funnel pod every player arrives from one address, which Showdown's per-address limits and its locks would treat as one person. Whether Funnel sends the header is unverified, so the owner sets the variable and checks it with `/whois`. _(the agent's choice, 2026-11-30)_
- **The image is `ghcr.io/dloez/enbraile-showdown`, tagged `main-<UTC timestamp>-<short sha>` like the bot's,** so Flux's image automation for it is a copy of the bot's. _(the agent's choice, 2026-11-30)_
- **A league battle starts on a player's sign-in to the server, not by the site calling the server.** Showdown has no connect hook, and the site has no way to reach the server yet; the assertion's rename runs on every load, so a player opening Play is a connection. _(the agent's choice, 2026-11-30)_
- **The battle's room id is chosen by the site, one per game,** so the match page can link to the battle without hearing back from the server, and the server refuses a second battle for the same game by the id alone. _(the agent's choice, 2026-11-30)_
- **Watch shows as soon as a game is ready,** before the battle may exist, since the site does not learn when it starts; the client then says the room does not exist. _(the agent's choice, 2026-11-30)_
- **A hidden pair's battle is created hidden with `modjoin` `%`, and its watchers are given the room's `+`,** rather than made hidden by `setPrivate`, which renames a battle's room to a password id the site cannot link to, and rather than hidden alone, which keeps nobody out of a room whose id is known. _(evidence, 2026-11-30)_
- **Who may watch is decided at the battle's creation and again at each watcher's connection,** from the match page's own read, never by a second rule. A reader who gains the right later is let in on their next connection, which opening Watch makes. _(the agent's choice, 2026-11-30)_
- **A battle the server made is not made again until it restarts,** even once it ends with no result recorded, so a finished game cannot restart on a reload; recording the result moves the game on. _(the agent's choice, 2026-11-30)_
- **The battles use the "[Gen 9] League Custom Game" preset** rather than the discovery's `gen9customgame@@@<clauses>`, since the preset already carries the clauses; the site names it in its answer, as the entry's route asked. _(the agent's choice, 2026-11-30)_
- **The team page's Showdown export moved to `shared/`:** `shared/member-mon.ts` (a team's stock and members as Pokémon) and `shared/showdown-team.ts` (the export), re-exported from `src/teams/`, so the API writes a six exactly as the page copies it. _(the agent's choice, 2026-11-30)_

## Open

- A connection that has not taken a name can still read public rooms as a guest; it cannot chat or battle. Whether the "no guests" rule also means hiding the lobby from it is the backlog question "pkmn/showdown: may an unnamed connection read the lobby?" ([Backlog](../../../work-in-progress/backlog.md)).
