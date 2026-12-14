# Series 2 — Tasks

Series 2's work after its questions were settled and the group accepted them on 2026-12-10, updated as it is worked on. **Done:** the rulebook, its points and its settings ([Series 2 Rules](../../pkmn/series/2/reference/rules.md)); the game facts behind them checked in game ([Story and Fights](../../pkmn/games/z/reference/story.md), [Shinies](../../pkmn/games/z/reference/shinies.md), [Species and Forms](../../pkmn/games/z/reference/species.md), [Mega Evolution](../../pkmn/games/z/reference/mega-evolution.md), [Items and Shops](../../pkmn/games/z/reference/items.md), [Challenge Modes](../../pkmn/games/z/reference/modes.md), [Randomizer](../../pkmn/games/z/reference/randomizer.md), [Saves](../../pkmn/games/z/reference/saves.md)), with how Z changes official species, moves and learnsets ([Changes to Official Data](../../pkmn/games/z/reference/official-data.md), [Changes to Official Learnsets](../../pkmn/games/z/reference/official-learnsets.md)); the package scoped ([Discovery → The Package's Build](discovery.md#the-packages-build)) and the rules held as settings on the site, which the package ships as its default settings file ([The pkmn Site → Series](../../pkmn/site/explanation/site.md#series), "Settings"); and the package itself, as far as Package Design's "Built so far" goes: the new game set up for series 2 with no mode menu, official Gen 7 species and move data, the fixed draw and random pools, the Nuzlocke, captures, nicknames, the strong-Pokémon limit, level caps, autosave, shops, gym rewards and shinies ([Package Design](../../pkmn/games/z/explanation/package-design.md)). The site builds each player's game with their own key at download, and an admin can revoke a key ([The pkmn Site](../../pkmn/site/explanation/site.md)), and it receives the uploads the game signs and sends after each autosave ([The pkmn Site → Games](../../pkmn/site/explanation/site.md#games), "The sync"; [Package Design → The Sync](../../pkmn/games/z/explanation/package-design.md#the-sync)). The series page shows each synced player's live PC, deaths counted from the stored events, and last sync ([The pkmn Site](../../pkmn/site/explanation/site.md)). The synced state carries each Pokémon's learnset, its TM moves, rolled in game before each save, its abilities and its bag's battle items. The live PC is hidden wherever the saves rule hides the player's latest snapshot. The team builder offers a Pokémon Z game's Mega Stones, their Showdown ids from the official data. A series setting keeps Compare's calc and matchups off a rival's team or PC. An admin page shows each player's game and flags uploads made on old settings. A running game fetches the site's signed settings when the sync's answer offers a newer version, and applies them at the next quiet moment ([Package Design → The Site's Settings](../../pkmn/games/z/explanation/package-design.md#the-sites-settings)). For battle effects, Z's ability tests in its move, battler, effects and round code and its move classes 000 to 0FF are compared with Showdown's Gen 7 ([Changes to Official Data → Ability Effects](../../pkmn/games/z/reference/official-data.md#ability-effects), [Effect Classes](../../pkmn/games/z/reference/official-data.md#effect-classes)), and the package plays Gen 7's for the abilities and the critical-hit chance [Package Design → Z's Own Effects](../../pkmn/games/z/explanation/package-design.md#zs-own-effects) lists. **Left, in this order:** the random abilities held to those that work on any species; the site's share (the updates reaching a running game, the admin's tools, the trainers beaten and the finale's events, a finished series' uploads, milestone saves, the run's and the battles' points, the maps, series 2's Showdown format); then the package played through the whole game; and last, series 2 opened on the production site. Waiting on the author: series 2's start date and players. What is settled and the evidence behind it are in [Discovery](discovery.md); the meeting's own words are in [Discovery → The Meeting of 2026-12-10](discovery.md#the-meeting-of-2026-12-10).

## Draw only abilities that work on any species

The owner settled the random abilities on 2026-12-14 ([Discovery → The Package](discovery.md#the-package)): the draw leaves out every ability whose Showdown code works only on its own species, and gives every other official ability but Wonder Guard, Z's `ABILITYBLACKLIST` (`247_RandomMain.rb:22`) set aside; Shedinja keeps Wonder Guard as its one ability; Z's crashes in Contrary and Harvest are fixed. Showdown ties ten of the official Gen 1–7 abilities the pool holds to their species: Forecast, Flower Gift, Zen Mode, Stance Change, Shields Down, Schooling, Disguise and Battle Bond test the holder's species in `data/abilities.ts`, and Multitype and RKS System change a type only in Arceus's and Silvally's species conditions (`data/conditions.ts`); Power Construct is already out of the pool. Today the package keeps Z's blacklist (Plus, Minus, Zen Mode, Wonder Guard, Stance Change, Disguise, Forecast, Harvest, Multitype, Honey Gather, Contrary, and Z's own Forma Ilusoria) and keeps Schooling, Shields Down, Battle Bond and RKS System in the draw on purpose ([Package Design → The Random Pools](../../pkmn/games/z/explanation/package-design.md), item 1; its Decision "The four form-changing abilities stay in Z's random draw"). The package's hook on `generate_random_ability` (`pkmn/games/z/src/z/package/ruby/z_random.rb`) holds the draw to the data file's official abilities.

**Do:**
- [ ] Make the package's ability draw give every official ability in `official.json`'s `abilities` except the ten above and Wonder Guard, so Plus, Minus, Harvest, Honey Gather and Contrary can be drawn and Forma Ilusoria still cannot. Read the ten from a list the official build writes from the pinned Showdown server's code, or name them in the build with the reason, and Wonder Guard in the build with the owner's reason, never in the Ruby by hand.
- [ ] Give Shedinja its official abilities (`official.json`: `SHEDINJA`, `WONDERGUARD` alone, no hidden) instead of a random list, wherever Z keeps a species' random abilities (`ability_full_random`, `247_RandomMain.rb:1107`, the lists in `$PokemonGlobal.random_abs_pokemon`), so a wild, gift, trainer or evolved Shedinja (Nincada's evolution, `239_Evolucion.rb:377`) holds Wonder Guard; read the exception from the data, never a species written in the Ruby. Its 1 HP is Z's already (`calcHP`, `122_PokeBattle_Pokemon.rb:841`). Z lets Future Sight and Doom Desire through Wonder Guard (`080_PokeBattle_Battler.rb:2870`–`2871`; the delayed hit at `084_PokeBattle_Battle.rb:3556` skips the test), where Showdown's future attack runs TryHit and is blocked unless super effective: play Showdown's.
- [ ] Drop the blacklist in both places Z reads it: `generate_random_ability` (`247_RandomMain.rb:1139`) and `ability_full_random`'s check of the stored lists (`247_RandomMain.rb:1116`), which draws a stored blacklisted ability again.
- [ ] Each of the five coming back plays as Showdown's Gen 7 does on any species. The abilities review of 2026-12-14 (code only, nothing run) found, each to be confirmed in game before it is fixed:
  - **Contrary crashes:** a raise turned into a drop reaches `pbReduceStatWithCause(…, ignoreContrary=true)`, whose message line reads `downanim` (`081_PokeBattle_BattlerEffects.rb:935`), neither a parameter nor a method, so it raises `NameError`; a stat berry, the Starf Berry, Absorb Bulb, Cell Battery, Luminous Moss, Snowball, Weakness Policy, Rage and Z's X items on the holder reach it. Smaller: `081:680` passes its arguments shifted (`moldbreaker` into `move`), Belly Drum fails at −6 and works at +6 for a Contrary holder where Showdown tests `atk >= 6` first (`083:1591`), and Z adds a "¡Respondón de X activado!" message.
  - **Harvest leaves a `nil` item:** `i.pokemon.itemInitial=item` (`084_PokeBattle_Battle.rb:4290`) reads `item`, assigned only in the Pickup branch the package never enters, so a holder that began the battle with no item, got a berry in it, ate it and had it harvested ends the battle holding `nil`, and the next `hasItem?` or battle raises `NoMethodError`; Honey Gather's after-battle test meets the same `nil`. Z also keeps the harvested berry after the battle, where Showdown does not.
  - Plus, Minus and Honey Gather already play as Showdown's.
  Each fix joins Z's Own Effects with a `z check abilities` case as the package's other abilities do; one that is more than one pass is queued as its own entry.
- [ ] Replace Package Design's item 1 and its decision on the four form-changing abilities with the rule above, and list it in the rulebook.
- [ ] Extend `z check random-pools` so the draw reaches the five and never gives one of the ten or Wonder Guard, and a Shedinja made in game holds Wonder Guard at 1 HP; add `z check abilities` cases for a Shedinja taking a super-effective hit and blocking a neutral one and a neutral Future Sight.

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; `z check official`; `z check random-pools`; `z check abilities` for any ability changed.
- Human-run: none.
- Reuse: the `generate_random_ability` hook; `official.json`'s `abilities` and `ability_flags`.
- Neighbors: the trainers' random abilities, which come from the same draw.
- Forbidden: an ability list written by hand in the Ruby; Forma Ilusoria in the draw; Wonder Guard on any species but Shedinja.

**Touches:** `pkmn/games/z/src/z/package/ruby/`, `pkmn/games/z/src/z/package/official.py`, `pkmn/games/z/src/z/package/data/official.json`, `pkmn/games/z/src/z/package/sources.py`, `pkmn/games/z/src/z/harness/check.py`, `docs/pkmn/games/z/explanation/package-design.md`, `docs/pkmn/series/2/reference/rules.md`, `docs/pkmn/series/2/explanation/competition-format.md`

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
- Reuse: the settings' signed fetch and safe-moment apply ([Package Design → The Site's Settings](../../pkmn/games/z/explanation/package-design.md#the-sites-settings)).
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

**Touches:** `pkmn/games/z/`, `docs/pkmn/games/z/`, `pkmn/site/`, `docs/pkmn/site/`, `docs/pkmn/index.md`

## Ingest nothing from a finished series

The rulebook says the League "is beaten when the credits roll. From then nothing can improve a PC" ([Series 2 Rules → The Pokémon League](../../pkmn/series/2/reference/rules.md#the-pokémon-league)). The owner settled on 2026-12-14 what enforces it: once the series is marked finished, the site ingests nothing more from the game; the game refuses nothing after the credits and the site flags nothing from the events ([Discovery → After the Pokémon League](discovery.md#after-the-pokémon-league)). The sync route refuses only a manual or draft series (409, `pkmn/site/api/_lib/sync.ts`), so a finished series still takes uploads, and its settings route still answers.

**Do:**
- [ ] The sync route stores no events and no state for a finished series, and the game's settings route offers nothing for one. What the game does with that answer (stop sending, keep the outbox, say so) is this part's build decision, recorded in Package Design's Decisions, so an outbox never grows without end.
- [ ] Say in the rulebook's The Pokémon League how the rule is held, with its dated decision in series 2's `competition-format.md`.

**Acceptance:**
- Claude-run: `npm run gate` from `pkmn/site/`; checked on the local stack without the browser: an upload to a finished series stores nothing; the Z gate and `z check sync` if the game changes.
- Human-run: none.
- Reuse: the sync route's series-state check; the admin's Finish on the series page.
- Neighbors: "Update the game by itself", which reads the same answers.
- Forbidden: the game refusing captures, gifts, eggs or trades after the credits.

**Touches:** `pkmn/site/api/_lib/sync.ts`, `docs/pkmn/site/`, `pkmn/games/z/src/z/package/ruby/z_sync.rb`, `pkmn/games/z/src/z/package/ruby/z_settings.rb`, `docs/pkmn/games/z/explanation/package-design.md`, `docs/pkmn/series/2/reference/rules.md`, `docs/pkmn/series/2/explanation/competition-format.md`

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
**After:** Draw only abilities that work on any species; Update the game by itself; Report El Arma Definitiva, the Pokémon League and the credits; Keep milestone saves and snapshots for series 2; Score series 2's battles and run its cup on the site; Give a player an item or a Pokémon from the admin page; Report each story trainer beaten to the site; Ingest nothing from a finished series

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
