# Backlog

Laid out as the `/scope` skill's work-in-progress layout says. An entry's heading starts with its category or project (e.g. `pkmn/site: …`).

## Questions

### pkmn/site: should a hidden test series' player see its feed on `/`?

As built on 2026-12-15, a hidden series never makes `/` show the feed, so while no visible series reports events its own player is sent to the running series and sees the test series' events only on its own page. The alternative shows the feed on `/` to a hidden series' players.

### pkmn/site: confirm the game card's wording

The layout fix of 2026-12-15 shortened "No se encontró ninguno" to "Ninguno" on `/admin/games` and labelled the base build "Versión base", beside the release box's "Versión" holding the same value. Keep, or reword?

### dj/bot: should disconnecting the bot by hand end the session?

When someone disconnects the bot from the call in Discord, the bot joins the same channel again within about 5 s and resumes, as it does after a network drop, since the two look alike from the voice connection ([The DJ Bot → How It Runs](../dj/bot/explanation/bot.md#how-it-runs)). A member who kicks it probably wants it gone. Telling the cases apart needs the bot's own voice state update with no channel, which a kick sends and a network drop does not. Open: stop the session on a kick, or keep rejoining. Raised by the connection-handling loop, 2026-11-08.

### pkmn/games/z: does a rematch after a new badge keep the trainer's earlier team?

The package draws a trainer's team from the seed, the trainer and the badge count, as [Discovery → The Package's Build](series-2/discovery.md#the-packages-build) scopes it, so a reload or a rematch with the same badges loads the same team, but a rematch after a new badge loads a new one ([Package Design → The Fixed Draw](../pkmn/games/z/explanation/package-design.md#the-fixed-draw)). [Series 2 Rules → Randomizer](../pkmn/series/2/reference/rules.md#randomizer) says a trainer's team is "the same on every reload and rematch", and Discovery says "reloads and rematches never re-roll". Open: keep the badge count in the key (and say so in the rulebook), or keep a trainer's first team in the save for every rematch. Owner doc: Package Design. Raised by the fixed-draw entry, 2026-12-11.

### pkmn/games/z: should maps that share a name share one capture?

The package keys one capture per map by map id, as the wild tables are keyed ([Package Design → One Capture per Map](../pkmn/games/z/explanation/package-design.md#one-capture-per-map)), so maps that share a name are separate maps: 34 of the 89 names with wild encounters span several maps (Ruta 25 eight, Bosque Errante ten, Pantano Profano three). Añil's Challenge Modes linked the maps of one place so that they shared one capture ([Nuzlocke](../pkmn/games/anil/reference/nuzlocke.md), "Maps sharing an encounter"), and series 1 played that way. Open: keep one capture per map id, group by the map's name, or keep a hand-made list of linked maps. Owner doc: Package Design. Raised by the one-capture-per-map entry, 2026-12-11.

## Tasks

### pkmn/site: finish moving a game's package into its one zip

In progress on 2026-12-15 on the branch `one-game-zip` (worktree `.claude/worktrees/one-game-zip`, uncommitted when this was written). The owner settled that day that a game has one upload, its zip, built and tested locally by `z release` with the package and its `z_release.json` inside; no admin can put a package on the site any other way, and how the site stores the files after the upload is its own choice. If the branch is still there, finish it: integrate it after its gates and a validator pass, deploy, then upload the new zip from `uv run z release` to production's Pokémon Z at `/admin/games` and check its release box and a player's download.

**Touches:** `pkmn/games/z/src/z/install/`, `pkmn/site/`, `docs/pkmn/site/`, `docs/pkmn/games/z/`

### pkmn/site: keep the header's search and flag from covering its links

Seen on 2026-12-15 while fixing `/admin/games`: around 1024 px wide the header's search overlaps the "Equipos" link, and at 360–390 px the language flag overlaps "Admin" (`src/components/site-nav.tsx`). Fix both at every width in both languages, through `verify-site`, with the design system's tokens.

**Touches:** `pkmn/site/src/components/site-nav.tsx`, `docs/pkmn/site/reference/design-system.md`

### pkmn/site: read Pokémon Z's item icons from its zip

Production's Pokémon Z, uploaded on 2026-12-15, reads 935 items on maps but no item icons (`itemIcons` null on its card; Añil's reads 893). Find why the icon read (`refreshItemIcons`, `api/_lib/item-icons.ts`) finds nothing in Z's zip and fix it or record why Z has none.

**Touches:** `pkmn/site/api/_lib/item-icons.ts`, `docs/pkmn/site/`

### pkmn/site: give each game its own cartridge

The owner settled on 2026-12-15 that each game shows its own cartridge: a colour of its own and a letter on its label, picked per game. Today every game draws the one `cartridge` pixel icon (`src/components/pixel-icon.tsx`) in `pixel-case` and `pixel-notch`, on `/admin/games`, the admin overview and the series page ([Site Design System](../pkmn/site/reference/design-system.md), the pixel colours and `PixelIcon`).

**Do:**
- [ ] Add a few cartridge colours to the design tokens (Añil's indigo, Pokémon Z's Zygarde green and black among them) and a letter on the cartridge's label, and keep the icon's shape and size.
- [ ] Pick each game's colour and letter on its card at `/admin/games` (a column on `game` with its migration; Añil "A" indigo and Pokémon Z "Z" green from the migration), and draw it wherever the cartridge shows.

**Acceptance:**
- Claude-run: `npm run gate` from `pkmn/site/`; through `verify-site` as admin: each seeded game's card, the admin overview and a series page show its own cartridge at 390 and 1440 px.
- Human-run: the owner sees Añil's and Z's cartridges on production.
- Reuse: `PixelIcon`; the game card's costs form.
- Neighbors: the series scenes' pixel art.
- Forbidden: a raw colour outside the tokens.

**Touches:** `pkmn/site/src/components/pixel-icon.tsx`, `pkmn/site/src/index.css`, `pkmn/site/src/pages/admin-games.tsx`, `pkmn/site/src/pages/admin.tsx`, `pkmn/site/src/pages/series.tsx`, `pkmn/site/api/_lib/`, `pkmn/site/shared/games.ts`, `pkmn/site/drizzle/`, `docs/pkmn/site/`

### pkmn/games/anil: ship Añil as a base game and a package release, as Pokémon Z

The owner settled on 2026-12-15 that Añil moves to Pokémon Z's model: production's Añil game holds Pokémon Añil v4.14's archive as a known base build and the Randomlocke mod as a package release over it, so its card at `/admin/games` shows the Package release box and series 1's download is built per player the same way. Today the site knows one base build, Z's `es-v2.19` (`BASE_BUILDS`, `pkmn/site/shared/games.ts`), Añil's zip has the mod built in, and the box is shown only for a known build ([The pkmn Site → Games](../pkmn/site/explanation/site.md#games)). Añil's tooling already pins its archive (`es-v4.14`, `pkmn/games/anil/src/anil/install/`) and installs the mod; Z's `z release` (`pkmn/games/z/src/z/install/release.py`) is the model, copied, never imported (`pkmn/games/z/CLAUDE.md`).

**Do:**
- [ ] Add Añil's `es-v4.14` archive hash to the site's known base builds, and whatever the site reads from a base zip (item icons, items on maps) for a build of Añil's, or say why it reads nothing.
- [ ] Add `anil release`, writing the Randomlocke mod's files as a package release with `z_release.json`-shaped hashes (or a manifest of Añil's own name the site reads), and document it in Añil's install how-to.
- [ ] Check a per-player build of a series on Añil plays (the mod's settings and nothing of Z's sync), and record in The pkmn Site what an Añil release carries.

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/anil/`; `npm run gate` from `pkmn/site/`; through `verify-site`, a seeded Añil game takes the base and the release and its card shows the box; `anil check` on a game installed from a downloaded per-player zip.
- Human-run: the owner uploads Añil's archive and release to production's Añil game at `/admin/games` and downloads series 1's game.
- Reuse: `z release` as the model; the site's release upload and manifest check.
- Neighbors: Pokémon Z's game on production.
- Forbidden: importing from `pkmn/games/z/`; series 1's saves or snapshots touched.

**Touches:** `pkmn/games/anil/`, `docs/pkmn/games/anil/`, `pkmn/site/`, `docs/pkmn/site/`

### general: take Kubernetes commands out of the docs

Added 2026-12-15 for the owner's rule in the root `CLAUDE.md` ("Platform-agnostic"): no `kubectl` or `flux` commands in this repository; cluster-side steps live in `dloez`, and anything an operator does to a running app is an admin action of that app. `grep -rn -E "kubectl|flux " docs/` finds them in the how-tos to run home's, pkmn's and dj's APIs on `tom` (`docs/home/site/how-to/run-the-api-on-tom.md`, `docs/home/site/how-to/deploy-the-site.md`, `docs/pkmn/site/how-to/run-the-api-on-tom.md`, `docs/dj/panel/how-to/run-on-tom.md`), the bot's (`docs/home/bot/how-to/run-and-deploy-the-bot.md`), Showdown's deploy (`docs/pkmn/showdown/how-to/deploy-showdown.md`), the site's logs line (`docs/pkmn/site/explanation/site.md`, "Observability"), the cutover record (`docs/general/how-to/cut-home-and-pkmn-over-to-tom.md`) and the tom-migration idea. The pkmn site's item-maps re-read and manual sweep are already becoming admin actions.

**Do:**
- [ ] Replace each command: a step done on the cluster becomes a pointer to the `dloez` doc that owns it; a step that acts on a running app becomes that app's admin action, queued as its own entry where it does not exist yet; a read (logs, rollout status) is named without its command.

**Acceptance:**
- Claude-run: `grep -rn -E "kubectl|flux (get|reconcile)" docs/ CLAUDE.md` prints nothing outside what the question below keeps.
- Human-run: none.
- Reuse: the admin actions each app already has.
- Neighbors: the pkmn site's item-maps and sweep admin actions.
- Forbidden: a cluster command moved into another file of this repository.

**Touches:** `docs/`
**Needs the author:**
- Do the dated records keep their commands as history (the cutover how-to of 2026-12-08 and `docs/work-in-progress/tom-migration/`), or are they rewritten too? Recommended: keep the records as they are, since they say what was run on a date, and clean every doc that tells someone what to do now.

### pkmn/games/z: run the sync checks on a party with a living Pokémon

Found by series 2's work queue (2026-12-15). `z check sync` and `z check admin-revive` kill a Pokémon the check adds. The package snapshots in the data root used for them (`wq-capture-newgame`, `wq-capture-final`, `wq-screens-carriage`) hold an empty party, so that death is a total wipe: the wipe message (`ZNuzlocke.wipe_out`) waits for input on the hidden window, no autosave runs, and the offline events never reach the outbox. Seen on 2026-12-15 with the package both before and after "Ingest nothing from a finished series"; after it, `old-settings` refuses because the map is not idle. Two passes that day worked around it by adding a living Pokémon by eval.

**Do:**
- [ ] Take a package snapshot past the carriage with one living Pokémon in the party, name it in Package Design → How the Checks Run for these checks, and say in the `sync` bullet that the party needs a living Pokémon besides the ones it adds, as `admin-revive`'s already does.

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; `z check sync`, `admin-revive` and `old-settings` passing from the named snapshot.
- Human-run: none.
- Reuse: `z snapshot` ([How to Run the Harness](../pkmn/games/z/how-to/run-the-harness.md)).
- Neighbors: series 2's "Play series 2's package through the whole game".
- Forbidden: none.

**Touches:** `docs/pkmn/games/z/explanation/package-design.md`, `docs/pkmn/games/z/how-to/run-the-harness.md`

### pkmn/site: several series run at once

The owner wants more than one series running at a time (2026-10-27). A partial unique index, `series_one_running_idx` in `api/_lib/schema.ts`, lets one run, and the site leans on that: `/` sends a player to the running series (`src/pages/home.tsx`), the header's PC section opens their PC in it (`src/components/site-nav.tsx`), the team builder takes the sources a player may start from and a new team's pool from it (`api/_lib/teams.ts`), the admin overview shows one running banner (`src/pages/admin.tsx`), and starting a series needs the running one finished (`startChecklist` in `shared/series.ts`, `otherRunning` in `api/_lib/series-data.ts`). A hidden test series is exempt from all of this: it runs beside the running series without counting as it ([The pkmn Site → Series](../pkmn/site/explanation/site.md#series), "Hidden test series").

**Do:**
- [ ] Per the author's answers: drop the index with its migration, and make each place above handle several running series.

**Acceptance:**
- Claude-run: `npm run gate`; through `verify-site`, start a second series beside the seeded Series 1, add Leaf to both mid-way, and see Leaf land straight on the site; read `/`, the PC tab, New team and the admin overview with both running.
- Human-run: none.
- Reuse: the series list's banners (`src/pages/series-list.tsx`).
- Neighbors: the league ([The pkmn Site → League](../pkmn/site/explanation/site.md#league)), which draws its rounds per series.
- Forbidden: none yet.

**Touches:** `pkmn/site/api/`, `pkmn/site/shared/series.ts`, `pkmn/site/src/`, `pkmn/site/drizzle/`, `pkmn/site/scripts/seed.ts`, `docs/pkmn/site/`
**Needs the author:**
- Where `/` sends a player in several running series: the series list, the newest, or the one they last opened?
- Which series the header's PC tab opens.
- Which running series' snapshots and pool the team builder starts a new team from.
- How the admin overview shows several running series.
- Whether starting a series still asks for anything about the ones running.

### pkmn/site: pass the Showdown key variable to the verify reset's compose down

Found by series 2's work queue (2026-12-14). [How to Verify the Site](../pkmn/site/how-to/verify-the-site.md)'s Reset step runs `docker compose down -v` (line 63) without `SHOWDOWN_LOGIN_PUBLIC_KEY`, while the next line's `up` sets `SHOWDOWN_LOGIN_PUBLIC_KEY=x`. `compose.yaml:37` reads it as `${SHOWDOWN_LOGIN_PUBLIC_KEY:?…}`, which Compose refuses to leave unset for any command, so the reset fails before it removes the volumes.

**Do:**
- [ ] Give the Reset step's `down -v` the same `SHOWDOWN_LOGIN_PUBLIC_KEY=x` its `up` has, and the same in any other doc that runs `docker compose down` in `pkmn/site/`.

**Acceptance:**
- Claude-run: the Reset step as written runs on a fresh stack.
- Human-run: none.
- Reuse: the `up` line's prefix.
- Neighbors: [How to Run and Deploy the Site](../pkmn/site/how-to/run-and-deploy-the-site.md)'s local stack.
- Forbidden: none.

**Touches:** `docs/pkmn/site/how-to/`

### general: roll the APIs on tom over without a gap

The owner asked for it on 2026-12-08. `pkmn-api` and `home-api` deploy with `Recreate` (`homelab/apps/tom/pkmn.yaml` and `home.yaml` in `dloez`), so on every new image the old pod stops before the new one opens the SQLite file, and the API is down while the new pod starts. `pkmn-web` already rolls with no gap. Measured on 2026-12-08 at the deploy of `eb4b25f`: `pkmn.enbraile.vip/api/health` failed for about 50 s, about 20 s of `502` while the pods were replaced, then `503` ("no available server") until Pangolin's next health check, 30 s after it had marked the target unhealthy. A rollover with no failed check never marks it unhealthy, so it saves both parts. The volume does not force `Recreate`: `ReadWriteOnce` binds a volume to a node, not a pod, `tom` has one worker, and SQLite in WAL mode with `busy_timeout = 5000` (`api/_lib/db.ts` in both sites) lets two processes on one host share the file. What does force it is that the code and its decisions assume exactly one process ([Hosting](../general/explanation/hosting.md), [The pkmn Site → Decisions](../pkmn/site/explanation/site.md#decisions)).

**Do:**
- [ ] In `dloez`, as a pull request announced to its session: both APIs' Deployments to `RollingUpdate` with `maxSurge: 1` and `maxUnavailable: 0`, and a required pod affinity to the app's own pods on `kubernetes.io/hostname`, so the new pod lands on the node that holds the volume if a second Longhorn node ever joins.
- [ ] Make each start safe beside a running old process:
  - Migrations become expand and contract: a migration must work with the previous release's code (add a column now, drop the old one a release later). Write the rule into `pkmn/site/CLAUDE.md` and `home/site/`'s rules, and into the migration decisions of both sites' docs.
  - pkmn's start recreates the league clock's triggers. Make that one transaction, or skip it when they already match, so no write by the old process misses a clock bump.
  - Check what else each start writes or assumes it has alone.
- [ ] Reword the decisions that rest on one process, each saying what holds during the overlap:
  - the daily sweep timer, which runs once with no lock;
  - the in-memory request limits, split between two pods for a few seconds;
  - home's in-memory sign-in limiter;
  - "opened by that app's one process" in Hosting;
  - the `Recreate` lines in the how-tos.

**Acceptance:**
- Claude-run:
  - `npm run gate` in `pkmn/site/` and `home/site/`.
  - Deploy a new image of each API while a loop calls `/api/health` once a second through `casper`: no failed request, and `kubectl get pods -w` shows the new pod ready before the old one ends.
  - The same with a migration that adds a column, while a write runs every second through the site.
- Human-run: the owner merges the `dloez` pull request.
- Reuse: `pkmn-web`'s `RollingUpdate`.
- Neighbors: the tom migration's clean-up entries, which touch the same manifests.
- Forbidden: more than one replica at rest; a migration that breaks the previous release's code.

**Touches:** `pkmn/site/api/_lib/db.ts`, `pkmn/site/CLAUDE.md`, `home/site/`, `docs/pkmn/site/`, `docs/home/site/`, `docs/general/explanation/hosting.md`

### pkmn/games/z: fix the findings link in the runtime reference

`docs/pkmn/games/z/reference/runtime.md:11` (the Source row) links series 2's findings as `../../../work-in-progress/series-2/pokemon-z-findings.md`, which resolves to `docs/pkmn/work-in-progress/` and does not exist; from `docs/pkmn/games/z/reference/` it needs four `../`. Since `cea3818`. Found by the series 2 gardener pass, 2026-12-11. The findings doc is non-authoritative and goes when series 2's idea dir closes, so the row may instead cite what it needs ([Install the Game](../pkmn/games/z/how-to/install-the-game.md)) rather than link the findings.

**Do:**
- [ ] Repoint or replace the link so it resolves, and check every relative link in `docs/pkmn/games/z/` resolves.

**Acceptance:**
- Claude-run: a relative-link check over `docs/pkmn/games/z/` reports nothing missing.
- Human-run: none.
- Reuse: none.
- Neighbors: the other rows of the same table.
- Forbidden: none.

**Touches:** `docs/pkmn/games/z/reference/runtime.md`

### pkmn/site: say on the admin form that a finished series' settings still change

The admin series form tells an admin of a finished series "Only the rules can still change." (`pkmn/site/src/pages/admin-series.tsx:73`, Spanish "Solo las reglas pueden cambiar aún." at `:135`). But the Settings section's Save settings works in any state: `SettingsEditor` is not gated on the state, and `PUT /api/admin/series/<id>/settings` (`api/_lib/settings.ts`) has no state check. That is what The pkmn Site → Series describes. Make both strings name the settings with the rules, and drive it through `verify-site`.

**Touches:** `pkmn/site/src/pages/admin-series.tsx`

### pkmn/site: hold series 1's rules as settings

Series 2's rules are settings the site holds as data, edited by admins and drawn on the series page ([The pkmn Site → Series](../pkmn/site/explanation/site.md#series), "Settings"); series 1 has none, so its page shows only the written rulebook and its league reads constants in `shared/league.ts`. Convert series 1's rulebook ([Series 1 Rules](../pkmn/series/1/reference/rules.md)) into the same settings (owner, 2026-12-11), to be taken up once the series 2 idea is done.

**Do:**
- [ ] Give series 1 a settings version holding its rulebook's numbers and switches, extending the settings structure where series 1 has a rule series 2 lacks, and show it on series 1's page.
- [ ] Make series 1's league and cup read their constants from its settings, with no change to any result already recorded.
- [ ] Drive it through `verify-site`.

**Touches:** `pkmn/site/`, `docs/pkmn/site/`, `docs/pkmn/series/1/`

### pkmn/games/z: make `z check abilities`' Relic Song check steady

Found by series 2's work queue (2026-12-14). `check_move_relic_song` (`pkmn/games/z/src/z/harness/check.py`, reading `results["RELIC_SONG"]`) fails on some runs and passes on others, on the unmodified package too: that day, eight runs in a row of its "one foe" case on the base package left Meloetta's form at 1 three times and 0 five times, with the "se ha transformado" message shown each time (the pass's own runs, not repeated by the queue).

**Do:**
- [ ] Find what puts the form back, or what the test misses, and make the case deterministic.

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; `z check abilities` passing its Relic Song case on repeated runs.
- Human-run: none.
- Reuse: the case's own setup in `check.py`.
- Neighbors: Relic Song in Package Design → Z's Own Effects.
- Forbidden: none.

**Touches:** `pkmn/games/z/src/z/harness/check.py`, `pkmn/games/z/src/z/package/ruby/z_abilities.rb`

## Ideas

### pkmn/site: enforce a series' rules in team building

A series' rules are Markdown the site only shows ([The pkmn Site → Series](../pkmn/site/explanation/site.md#series)). Later, team building could hold teams to them (e.g. one legendary per team).

### pkmn/site: show only what a series' rules allow of others' PCs

Every PC at every snapshot was open to every player at first ([The pkmn Site → Decisions](../pkmn/site/explanation/site.md#decisions)). A series' rules may limit what a player sees of others' boxes (the league's box sheet), and the site could show only that. Left out of site v2. _(owner, 2026-10-22)_ The league already limits it: a player sees others' saves only up to their own round, and a closed round hides its snapshots until the match has a result ([The pkmn Site → Snapshots](../pkmn/site/explanation/site.md#snapshots), "Whose saves a reader sees"); this idea is what a series' rules allow beyond that.

### dj: count skips against a song in autoplay

Explore seeds autoplay from the songs each listener asked for, weighted by how often ([The DJ Bot → Decisions](../dj/bot/explanation/bot.md#decisions)), and history saves a song when it starts, with no record of a skip. A song its requester, or the call, skipped quickly could weigh less as a seed, or be kept out of picks. Unscoped: what counts as a quick skip, whose skip counts, and whether it applies to Session too. Left out when Explore was built. _(owner, 2026-11-07)_
