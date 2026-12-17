# Private Showdown — Discovery

Scoped with the owner on 2026-11-30, graduating the backlog idea "pkmn/site: a private Showdown tied to the site" (owner, 2026-10-27; the match page 2026-10-28).

## Goal

The group gets a Pokémon Showdown of its own. Players sign in to it with their site account, it serves as a full private Showdown (lobby, chat, free challenges in every format), and it is where league and tournament games are played. A game's battle starts as soon as both of its players are connected, with the sixes the site holds for that game. When the battle ends, its game on the match page is recorded automatically, and its log is kept by the site permanently. Replays play from the site's own copy, so they do not depend on pokemonshowdown.com. The site's MCP reaches all of it, moderation included.

Done looks like this: a league game night played start to finish on the private Showdown, with no challenge sent, no paste copied and no result typed by an admin. Every game has a replay that opens from the site.

## Decisions

### Product

- **Q: Only site-arranged battles, or a full Showdown?** **A:** A full private Showdown: lobby, chat and free challenges, with the site's games as one use of it. _(owner, 2026-11-30)_
- **Q: Do the site's teams appear in Showdown's teambuilder?** **A:** Read-only. Every team the player owns on the site, locked league teams included, can be loaded or copied; edits stay on the site. Two-way real-time sync, which the backlog idea named, is out. _(owner, 2026-11-30)_
- **Q: How does a finished battle reach the match?** **A:** Automatically. The winner, each side's fainted count and the stored log go into the game through the same move the admin's editor calls (`recordGame` in `pkmn/site/api/_lib/match.ts`). An admin still fixes a game through Edit. _(owner, 2026-11-30)_
- **Q: Who may sign in?** **A:** Allowed site players only, under their site name. There are no guests. _(owner, 2026-11-30)_
- **Q: Who watches a league or tournament battle?** **A:** Whoever may open its match page may watch it live and open its replay; a closed round's hidden pairs are hidden on Showdown too (`pairsHidden` in `pkmn/site/shared/league.ts`). Admins always may. _(owner, 2026-11-30)_
- **Q: Forfeit, timer, disconnect?** **A:** Showdown's winner stands. Fainted counts only what actually fainted, since on a forfeit Showdown keeps each side's real Pokémon left (`score` in the battle's `logData`). An admin fixes anything unfair with Edit. _(owner, 2026-11-30)_
- **Q: Which replays are kept?** **A:** Every league and tournament game's, always. A free battle's replay is kept only when a player presses Upload replay, as on public Showdown. _(owner, 2026-11-30)_
- **Q: Where is a free replay listed, and who opens it?** **A:** Nowhere but the link its battle room gives; anyone signed in who reaches the link may open it. **Why:** the owner: "if you are able to reach the page, you should be able to see them". _(owner, 2026-11-30)_
- **Q: Is the private Showdown live?** **A:** Yes: the owner tested it on production on 2026-11-30, replays included. _(owner, 2026-11-30)_
- **Q: How permanent are replays?** **A:** The site stores every log, and it also serves the replay viewer and mirrored sprites and sounds itself. A replay then still plays if pokemonshowdown.com changes or goes away. _(owner, 2026-11-30)_
- **Q: How does a league game's battle start?** **A:** The match page's Play link opens the private Showdown, already signed in. As soon as both players of the game are connected, the server starts the battle with their sixes. Nobody sends a challenge or presses Ready. _(owner, 2026-11-30)_
- **Q: Timer?** **A:** Off by default, as on public Showdown; either player may turn it on. _(owner, 2026-11-30)_
- **Q: May a league game still be played on public Showdown?** **A:** Yes, as a fallback. The admin's manual record stays for when the private server is down or a game was played elsewhere. _(owner, 2026-11-30)_
- **Q: Which formats?** **A:** Every format the server ships with, plus a "[Gen 9] Custom Game" preset carrying the league's clauses (`SHOWDOWN_FORMAT`, `SHOWDOWN_CLAUSES`, now in `pkmn/site/shared/showdown.ts`; the preset landed as "[Gen 9] League Custom Game", `SHOWDOWN_PRESET`). _(owner, 2026-11-30)_
- **Q: Who moderates?** **A:** Site admins sign in as Showdown global admins; everyone else is a regular user. _(owner, 2026-11-30)_
- **Q: How far does the site's MCP reach?** **A:** Full admin. It covers the stored logs and the league hooks, the live server's users, rooms and running battles with their logs so far, league actions (start a game's battle again, end one, send a finished battle's result again) and moderation (kick, lock, room settings, announcements). It all goes through site routes, so the MCP reaches it as it reaches everything else ([The Site's MCP Server](../../pkmn/site/explanation/mcp.md)). _(owner, 2026-11-30)_
- **Q: Where does the server run?** **A:** On the owner's cluster `tom` for now. Later the owner wants a cloud host, so the group's Showdown does not depend on them; that is the last entry of the queue. _(owner, 2026-11-30)_

### Architecture

The owner confirmed this shape on 2026-11-30. Every fact behind it was read from the upstream source on 2026-11-30 ([References](#references)).

- **A new project, `pkmn/showdown/`, docs in `docs/pkmn/showdown/`.** It holds the pinned `smogon/pokemon-showdown` server with our `config.js`, the build of the pinned `smogon/pokemon-showdown-client`, and their Dockerfile and deploy files. Our hooks live in `config.js` itself: `Chat.loadPlugin(Config, 'config')` (server `server/chat.ts:2049`) loads `Config.commands` and `Config.handlers` as a chat plugin, so the server is not forked. _(the agent's choice, 2026-11-30)_
- **Server on `tom`.** It runs in its own `showdown` namespace, published by a Tailscale Funnel pod as `showdown.<tailnet>.ts.net`, the way the Enbraile bot is ([The Enbraile Bot → How It Runs](../../home/bot/explanation/bot.md#how-it-runs)). A GitHub Actions workflow on the arm64 runner builds the image to `ghcr.io`, and Flux rolls it out; the manifests live in the owner's `dloez` repository, so those steps are human-run. The image holds nothing specific to `tom`: config comes from environment variables, so a later move to a cloud host only redeploys it. The server needs Node ≥ 22.18. _(the agent's choice, 2026-11-30; since 2026-12-08 the server is published through the front door `casper` at `server.showdown.enbraile.vip` instead of Funnel ([The Private Showdown → In Production](../../pkmn/showdown/explanation/showdown.md#in-production)))_
- **Client at `showdown.enbraile.vip`, its own Vercel project.** Being under `enbraile.vip`, it receives the shared sign-in cookie ([The Root Site](../../home/site/explanation/site.md)). It is built with our `config/routes.json` and `Config.defaultserver` pointing at the server; the client build needs Node ≥ 24.12. The client calls `/~~<server id>/action.php` on its own origin (client `src/client-connection.ts:458-461`), and the project rewrites that path to the pkmn site's login-server route. _(the agent's choice, 2026-11-30; the Vercel project was deleted on 2026-12-08, and the client is down until it is served from `tom` by an nginx that sends that path to the site (tom Migration → Serve the Showdown client from tom))_
- **The pkmn site is Showdown's login server.** `upkeep` and `getassertion` answer with an assertion `challenge,userid,usertype,time,host;<hex signature>`, signed with the site's own RSA key. The server checks it with `Config.loginserverpublickey` and `loginserverkeyalgo` (server `server/users.ts:642-712`, `server/verifier.ts`). The user type is 2 for a player and 3 for a site admin, whose global `~` group the server's `loginfilter` grants ([The Private Showdown → Signing In](../../pkmn/showdown/explanation/showdown.md#signing-in)). The site also answers `getteams` and `getteam` with the reader's teams, and `addreplay` for an uploaded free replay (as landed, `getteams` and `getteam` answer the reader's own teams, and `addreplay`, sent by the server with its `servertoken`, stores a free battle's replay or answers a league battle's own, [The Private Showdown → Free Replays](../../pkmn/showdown/explanation/showdown.md#free-replays)). _(the agent's choice, 2026-11-30)_
- **League battles are made server-side.** When both players of a game are connected, the plugin creates the battle with `Rooms.createBattle` (server `server/rooms.ts:2203`), each team packed from the six's Showdown text. As landed, it runs from `handlers.onRename`, asking the site's `players/<id>` route, and from the site's ask after a move that makes a game ready, in the "[Gen 9] League Custom Game" preset rather than `gen9customgame@@@<clauses>`, and a hidden pair's battle is created hidden with `modjoin` `%` ([The Private Showdown → League Battles](../../pkmn/showdown/explanation/showdown.md#league-battles)). It uses one battle per game rather than Showdown's `Best Of = 3`, because Best Of reuses one team for all three games, while the tournament's picks change each game. _(the agent's choice, 2026-11-30)_
- **The finish goes to the site.** `handlers.onBattleEnd` (server `server/chat.ts:93`) reads `battle.logData` (winner, and `score` as each side's Pokémon left) and the full log (`room.getLog(-1)`). It posts them to a site route behind a shared secret, and the site stores the log and calls `recordGame`. _(the agent's choice, 2026-11-30)_
- **The site reaches the server** through an admin HTTP endpoint on the server behind the same shared secret. The live reads, league actions and moderation all go through it (as landed, moderation runs the server's own commands as the calling admin, [The Private Showdown → Moderation](../../pkmn/showdown/explanation/showdown.md#moderation)). _(the agent's choice, 2026-11-30)_
- **Replays render from the site's copy.** Logs go in the site's file store (on B2 when this was written, on `tom` since 2026-12-09). The replay page uses the client's own viewer markup (`battle-log-data`, client `src/battle-log.ts:1833-1850`), and the client project serves `/sprites` and `/audio` from a mirrored copy in B2, since neither is in the client repository. _(the agent's choice, 2026-11-30)_

## Anchor Areas

- **Goal & success:** see [Goal](#goal).
- **Scope edges:** see [Scope Edges](#scope-edges).
- **Surfaces:**
  - `pkmn/showdown/` (new), with `pkmn/site/compose.yaml` for the local stack.
  - In `pkmn/site/`: `api/_lib/` (the Showdown routes in `showdown.ts`, `showdown-admin.ts` and `showdown-ready.ts`, `admin-reads.ts`, `match.ts`, `league.ts`, `teams.ts`, `access.ts`, `files.ts`), `shared/` (`league.ts`, `showdown.ts`, `showdown-moderation.ts`, `showdown-team.ts`, `member-mon.ts`), `.env.example`, and the match page in `src/`.
  - Two workflows under `.github/workflows/` (`pkmn-showdown.yml` for the image, `pkmn-showdown-client.yml` for the client), the Vercel project for `showdown.enbraile.vip`, and the `showdown` namespace in `dloez`.
  - Docs: `docs/pkmn/showdown/`, `docs/pkmn/site/`, and `docs/pkmn/series/1/` for the rules.
- **Dependencies & ordering:** sign-in on the local stack → deploy → a league battle from the match page → its finish recorded with its log → replays from mirrored assets → teams in the teambuilder → free replays → the MCP's reach → a cloud host.
- **Data, secrets & config:**
  - The site's RSA private key (`SHOWDOWN_LOGIN_KEY`) and the server's matching public key.
  - A shared secret both ways (`SHOWDOWN_SECRET`, landed both ways), the client's URL on the site (`SHOWDOWN_CLIENT_URL`, landed), plus the server's public URL on the site (`SHOWDOWN_SERVER_URL`, landed).
  - Every variable is named in `.env.example`.
  - A table of stored battles. Its migration is forward only, and the seed adds known rows.
- **Interfaces:** `showdown.enbraile.vip`, a DNS-only CNAME in the Cloudflare `enbraile.vip` zone like the other apps, written by external-dns from a `DNSEndpoint` in `dloez`; `wss://showdown.<tailnet>.ts.net/showdown/websocket` (since 2026-12-08 the client is served from `tom` through `casper`, `showdown.enbraile.vip` has `A` and `AAAA` records of its own beside `*.showdown.enbraile.vip` in `casper`'s `dns.tf`, and the socket is `wss://server.showdown.enbraile.vip/showdown/websocket`); the site's `/api/showdown/…` routes (landed: `action.php`, `players/<id>`, `battles`, `replays/<id>` and the admin routes under `admin/`).
- **Reuse:**
  - `recordGame` and the tournament's moves (`pkmn/site/api/_lib/match.ts`).
  - The team page's Showdown text, `showdownTeam` (`pkmn/site/shared/showdown-team.ts`, moved from `src/teams/showdown.ts`, whose `readShowdownTeam` reads a paste), read for a six by `sixText` in `pkmn/site/api/_lib/showdown.ts`.
  - The import's `|win|`/`|faint|` reading of a log (`pkmn/site/scripts/`; see the import paragraph of [The pkmn Site → League](../../pkmn/site/explanation/site.md#league)).
  - `SHOWDOWN_FORMAT`/`SHOWDOWN_CLAUSES`/`SHOWDOWN_PRESET` and `showdownBattleRoom` (`pkmn/site/shared/showdown.ts`), `pairsHidden` with the match page's read (`matchOf`, exported from `api/_lib/league.ts`), and `readyGame` (`api/_lib/match.ts`).
  - The site's file store (`pkmn/site/api/_lib/files.ts`), on `tom` since 2026-12-09.
  - The bot's deploy pattern (`.github/workflows/home-bot.yml`).
- **Idempotency & rollback:**
  - A finish posted twice records its game once: the site keys each stored battle by Showdown's battle id, and a game already recorded refuses a second record.
  - Images are tagged per commit, so rolling back is Flux pinning an older tag.
  - Vercel Instant Rollback covered the client until its project was deleted on 2026-12-08; served from `tom`, its image rolls back as the server's does.
- **Portability:** the server image runs on arm64 (`tom`) and amd64 (a cloud host); `esbuild` ships prebuilt binaries for both, and the native SQLite packages are optional. `subprocesses` stays low for the Pis' RAM.
- **Observability:** the server's stdout lands in the pod's logs; every finish the site receives is stored with its battle id, so a lost one shows as a game without a stored battle. Nothing external.
- **Verification:** `npm run gate` in `pkmn/site`, and `pkmn/showdown`'s gate, which is building its image ([The Private Showdown → Decisions](../../pkmn/showdown/explanation/showdown.md#decisions)). There are no tests (repo rule). Flows are driven through `verify-site` with the server and client in the local stack; human-run checks are a real game night, the deploy on `tom` and DNS.

## Scope Edges

- Out: syncing team edits from Showdown back to the site, and real-time sync. Teams are read-only in the teambuilder.
- Out: guests and anyone outside the allowlist.
- Out: forcing the timer on.
- Out: a ladder or rating.
- Out: removing the manual record. Public Showdown stays a fallback.

## References

- `CLAUDE.md`, `pkmn/CLAUDE.md`, `pkmn/site/CLAUDE.md`, `docs/work-in-progress/backlog.md`.
- `docs/pkmn/site/explanation/site.md` (League, the match page, Hosting and Deploys, Decisions), `docs/pkmn/site/explanation/team-builder.md`, `docs/pkmn/site/explanation/mcp.md`, `docs/pkmn/series/1/reference/rules.md` (The League).
- `docs/home/bot/explanation/bot.md`, `docs/home/site/explanation/site.md`.
- `pkmn/site/api/_lib/match.ts`, `pkmn/site/shared/league.ts`.
- Upstream source read on 2026-11-30 (shallow clones of `smogon/pokemon-showdown` and `smogon/pokemon-showdown-client`):
  - **Login:** server `server/users.ts` (`validateToken`), `server/verifier.ts`, `config/config-example.js`, `server/chat-commands/core.ts` (`/trn`).
  - **Battles:** `server/rooms.ts` (`createBattle`, `uploadReplay`), `server/room-battle.ts`, `server/room-battle-bestof.ts`, `server/chat.ts` (`onBattleEnd`, `loadPlugin`), `sim/battle.ts` (`logData`), `config/formats.ts`.
  - **Client:** `src/client-connection.ts`, `src/client-main.ts` (`getassertion`, `getteams`), `src/panel-mainmenu.tsx` (`upkeep`), `src/replay-embed.ts`, `src/battle-log.ts`, `src/battle-dex.ts`, `build-tools/update`.
  - **Reference login server:** client `api/src/user.ts`.
