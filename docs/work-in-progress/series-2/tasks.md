# Series 2 — Tasks

Series 2's work after its questions were settled and the group accepted them on 2026-12-10, updated as it is worked on: the rulebook is written ([Series 2 Rules](../../pkmn/series/2/reference/rules.md)); the points formula is set ([Series 2 Rules → Points](../../pkmn/series/2/reference/rules.md#points)); the points formula's game facts are checked in game ([Story and Fights](../../pkmn/games/z/reference/story.md)); the Élite Azoth grunts are settled as story trainers ([Story and Fights → El Arma Definitiva's Dungeon](../../pkmn/games/z/reference/story.md#el-arma-definitivas-dungeon)); Pokémon Z's shinies are checked in game ([Shinies](../../pkmn/games/z/reference/shinies.md)); its species, forms and Megas are checked in game ([Species and Forms](../../pkmn/games/z/reference/species.md), [Mega Evolution](../../pkmn/games/z/reference/mega-evolution.md)); its items, modes, randomizer and saves are checked in game ([Items and Shops](../../pkmn/games/z/reference/items.md), [Challenge Modes](../../pkmn/games/z/reference/modes.md), [Randomizer](../../pkmn/games/z/reference/randomizer.md), [Saves](../../pkmn/games/z/reference/saves.md)); the shiny rate is set ([Series 2 Rules → Shinies](../../pkmn/series/2/reference/rules.md#shinies)); how Z changes official species, moves and learnsets is checked in game ([Changes to Official Data](../../pkmn/games/z/reference/official-data.md), [Changes to Official Learnsets](../../pkmn/games/z/reference/official-learnsets.md)); the package is scoped ([Discovery → The Package's Build](discovery.md#the-packages-build)); the rules are held as settings on the site, which the package ships as its default settings file ([The pkmn Site → Series](../../pkmn/site/explanation/site.md#series), "Settings"); the package's new game starts set up for series 2 with no mode menu, and plays on official Gen 7 species and move data ([Package Design](../../pkmn/games/z/explanation/package-design.md)); left is building the rest, below. What is settled and the evidence behind it are in [Discovery](discovery.md); the meeting's own words are in [Discovery → The Meeting of 2026-12-10](discovery.md#the-meeting-of-2026-12-10).

## Hold series 2 to one capture per map with nicknames forced

The package refuses a second catch on a map unless a clause frees it, and forces nicknames ([Discovery → The Package's Build](discovery.md#the-packages-build), [Series 2 Rules → Nuzlocke](../../pkmn/series/2/reference/rules.md#nuzlocke)). Pokémon Z itself limits no catches ([Challenge Modes → Nuzlocke](../../pkmn/games/z/reference/modes.md#nuzlocke), "Capture limits").

**Do:**
- [ ] One capture per map, freed by the gift, shiny and duplicate clauses, eggs never using it, and a fixed legendary encounter the package replaces with a random Pokémon a free extra catch ([Series 2 Rules → Nuzlocke](../../pkmn/series/2/reference/rules.md#nuzlocke), [Eggs](../../pkmn/series/2/reference/rules.md#eggs)); the prison's lent Pokémon outside it. Set style is already pinned ([Package Design → Decisions](../../pkmn/games/z/explanation/package-design.md#decisions)).
- [ ] Forced nicknames.
- [ ] Add `z check` runs for each block.

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; the `z check` runs.
- Human-run: the owner catches a Pokémon on a route, then finds a second ball refused there.
- Reuse: Añil's capture-limit clauses as the model ([Nuzlocke](../../pkmn/games/anil/reference/nuzlocke.md)).
- Neighbors: [Package Design → The Nuzlocke](../../pkmn/games/z/explanation/package-design.md#the-nuzlocke).
- Forbidden: Z's Nuzlocke mode switched on.

**Touches:** `pkmn/games/z/`, `docs/pkmn/games/z/`, `docs/pkmn/index.md`, `docs/pkmn/series/2/reference/rules.md`

## Autosave series 2 right after each event

The game autosaves right after every event the sync entry will send, so a reload never goes back past one ([Discovery → The Package's Build](discovery.md#the-packages-build), "Reaching the site").

**Do:**
- [ ] Autosave right after every event the sync entry will send (capture, death, shiny, gym, wild battle, trainer beaten, blackout; the reward and the egg through the same call once their entries add them), into the player's save slot.
- [ ] Settle from the game first: whether the load screen still lets a player choose the older manual save over `Game_autosave.rxdata`, since if so `pbAutoSave` alone does not meet "into the player's save slot" ([Saves](../../pkmn/games/z/reference/saves.md)); and what a save taken inside a battle or an event call resumes into, since a save made mid-event re-runs the command on load in Añil.
- [ ] Add `z check` runs for the autosave.

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; the `z check` runs.
- Human-run: the owner loses a Pokémon, reloads, and finds it still dead.
- Reuse: `pbAutoSave` ([Saves](../../pkmn/games/z/reference/saves.md)).
- Neighbors: [Package Design → The Nuzlocke](../../pkmn/games/z/explanation/package-design.md#the-nuzlocke); the sync entry's outbox.
- Forbidden: Z's Nuzlocke mode switched on.

**Touches:** `pkmn/games/z/`, `docs/pkmn/games/z/`, `docs/pkmn/index.md`, `docs/pkmn/series/2/reference/rules.md`
**After:** Hold series 2 to one capture per map with nicknames forced

## Hold the story party to the strong Pokémon limit

The rulebook holds the story's party to at most 2 Pokémon of 550 to 600 base stat total, counted by current form, a Mega by its base form (package) ([Series 2 Rules → Strong Pokémon](../../pkmn/series/2/reference/rules.md#strong-pokémon)), from the settings' `strongFrom` and `strongPerTeam`. A third goes to the PC (owner, 2026-12-11; the rulebook's same section).

**Do:**
- [ ] Reading `strongFrom` and `strongPerTeam` from the settings and each Pokémon's official base stats: send to the PC a caught, given or hatched Pokémon that would be the party's third; let a party Pokémon whose evolution makes it the third evolve, then send it to the PC; leave the party free inside the PC and refuse leaving the PC while the party holds a third.
- [ ] Add `z check` runs for it.

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; the `z check` runs.
- Human-run: the owner holding two strong Pokémon in the party tries to add a third and sees it go to the PC.
- Reuse: the official data file.
- Neighbors: the backlog idea "pkmn/site: enforce a series' rules in team building", the same limit for the league's teams.
- Forbidden: the line or the count in code instead of the settings.

**Touches:** `pkmn/games/z/`, `docs/pkmn/games/z/`, `docs/pkmn/index.md`, `docs/pkmn/series/2/reference/rules.md`

## Cap levels per gym

A hard level cap per gym, by default each leader's highest level, from the settings ([Discovery → The Package's Build](discovery.md#the-packages-build)). The settings hold no cap yet: an unset cap stands for the leader's highest level, and the series page reads it so ([The pkmn Site → Decisions](../../pkmn/site/explanation/site.md#decisions), "Level caps hold no number").

**Do:**
- [ ] Read each gym leader's highest level from Z's data into the settings' defaults (`DEFAULT_SETTINGS` in `pkmn/site/shared/series-settings.ts`), write the package's file again with `npm run default-settings`, and update the site's decision and the rulebook's Open item on the caps.
- [ ] A cap the settings leave unset is that leader's highest level in the game too.
- [ ] At the cap no experience and no Rare Candy; trainers keep their levels.
- [ ] Add a `z check` at a cap.

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; `npm run gate` from `pkmn/site/`; `z check settings` after a fresh `z install`; the `z check`.
- Human-run: the owner sees a capped Pokémon gain no experience after a battle.
- Reuse: Añil's [Level Caps](../../pkmn/games/anil/reference/level-caps.md) as the model.
- Neighbors: the series page's settings view, which reads an unset cap as the leader's highest level.
- Forbidden: a cap value in code instead of the settings.

**Touches:** `pkmn/games/z/`, `docs/pkmn/games/z/`, `pkmn/site/shared/`, `docs/pkmn/site/`, `docs/pkmn/index.md`, `docs/pkmn/series/2/reference/rules.md`

## Make shops, crafting and prizes follow the rules

Marts sell no healing items, battle items, vitamins, mints or Mega Stones, none on the challenge's first visit; one stone of the player's choice is bought once at the Pokémon League; crafting and Battle Tower prizes that break a rule go; Poción Brillante and the Torre Oscura tile go ([Series 2 Rules → Shops, Crafting and Items](../../pkmn/series/2/reference/rules.md#shops-crafting-and-items), [Items and Shops](../../pkmn/games/z/reference/items.md), [Shinies](../../pkmn/games/z/reference/shinies.md#forcing-a-shiny-s457)).

**Do:**
- [ ] Filter mart stocks and the challenge-start visit by the settings' `martBans`.
- [ ] Add the one-time Mega Stone purchase at the League while the settings' `leagueStone` is on.
- [ ] Remove the breaking recipes, prizes, Poción Brillante sources and the tile's effect by the settings' `craftingBans`.
- [ ] Add `z check` runs.

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; the `z check` runs.
- Human-run: the owner opens a mart and finds no Poción or mint.
- Reuse: Añil's mart bans; the settings' kinds (`MART_BANS`, `CRAFTING_BANS` in `pkmn/site/shared/series-settings.ts`), which name the rulebook's categories rather than items.
- Neighbors: the Nuzlocke entry's revive items, out of the same shops.
- Forbidden: a ban the settings cannot switch off (the items each kind covers are the package's to list; whether a kind is banned is the settings').

**Touches:** `pkmn/games/z/`, `docs/pkmn/games/z/`

## Pick a gym reward in the game

Right after each gym, a menu offers the rewards the settings allow and grants the choice at once ([Discovery → The Package's Build](discovery.md#the-packages-build), [Series 2 Rules → Gym Rewards](../../pkmn/series/2/reference/rules.md#gym-rewards)).

**Do:**
- [ ] Offer only the rewards in the settings' `gymRewards`.
- [ ] Offer an Egg+ from the gym's new slice, or a normal egg where the gym unlocks nothing (gyms 7–12), excluding owned species and anything outside the rules, its species fixed at the choice.
- [ ] Offer a random lacking Mega Stone for a living owned species from the settings' `megaRewardFrom` (gym 7), when any.
- [ ] Offer a Mini Seta and a mint of the player's choice.
- [ ] Autosave right after the reward and after a hatch, as the Nuzlocke entry does after its events.
- [ ] Add `z check` runs at gyms 2 and 8.

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; the `z check` runs.
- Human-run: the owner beats a gym, picks the Egg+, and hatches a species from the new slice.
- Reuse: the windows from the settings; the randomizer's filtered draw.
- Neighbors: none.
- Forbidden: a reward granted without the menu, or eggs stocked at the start; a reward or its first gym in code instead of the settings.

**Touches:** `pkmn/games/z/`, `docs/pkmn/games/z/`, `docs/pkmn/index.md`, `docs/pkmn/series/2/reference/rules.md`
**After:** Autosave series 2 right after each event

## Roll shinies at series 2's odds

Wild, gift and starter Pokémon at the wild odds with their rise, eggs at the egg odds with their rise and the chained bonus egg, at most 6, no release, a shiny never using the map's encounter ([Series 2 Rules → Shinies](../../pkmn/series/2/reference/rules.md#shinies)).

**Do:**
- [ ] Set Z's shiny threshold per kind from the settings and the player's drought.
- [ ] Grant the normal bonus egg on a shiny hatch while the settings' `shinyEggChain` is on; stop at the cap.
- [ ] Block releasing a shiny.
- [ ] Autosave right after a shiny, as the Nuzlocke entry does after its events.
- [ ] Add `z check` runs that force the roll and read the threshold.

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; the `z check` runs.
- Human-run: none: the rates are read, not seen.
- Reuse: Z's `isShiny?` ([Shinies → The Shiny Roll](../../pkmn/games/z/reference/shinies.md#the-shiny-roll)).
- Neighbors: none.
- Forbidden: a rate in code instead of the settings.

**Touches:** `pkmn/games/z/`, `docs/pkmn/games/z/`, `docs/pkmn/index.md`, `docs/pkmn/series/2/reference/rules.md`
**After:** Pick a gym reward in the game

## Hold the cap of shinies

At most 6 shinies per player, the settings' `shinyCap`: a player holding the cap "hatches no shiny" from an egg, so gets no further egg, and for any other Pokémon "a seventh is not caught" ([Series 2 Rules → Shinies](../../pkmn/series/2/reference/rules.md#shinies)). The shiny entry above stops only the bonus egg at the cap; at the cap nothing rolls shiny at all.

**Do:**
- [ ] At the settings' `shinyCap`, nothing rolls shiny for the player: wild, gift, starter or egg (owner, 2026-12-11).
- [ ] Add `z check` runs at the cap.

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; the `z check` runs.
- Human-run: none: the cap is read, not seen.
- Reuse: the shiny entry's threshold.
- Neighbors: the Nuzlocke entry's shiny clause.
- Forbidden: the cap in code instead of the settings.

**Touches:** `pkmn/games/z/`, `docs/pkmn/games/z/`, `docs/pkmn/index.md`, `docs/pkmn/series/2/reference/rules.md`
**After:** Roll shinies at series 2's odds

## Add the official abilities that change damage, stats or status

Battery, Comatose, Dazzling, Full Metal Body, Grass Pelt, Long Reach, Prism Armor, Shadow Shield, Stakeout and Tangling Hair work in the game as in Gen 7, so Charjabug, Komala, Solgaleo, Lunala, Necrozma, Bruxish, Skiddo, Gogoat, Rowlet's line, Yungoos, Gumshoos and Alolan Dugtrio get their official lists ([Package Design → What Still Cannot Match](../../pkmn/games/z/explanation/package-design.md#what-still-cannot-match)).

**Do:**
- [ ] Add the ten as preloaded Ruby in `ruby/z_abilities.rb` on the ids the build already reserves (`added_abilities`), with their effects hooked where Z's damage, contact, priority, stat-drop and status code runs (Grass Pelt under Grassy Terrain, Comatose counting as asleep and taking no status).
- [ ] Take them off `ABSENT_ABILITIES` and rebuild `data/official.json`; update the counts in Package Design from the build's report.
- [ ] Add each effect to `z check abilities`, fought with and without the ability as the first eight are.

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; `z check official`, `z check screens`, `z check random-pools` and `z check abilities`.
- Human-run: none.
- Reuse: `ZAbilities` and the `abilities` check's in-memory battle (`ABILITIES_SOURCE` in `src/z/harness/check.py`).
- Neighbors: none.
- Forbidden: a value written by hand.

**Touches:** `pkmn/games/z/`, `docs/pkmn/games/z/`

## Add the official abilities that act on a knockout, copy or flee

Beast Boost, Soul-Heart, Receiver, Power of Alchemy, Dancer and Wimp Out work in the game as in Gen 7, so the eleven Ultra Beasts, Magearna, Passimian, Oricorio, Wimpod and Alolan Muk get their official lists ([Package Design → What Still Cannot Match](../../pkmn/games/z/explanation/package-design.md#what-still-cannot-match)).

**Do:**
- [ ] Add the six as preloaded Ruby in `ruby/z_abilities.rb` on the reserved ids: Beast Boost raising the highest stat and Soul-Heart Special Attack on a knockout, Receiver and Power of Alchemy taking a fainted ally's ability, Dancer repeating a dance move, Wimp Out switching out at half HP.
- [ ] Take them off `ABSENT_ABILITIES` and rebuild `data/official.json`; update the counts in Package Design from the build's report.
- [ ] Add each effect to `z check abilities`.

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; `z check official`, `z check screens`, `z check random-pools` and `z check abilities`.
- Human-run: the owner sees a Beast Boost Ultra Beast raise a stat after a knockout.
- Reuse: `ZAbilities` and the `abilities` check's in-memory battle.
- Neighbors: none.
- Forbidden: a value written by hand.

**Touches:** `pkmn/games/z/`, `docs/pkmn/games/z/`
**After:** Add the official abilities that change damage, stats or status

## Add the official abilities that change form

Schooling, Shields Down, RKS System and Battle Bond work in the game as in Gen 7, so Wishiwashi, Minior, Silvally and Ash-Greninja get their official lists and forms ([Package Design → What Still Cannot Match](../../pkmn/games/z/explanation/package-design.md#what-still-cannot-match)).

**Do:**
- [ ] Have the build write Wishiwashi's School form and Minior's Core forms from PokeAPI (Z has their sprites, `746_1` and `774_1`–`13`, but no form data), paired in `official.py`, so their stats and types come from the data file.
- [ ] Add the four as preloaded Ruby in `ruby/z_abilities.rb` on the reserved ids: Schooling and Shields Down switching form at a quarter or half HP, RKS System's type from a held Memory (Z has none, so Silvally stays Normal), Battle Bond turning Ash-Greninja on a knockout; decide and record how each acts when Z's random abilities give it to another species, as Z's blacklist keeps Zen Mode, Stance Change and Disguise out of the draw.
- [ ] Take them off `ABSENT_ABILITIES` and rebuild `data/official.json`; update Package Design from the build's report.
- [ ] Add each effect to `z check abilities`.

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; `z check official`, `z check screens`, `z check draw`, `z check random-pools` and `z check abilities`.
- Human-run: none.
- Reuse: `ZAbilities`, the build's form pairing (`FORMS`, `ABSENT_FORMS` in `official.py`) and the `abilities` check's in-memory battle.
- Neighbors: none.
- Forbidden: a value written by hand.

**Touches:** `pkmn/games/z/`, `docs/pkmn/games/z/`
**After:** Add the official abilities that act on a knockout, copy or flee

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
- [ ] The site's endpoint checks the key's signature, stores events idempotently, replaces the state, answers with the last event held.
- [ ] The series page shows each player's live PC, death counter and last sync.
- [ ] Add `z check` runs for an online upload and an offline backlog.

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; `npm run gate` from `pkmn/site/`; a `z check` sends to the local site and the series page shows the capture.
- Human-run: the owner catches a Pokémon in game and sees it on the site within seconds; then plays offline, reconnects, and sees the backlog arrive.
- Reuse: the series' `ingestion: automatic`; the Showdown's shared-secret caller as a precedent for non-browser writes.
- Neighbors: the site's snapshot pages.
- Forbidden: the site parsing Z's Marshal saves; a request that blocks the game.

**Touches:** `pkmn/games/z/`, `docs/pkmn/games/z/`, `pkmn/site/`, `docs/pkmn/site/`
**After:** Build each player's game on the site; Autosave series 2 right after each event; Roll shinies at series 2's odds

## Scope the admin's tools for a player's game

The rulebook has an admin settle a total wipe ([Series 2 Rules → Nuzlocke](../../pkmn/series/2/reference/rules.md#nuzlocke)), and Discovery says no special code is written for it ([Discovery → The Package's Build](discovery.md#the-packages-build)); so an admin has no way to act on a player's game but editing its save by hand, and a wiped player's next battle stops the game on an error ([Package Design → The Nuzlocke](../../pkmn/games/z/explanation/package-design.md#the-nuzlocke)). The owner wants this scoped (2026-12-11): which actions an admin has (revive a Pokémon, give an item, give a Pokémon, correct the death counter), how they reach a running game, what a wiped player sees meanwhile, and what the others see of each action.

**Do:**
- [ ] Scope it with the owner through `/scope` on this idea, write the answers into Discovery, and replace this entry with the entries that build it.

**Acceptance:**
- Claude-run: none: this entry writes no code.
- Human-run: the owner answers the scoping questions.
- Reuse: the sync channel and the signed settings as the way from the site to a running game.
- Neighbors: "Apply the site's settings in a running game".
- Forbidden: an admin action built before it is scoped.

**Touches:** `docs/work-in-progress/series-2/discovery.md`
**After:** Sync the game with the site

**Needs the author:**
- Which actions does an admin have on a player's game, how do they reach it, what does a wiped player see until then, and what do the other players see of each action? To be answered in a `/scope` session.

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

## Show a general feed with reactions and comments

The pkmn site's home page shows one live feed across series, not a series' own: catches, deaths, shinies, gyms, Mega Stones obtained and blackouts from the events, each naming its series, filterable by player and series, with emoji reactions and comments. Series 2 is its first source ([Discovery → The Package's Build](discovery.md#the-packages-build)).

**Do:**
- [ ] Build the feed from every series' events; reactions and comments per entry; player and series filters.

**Acceptance:**
- Claude-run: `npm run gate` from `pkmn/site/`; driven through `verify-site`.
- Human-run: two players react and comment on a capture.
- Reuse: the stored events.
- Neighbors: the pkmn site's home page.
- Forbidden: none.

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

## Enforce the Mega Evolution switch and one of each competitive item

The settings hold `megaEvolution`, `megasPerBattle` and `oneCompetitiveEach`, each `live` ([The pkmn Site → Series](../../pkmn/site/explanation/site.md#series), "Settings"), and the rulebook says each setting reaches a running game ([Series 2 Rules → Settings](../../pkmn/series/2/reference/rules.md#settings)); the package enforces the first and the last, and no entry reads them yet.

**Do:**
- [ ] While `megaEvolution` is off, no Pokémon Mega Evolves in the game; with `oneCompetitiveEach` on, a mart sells each competitive item to the player once. `megasPerBattle` stays a rule the players honour, not enforced (owner, 2026-12-11).
- [ ] Add `z check` runs for the two.

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; the `z check` runs.
- Human-run: none.
- Reuse: [Mega Evolution → In Battle](../../pkmn/games/z/reference/mega-evolution.md#in-battle); [Items and Shops → Competitive Held Items](../../pkmn/games/z/reference/items.md#competitive-held-items).
- Neighbors: the shops entry.
- Forbidden: a switch or count in code instead of the settings.

**Touches:** `pkmn/games/z/`, `docs/pkmn/games/z/`, `docs/pkmn/index.md`, `docs/pkmn/series/2/reference/rules.md`

## Play series 2's package through the whole game

Each package rule has its own `z check`, run mostly on a new game or a snapshot near the start; nothing has driven one save through the whole story with every hook installed together, where the package's wraps of Pokémon Z's own code meet maps, events and fights no check has reached (owner, 2026-12-11: test the modifications thoroughly before the series, as Añil had a check for each feature, [Randomlocke Design → How the Checks Run](../../pkmn/games/anil/explanation/randomlocke-design.md#how-the-checks-run)).

**Do:**
- [ ] Drive one new game with the harness from the title to the credits on the installed package, through every gym, the prison, El Arma Definitiva's dungeon and the Pokémon League ([Story and Fights](../../pkmn/games/z/reference/story.md)), running the whole `z check` at each gym and milestone and after a save and reload at each; record each session in Runtime Reference → Package.
- [ ] On the way, meet every kind of thing the package changes at least once in play, not by eval: a wild catch and a refused second one, a gift, an egg hatched, a death and a blackout, a mart, a crafting bench, a nest, a placed Mega Stone, a gym reward, a level cap reached, an evolution blocked and one allowed, a TM taught, the Advanced Pokédex, a sync online and one after playing offline.
- [ ] Read the game's and the bridge's logs of the whole run for any error or message box; fix what the package caused, with a `z check` for each fix, and queue what it did not.
- [ ] List in Package Design → Not Yet Checked what the run could not reach, and say so in the rulebook's "Mostly not yet seen in game" paragraph.

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; the whole `z check` passing at the credits and after a reload there; no error in the run's logs.
- Human-run: the owner plays the first two gyms on a downloaded build and meets no error.
- Reuse: the harness's driving and snapshots ([How to Run the Harness](../../pkmn/games/z/how-to/run-the-harness.md)); every `z check` the package has.
- Neighbors: Añil's `anil check` groups.
- Forbidden: a check passed by eval where the entry says in play; a test file or test runner (the repository has none: a change is checked by running it).

**Touches:** `pkmn/games/z/`, `docs/pkmn/games/z/`, `docs/pkmn/series/2/reference/rules.md`
**After:** Hold series 2 to one capture per map with nicknames forced; Autosave series 2 right after each event; Hold the story party to the strong Pokémon limit; Cap levels per gym; Make shops, crafting and prizes follow the rules; Pick a gym reward in the game; Roll shinies at series 2's odds; Hold the cap of shinies; Add the official abilities that change damage, stats or status; Add the official abilities that act on a knockout, copy or flee; Add the official abilities that change form; Build each player's game on the site; Sync the game with the site; Apply the site's settings in a running game; Update the game by itself; Report El Arma Definitiva, the Pokémon League and the credits; Keep milestone saves and snapshots for series 2; Enforce the Mega Evolution switch and one of each competitive item
