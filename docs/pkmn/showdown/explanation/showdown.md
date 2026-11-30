# The Private Showdown

The group's own Pokémon Showdown: the pinned upstream server and client, built in `pkmn/showdown/`, with the [pkmn site](../../site/explanation/site.md) as their login server. A reader signed in to the site opens the client and is named by their site name; nobody else can take a name. It runs on the local stack today; production, league battles, stored replays and the site's reach into it are the [private Showdown queue](../../../work-in-progress/private-showdown/tasks.md) ([discovery](../../../work-in-progress/private-showdown/discovery.md)).

## What Is in `pkmn/showdown/`

Nothing upstream is forked or copied into the repository. The `Dockerfile` fetches `smogon/pokemon-showdown` and `smogon/pokemon-showdown-client` at the commits its `SERVER_COMMIT` and `CLIENT_COMMIT` arguments pin, and lays our files over them:

| File | Becomes | Holds |
|------|---------|-------|
| `server/config.js` | the server's `config/config.js` | Settings read from the environment, and the login filter that gives site admins their rank |
| `server/custom-formats.ts` | the server's `config/custom-formats.ts` | The league preset |
| `pkmn/site/shared/showdown.ts` | the server's `config/enbraile.ts`, and the client build's input | The league's format and clauses, the preset's name, the server id and the signing algorithm |
| `client/configure.mjs` | run before the client build | Writes the client's `config/config.js` (`Config.defaultserver`) and its `config/routes.json` (`client` host) from build arguments |
| `client/default.conf.template`, `client/local-cert.sh` | the local client's nginx | The local client over HTTPS, and its proxy to the site |
| `Dockerfile.dockerignore` | | Sends only these files and `shared/showdown.ts` to the build |

The build context is the repository root, since the image needs `pkmn/site/shared/showdown.ts`. The Dockerfile's targets:

- `server`: the server, on Node 24, started with `node pokemon-showdown start --skip-build` on `PORT` (8000). It is meant to build for amd64 and arm64 alike: `npm ci --ignore-scripts` installs the optional native SQLite packages without building them, which the server only loads when its config turns SQLite on and ours does not, and esbuild ships a binary per platform. Only the amd64 build has been run so far.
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

**The league preset.** `server/custom-formats.ts` adds "[Gen 9] League Custom Game" (`SHOWDOWN_PRESET`) in an "Enbraile" section: Gen 9, its rules those of `SHOWDOWN_FORMAT`, "[Gen 9] Custom Game", plus Showdown's rule for each of `SHOWDOWN_CLAUSES` (Species Clause, Sleep Clause Mod, OHKO Clause, Evasion Moves Clause). It is not in the ladder search; players challenge each other in it. Every format the server ships stays available.

## The Client

The client is the one `play.pokemonshowdown.com` serves, `index-old.html`; the rewrite in the client repository's `src/` is the beta. The build runs `node build full --no-update` with the pinned server placed in `caches/pokemon-showdown`, so the dex data comes from the same commit as the server, and keeps `play.pokemonshowdown.com/` with `index-old.html` as `index.html`.

The client assumes it is served at `https://<routes.client>/` with no port: it loads its scripts from `//<routes.client>/…`, and only treats itself as the main client when the page's scheme and host are `https://<routes.client>` (upstream `src/oldclient/storage.js`). Elsewhere it waits on a cross-domain frame that never answers. So the local client is served over HTTPS on port 443 of `localhost`, with a certificate made by the container at start.

**Locally**, the `showdown` and `showdown-client` services of `pkmn/site/compose.yaml`, in its `showdown` profile, run the server on `SHOWDOWN_PORT` (8000) and the client at `https://localhost`, on port 443. nginx sends `/~~<id>/action.php` to the site's API on the host (`SITE_API_URL`, port `API_PORT`), and `/sprites/` and `/audio/`, which are not in the client repository, to `play.pokemonshowdown.com`. The site at `http://localhost:5173` and the client at `https://localhost` share the `localhost` cookie, since cookies are not split by port or scheme. The client reaches a server on `localhost` by a plain WebSocket. [How to Run the Private Showdown Locally](../how-to/run-showdown-locally.md) has the steps.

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

## Open

- A connection that has not taken a name can still read public rooms as a guest; it cannot chat or battle. Whether the "no guests" rule also means hiding the lobby from it is the backlog question "pkmn/showdown: may an unnamed connection read the lobby?" ([Backlog](../../../work-in-progress/backlog.md)).
