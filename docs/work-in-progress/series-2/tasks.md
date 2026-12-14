# Series 2 — Tasks

Series 2's work after its questions were settled and the group accepted them on 2026-12-10, updated as it is worked on. **Done:** the rulebook, its points and its settings ([Series 2 Rules](../../pkmn/series/2/reference/rules.md)); the game facts behind them checked in game ([Story and Fights](../../pkmn/games/z/reference/story.md), [Shinies](../../pkmn/games/z/reference/shinies.md), [Species and Forms](../../pkmn/games/z/reference/species.md), [Mega Evolution](../../pkmn/games/z/reference/mega-evolution.md), [Items and Shops](../../pkmn/games/z/reference/items.md), [Challenge Modes](../../pkmn/games/z/reference/modes.md), [Randomizer](../../pkmn/games/z/reference/randomizer.md), [Saves](../../pkmn/games/z/reference/saves.md)), with how Z changes official species, moves and learnsets ([Changes to Official Data](../../pkmn/games/z/reference/official-data.md), [Changes to Official Learnsets](../../pkmn/games/z/reference/official-learnsets.md)); the package scoped ([Discovery → The Package's Build](discovery.md#the-packages-build)) and the rules held as settings on the site, which the package ships as its default settings file ([The pkmn Site → Series](../../pkmn/site/explanation/site.md#series), "Settings"); and the package itself, as far as Package Design's "Built so far" goes: the new game set up for series 2 with no mode menu, official Gen 7 species and move data, the fixed draw and random pools, the Nuzlocke, captures, nicknames, the strong-Pokémon limit, level caps, autosave, shops, gym rewards and shinies ([Package Design](../../pkmn/games/z/explanation/package-design.md)). For battle effects, Z's ability tests in its move, battler, effects and round code and its move classes 000 to 0FF are compared with Showdown's Gen 7 ([Changes to Official Data → Ability Effects](../../pkmn/games/z/reference/official-data.md#ability-effects), [Effect Classes](../../pkmn/games/z/reference/official-data.md#effect-classes)), and the package plays Gen 7's for the abilities and the critical-hit chance [Package Design → Z's Own Effects](../../pkmn/games/z/explanation/package-design.md#zs-own-effects) lists. **Left, in this order:** one chain of fixes, each playing a group of the differences found as Showdown's Gen 7; the Mega Evolution switch and one of each competitive item, from the settings; the site's share (each player's build, the sync, the settings and updates reaching a running game, the finale's events, milestone saves, the run's and the battles' points, the feed, the maps, series 2's Showdown format and the calc limits); and last, the package played through the whole game. Waiting on the author: the admin's tools for a player's game (Zen Mode's missing form was answered on 2026-12-13). What is settled and the evidence behind it are in [Discovery](discovery.md); the meeting's own words are in [Discovery → The Meeting of 2026-12-10](discovery.md#the-meeting-of-2026-12-10).

## Play Zen Mode as official Gen 7

From "Compare the abilities Z's battler code tests with Gen 7" (2026-12-12). Z's Zen Mode does nothing: no battle code changes a form for it, and Z's Darmanitan has no Zen form, its form 1 being the Galarian one ([Species and Forms](../../pkmn/games/z/reference/species.md)). Gen 7's turns Darmanitan into its Zen form (Fire/Psychic, its own stats) at the end of a turn at half its HP or below, and back above half ([Changes to Official Data → Ability Effects](../../pkmn/games/z/reference/official-data.md#ability-effects)).

**Do:**
- [ ] Add Zen Darmanitan as a new form number, its graphics drawn by the install from Añil's game files (`pkmn/games/anil/game/base/es-v4.14/Graphics/Pokemon/Front/DARMANITAN_1.png` to `_3`, and its follower graphics), copied into Z's working copy under new file names and never into the repository (owner, 2026-12-13: chosen over Z's own files and over leaving Zen Mode without effect); record the exception in `pkmn/games/z/CLAUDE.md`'s graphics rule and in Package Design's Decisions.
- [ ] Give Darmanitan its official Zen form in a battle, with the form's types and stats from `@pkmn/dex` as the build reads them, and change into and out of it as Showdown does in Gen 7, as the package's Schooling and Shields Down do ([Package Design → Added Abilities](../../pkmn/games/z/explanation/package-design.md#added-abilities), step 7).
- [ ] Add `z check abilities` cases, and list it under [Package Design → Z's Own Effects](../../pkmn/games/z/explanation/package-design.md#zs-own-effects).

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; `z check abilities`.
- Human-run: the Zen form drawn in a battle.
- Reuse: `ZAbilities.change_form`; `official.py`'s form pairing.
- Neighbors: none.
- Forbidden: a value written by hand.

**Touches:** `pkmn/games/z/CLAUDE.md`, `pkmn/games/z/src/z/package/ruby/z_abilities.rb`, `pkmn/games/z/src/z/package/official.py`, `pkmn/games/z/src/z/package/sources.py`, `pkmn/games/z/src/z/package/data/official.json`, `pkmn/games/z/src/z/harness/check.py`, `docs/pkmn/games/z/explanation/package-design.md`

**Needs the author:**
- Graphics, answered (owner, 2026-12-14): keep Añil's copies as form 4, as built on branch `wq/zen-mode`; Z's own identical form-2 strips are not used.
- Z's `ABILITYBLACKLIST` (`247_RandomMain.rb:22`), which the package's random abilities keep (Package Design → The Random Pools, item 1; Decision of 2026-12-12), holds Zen Mode, so no Pokémon in a package game ever holds it and the form change never happens in play. Take Zen Mode off the blacklist for the package, or keep it blacklisted and say so in item 49?

**Attempted once:** 2026-12-13, built and checked in game (gate, `z check abilities`, `z check sprites`, `z check official` pass); the validator failed round 2 only on a line reference (`:21` for `:22`), fixed after the verdict but unvalidated. The work is kept on branch `wq/zen-mode`.

## Mark a death as not counting from the admin page

An admin corrects a player's death count on the site, never in the game: a death event marked as not counting leaves the player's count and points, and the feed shows the correction ([Discovery → Admin Tools](discovery.md#admin-tools)). The death count is the site's, counted from `series_event` death events alone; the counter the game keeps is never read for it.

**Do:**
- [ ] Let an admin mark a death event as not counting, and undo it, from an admin page listing a player's death events in a series; record who did it and when.
- [ ] Count a player's deaths from their death events not marked so, wherever the site shows or scores a death count.
- [ ] Show each correction in the feed as an admin change to that player.
- [ ] Record the rule in [The pkmn Site](../../pkmn/site/explanation/site.md) and the rulebook's Nuzlocke ([Series 2 Rules](../../pkmn/series/2/reference/rules.md#nuzlocke)).

**Acceptance:**
- Claude-run: `npm run gate` from `pkmn/site/`; driven through `verify-site` on the seeded events: a seeded death marked as not counting leaves the count and shows in the feed, and undoing it restores both.
- Human-run: an admin marks a death as not counting and the player's count drops by one, with the correction in the feed.
- Reuse: `series_event` and the feed (`shared/feed.ts`, `api/_lib/feed.ts`); the admin pages' auth.
- Neighbors: the admin's hatched eggs override on the league standings.
- Forbidden: a death count read from the game's own counter; a change sent to the game.

**Touches:** `pkmn/site/`, `docs/pkmn/site/`, `docs/pkmn/series/2/reference/rules.md`

## Play Gravity and Heal Block from the gravity and heal flags as official Gen 7

From "Compare which moves go past a substitute and which Gravity and Heal Block stop with Gen 7" (2026-12-13). Z stops a move under Gravity or Heal Block only at its use (`080:2990`, `080:3000`); its `pbCanChooseMove?` (`084:962`) tests neither, so the move can be chosen and the turn is lost, where Showdown's Gen 7 `onDisableMove` also takes every move flagged `gravity` or `heal` out of the choice. Heal Block stops Aqua Ring and Ingrain in Z, their classes answering `isHealingMove?` (`083:6293`, `083:6317`), while the heal each sets up goes on under Heal Block at the end of the round (`084:3701`, `084:3712`); neither has `heal`, so Showdown's lets them be used and its `onTryHeal` stops their heal ([Changes to Official Data → Flags, Targets and Critical-Hit Ratios](../../pkmn/games/z/reference/official-data.md#flags-targets-and-critical-hit-ratios), "Substitute, Gravity and Heal Block").

**Do:**
- [ ] Have the build write `gravity` and `heal` among `move_flags`' flags into `official.json`.
- [ ] Make `pbCanChooseMove?` refuse a move in the `gravity` list under Gravity and one in the `heal` list under Heal Block, with Z's messages; make Gravity's and Heal Block's tests at use read the same lists, so Aqua Ring and Ingrain are usable under Heal Block; and stop Aqua Ring's and Ingrain's heal at the end of the round under Heal Block.
- [ ] Add `z check abilities` cases (a gravity move refused at the choice; Aqua Ring used under Heal Block and its heal stopped), and list them under [Package Design → Z's Own Effects](../../pkmn/games/z/explanation/package-design.md#zs-own-effects).

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; `uv run python -m z.package.official`; `z check abilities`.
- Human-run: none.
- Reuse: the package's `pbCanChooseMove?` wrapper (`ZOfficial.choosable_during`); class 144's `unusableInGravity?`; `official.py`'s `MOVE_FLAGS`.
- Neighbors: "Stop Telekinesis and Quash at a substitute as official Gen 7".
- Forbidden: a value written by hand.

**Touches:** `pkmn/games/z/src/z/package/official.py`, `pkmn/games/z/src/z/package/sources.py`, `pkmn/games/z/src/z/package/data/official.json`, `pkmn/games/z/src/z/package/ruby/z_official.rb`, `pkmn/games/z/src/z/harness/check.py`, `docs/pkmn/games/z/explanation/package-design.md`, `docs/pkmn/games/z/reference/official-data.md`

## Settle Rapid Spin's clearing on a hit on a Disguise against Gen 7

From "Play Rapid Spin's clearing and Bide's target on a hit that takes no HP as official Gen 7" (2026-12-14). The package's class 110 clears on a hit that took HP or broke a substitute, and clears nothing on a hit a Disguise took ([Package Design → Decisions](../../pkmn/games/z/explanation/package-design.md#decisions), the Rapid Spin and Bide build choice). Showdown's Gen 7 Disguise `onDamage` returns 0, which may still count as a hit, so its `rapidspin` `onAfterHit` may run there; this was not checked against the pinned server.

**Do:**
- [ ] Read the pinned server's `rapidspin` and `disguise` (and `spreadMoveHit`'s handling of a 0 from `onDamage`) and record in [Changes to Official Data → Effect Classes](../../pkmn/games/z/reference/official-data.md#effect-classes) whether Rapid Spin clears on a Disguise's hit in Gen 7.
- [ ] If it does, clear on that hit too, add a `z check abilities` case beside the Rapid Spin ones, and update item 38 and the build choice.

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; `z check abilities` if code changes.
- Human-run: none.
- Reuse: class 110's `pbEffectAfterHit` in `z_official.rb`.
- Neighbors: none.
- Forbidden: a value written by hand.

**Touches:** `pkmn/games/z/src/z/package/ruby/z_official.rb`, `pkmn/games/z/src/z/harness/check.py`, `docs/pkmn/games/z/explanation/package-design.md`, `docs/pkmn/games/z/reference/official-data.md`

## Enforce the Mega Evolution switch and one of each competitive item

The settings hold `megaEvolution`, `megasPerBattle` and `oneCompetitiveEach`, each `live` ([The pkmn Site → Series](../../pkmn/site/explanation/site.md#series), "Settings"), and the rulebook says each setting reaches a running game ([Series 2 Rules → Settings](../../pkmn/series/2/reference/rules.md#settings)); the package enforces the first and the last, and no entry reads them yet.

**Do:**
- [ ] While `megaEvolution` is off, no Pokémon Mega Evolves in the game; with `oneCompetitiveEach` on, a mart sells each competitive item to the player once. `megasPerBattle` stays a rule the players honour, not enforced (owner, 2026-12-11).
- [ ] Add `z check` runs for the two.

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; the `z check` runs.
- Human-run: none.
- Reuse: [Mega Evolution → In Battle](../../pkmn/games/z/reference/mega-evolution.md#in-battle); [Items and Shops → Competitive Held Items](../../pkmn/games/z/reference/items.md#competitive-held-items).
- Neighbors: the package's shops ([Package Design → Shops, Crafting and Prizes](../../pkmn/games/z/explanation/package-design.md#shops-crafting-and-prizes)).
- Forbidden: a switch or count in code instead of the settings.

**Touches:** `pkmn/games/z/`, `docs/pkmn/games/z/`, `docs/pkmn/index.md`, `docs/pkmn/series/2/reference/rules.md`

## Build each player's game on the site

The site builds each player's zip with their own key and serves it from the series page; an admin can revoke a key ([Discovery → The Package's Build](discovery.md#the-packages-build)).

**Do:**
- [ ] Add a `z` command that builds the package release.
- [ ] Admins upload the base game and a package release; the site keeps them in the bucket.
- [ ] On download, the site assembles the zip with the player's key, the current settings and any per-player extra files.
- [ ] Revoking a key on an admin page.

**Acceptance:**
- Claude-run: `npm run gate` from `pkmn/site/`; `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; download driven through `verify-site`.
- Human-run: a player downloads the zip on Windows, unpacks it and starts the game.
- Reuse: the site's game uploads at `/admin/games` and the bucket; Wonder's Añil package as the model; the package's files (`package_files` in `pkmn/games/z/src/z/package/sources.py`); the current settings in the package's file shape (`settingsFileOf` in `pkmn/site/shared/series-settings.ts`), shipped as `z_settings.json`.
- Neighbors: the series page's Download; `z check settings`, which compares the working copy's `z_settings.json` with the repository's default byte for byte.
- Forbidden: a key shared between players; the game itself in the repository.

**Touches:** `pkmn/games/z/`, `docs/pkmn/games/z/`, `pkmn/site/`, `docs/pkmn/site/`

## Sync the game with the site

After each autosave the game sends its events since the last confirmed one and its own state JSON, signed with its key, through `curl.exe` in the background (WinINet where missing); the site stores the events, replaces the state and confirms; offline uploads wait in an outbox ([Discovery → The Package's Build](discovery.md#the-packages-build)).

**Do:**
- [ ] The game writes the state JSON (party, PC, bag, badges, counters, wild tables met) and the event lines to the outbox; sends; drops what the site confirms.
- [ ] The site's endpoint checks the key's signature, stores events idempotently in the series events table the feed reads ("Show a general feed with reactions"), replaces the state, answers with the last event held.
- [ ] The series page shows each player's live PC, death count and last sync; the death count is counted from the stored death events alone, never from the counter in the game's state ([Discovery → Admin Tools](discovery.md#admin-tools)).
- [ ] Add `z check` runs for an online upload and an offline backlog.

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; `npm run gate` from `pkmn/site/`; a `z check` sends to the local site and the series page shows the capture.
- Human-run: the owner catches a Pokémon in game and sees it on the site within seconds; then plays offline, reconnects, and sees the backlog arrive.
- Reuse: the series' `ingestion: automatic`; the Showdown's shared-secret caller as a precedent for non-browser writes.
- Neighbors: the site's snapshot pages.
- Forbidden: the site parsing Z's Marshal saves; a request that blocks the game.

**Touches:** `pkmn/games/z/`, `docs/pkmn/games/z/`, `pkmn/site/`, `docs/pkmn/site/`
**After:** Build each player's game on the site

## Apply the site's settings in a running game

Each upload's answer carries the settings version; on a newer one the game fetches the signed settings, keeps them beside the save and applies them at the next safe moment with a notice ([Discovery → The Package's Build](discovery.md#the-packages-build)).

**Do:**
- [ ] The site serves the settings signed by itself ([Discovery → The Package's Build](discovery.md#the-packages-build)) to the game, which has no reader's session, the one the route answers under for now ([The pkmn Site → Decisions](../../pkmn/site/explanation/site.md#decisions), "The settings' JSON route").
- [ ] Fetch, verify and store the settings; apply after an autosave, never mid-battle; windows only for maps and trainers met afterwards; a `newGame` setting only to a new game.
- [ ] Add a `z check` that a changed death limit reaches a running game.

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; `npm run gate` from `pkmn/site/`; the `z check`.
- Human-run: an admin changes the shiny base on the site; the owner's running game shows the notice.
- Reuse: the settings structure; the sync channel; `GET /api/series/<n>/settings` and its `{ version, applies, settings }` (`pkmn/site/api/_lib/settings.ts`); the package's settings reader (`ZPackage.read_settings`).
- Neighbors: `z check settings`.
- Forbidden: an unsigned settings file accepted.

**Touches:** `pkmn/games/z/`, `docs/pkmn/games/z/`, `pkmn/site/`, `docs/pkmn/site/`
**After:** Sync the game with the site

## Show a player's game on an admin page and flag uploads on old settings

Admins read a player's game in one place: their state from the sync, their last sync, the settings version their game applies, and its flags ([Discovery → Admin Tools](discovery.md#admin-tools)). Every upload carries the settings version the game applies; an upload on an older version than its last answer named (pushing without pulling) is accepted and flags the player.

**Do:**
- [ ] Send the applied settings version with every upload; keep it per player on the site.
- [ ] Flag a player whose upload carries an older version than the one the site's previous answer gave them; clear the flag once an upload carries the current one.
- [ ] Add the admin page for a player's game: state, last sync, settings version against the current one, and the flags.
- [ ] Add a `z check` that an upload on old settings is accepted and flags the player.

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; `npm run gate` from `pkmn/site/`; the `z check`; the admin page driven through `verify-site`.
- Human-run: an admin changes a setting; a game that uploads before pulling shows flagged on the admin page, and unflagged after it pulls.
- Reuse: the sync endpoint and its answer; the settings' `{ version, applies, settings }` (`pkmn/site/api/_lib/settings.ts`).
- Neighbors: the admin overview.
- Forbidden: refusing an upload for its settings version.

**Touches:** `pkmn/games/z/`, `docs/pkmn/games/z/`, `pkmn/site/`, `docs/pkmn/site/`
**After:** Apply the site's settings in a running game

## Keep a wiped player on the map and flag the wipe

A total wipe, nothing alive in the party or the PC, today stops the game at its next battle ([Package Design → The Nuzlocke](../../pkmn/games/z/explanation/package-design.md#the-nuzlocke)). Instead the player sees a message, stays on the map with no battles, and the game keeps syncing so an admin's action can reach it ([Discovery → Admin Tools](discovery.md#admin-tools)).

**Do:**
- [ ] On a total wipe on an idle map, outside the prison, show "Todos tus Pokémon han caído. Un admin revisará tu caso." and start no wild encounter or trainer battle until a living Pokémon is back.
- [ ] Report the wipe as an event; show it in the feed and flag the player on the admin page for their game.
- [ ] Add `z check nuzlocke` cases for the wipe and for play resuming once a Pokémon lives again.

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; `npm run gate` from `pkmn/site/`; `z check nuzlocke`.
- Human-run: a player whose every Pokémon has fallen sees the message, walks into tall grass with no battle, and shows flagged on the admin page.
- Reuse: [The Nuzlocke](../../pkmn/games/z/explanation/package-design.md#the-nuzlocke)'s wiped-party step and idle-map test; the sync's events.
- Neighbors: the wiped party with a living Pokémon in the PC.
- Forbidden: closing the game or sending it to the title.

**Touches:** `pkmn/games/z/`, `docs/pkmn/games/z/`, `pkmn/site/`, `docs/pkmn/site/`, `docs/pkmn/series/2/reference/rules.md`
**After:** Show a player's game on an admin page and flag uploads on old settings

## Revive a player's Pokémon from the admin page

The first admin action end to end: an admin queues a revive on the admin page for a player's game; the next upload's answer says an action waits; the game fetches it signed by the site, revives the Pokémon at the next safe moment with a notice, and reports it back as an event, so it applies once; the feed shows it ([Discovery → Admin Tools](discovery.md#admin-tools)).

**Do:**
- [ ] Queue a revive of one fainted Pokémon on the admin page; deliver it through the upload answer, signed as the settings are.
- [ ] Apply it after an autosave, on an idle map, never mid-battle, with "Un admin ha revivido a <nombre>."; report it as an event and drop it from the queue.
- [ ] Show the revive in the feed as an admin change; record in the rulebook that an admin may revive a Pokémon to settle a case.
- [ ] Add a `z check` that a queued revive reaches a running game once, offline included.

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; `npm run gate` from `pkmn/site/`; the `z check`; the admin action driven through `verify-site`.
- Human-run: an admin revives a wiped player's Pokémon; the player's game shows the notice, the Pokémon is alive and battles start again; the feed shows the revive.
- Reuse: the settings' signed fetch and safe-moment apply ("Apply the site's settings in a running game").
- Neighbors: the settings' notice.
- Forbidden: an unsigned action accepted; an action applied twice.

**Touches:** `pkmn/games/z/`, `docs/pkmn/games/z/`, `pkmn/site/`, `docs/pkmn/site/`, `docs/pkmn/series/2/reference/rules.md`
**After:** Keep a wiped player on the map and flag the wipe

## Give a player an item or a Pokémon from the admin page

The other two admin actions, through the revive's path: an item to the bag, a Pokémon to the party or, if full, the PC, each with a notice, reported back once and shown in the feed ([Discovery → Admin Tools](discovery.md#admin-tools)).

**Do:**
- [ ] Queue a gift of an item, or of a Pokémon built on the admin page, and deliver and apply it as a revive is.
- [ ] Show each gift in the feed as an admin change; record in the rulebook that an admin may give items and Pokémon.
- [ ] Add `z check` cases for an item and for a Pokémon into a full party.

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; `npm run gate` from `pkmn/site/`; the `z check` cases; the actions driven through `verify-site`.
- Human-run: an admin gives a player an item and a Pokémon; the player's game shows both with their notices; the feed shows both.
- Reuse: the revive's queue, delivery and report.
- Neighbors: "Revive a player's Pokémon from the admin page".
- Forbidden: a gift that skips the strong-Pokémon limit or the nickname rule without the package's own checks.

**Touches:** `pkmn/games/z/`, `docs/pkmn/games/z/`, `pkmn/site/`, `docs/pkmn/site/`, `docs/pkmn/series/2/reference/rules.md`
**After:** Revive a player's Pokémon from the admin page

## Update the game by itself

At start, when online, the game installs a newer package and restarts; the site refuses uploads below an admin-set minimum version ([Discovery → The Package's Build](discovery.md#the-packages-build)).

**Do:**
- [ ] Serve a release manifest with file hashes; download, verify and swap the package files, then restart.
- [ ] Refuse uploads under the minimum with an answer the game shows.
- [ ] Add a `z check` updating from one release to the next.

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; `npm run gate` from `pkmn/site/`; the `z check`.
- Human-run: the owner publishes a new release and their game updates at the next start.
- Reuse: the per-player build.
- Neighbors: none.
- Forbidden: an update applied without hash checks.

**Touches:** `pkmn/games/z/`, `docs/pkmn/games/z/`, `pkmn/site/`, `docs/pkmn/site/`
**After:** Sync the game with the site

## Report El Arma Definitiva, the Pokémon League and the credits

The run's points close a 13th stretch at El Arma Definitiva, reached when the player answers Sí to the guard of map 486, count the Pokémon League's best try by block, with a lost try costing no blackout, and take Hall of Fame at the credits ([Series 2 Rules → The Run's Points](../../pkmn/series/2/reference/rules.md#the-runs-points), [The Pokémon League](../../pkmn/series/2/reference/rules.md#the-pokémon-league)). The events the game sends are a capture, death, shiny, gym, reward, egg, wild battle, trainer beaten and blackout ([Discovery → The Package's Build](discovery.md#the-packages-build), "Reaching the site"), none of which names these, so the scoring and milestone entries have nothing to read them from.

**Do:**
- [ ] Send reaching El Arma Definitiva, each Pokémon League fight won or lost with its block, and the credits, so the site can read them, autosaving after each as after the other events; whether as new kinds of event or read from "trainer beaten", "blackout" and the state is a build choice, recorded in Package Design.
- [ ] Add `z check` runs for them.
- [ ] Report a Mega Stone obtained (a placed stone picked up, the League's purchase; the gym reward's stone already comes with the reward event), which the feed shows as its "Mega" (owner, 2026-12-11).

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; `npm run gate` from `pkmn/site/` if the site's events change; the `z check` runs.
- Human-run: none.
- Reuse: the sync's events and outbox; [Story and Fights → The Finale](../../pkmn/games/z/reference/story.md#the-finale).
- Neighbors: the scoring and milestone entries.
- Forbidden: none.

**Touches:** `pkmn/games/z/`, `docs/pkmn/games/z/`, `pkmn/site/`, `docs/pkmn/site/`
**After:** Sync the game with the site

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

**Touches:** `pkmn/games/z/`, `docs/pkmn/games/z/`, `pkmn/site/`, `docs/pkmn/site/`
**After:** Sync the game with the site; Report El Arma Definitiva, the Pokémon League and the credits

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

**Touches:** `pkmn/site/`, `docs/pkmn/site/`
**After:** Sync the game with the site; Report El Arma Definitiva, the Pokémon League and the credits

## Map items and uncaught maps

A page open from the start shows where items lie (not what they hold), and, per player, the maps where they have not caught yet ([Discovery → Wanted Tools](discovery.md#wanted-tools)).

**Do:**
- [ ] Read item ball locations from Z's data into the site.
- [ ] Mark each player's maps with and without a capture from the state.

**Acceptance:**
- Claude-run: `npm run gate` from `pkmn/site/`; driven through `verify-site`.
- Human-run: the owner finds an item on the map in game where the page shows it.
- Reuse: the Añil Item Atlas as the model.
- Neighbors: none.
- Forbidden: the game's files in the repository.

**Touches:** `pkmn/site/`, `docs/pkmn/site/`
**After:** Sync the game with the site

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

**Touches:** `pkmn/site/`, `docs/pkmn/site/`, `pkmn/showdown/`, `docs/pkmn/showdown/`
**After:** Keep milestone saves and snapshots for series 2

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

**Touches:** `pkmn/site/`, `docs/pkmn/site/`, `pkmn/games/z/src/z/package/default_settings.json`, `docs/pkmn/series/2/reference/rules.md`
**After:** Score series 2's run from the game's events; Play series 2's league in its own Showdown format

## Keep the calc and matchups away from rivals in series 2

In series 2 the damage calc and the matchups grid cannot be pointed at a rival's team or PC; they stay for a player's own teams and the story ([Discovery → Battles Among the Players](discovery.md#battles-among-the-players)).

**Do:**
- [ ] Gate the rival sources per series setting: add the setting to the settings' structure (`SETTING_META` and `DEFAULT_SETTINGS` in `pkmn/site/shared/series-settings.ts`), write the package's file again with `npm run default-settings`, and list it in the rulebook's Settings.

**Acceptance:**
- Claude-run: `npm run gate` from `pkmn/site/`; driven through `verify-site`.
- Human-run: a player cannot pick a rival's PC in the calc.
- Reuse: the calc and grid pages.
- Neighbors: none.
- Forbidden: none.

**Touches:** `pkmn/site/`, `docs/pkmn/site/`, `pkmn/games/z/src/z/package/default_settings.json`, `docs/pkmn/series/2/reference/rules.md`
**After:** Sync the game with the site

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
**After:** Enforce the Mega Evolution switch and one of each competitive item; Build each player's game on the site; Sync the game with the site; Apply the site's settings in a running game; Update the game by itself; Report El Arma Definitiva, the Pokémon League and the credits; Keep milestone saves and snapshots for series 2; Score series 2's battles and run its cup on the site; Keep the calc and matchups away from rivals in series 2; Play Zen Mode as official Gen 7; Give a player an item or a Pokémon from the admin page; Mark a death as not counting from the admin page
