# Series 2 — Tasks

Series 2's work after its questions were settled and the group accepted them on 2026-12-10, updated as it is worked on. **Done:** the rulebook, its points and its settings ([Series 2 Rules](../../pkmn/series/2/reference/rules.md)); the game facts behind them checked in game ([Story and Fights](../../pkmn/games/z/reference/story.md), [Shinies](../../pkmn/games/z/reference/shinies.md), [Species and Forms](../../pkmn/games/z/reference/species.md), [Mega Evolution](../../pkmn/games/z/reference/mega-evolution.md), [Items and Shops](../../pkmn/games/z/reference/items.md), [Challenge Modes](../../pkmn/games/z/reference/modes.md), [Randomizer](../../pkmn/games/z/reference/randomizer.md), [Saves](../../pkmn/games/z/reference/saves.md)), with how Z changes official species, moves and learnsets ([Changes to Official Data](../../pkmn/games/z/reference/official-data.md), [Changes to Official Learnsets](../../pkmn/games/z/reference/official-learnsets.md)); the package scoped ([Discovery → The Package's Build](discovery.md#the-packages-build)) and the rules held as settings on the site, which the package ships as its default settings file ([The pkmn Site → Series](../../pkmn/site/explanation/site.md#series), "Settings"); and the package itself, as far as Package Design's "Built so far" goes: the new game set up for series 2 with no mode menu, official Gen 7 species and move data, the fixed draw and random pools, the Nuzlocke, captures, nicknames, the strong-Pokémon limit, level caps, autosave, shops, gym rewards and shinies ([Package Design](../../pkmn/games/z/explanation/package-design.md)). The site builds each player's game with their own key at download, and an admin can revoke a key ([The pkmn Site](../../pkmn/site/explanation/site.md)), and it receives the uploads the game signs and sends after each autosave ([The pkmn Site → Games](../../pkmn/site/explanation/site.md#games), "The sync"; [Package Design → The Sync](../../pkmn/games/z/explanation/package-design.md#the-sync)). The series page shows each synced player's live PC, deaths counted from the stored events, and last sync ([The pkmn Site](../../pkmn/site/explanation/site.md)). The synced state carries each Pokémon's learnset, its TM moves, rolled in game before each save, its abilities and its bag's battle items. The live PC is hidden wherever the saves rule hides the player's latest snapshot. The team builder offers a Pokémon Z game's Mega Stones, their Showdown ids from the official data. A series setting keeps Compare's calc and matchups off a rival's team or PC. An admin page shows each player's game and flags uploads made on old settings. A player who loses every Pokémon stays on the map, fights nothing, and is flagged for an admin. Contrary and Harvest play as Showdown's Gen 7 does, without Z's crashes. A running game fetches the site's signed settings when the sync's answer offers a newer version, and applies them at the next quiet moment ([Package Design → The Site's Settings](../../pkmn/games/z/explanation/package-design.md#the-sites-settings)). For battle effects, Z's ability tests in its move, battler, effects and round code and its move classes 000 to 0FF are compared with Showdown's Gen 7 ([Changes to Official Data → Ability Effects](../../pkmn/games/z/reference/official-data.md#ability-effects), [Effect Classes](../../pkmn/games/z/reference/official-data.md#effect-classes)), and the package plays Gen 7's for the abilities and the critical-hit chance [Package Design → Z's Own Effects](../../pkmn/games/z/explanation/package-design.md#zs-own-effects) lists. The random abilities draw every official ability but the ten Showdown ties to their species and Wonder Guard, which Shedinja alone keeps. Wonder Guard stops a delayed Future Sight or Doom Desire that is not super effective, as Showdown's does. An admin revives a player's fallen Pokémon from the admin page; the game takes it signed at its next sync, applies it once with a notice, and the feed shows it. **Left, in this order:** the site's share (the admin's gifts, once the author says what a gift may be, the updates reaching a running game, the trainers beaten and the finale's events, a finished series' uploads, milestone saves, the run's points, the maps, series 2's Showdown format, and the battles' points and the cup, once the author sets the tie-break); then the package played through the whole game; and last, series 2 opened on the production site. Waiting on the author: what an admin may give, the final points' tie-break, whether the Mega Stone stays a gym reward, and series 2's start date and players. What is settled and the evidence behind it are in [Discovery](discovery.md); the meeting's own words are in [Discovery → The Meeting of 2026-12-10](discovery.md#the-meeting-of-2026-12-10).

## Settle what an admin may give a player

Added by the gardener on 2026-12-14. [Discovery → Admin Tools](discovery.md#admin-tools) settles that an admin may give an item or a Pokémon, that the gift reaches the game as a revive does, and that the feed shows it. It does not say what the admin chooses for a Pokémon they give, or what rules a gift is held to. "Give a player an item or a Pokémon from the admin page" builds "a Pokémon built on the admin page" and forbids only a gift that skips the strong-Pokémon limit or the nickname rule. The rulebook holds every random Pokémon, gifts included, to official Gen 1–7 species, the badge window and the 600 line (`rules.md:10`, `:20`, `:21`), and bans some items from every source ([Series 2 Rules → Shops, Crafting and Items](../../pkmn/series/2/reference/rules.md#shops-crafting-and-items)). An admin's gift is not a random one, though.

**Do:**
- [ ] Ask the author the questions below, one at a time, and record each answer in Discovery → Admin Tools. The rulebook line and its dated decision come with "Give a player an item or a Pokémon from the admin page".

**Acceptance:**
- Claude-run: none.
- Human-run: the author answers each question.
- Reuse: [Discovery → Admin Tools](discovery.md#admin-tools).
- Neighbors: none.
- Forbidden: an answer assumed rather than given.

**Touches:** `docs/work-in-progress/series-2/discovery.md`
**Needs the author:**
- What does an admin choose for a Pokémon they give? One option: only its species, form and level, with the rest made by the game as for any gift (nature, IVs, its ability from the save's random list, its level-up moves, a shiny roll at the gift odds and under the cap). The other: also its nature, ability, moves and shininess. Recommended: species, form and level, so a gift settles a case without being a Pokémon no run could hold. The alternative lets an admin give back a lost Pokémon exactly.
- Beyond the strong-Pokémon limit and the nickname, is a given Pokémon held to the rules a random one is: official Gen 1–7 only, nothing above 600 and no family whose last evolution is above 600, the badge window, no species the player owns? Recommended: Gen 1–7 and the 600 line always, with the window and owned species left to the admin.
- May an admin give any item the game holds, or only one the rules let a player have (no revive item, no Poción Brillante, no IV or EV item)? Recommended: only what the rules allow.

## Give a player an item or a Pokémon from the admin page

The other two admin actions, through the revive's path: an item to the bag, a Pokémon to the party or, if full, the PC, each with a notice, reported back once and shown in the feed ([Discovery → Admin Tools](discovery.md#admin-tools)).

The gardener noted on 2026-12-14 that the landed revive takes one kind only. Its table holds `kind` checked against `('revive')` and a `personal_id` and `pokemon` that are `NOT NULL` (`drizzle/0012_admin-actions.sql`, `gameAction` in `api/_lib/schema.ts`). `GAME_ACTION_KINDS`, `gameActionInput` and `syncAction` in `shared/sync.ts` allow `revive` alone. The sync ties an event to its action only for a `revive` (`api/_lib/sync.ts`). The game skips any action that is not a `revive` with an integer `personalId` (`ZActions.fetched`, `z_actions.rb:80`). So a gift widens each of those, with a migration that rebuilds `game_action` and `series_event` for their kind checks. The rulebook line needs its dated decision in `competition-format.md` (`pkmn/CLAUDE.md` → Series Rules), as the revive's had.

**Do:**
- [ ] Queue a gift of an item, or of a Pokémon built on the admin page, and deliver and apply it as a revive is.
- [ ] Show each gift in the feed as an admin change; record in the rulebook that an admin may give items and Pokémon.
- [ ] Add `z check` cases for an item and for a Pokémon into a full party.

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; `npm run gate` from `pkmn/site/`; the `z check` cases; the actions driven through `verify-site`.
- Human-run: an admin gives a player an item and a Pokémon; the player's game shows both with their notices; the feed shows both.
- Reuse: the revive's queue, delivery and report.
- Neighbors: the revive ([Package Design → Admin Actions](../../pkmn/games/z/explanation/package-design.md#admin-actions), [The pkmn Site → Games](../../pkmn/site/explanation/site.md#games), "Admin actions"; `z_actions.rb`, `api/_lib/admin-game.ts`, `src/pages/admin-game.tsx`).
- Forbidden: a gift that skips the strong-Pokémon limit or the nickname rule without the package's own checks.

**Touches:** `pkmn/games/z/src/z/package/ruby/`, `pkmn/games/z/src/z/harness/check.py`, `docs/pkmn/games/z/`, `pkmn/site/api/_lib/`, `pkmn/site/shared/`, `pkmn/site/src/pages/admin-game.tsx`, `pkmn/site/src/feed/`, `pkmn/site/drizzle/`, `pkmn/site/scripts/seed.ts`, `docs/pkmn/site/`, `docs/pkmn/series/2/reference/rules.md`, `docs/pkmn/series/2/explanation/competition-format.md`, `docs/pkmn/index.md`
**After:** Settle what an admin may give a player

## Install a newer package at start and restart

The game's half of updating itself: at start, when online, the game installs a newer package and restarts ([Discovery → The Package's Build](discovery.md#the-packages-build)). Split by the pass of 2026-12-14 from "Update the game by itself".

The site serves it ([The pkmn Site → Games](../../pkmn/site/explanation/site.md#games), "The package update"): `GET /api/series/<n>/sync/release`, signed and answered as the settings fetch is, gives the player's manifest `{ build, packageVersion, commit, files }`, each file `{ path, sha256, size }`, the release's files, its `z_release.json`, the series' `z_settings.json` and the player's extras; `GET /api/series/<n>/sync/release/<SHA-256 of the manifest's bytes>` gives the files' bytes back to back in that order, unsigned, or 409 when the manifest changed. The game's signed fetch is `ZSync.fetch(kind)` in `z_sync.rb`, through `curl.exe -s -f` or the WinHTTP fallback in `cscript.exe`; that fallback has only fetched JSON so far, so a binary body through it needs checking. The game reads its Ruby from `mkxp.json`'s `preloadScript` list, so a file a release drops is no longer loaded even if left on disk. The harness tracks the game by its Windows process ID (`GameLock.game_pid`, `z.harness.lock`) and loads the bridge through the working copy's own `mkxp.json`, which a release's `mkxp.json` lacks, so a check that lets the game restart into the release loses its session.

**Do:**
- [ ] At start, with `z_player.json` and online, fetch the signed manifest; when its `packageVersion` is above the running one, fetch the body, check every file's size and SHA-256 against the manifest, then write the files, `z_release.json` last, and restart the game. Offline, or on any failure, start as before and never block the title for long.
- [ ] Never write `z_player.json` or a save.
- [ ] Add a `z check` updating from one release to the next: a stand-in release with a higher package version served by the local site, every file checked and written, and the restart reached.

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; the `z check`.
- Human-run: the owner publishes a new release and their game updates at the next start.
- Reuse: the signed fetch (`ZSync.fetch`) and its signature check (`ZSettings`); CNG through `bcrypt.dll` for SHA-256.
- Neighbors: [Package Design → The Sync](../../pkmn/games/z/explanation/package-design.md#the-sync), [The Site's Settings](../../pkmn/games/z/explanation/package-design.md#the-sites-settings).
- Forbidden: an update applied without hash checks.

**Touches:** `pkmn/games/z/src/z/package/`, `pkmn/games/z/src/z/install/`, `pkmn/games/z/src/z/cli.py`, `pkmn/games/z/src/z/harness/`, `docs/pkmn/games/z/`

## Refuse uploads below an admin-set package minimum

The site refuses uploads from package versions below a minimum an admin sets ([Discovery → The Package's Build](discovery.md#the-packages-build)). Split by the pass of 2026-12-14 from "Update the game by itself".

An upload names no package version: it is `{ at, settings, events, state }` (`syncUpload`, `pkmn/site/shared/sync.ts`). The game reads an answer only when the request exits 0, and `curl.exe` runs with `-f`, so any 4xx is a failure the game retries after 15, 30, 60, 120 and then every 300 s ([Package Design → The Sync](../../pkmn/games/z/explanation/package-design.md#the-sync), step 4); a refusal has to be a 200 answer the game reads, one that confirms no event (`last` drops events from the outbox) and stores nothing, with a hold-off so the game does not upload again every frame. The answer's `refused` already means refused event ids, so the refusal needs a field of its own.

**Do:**
- [ ] Send the running package version with each upload.
- [ ] Let an admin set a series' minimum package version, and show each player's version on their game page.
- [ ] Answer an upload below the minimum with a refusal the game reads and shows, telling the player to restart the game to update, keeping its outbox for after the update.
- [ ] Add a `z check` for the refusal against the local site.

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; `npm run gate` from `pkmn/site/`; the `z check`; the admin pages driven through `verify-site`.
- Human-run: an admin raises the minimum; a game below it shows the refusal and, once updated, uploads again.
- Reuse: the sync's answer and its old-settings flag (`oldSettingsOf`, `api/_lib/sync.ts`); the player's game page (`src/pages/admin-game.tsx`).
- Neighbors: [The pkmn Site → Games](../../pkmn/site/explanation/site.md#games), "The sync" and "A player's game".
- Forbidden: a refusal the game treats as a failed upload, or one that drops its events.

**Touches:** `pkmn/games/z/src/z/package/ruby/`, `pkmn/games/z/src/z/harness/check.py`, `docs/pkmn/games/z/`, `pkmn/site/api/_lib/`, `pkmn/site/shared/`, `pkmn/site/src/pages/`, `pkmn/site/src/series/`, `pkmn/site/drizzle/`, `pkmn/site/scripts/seed.ts`, `docs/pkmn/site/`
**After:** Install a newer package at start and restart

## Report each story trainer beaten to the site

Added by the gardener on 2026-12-14. The run's points give 0.05 per story trainer beaten, each trainer once, and 1 more per mini-boss on the series' list. Gym leaders, rematches and the Pokémon League do not count as story trainers ([Series 2 Rules → The Run's Points](../../pkmn/series/2/reference/rules.md#the-runs-points), [Mini-Bosses](../../pkmn/series/2/reference/rules.md#mini-bosses)). Discovery lists "trainer beaten" among the events after which the game autosaves and uploads ([Discovery → The Package's Build](discovery.md#the-packages-build), "Reaching the site"). The package does autosave after one (`ZAutosave::TRAINER_BEATEN`, `z_autosave.rb:47`), but `ZSync` raises only the feed's six kinds. The site refuses any other kind (`feedEvent` in `pkmn/site/api/_lib/sync.ts`; `series_event`'s kind is checked against `FEED_KINDS`) and still confirms it, so the game drops it. Nothing the site holds today says which trainers a player has beaten. Every trainer a player beats before this lands is lost to the scoring.

**Do:**
- [ ] Raise a "trainer beaten" event when a trainer battle is won, naming the trainer well enough for the site to tell each trainer once, a gym leader, a rematch and the Pokémon League from a story trainer, and a mini-boss by the list's names. How it names them is a build choice, recorded in Package Design.
- [ ] Store it on the site in `series_event` beside the feed's kinds, so the run's points read it, without drawing it in the feed. Update The pkmn Site's Events paragraph.
- [ ] Extend `z check sync` with a trainer battle won and its event stored.

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; `npm run gate` from `pkmn/site/`; `z check sync`; the feed through `verify-site` shows no post for the stored event.
- Human-run: the owner beats a story trainer in game and finds its row in `series_event`.
- Reuse: the sync's events and outbox (`ZSync.event`); `series_event` ([The pkmn Site → Decisions](../../pkmn/site/explanation/site.md#decisions), "The feed's build choices": "so the sync and the run's points read the same rows").
- Neighbors: the `blackout` event, raised from the same `pbStartBattle` wrap.
- Forbidden: a trainer list written by hand in code instead of the settings' mini-boss list.

**Touches:** `pkmn/games/z/src/z/package/ruby/`, `pkmn/games/z/src/z/harness/check.py`, `docs/pkmn/games/z/explanation/package-design.md`, `pkmn/site/shared/feed.ts`, `pkmn/site/shared/sync.ts`, `pkmn/site/api/_lib/`, `pkmn/site/drizzle/`, `pkmn/site/src/feed/`, `docs/pkmn/site/`, `docs/pkmn/index.md`

## Report El Arma Definitiva, the Pokémon League and the credits

The run's points close a 13th stretch at El Arma Definitiva, reached when the player answers Sí to the guard of map 486, count the Pokémon League's best try by block, with a lost try costing no blackout, and take Hall of Fame at the credits ([Series 2 Rules → The Run's Points](../../pkmn/series/2/reference/rules.md#the-runs-points), [The Pokémon League](../../pkmn/series/2/reference/rules.md#the-pokémon-league)). The game autosaves after a capture, death, shiny, gym, reward, egg, wild battle, trainer beaten and blackout ([Discovery → The Package's Build](discovery.md#the-packages-build), "Reaching the site"). It sends the site only the feed's kinds, though: capture, death, shiny, gym, mega and blackout ([Package Design → The Sync](../../pkmn/games/z/explanation/package-design.md#the-sync), item 1; corrected by the gardener, 2026-12-14). None of those names these milestones, so the scoring and milestone entries have nothing to read them from. "Trainer beaten" reaches the site only once "Report each story trainer beaten to the site" lands.

**Do:**
- [ ] Send reaching El Arma Definitiva, each Pokémon League fight won or lost with its block, and the credits, so the site can read them, autosaving after each as after the other events; whether as new kinds of event or read from "trainer beaten", "blackout" and the state is a build choice, recorded in Package Design.
- [ ] Add `z check` runs for them.
- [x] Report a Mega Stone obtained (a placed stone picked up, the League's purchase; the gym reward's stone already comes with the reward event), which the feed shows as its "Mega" (owner, 2026-12-11). Done in `1ebc32b` (`ZStones.stored`, the `mega` event), sent but not covered by any `z check` case, and it also sends a gym reward's stone, which the owner kept on 2026-12-14 ([Discovery → Gym Rewards](discovery.md#gym-rewards)).

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; `npm run gate` from `pkmn/site/` if the site's events change; the `z check` runs.
- Human-run: none.
- Reuse: the sync's events and outbox; [Story and Fights → The Finale](../../pkmn/games/z/reference/story.md#the-finale).
- Neighbors: the scoring and milestone entries.
- Forbidden: none.

**Touches:** `pkmn/games/z/src/z/package/ruby/`, `pkmn/games/z/src/z/harness/check.py`, `docs/pkmn/games/z/`, `pkmn/site/shared/feed.ts`, `pkmn/site/shared/sync.ts`, `pkmn/site/api/_lib/`, `pkmn/site/drizzle/`, `pkmn/site/src/feed/`, `docs/pkmn/site/`, `docs/pkmn/index.md`
**After:** Report each story trainer beaten to the site

## Ingest nothing from a finished series

The rulebook says the League "is beaten when the credits roll. From then nothing can improve a PC" ([Series 2 Rules → The Pokémon League](../../pkmn/series/2/reference/rules.md#the-pokémon-league)). The owner settled on 2026-12-14 what enforces it: once the series is marked finished, the site ingests nothing more from the game; the game refuses nothing after the credits and the site flags nothing from the events ([Discovery → After the Pokémon League](discovery.md#after-the-pokémon-league)). The sync route refuses only a manual or draft series (409, `pkmn/site/api/_lib/sync.ts`), so a finished series still takes uploads, and its settings route still answers.

The gardener noted on 2026-12-14 that the revive added a third way in since this was written. Every upload's answer names the player's waiting admin actions (`actions`, `syncAnswer` in `shared/sync.ts`). A signed `GET /api/series/<n>/sync/actions` hands them to the game (`api/_lib/sync.ts`), whose `revive` and `unapplied` events close them. And an admin may still queue one on a finished series (`POST …/game/actions`, `api/_lib/admin-game.ts`). What a finished series does with these is not settled anywhere. Decide it with this part's other build choices, within "the site ingests nothing more from the game": a `revive` event is ingested like any other.

**Do:**
- [ ] The sync route stores no events and no state for a finished series, and the game's settings route offers nothing for one. What the game does with that answer (stop sending, keep the outbox, say so) is this part's build decision, recorded in Package Design's Decisions, so an outbox never grows without end.
- [ ] Say in the rulebook's The Pokémon League how the rule is held, with its dated decision in series 2's `competition-format.md`.

**Acceptance:**
- Claude-run: `npm run gate` from `pkmn/site/`; checked on the local stack without the browser: an upload to a finished series stores nothing; the Z gate and `z check sync` if the game changes.
- Human-run: none.
- Reuse: the sync route's series-state check; the admin's Finish on the series page.
- Neighbors: "Update the game by itself", which reads the same answers.
- Forbidden: the game refusing captures, gifts, eggs or trades after the credits.

**Touches:** `pkmn/site/api/_lib/sync.ts`, `pkmn/site/api/_lib/admin-game.ts`, `docs/pkmn/site/`, `pkmn/games/z/src/z/package/ruby/z_sync.rb`, `pkmn/games/z/src/z/package/ruby/z_settings.rb`, `pkmn/games/z/src/z/package/ruby/z_actions.rb`, `pkmn/games/z/src/z/harness/check.py`, `docs/pkmn/games/z/explanation/package-design.md`, `docs/pkmn/series/2/reference/rules.md`, `docs/pkmn/series/2/explanation/competition-format.md`

## Keep milestone saves and snapshots for series 2

At each milestone the game uploads its save as a backup and the site takes the snapshot from the state JSON, so the league's PC freeze at a round's gym and the cup's freeze work for series 2 ([Series 2 Rules → The League](../../pkmn/series/2/reference/rules.md#the-league)).

**Do:**
- [ ] Upload the save file at milestones only; keep only those and the latest.
- [ ] Take each milestone snapshot from the state at the milestone's event: the gyms', El Arma Definitiva's and Hall of Fame's.
- [ ] Show series 2's snapshots on the existing pages.

**Acceptance:**
- Claude-run: `npm run gate` from `pkmn/site/`; `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; driven through `verify-site`.
- Human-run: the owner beats a round's gym; the site shows the frozen PC.
- Reuse: the snapshot model and milestones (`pkmn/site/api/_lib/schema.ts`).
- Neighbors: series 1's snapshot pages.
- Forbidden: every save kept.

**Touches:** `pkmn/games/z/src/z/package/ruby/`, `pkmn/games/z/src/z/harness/check.py`, `docs/pkmn/games/z/`, `pkmn/site/`, `docs/pkmn/site/`, `docs/pkmn/index.md`
**After:** Report El Arma Definitiva, the Pokémon League and the credits

## Score series 2's run from the game's events

The site computes the run's half of the points from the events: deaths and the death limit, trainers beaten once each, the mini-boss list, blackouts, the stretches and the Pokémon League's best try ([Series 2 Rules → The Run's Points](../../pkmn/series/2/reference/rules.md#the-runs-points)).

**Do:**
- [ ] Compute the run points from stored events with the settings' weights.
- [ ] Show them on the series page per player.

**Acceptance:**
- Claude-run: `npm run gate` from `pkmn/site/`; driven through `verify-site` on a recorded event set.
- Human-run: the owner checks a player's run points against a hand count.
- Reuse: the formula in the rulebook and [Points Simulation](points-simulation.md).
- Neighbors: the league's points views.
- Forbidden: a weight in code instead of the settings.

**Touches:** `pkmn/site/`, `docs/pkmn/site/`, `docs/pkmn/index.md`
**After:** Report El Arma Definitiva, the Pokémon League and the credits; Report each story trainer beaten to the site

## Map items and uncaught maps

A page open from the start shows where items lie (not what they hold), and, per player, the maps where they have not caught yet ([Discovery → Wanted Tools](discovery.md#wanted-tools)).

**Do:**
- [ ] Read item ball locations from Z's data into the site.
- [ ] Mark each player's maps with and without a capture from the state.

The gardener noted on 2026-12-14 that the synced state holds each map's wild table met (`wild`, by map id) but not the per-map captures the package keeps (`z_encounters`), and a capture event names its map by name, not id (`ZSync.captured`). So marking the maps needs the game to send its captures by map id, hence `pkmn/games/z/` in Touches. It also leans on the backlog's open question "should maps that share a name share one capture?".

**Acceptance:**
- Claude-run: `npm run gate` from `pkmn/site/`; driven through `verify-site`.
- Human-run: the owner finds an item on the map in game where the page shows it.
- Reuse: the Añil Item Atlas as the model.
- Neighbors: none.
- Forbidden: the game's files in the repository.

**Touches:** `pkmn/games/z/`, `docs/pkmn/games/z/`, `pkmn/site/`, `docs/pkmn/site/`, `docs/pkmn/index.md`

## Play series 2's league in its own Showdown format

Series 2's league runs on the site from its settings: rounds after the configured gyms, Bo3 open sheet, sixes from the frozen PC at most 2 of 550–600, on a Gen 7 doubles format with no Z-Crystals beside series 1's presets, which stay ([Series 2 Rules → The League](../../pkmn/series/2/reference/rules.md#the-league)).

**Do:**
- [ ] Add the series 2 format to the private Showdown and make the site's format per series.
- [ ] Read the league's constants from the series' settings instead of `shared/league.ts`: the settings hold `roundGyms`, `battleLevel`, `strongFrom` and `strongPerTeam`; the sixes, the four brought and the Bo3 are not settings ([Series 2 Rules → Settings](../../pkmn/series/2/reference/rules.md#settings)).

**Acceptance:**
- Claude-run: `npm run gate` from `pkmn/site/`; the Showdown's own build; a match driven through `verify-site`.
- Human-run: two players play a series 2 game on the Showdown and the result lands on the site.
- Reuse: `shared/showdown.ts`, `shared/league.ts`, [The Private Showdown](../../pkmn/showdown/explanation/showdown.md).
- Neighbors: series 1's league.
- Forbidden: series 1's presets changed.

**Touches:** `pkmn/site/`, `docs/pkmn/site/`, `pkmn/showdown/`, `docs/pkmn/showdown/`, `docs/pkmn/index.md`
**After:** Keep milestone saves and snapshots for series 2

## Settle the final points' tie-break

Added by the gardener on 2026-12-14. The rulebook leaves "Ties in the final points" open: "rare (about 0.1% of simulated series); no tie-break is set" ([Series 2 Rules → Open](../../pkmn/series/2/reference/rules.md#open), `rules.md:183`). Series 2's Competition Format says otherwise: "Points and ties come from the formula" (`competition-format.md:46`). "Score series 2's battles and run its cup on the site" seeds the cup by the total and crowns the points leader, so its code has to order equal totals somehow. Series 1's tie-break (the league match between the tied players, then wins among them, then a random draw, [Series 1 Rules](../../pkmn/series/1/reference/rules.md), "Ties") is not carried into series 2's rulebook.

**Do:**
- [ ] Ask the author. Write the answer into the rulebook's Points and take it out of its Open, with its dated decision in `competition-format.md`, whose line 46 is reconciled with it.

**Acceptance:**
- Claude-run: `grep -n -i 'tie' docs/pkmn/series/2/reference/rules.md` shows the rule under Points and nothing under Open.
- Human-run: the author answers.
- Reuse: series 1's "Ties" rule as the model.
- Neighbors: [Series 1 Rules](../../pkmn/series/1/reference/rules.md).
- Forbidden: a tie-break chosen without the author.

**Touches:** `docs/pkmn/series/2/reference/rules.md`, `docs/pkmn/series/2/explanation/competition-format.md`
**Needs the author:**
- What breaks a tie in series 2's final points, and in seeding the cup by points at the end of the league? Series 1's rule (their match, then wins among the tied, then a random draw), the run's points first, the battles' points first, or something else? Recommended: series 1's rule, which the group already plays by.

## Score series 2's battles and run its cup on the site

The rulebook gives 10 points per league match won and 2 per game won, 30, 20 and 10 to the cup's champion, finalist and semifinal losers, seeds the cup by points at the end of the league, crowns the points leader after the cup, and plays the cup with one six locked at its start from the PC frozen at Hall of Fame, four brought, no bans ([Series 2 Rules → The Cup](../../pkmn/series/2/reference/rules.md#the-cup), [The Battles' Points](../../pkmn/series/2/reference/rules.md#the-battles-points)); the settings hold those weights (`matchWin`, `gameWin`, `cupChampion`, `cupFinalist`, `cupSemifinal`). The site's league and cup are series 1's (`shared/league.ts`: `POINTS_PER_WIN` 1, `CUP_TEAM_SIZE` 8, `CUP_BROUGHT` 6, bans), no entry reads those weights or adds the two halves, and Discovery → The Package's Build ("The site's share") does not list them.

**Do:**
- [ ] Add the cup's six and four to the settings structure, run `npm run default-settings` and list them in the rulebook's Settings (owner, 2026-12-11).
- [ ] Series 2's battles' points from its matches and cup with the settings' weights, each player's run, battles and total points on the series page, the cup seeded by the total, and series 2's cup as the rulebook has it.

**Acceptance:**
- Claude-run: `npm run gate` from `pkmn/site/`; driven through `verify-site` on seeded matches and a cup.
- Human-run: the owner checks a player's total against a hand count.
- Reuse: `standings` and the cup in `shared/league.ts` and `api/_lib/cup.ts`; the run's points.
- Neighbors: series 1's league and cup.
- Forbidden: a weight in code instead of the settings; series 1's points or cup changed.

**Touches:** `pkmn/site/`, `docs/pkmn/site/`, `pkmn/games/z/src/z/package/default_settings.json`, `docs/pkmn/series/2/reference/rules.md`, `docs/pkmn/index.md`
**After:** Score series 2's run from the game's events; Play series 2's league in its own Showdown format; Settle the final points' tie-break

## Play series 2's package through the whole game

Each package rule has its own `z check`, run mostly on a new game or a snapshot near the start; nothing has driven one save through the whole story with every hook installed together, where the package's wraps of Pokémon Z's own code meet maps, events and fights no check has reached (owner, 2026-12-11: test the modifications thoroughly before the series, as Añil had a check for each feature, [Randomlocke Design → How the Checks Run](../../pkmn/games/anil/explanation/randomlocke-design.md#how-the-checks-run)).

**Do:**
- [ ] Drive one new game with the harness from the title to the credits on the installed package, through every gym, the prison, El Arma Definitiva's dungeon and the Pokémon League ([Story and Fights](../../pkmn/games/z/reference/story.md)), running the whole `z check` at each gym and milestone and after a save and reload at each; record each session in Runtime Reference → Package.
- [ ] On the way, meet every kind of thing the package changes at least once in play, not by eval: a wild catch and a refused second one, a gift, an egg hatched, a death and a blackout, a mart, a crafting bench, a nest, a placed Mega Stone, a gym reward, a level cap reached, an evolution blocked and one allowed, a TM taught, the Advanced Pokédex, a battle closed mid-fight and continued, each owner's human-run step the earlier entries left (a Beast Boost Ultra Beast raising a stat after a knockout, Knock Off's whole description in the summary, no wing or power item in a mart, "Una megapiedra" in the reward menu, a capped Pokémon gaining no experience) seen on the real screens with a screenshot kept, a sync online and one after playing offline.
- [ ] Read the game's and the bridge's logs of the whole run for any error or message box; fix what the package caused, with a `z check` for each fix, and queue what it did not.
- [ ] List in Package Design → Not Yet Checked what the run could not reach, and say so in the rulebook's "Mostly not yet seen in game" paragraph.

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; the whole `z check` passing at the credits and after a reload there; no error in the run's logs.
- Human-run: the owner plays the first two gyms on a downloaded build and meets no error.
- Reuse: the harness's driving and snapshots ([How to Run the Harness](../../pkmn/games/z/how-to/run-the-harness.md)); every `z check` the package has.
- Neighbors: Añil's `anil check` groups.
- Forbidden: a check passed by eval where the entry says in play; a test file or test runner (the repository has none: a change is checked by running it).

**Touches:** `pkmn/games/z/`, `docs/pkmn/games/z/`, `docs/pkmn/series/2/reference/rules.md`
**After:** Refuse uploads below an admin-set package minimum; Report El Arma Definitiva, the Pokémon League and the credits; Keep milestone saves and snapshots for series 2; Score series 2's battles and run its cup on the site; Give a player an item or a Pokémon from the admin page; Report each story trainer beaten to the site; Ingest nothing from a finished series; Map items and uncaught maps

## Settle whether the Mega Stone stays a gym reward

Added by the gardener on 2026-12-14. The rulebook leaves open "Whether the Mega Stone stays a gym reward, now that the placed stones are rolled" ([Series 2 Rules → Open](../../pkmn/series/2/reference/rules.md#open), `rules.md:185`), as does Competition Format (`competition-format.md:44`: "whether the Mega Stone reward stays is left open"). [Discovery → Gym Rewards](discovery.md#gym-rewards) gives the reason: "with the placed stones rolled, finds alone give nearly every player several usable Megas". It is a setting (`gymRewards`, which holds `megaStone` in `default_settings.json`), so the answer changes no code. But "Open series 2 on the production site" starts the series with the settings at the rulebook's values, and the rulebook still lists the stone among the current rewards (`rules.md:81`).

**Do:**
- [ ] Ask the author. Write the answer into the rulebook's Gym Rewards and take it out of its Open, with its dated decision in `competition-format.md`. If the stone goes, take `megaStone` out of the default `gymRewards` (`shared/series-settings.ts`) and run `npm run default-settings`.

**Acceptance:**
- Claude-run: the rulebook's Open no longer names the Mega Stone reward; if the stone goes, `default_settings.json`'s `gymRewards` lacks `megaStone` and `npm run gate` passes from `pkmn/site/`.
- Human-run: the author answers.
- Reuse: the `gymRewards` setting ([Series 2 Rules → Settings](../../pkmn/series/2/reference/rules.md#settings)).
- Neighbors: none.
- Forbidden: the reward dropped or kept without the author; the reward's code removed rather than switched off by the setting.

**Touches:** `docs/pkmn/series/2/reference/rules.md`, `docs/pkmn/series/2/explanation/competition-format.md`, `pkmn/site/shared/series-settings.ts`, `pkmn/games/z/src/z/package/default_settings.json`
**Needs the author:**
- Does the Mega Stone stay a gym reward from gym 7, now that the placed stones are rolled and finds alone give most players several usable Megas? Recommended: keep it. It is offered only for a living species the player owns without its stone, and the setting can drop it mid-series if Megas prove too common. The alternative is to drop it before the series opens.

## Open series 2 on the production site

Added by the gardener on 2026-12-14. No entry starts series 2 where the group plays it. The site already has the steps: an admin keeps the Pokémon Z game, its base build and its package release at `/admin/games`, creates and starts a series at `/admin/series`, and sets its players and settings there. Each player then downloads their own zip with their key ([The pkmn Site → Series](../../pkmn/site/explanation/site.md#series), [Games](../../pkmn/site/explanation/site.md#games)). The sync takes uploads only from an `automatic` series that is running or finished. The home page shows the feed only once such a series is running ([The pkmn Site → Feed](../../pkmn/site/explanation/site.md#feed), "Which series").

**Do:**
- [ ] Finish series 1 first: the site holds one running series at a time (`series_one_running_idx`, `pkmn/site/api/_lib/schema.ts`), and a finished series takes no player uploads (`mayUpload`, `api/_lib/series-data.ts`) while its snapshots stay team sources. Between the two, a new team has no running series to default its source and pool from (`latestSnapshot`, `seriesPool` in `api/_lib/teams.ts`).
- [ ] On production, with the package release built by `z release` from the commit the play-through passed: series 2 on the Pokémon Z game, `automatic`, its six players, the settings at the rulebook's values, started on the author's date. Each player downloads their zip, and the first upload of each reaches the site.
- [ ] Note the release and the start in Package Design's or The pkmn Site's Decisions, as the cut-over notes production steps.

**Acceptance:**
- Claude-run: none (production is checked by hand).
- Human-run: the owner starts series 2 on `pkmn.enbraile.vip`, each player downloads and starts their game, and the home page's feed shows each player's first capture.
- Reuse: the admin pages above; `z release` ([How to Install the Game](../../pkmn/games/z/how-to/install-the-game.md)).
- Neighbors: series 1's start.
- Forbidden: a release the play-through did not pass.

**Touches:** `docs/pkmn/site/explanation/site.md`, `docs/pkmn/games/z/explanation/package-design.md`
**After:** Play series 2's package through the whole game; Settle whether the Mega Stone stays a gym reward
**Needs the author:**
- On which date does series 2 start, and who are its six players?
