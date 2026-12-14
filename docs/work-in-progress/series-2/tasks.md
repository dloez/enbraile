# Series 2 — Tasks

Series 2's work after its questions were settled and the group accepted them on 2026-12-10, updated as it is worked on. **Done:** the rulebook, its points and its settings ([Series 2 Rules](../../pkmn/series/2/reference/rules.md)); the game facts behind them checked in game ([Story and Fights](../../pkmn/games/z/reference/story.md), [Shinies](../../pkmn/games/z/reference/shinies.md), [Species and Forms](../../pkmn/games/z/reference/species.md), [Mega Evolution](../../pkmn/games/z/reference/mega-evolution.md), [Items and Shops](../../pkmn/games/z/reference/items.md), [Challenge Modes](../../pkmn/games/z/reference/modes.md), [Randomizer](../../pkmn/games/z/reference/randomizer.md), [Saves](../../pkmn/games/z/reference/saves.md)), with how Z changes official species, moves and learnsets ([Changes to Official Data](../../pkmn/games/z/reference/official-data.md), [Changes to Official Learnsets](../../pkmn/games/z/reference/official-learnsets.md)); the package scoped ([Discovery → The Package's Build](discovery.md#the-packages-build)) and the rules held as settings on the site, which the package ships as its default settings file ([The pkmn Site → Series](../../pkmn/site/explanation/site.md#series), "Settings"); and the package itself, as far as Package Design's "Built so far" goes: the new game set up for series 2 with no mode menu, official Gen 7 species and move data, the fixed draw and random pools, the Nuzlocke, captures, nicknames, the strong-Pokémon limit, level caps, autosave, shops, gym rewards and shinies ([Package Design](../../pkmn/games/z/explanation/package-design.md)). The site builds each player's game with their own key at download, and an admin can revoke a key ([The pkmn Site](../../pkmn/site/explanation/site.md)), and it receives the uploads the game signs and sends after each autosave ([The pkmn Site → Games](../../pkmn/site/explanation/site.md#games), "The sync"; [Package Design → The Sync](../../pkmn/games/z/explanation/package-design.md#the-sync)). For battle effects, Z's ability tests in its move, battler, effects and round code and its move classes 000 to 0FF are compared with Showdown's Gen 7 ([Changes to Official Data → Ability Effects](../../pkmn/games/z/reference/official-data.md#ability-effects), [Effect Classes](../../pkmn/games/z/reference/official-data.md#effect-classes)), and the package plays Gen 7's for the abilities and the critical-hit chance [Package Design → Z's Own Effects](../../pkmn/games/z/explanation/package-design.md#zs-own-effects) lists. **Left, in this order:** Zen Mode, waiting on the author; the site's share (the sync's series page and the learnsets, abilities and items its state lacks, the settings and updates reaching a running game, the admin's tools, the docs and seed the sync left behind, the trainers beaten and the finale's events, a Mega Stone's autosave, the PC after the League, the feed's gym rewards, milestone saves, the run's and the battles' points, the maps, series 2's Showdown format and the calc limits); then the package played through the whole game; and last, series 2 opened on the production site. Waiting on the author: Zen Mode and the random abilities' blacklist (its graphics were answered on 2026-12-14); whether a gym reward's Mega Stone also posts on its own in the feed; how the PC is held after the League; series 2's start date and players. What is settled and the evidence behind it are in [Discovery](discovery.md); the meeting's own words are in [Discovery → The Meeting of 2026-12-10](discovery.md#the-meeting-of-2026-12-10).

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

## Show each player's live PC, deaths and last sync on the series page

The series page shows each player's live PC from their synced state (`player_state`), their death count and their last sync ([Discovery → Admin Tools](discovery.md#admin-tools)).

**Do:**
- [ ] The series page shows each player's live PC from `player_state.state`, reusing the PC components through a snapshot built from the state; their death count, counted from stored death events alone with `deathCounts` in `pkmn/site/shared/feed.ts`, never from the game's `counters`; and their last sync (`synced_at`).

**Acceptance:**
- Claude-run: `npm run gate` from `pkmn/site/`; driven through `verify-site`; a `z check` sends to the local site and the series page shows the capture.
- Human-run: the owner catches a Pokémon in game and sees it on the site within seconds; then plays offline, reconnects, and sees the backlog arrive.
- Reuse: the PC page's components; `deathCounts`.
- Neighbors: the site's snapshot pages.
- Forbidden: none.

**Touches:** `pkmn/site/`, `docs/pkmn/site/`, `docs/pkmn/index.md`

## Send each Pokémon's learnset, abilities and battle items in the synced state

Added by the gardener on 2026-12-14. The state the game sends (`ZSync.sheet_pokemon` and `ZSync.bag` in `pkmn/games/z/src/z/package/ruby/z_sync.rb`) sets every Pokémon's `moves.relearner` and `moves.tms` to `[]` and its `abilities` to `null`, and sends every bag item with `showdown: null`. A snapshot's `relearner` is the Pokémon's first moves and its whole rolled learnset, `tms` the moves of the bag's TMs it can learn, and `abilities` the abilities it can have under the randomizer ([Snapshot Format](../../pkmn/site/reference/snapshot.md), the Pokémon's fields). The Team Builder's move picker offers a member's `relearner` and `tms` (`pkmn/site/src/teams/components/move-picker.tsx:82`), its abilities come from the snapshot's (`pkmn/site/shared/mon.ts`, `src/teams/sets.ts`), and its battle items skip any bag item without a Showdown id (`pkmn/site/shared/items.ts:25`). So any snapshot built from the state, whether the live PC or a milestone, gives a series 2 league team only the moves each Pokémon knows now, no ability to change to and no item. Series 2 keeps series 1's rule that abilities and moves are as easy to change as before ([Discovery → Series 1's Rules](discovery.md#series-1s-rules)). Package Design → The Sync, item 3, says the state carries "moves" without saying the two lists are empty.

**Do:**
- [ ] Send each Pokémon's run learnset as `relearner` (with `levels`), the moves of the bag's TMs it can learn as `tms`, and its randomized abilities as `abilities`, read from what the save keeps (`random_moves`, `random_abs_pokemon`, `tm_moves`, which `z check random-pools` reads; `tm_compatibility_random` for the TMs), the way a save zip's snapshot holds them.
- [ ] Before the state is written, roll in game every TM compatibility the save does not hold yet: each Pokémon in the state against each TM in the bag, through `isCompatibleWithMove?` (`247_RandomMain.rb:1090`), which rolls a missing pair once and keeps it in `$PokemonGlobal.tm_compatibility_random`, so the autosave that writes the state keeps the rolls in the save. The site then only sees rolls the game already keeps, and no rolled file goes back to the player as in series 1 ([Save Export → Rolling TMs](../../pkmn/site/explanation/save-export.md#rolling-tms)) (owner, 2026-12-14).
- [ ] Give each battle item its Showdown id, either from the game or from the site's item data when the state becomes a snapshot. Record which in Package Design or The pkmn Site's Decisions.
- [ ] Extend `z check sync` so the stored state holds a Pokémon's learnset, TM moves and abilities, and a bag battle item with its Showdown id; and so a Pokémon's sent `tms` match the TM rolls its save holds after the save is loaded again, with no pair rolled a second time.

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; `npm run gate` from `pkmn/site/`; `z check sync`; a team built through `verify-site` from a state-built snapshot offers the Pokémon's learnset moves, its Mini Seta abilities and its bag's battle items.
- Human-run: the owner opens a synced Pokémon's Moves tab on the site and sees its "Can learn" list, then adds it to a team and gives it an item from the bag.
- Reuse: `syncState` (`pkmn/site/shared/sync.ts`) and `pokemonSchema`'s `moves` and `abilities` (`pkmn/site/shared/snapshot.ts`); the save export's item mapping as the model (`api/_lib/export/export.ts`, `showdown.items` from `export/data.json`, which is Añil's data, not Z's); the snapshot built from the state ("Show each player's live PC, deaths and last sync on the series page").
- Neighbors: the save export's `relearner`, `tms` and `abilities` ([Save Export](../../pkmn/site/explanation/save-export.md)).
- Forbidden: the site parsing Z's saves; a learnset written by hand; the site rolling a TM compatibility; a file handed back to the player to carry rolls into the game.

**Touches:** `pkmn/games/z/src/z/package/ruby/z_sync.rb`, `pkmn/games/z/src/z/harness/check.py`, `docs/pkmn/games/z/explanation/package-design.md`, `pkmn/site/shared/sync.ts`, `pkmn/site/shared/snapshot.ts`, `pkmn/site/api/_lib/`, `docs/pkmn/site/`, `docs/pkmn/index.md`
**After:** Show each player's live PC, deaths and last sync on the series page

## Bring the sync's docs and seed in line with what landed

Added by the gardener on 2026-12-14, from validating the run that landed the sync (`97d15fb..1ebc32b`):
- `docs/pkmn/site/explanation/site.md:650` still says "the sync work adds the player's key and the signature" to the settings route. The sync landed without touching that route, and "Apply the site's settings in a running game" now owns it.
- The Site row of `docs/pkmn/index.md` says nothing of the site receiving the game's uploads. The Pokémon Z row says the game sends them.
- Package Design's Decisions say "the series page reads `pokemon` as the live PC". No page reads the state yet ("Show each player's live PC, deaths and last sync on the series page").
- The seed's synced state (`seedState` in `pkmn/site/scripts/seed.ts`) has `counters` `{ deaths, captures }`. The game sends `deaths`, `shinies`, `saves` and `events` (`ZSync.state`).
- [How to Verify the Site](../../pkmn/site/how-to/verify-the-site.md) has no step for the sync route, though `z check sync` relies on the seeded Series 3 it leaves.

**Do:**
- [ ] Fix each line above that is still wrong when this entry is picked up: say what is true now, and point a line about later work to its entry.
- [ ] Give the seed's state the game's counter keys, and add a verify step that posts a signed upload as the seed's Red and reads `player_state` and `series_event` back.

**Acceptance:**
- Claude-run: `npm run gate` from `pkmn/site/`; `npm run seed` on a reset stack; the new verify step run through `verify-site`.
- Human-run: none.
- Reuse: `syncUpload` (`pkmn/site/shared/sync.ts`); the seeded key `seed-key-red-id`.
- Neighbors: the Keys verify step in How to Verify the Site.
- Forbidden: none.

**Touches:** `docs/pkmn/site/explanation/site.md`, `docs/pkmn/site/how-to/verify-the-site.md`, `docs/pkmn/index.md`, `docs/pkmn/games/z/explanation/package-design.md`, `pkmn/site/scripts/seed.ts`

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

**Touches:** `pkmn/games/z/`, `docs/pkmn/games/z/`, `pkmn/site/`, `docs/pkmn/site/`, `docs/pkmn/index.md`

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

**Touches:** `pkmn/games/z/`, `docs/pkmn/games/z/`, `pkmn/site/`, `docs/pkmn/site/`, `docs/pkmn/index.md`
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

**Touches:** `pkmn/games/z/`, `docs/pkmn/games/z/`, `pkmn/site/`, `docs/pkmn/site/`, `docs/pkmn/series/2/reference/rules.md`, `docs/pkmn/index.md`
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

**Touches:** `pkmn/games/z/`, `docs/pkmn/games/z/`, `pkmn/site/`, `docs/pkmn/site/`, `docs/pkmn/series/2/reference/rules.md`, `docs/pkmn/index.md`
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

**Touches:** `pkmn/games/z/`, `docs/pkmn/games/z/`, `pkmn/site/`, `docs/pkmn/site/`, `docs/pkmn/series/2/reference/rules.md`, `docs/pkmn/index.md`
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

**Touches:** `pkmn/games/z/`, `docs/pkmn/games/z/`, `pkmn/site/`, `docs/pkmn/site/`, `docs/pkmn/index.md`

## Autosave after a Mega Stone is obtained

Added by the gardener on 2026-12-14. Every event the sync sends waits in memory until the next autosave writes it to the outbox ([Package Design → The Sync](../../pkmn/games/z/explanation/package-design.md#the-sync), items 1 and 2). Every kind but one makes an autosave due (`ZAutosave.event`). A Mega Stone obtained does not: `ZStones.stored` raises the `mega` event and marks the stone obtained in the save (`z_stones_obtained`), and makes no autosave due. A hand save, which Z keeps (Package Design → The Nuzlocke's check, "the game saved by hand"), followed by quitting before any other event's autosave keeps the stone marked and loses its event. The stone is never reported again. Discovery has the game autosave right after every event ([Discovery → The Package's Build](discovery.md#the-packages-build), "Reaching the site").

**Do:**
- [ ] Make an autosave due when a Mega Stone is first obtained, as for the other events, with its own kind in `ZAutosave`.
- [ ] Extend `z check sync` (or `autosave`) with a placed stone picked up: its `mega` event in the outbox after the autosave and on the site after the upload.

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; the check named above.
- Human-run: none.
- Reuse: `ZAutosave.event`; `ZStones.stored`.
- Neighbors: the shiny's `ZAutosave.event(ZAutosave::SHINY)` beside its sync event.
- Forbidden: none.

**Touches:** `pkmn/games/z/src/z/package/ruby/z_autosave.rb`, `pkmn/games/z/src/z/package/ruby/z_stones.rb`, `pkmn/games/z/src/z/harness/check.py`, `docs/pkmn/games/z/explanation/package-design.md`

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
- [x] Report a Mega Stone obtained (a placed stone picked up, the League's purchase; the gym reward's stone already comes with the reward event), which the feed shows as its "Mega" (owner, 2026-12-11). Done in `1ebc32b` (`ZStones.stored`, the `mega` event), sent but not covered by any `z check` case, and it also sends a gym reward's stone; see "Settle whether a gym reward's Mega Stone posts on its own in the feed".

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; `npm run gate` from `pkmn/site/` if the site's events change; the `z check` runs.
- Human-run: none.
- Reuse: the sync's events and outbox; [Story and Fights → The Finale](../../pkmn/games/z/reference/story.md#the-finale).
- Neighbors: the scoring and milestone entries.
- Forbidden: none.

**Touches:** `pkmn/games/z/`, `docs/pkmn/games/z/`, `pkmn/site/`, `docs/pkmn/site/`, `docs/pkmn/index.md`

## Decide how nothing improves a PC after the Pokémon League

Added by the gardener on 2026-12-14. The rulebook says the League "is beaten when the credits roll. From then nothing can improve a PC: no captures and nothing else that grows the PC" ([Series 2 Rules → The Pokémon League](../../pkmn/series/2/reference/rules.md#the-pokémon-league)). Discovery wants the package and the site to "validate every rule they can" ([Discovery → The Package](discovery.md#the-package)). Package Design describes nothing that holds the PC after the credits, and no entry adds it.

**Do:**
- [ ] As the author answers, then the build that answer names, with its `z check` and Package Design and the rulebook updated.

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; the check the build adds.
- Human-run: none.
- Reuse: the one-capture-per-map refusal ([Package Design → One Capture per Map](../../pkmn/games/z/explanation/package-design.md#one-capture-per-map)); the credits as "Report El Arma Definitiva, the Pokémon League and the credits" reports them.
- Neighbors: the capture refusal's Poké Ball message.
- Forbidden: none.

**Touches:** `pkmn/games/z/`, `docs/pkmn/games/z/`, `docs/pkmn/series/2/reference/rules.md`
**After:** Report El Arma Definitiva, the Pokémon League and the credits
**Needs the author:**
- After the credits, should the game refuse captures, gifts, eggs and trades itself, should the site flag them from the events, or are the players trusted with it?
- If the game refuses: which ways of growing the PC count besides a capture (a gift, an egg hatched, a trade)?

## Settle whether a gym reward's Mega Stone posts on its own in the feed

Added by the gardener on 2026-12-14. The owner's bullet of 2026-12-11 under "Report El Arma Definitiva, the Pokémon League and the credits" kept a gym reward's stone out of the "Mega" event, since it "already comes with the reward event". The package raises the `mega` event whenever a stone first enters the bag, a reward included (`ZStones.stored` from `PokemonBag#pbStoreItem`, which `ZRewards` reaches through `Kernel.pbReceiveItem`, `z_rewards.rb:195`). Package Design → The Sync, item 1, says so: "from an item ball, a gift, a shop or a reward". A Mega Stone chosen at a gym therefore shows in the feed twice, in the gym's rewards and as a Mega post.

**Do:**
- [ ] As the author answers: leave it, or raise no `mega` event for a stone a gym reward grants, with `z check gym-rewards` or `sync` covering the case, and Package Design's item 1 updated.

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; the check named above.
- Human-run: none.
- Reuse: `ZStones.stored`; `ZRewards`.
- Neighbors: none.
- Forbidden: none.

**Touches:** `pkmn/games/z/src/z/package/ruby/z_stones.rb`, `pkmn/games/z/src/z/package/ruby/z_rewards.rb`, `pkmn/games/z/src/z/harness/check.py`, `docs/pkmn/games/z/explanation/package-design.md`
**Needs the author:**
- A Mega Stone taken as a gym reward: one feed post (the gym's, with the stone among its rewards) or two (the gym's and a Mega post), as built?

## Draw a gym reward's Mini Seta and mint in the feed with their own art

Added by the gardener on 2026-12-14. The game names rewards by game id (Package Design → The Sync, Decisions: "items (a Mega Stone, the rewards) by game id"), so a Mini Seta arrives as `TINYMUSHROOM` (`ZRewards::SETA`) and a mint as, say, `ADAMANTMINT` (`ZShops::MINTS`). The feed draws its own Mini Seta art only for the literal name "Mini Seta" and its mint art only for a name ending " Mint" (`ItemSprite` in `pkmn/site/src/feed/post.tsx`), as the seed's events spell them. `@pkmn/dex` holds neither `TINYMUSHROOM` nor `ADAMANTMINT` (`Dex.items.get(...).exists` is false for both, read on 2026-12-14), so the feed writes both as text (`itemName`) where the art belongs.

**Do:**
- [ ] Make the feed draw the Mini Seta art and the mint art for the rewards the game sends, either in the feed or by the game sending the names the feed reads. Record which in Package Design's or The pkmn Site's Decisions.

**Acceptance:**
- Claude-run: `npm run gate` from `pkmn/site/`; a gym event with a Mini Seta and a mint as the game sends it, drawn through `verify-site`.
- Human-run: none.
- Reuse: `ItemSprite`, `MiniSeta` and `Mint` in `pkmn/site/src/feed/post.tsx`.
- Neighbors: the seed's gym events in `pkmn/site/scripts/seed.ts`.
- Forbidden: none.

**Touches:** `pkmn/site/src/feed/`, `pkmn/site/scripts/seed.ts`, `docs/pkmn/site/`, `pkmn/games/z/src/z/package/ruby/z_sync.rb`, `docs/pkmn/games/z/explanation/package-design.md`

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

**Touches:** `pkmn/games/z/`, `docs/pkmn/games/z/`, `pkmn/site/`, `docs/pkmn/site/`, `docs/pkmn/index.md`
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

**Touches:** `pkmn/site/`, `docs/pkmn/site/`, `pkmn/games/z/src/z/package/default_settings.json`, `docs/pkmn/series/2/reference/rules.md`, `docs/pkmn/index.md`
**After:** Show each player's live PC, deaths and last sync on the series page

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
**After:** Show each player's live PC, deaths and last sync on the series page; Apply the site's settings in a running game; Update the game by itself; Report El Arma Definitiva, the Pokémon League and the credits; Keep milestone saves and snapshots for series 2; Score series 2's battles and run its cup on the site; Keep the calc and matchups away from rivals in series 2; Play Zen Mode as official Gen 7; Give a player an item or a Pokémon from the admin page; Send each Pokémon's learnset, abilities and battle items in the synced state; Report each story trainer beaten to the site; Settle whether a gym reward's Mega Stone posts on its own in the feed; Autosave after a Mega Stone is obtained; Decide how nothing improves a PC after the Pokémon League

## Open series 2 on the production site

Added by the gardener on 2026-12-14. No entry starts series 2 where the group plays it. The site already has the steps: an admin keeps the Pokémon Z game, its base build and its package release at `/admin/games`, creates and starts a series at `/admin/series`, and sets its players and settings there. Each player then downloads their own zip with their key ([The pkmn Site → Series](../../pkmn/site/explanation/site.md#series), [Games](../../pkmn/site/explanation/site.md#games)). The sync takes uploads only from an `automatic` series that is running or finished. The home page shows the feed only once such a series is running ([The pkmn Site → Feed](../../pkmn/site/explanation/site.md#feed), "Which series").

**Do:**
- [ ] On production, with the package release built by `z release` from the commit the play-through passed: series 2 on the Pokémon Z game, `automatic`, its six players, the settings at the rulebook's values, started on the author's date. Each player downloads their zip, and the first upload of each reaches the site.
- [ ] Note the release and the start in Package Design's or The pkmn Site's Decisions, as the cut-over notes production steps.

**Acceptance:**
- Claude-run: none (production is checked by hand).
- Human-run: the owner starts series 2 on `pkmn.enbraile.vip`, each player downloads and starts their game, and the home page's feed shows each player's first capture.
- Reuse: the admin pages above; `z release` ([How to Install the Game](../../pkmn/games/z/how-to/install-the-game.md)).
- Neighbors: series 1's start.
- Forbidden: a release the play-through did not pass.

**Touches:** `docs/pkmn/site/explanation/site.md`, `docs/pkmn/games/z/explanation/package-design.md`
**After:** Play series 2's package through the whole game
**Needs the author:**
- On which date does series 2 start, and who are its six players?
