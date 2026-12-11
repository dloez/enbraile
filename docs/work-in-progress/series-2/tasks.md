# Series 2 — Tasks

Series 2's work after its questions were settled and the group accepted them on 2026-12-10, updated as it is worked on: the rulebook is written ([Series 2 Rules](../../pkmn/series/2/reference/rules.md)); the points formula is set ([Series 2 Rules → Points](../../pkmn/series/2/reference/rules.md#points)); the points formula's game facts are checked in game ([Story and Fights](../../pkmn/games/z/reference/story.md)); the Élite Azoth grunts are settled as story trainers ([Story and Fights → El Arma Definitiva's Dungeon](../../pkmn/games/z/reference/story.md#el-arma-definitivas-dungeon)); Pokémon Z's shinies are checked in game ([Shinies](../../pkmn/games/z/reference/shinies.md)); its species, forms and Megas are checked in game ([Species and Forms](../../pkmn/games/z/reference/species.md), [Mega Evolution](../../pkmn/games/z/reference/mega-evolution.md)); its items, modes, randomizer and saves are checked in game ([Items and Shops](../../pkmn/games/z/reference/items.md), [Challenge Modes](../../pkmn/games/z/reference/modes.md), [Randomizer](../../pkmn/games/z/reference/randomizer.md), [Saves](../../pkmn/games/z/reference/saves.md)); the shiny rate is set ([Series 2 Rules → Shinies](../../pkmn/series/2/reference/rules.md#shinies)); how Z changes official species, moves and learnsets is checked in game ([Changes to Official Data](../../pkmn/games/z/reference/official-data.md), [Changes to Official Learnsets](../../pkmn/games/z/reference/official-learnsets.md)); the package is scoped ([Discovery → The Package's Build](discovery.md#the-packages-build)); the rules are held as settings on the site, which the package ships as its default settings file ([The pkmn Site → Series](../../pkmn/site/explanation/site.md#series), "Settings"); the package's new game starts set up for series 2 with no mode menu, and plays on official Gen 7 species and move data ([Package Design](../../pkmn/games/z/explanation/package-design.md)); left is building the rest, below. What is settled and the evidence behind it are in [Discovery](discovery.md); the meeting's own words are in [Discovery → The Meeting of 2026-12-10](discovery.md#the-meeting-of-2026-12-10).

## Check the landed package in game and correct what the docs claim

The package's first two slices left one branch every player takes unrun and some docs claiming what the code or the runs do not show. Pokémon Z creates `Data/amadeus.dat` only at the credits ([Randomizer → Unlocking and Choosing It](../../pkmn/games/z/reference/randomizer.md#unlocking-and-choosing-it)), so a fresh install has none, yet the package's carriage was run only with the file ([Runtime Reference → Not Yet Checked on v2.19](../../pkmn/games/z/reference/runtime.md#not-yet-checked-on-v219)). Runtime Reference → Package records no run of `z check official`, while Package Design quotes its log line. The rulebook still says only the new game is seen in game (`docs/pkmn/series/2/reference/rules.md:5`), and `docs/pkmn/games/z/index.md:29` describes Package Design without the official data. Package Design → How the Checks Run says `z check` "holds its own copy of the expected values rather than reading the package's", while `settings` and `official` read the package's `default_settings.json` and `data/official.json` (`src/z/harness/check.py:10`–`15`, `109`–`113`, `362`). The pkmn Site → Series says "The game reads `GET /api/series/<n>/settings`", while the game reads `z_settings.json` and the route answers only a signed-in reader ([Package Design → Decisions](../../pkmn/games/z/explanation/package-design.md#decisions)); and its Admins paragraph says a finished series changes only its rules, while its Settings paragraph edits settings in any state.

**Do:**
- [ ] Take `Data/amadeus.dat` out of the working copy, drive a new game from the title past the carriage and run `uv run z check`; if a check fails, fix the package. Record the session in Runtime Reference → Package, with what `official` printed and its log line, and take the carriage off Not Yet Checked.
- [ ] Name the official Gen 7 data in the rulebook's "Mostly not yet seen in game" paragraph and in the game's index line for Package Design.
- [ ] Make How the Checks Run say which checks read the package's own files.
- [ ] Make The pkmn Site → Series say what reads the settings route today and that the game is to read it with the sync, and name the settings among what a running and a finished series still change.

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/` if the package changed; `uv run z check` on a new game made without `Data/amadeus.dat`; a relative-link check over the edited docs.
- Human-run: none.
- Reuse: [How to Run the Harness → Check a new game](../../pkmn/games/z/how-to/run-the-harness.md#4-check-a-new-game).
- Neighbors: the backlog task "pkmn/games/z: fix the findings link in the runtime reference", in the same file.
- Forbidden: a figure recorded that the session did not print.

**Touches:** `pkmn/games/z/`, `docs/pkmn/games/z/`, `docs/pkmn/series/2/reference/rules.md`, `docs/pkmn/site/explanation/site.md`

## Settle where PokeAPI and Showdown disagree on Gen 7 values

The package takes every official value from PokeAPI at `bc92d3b`, as scoped ([Package Design → Official Gen 7 Data](../../pkmn/games/z/explanation/package-design.md#official-gen-7-data)). On eight moves PokeAPI's Gen 7 value differs from `@pkmn/dex`'s, which Showdown plays ([Changes to Official Data → Where the Sources Disagree](../../pkmn/games/z/reference/official-data.md#where-the-sources-disagree)): Recover, Soft-Boiled, Rest, Milk Drink, Slack Off, Roost and Shore Up get PP 5 (`@pkmn/dex` 10), Luster Purge power 95 (`@pkmn/dex` 70). The species rows that disagree are abilities only, which the randomizer replaces.

**Do:**
- [ ] Apply the answer in `src/z/package/official.py` (a rule, never a hand-written value), rebuild `data/official.json`, and record the decision in Package Design.

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; `z check official`.
- Human-run: none.
- Reuse: the official data build.
- Neighbors: none.
- Forbidden: an official value written by hand.

**Touches:** `pkmn/games/z/`, `docs/pkmn/games/z/`

**Needs the author:**
- Where PokeAPI at `bc92d3b` and `@pkmn/dex` disagree on a Gen 7 move value (PP of Recover, Soft-Boiled, Rest, Milk Drink, Slack Off, Roost and Shore Up: 5 against 10; Luster Purge's power: 95 against 70), which wins in the package? Recommend `@pkmn/dex`, since the league plays on Showdown, which reads it, and its values are the Gen 7 games' own (the PokeAPI values are the ones Gen 9 introduced). The alternative is PokeAPI as scoped, which is what the package does now.

## Draw fixed Gen 1–7 Pokémon in series 2's windows

Z's species draw is patched to the rules and made fixed per save ([Discovery → The Package's Build](discovery.md#the-packages-build), [Series 2 Rules → Randomizer](../../pkmn/series/2/reference/rules.md#randomizer)).

**Do:**
- [ ] Draw a seed at new game and keep it in the save.
- [ ] Draw each map's wild table on the player's first wild encounter there and keep it; draw trainers' teams from the seed, the trainer and the badge count, and gifts and starters from the seed and the gift.
- [ ] Draw only official Gen 1–7 species and forms at or below the settings' `catchMax` whose last evolution is at or below it, by official base stats; trainers may exceed it; Mega-holding trainers become official Gen 1–7 Mega species.
- [ ] Use the settings' windows (Z's schedule cut at 600).
- [ ] Add `z check` runs: a reload gives the same trainer team and wild table; draws stay inside the window and the allow-list.

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; the `z check` runs above.
- Human-run: the owner reloads before a trainer and sees the same team twice.
- Reuse: Z's own randomizer (`247_RandomMain.rb`, [Randomizer](../../pkmn/games/z/reference/randomizer.md)), wrapped; the official data file (`src/z/package/data/official.json`); the save mark `$PokemonGlobal.z_package_version` ([Package Design → Decisions](../../pkmn/games/z/explanation/package-design.md#decisions)).
- Neighbors: Añil's species filter in `pkmn/games/anil/src/anil/mod/`; the three starters, which the package's carriage draws through Z's own `enable_random` and `z check modes` compares with the ones logged there ([Package Design → What a New Game Does](../../pkmn/games/z/explanation/package-design.md#what-a-new-game-does)).
- Forbidden: a second randomizer written beside Z's; a window or the 600 line in code instead of the settings.

**Touches:** `pkmn/games/z/`, `docs/pkmn/games/z/`, `docs/pkmn/index.md`, `docs/pkmn/series/2/reference/rules.md`

## Block evolutions outside official Gen 1–7

The rulebook allows no evolution into Gen 8 or later and none of Pokémon Z's own species (package) ([Series 2 Rules → The Game](../../pkmn/series/2/reference/rules.md#the-game)), but Z keeps evolutions from official Gen 1–7 species into Gen 8 and later ones, such as Primeape into Annihilape, Scyther into Kleavor, Sneasel into Sneasler, Ursaring into Ursaluna, Girafarig into Farigiraf, Bisharp into Kingambit and Meowth into Perrserker ([Changes to Official Data → Evolutions](../../pkmn/games/z/reference/official-data.md#evolutions)). Añil's mod blocks evolutions out of its allow-list by wrapping the evolution check so a target not allowed answers nothing and the next evolution is tried ([Randomlocke Design → Applying the Caps](../../pkmn/games/anil/explanation/randomlocke-design.md#applying-the-caps)).

**Do:**
- [ ] Never evolve into a species-form outside the official Gen 1–7 ones in the official data file, as Añil's wrap does, for level-up, item and trade evolutions.
- [ ] Add a `z check` that lists every evolution of every official species by eval and finds none answered outside the data file, with a share of the allowed ones still answering as a control.

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; the `z check`.
- Human-run: none: the check reads every evolution.
- Reuse: Añil's evolution wrap and its `evolutions` check ([Randomlocke Design → How the Checks Run](../../pkmn/games/anil/explanation/randomlocke-design.md#how-the-checks-run)), copied; the official data file.
- Neighbors: the fixed draw's "last evolution at or below 600".
- Forbidden: a list of blocked evolutions written by hand.

**Touches:** `pkmn/games/z/`, `docs/pkmn/games/z/`, `docs/pkmn/index.md`, `docs/pkmn/series/2/reference/rules.md`

## Randomize abilities, moves and items within the rules

Z's per-species random abilities and moves draw only from official Gen 1–7 ones; item balls never give what the rules ban; the Advanced Pokédex shows the run's abilities and moves ([Discovery → The Package's Build](discovery.md#the-packages-build)).

**Do:**
- [ ] Filter the random ability and move pools to the official Gen 1–7 lists, the TMs' random moves included ([Randomizer → What It Randomizes](../../pkmn/games/z/reference/randomizer.md#what-it-randomizes)).
- [ ] Keep Poción Brillante, vitamins and IV and EV items out of the random item pool; found mints stay.
- [ ] Make the Advanced Pokédex read the save's random abilities and level-up moves.
- [ ] Add `z check` runs for the three.

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; the `z check` runs.
- Human-run: the owner opens a caught Pokémon's Advanced Pokédex page and sees the abilities its summary shows.
- Reuse: `$PokemonGlobal.random_abs_pokemon` and `random_moves`; the official data file.
- Neighbors: Añil's ability exclusions.
- Forbidden: none.

**Touches:** `pkmn/games/z/`, `docs/pkmn/games/z/`, `docs/pkmn/index.md`, `docs/pkmn/series/2/reference/rules.md`
**After:** Draw fixed Gen 1–7 Pokémon in series 2's windows

## Roll the placed Mega Stones

Each new game replaces every stone Z places with a random official stone from the pool, none twice; the prison's stone stays ([Discovery → Mega Evolution](discovery.md#mega-evolution), [Mega Evolution](../../pkmn/games/z/reference/mega-evolution.md#where-each-stone-comes-from)).

**Do:**
- [ ] Build the pool (official stones Z holds for catchable Gen 1–7 species) into the data file.
- [ ] Roll the 45 placed stones from the seed at new game while the settings' `rollPlacedStones` is on (a new-game setting); leave the prison's.
- [ ] Add a `z check` that two seeds give two different, duplicate-free rolls.

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; the `z check`.
- Human-run: the owner picks up the starter's stone in two new games and gets different stones.
- Reuse: the seed from the fixed-draw entry.
- Neighbors: none.
- Forbidden: a stone outside the pool, or two of one stone in a game.

**Touches:** `pkmn/games/z/`, `docs/pkmn/games/z/`, `docs/pkmn/index.md`, `docs/pkmn/series/2/reference/rules.md`
**After:** Draw fixed Gen 1–7 Pokémon in series 2's windows

## Enforce series 2's Nuzlocke in the game

The package blocks what the Nuzlocke rules forbid and autosaves right after each event ([Discovery → The Package's Build](discovery.md#the-packages-build), [Series 2 Rules → Nuzlocke](../../pkmn/series/2/reference/rules.md#nuzlocke)).

**Do:**
- [ ] A fainted Pokémon stays fainted: no revive items in pools or shops, no in-battle revive, never healed back.
- [ ] One capture per map, freed by the gift, shiny and duplicate clauses, eggs never using it, and a fixed legendary encounter the package replaces with a random Pokémon a free extra catch ([Series 2 Rules → Nuzlocke](../../pkmn/series/2/reference/rules.md#nuzlocke), [Eggs](../../pkmn/series/2/reference/rules.md#eggs)); forced nicknames. Set style is already pinned ([Package Design → Decisions](../../pkmn/games/z/explanation/package-design.md#decisions)).
- [ ] Count deaths in the save; a blackout continues the run; the prison section's faints never count.
- [ ] Autosave right after every event the sync entry will send (capture, death, shiny, gym, reward, egg, wild battle, trainer beaten, blackout), into the player's save slot.
- [ ] Add `z check` runs for each block and for the autosave.

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; the `z check` runs.
- Human-run: the owner loses a Pokémon, reloads, and finds it still dead.
- Reuse: Añil's capture-limit clauses as the model; `pbAutoSave` ([Saves](../../pkmn/games/z/reference/saves.md)).
- Neighbors: Añil's Nuzlocke enforcement.
- Forbidden: Z's Nuzlocke mode switched on.

**Touches:** `pkmn/games/z/`, `docs/pkmn/games/z/`, `docs/pkmn/index.md`, `docs/pkmn/series/2/reference/rules.md`

## Hold the story party to the strong Pokémon limit

The rulebook holds the story's party to at most 2 Pokémon of 550 to 600 base stat total, counted by current form, a Mega by its base form (package) ([Series 2 Rules → Strong Pokémon](../../pkmn/series/2/reference/rules.md#strong-pokémon)), from the settings' `strongFrom` and `strongPerTeam`. Neither Discovery → The Package's Build nor any doc says how the package holds it, and no entry does.

**Do:**
- [ ] Apply the answer, reading `strongFrom` and `strongPerTeam` from the settings and each Pokémon's official base stats.
- [ ] Add `z check` runs for it.

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; the `z check` runs.
- Human-run: the owner holding two strong Pokémon in the party tries to add a third and sees the answer's behaviour.
- Reuse: the official data file.
- Neighbors: the backlog idea "pkmn/site: enforce a series' rules in team building", the same limit for the league's teams.
- Forbidden: the line or the count in code instead of the settings.

**Touches:** `pkmn/games/z/`, `docs/pkmn/games/z/`, `docs/pkmn/index.md`, `docs/pkmn/series/2/reference/rules.md`

**Needs the author:**
- How does the package keep a third Pokémon of 550 to 600 out of the story's party: by refusing whatever would put it there (a catch, a gift or a hatch going to the PC instead, a withdrawal refused), or another way?
- When a party Pokémon evolves to 550 or more and so makes a third, is the evolution refused, or does it happen and the limit hold only for what comes into the party next?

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
**After:** Draw fixed Gen 1–7 Pokémon in series 2's windows; Enforce series 2's Nuzlocke in the game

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

At most 6 shinies per player, the settings' `shinyCap`: a player holding the cap "hatches no shiny" from an egg, so gets no further egg, and for any other Pokémon "a seventh is not caught" ([Series 2 Rules → Shinies](../../pkmn/series/2/reference/rules.md#shinies)). The shiny entry above stops only the bonus egg at the cap; how a seventh wild, gift or starter shiny is not caught is not described anywhere.

**Do:**
- [ ] At the settings' `shinyCap`, an egg hatches no shiny, and a seventh shiny is not caught as the answer says.
- [ ] Add `z check` runs at the cap.

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; the `z check` runs.
- Human-run: none: the cap is read, not seen.
- Reuse: the shiny entry's threshold.
- Neighbors: the Nuzlocke entry's shiny clause.
- Forbidden: the cap in code instead of the settings.

**Touches:** `pkmn/games/z/`, `docs/pkmn/games/z/`, `docs/pkmn/index.md`, `docs/pkmn/series/2/reference/rules.md`
**After:** Roll shinies at series 2's odds

**Needs the author:**
- A player holding the cap of shinies "hatches no shiny" from an egg, and for any other Pokémon "a seventh is not caught": does a wild, gift or starter Pokémon then roll no shiny at all, as an egg does, or may it still appear shiny and only its capture be refused?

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
**After:** Build each player's game on the site; Enforce series 2's Nuzlocke in the game; Roll shinies at series 2's odds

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
**After:** Sync the game with the site; Draw fixed Gen 1–7 Pokémon in series 2's windows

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

The pkmn site's home page shows one live feed across series, not a series' own: catches, deaths, shinies, gyms, Megas and blackouts from the events, each naming its series, filterable by player and series, with emoji reactions and comments. Series 2 is its first source ([Discovery → The Package's Build](discovery.md#the-packages-build)).

**Do:**
- [ ] Build the feed from every series' events; reactions and comments per entry; player and series filters.

**Acceptance:**
- Claude-run: `npm run gate` from `pkmn/site/`; driven through `verify-site`.
- Human-run: two players react and comment on a capture.
- Reuse: the stored events.
- Neighbors: the pkmn site's home page.
- Forbidden: none.

**Touches:** `pkmn/site/`, `docs/pkmn/site/`
**After:** Sync the game with the site

**Needs the author:**
- The feed lists Megas, which none of the events Discovery lists (capture, death, shiny, gym, reward, egg, wild battle, trainer beaten, blackout) names: is a feed "Mega" a Mega Evolution in battle, a Mega Stone obtained, or both?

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
- [ ] Apply the answer: series 2's battles' points from its matches and cup with the settings' weights, each player's run, battles and total points on the series page, the cup seeded by the total, and series 2's cup as the rulebook has it.

**Acceptance:**
- Claude-run: `npm run gate` from `pkmn/site/`; driven through `verify-site` on seeded matches and a cup.
- Human-run: the owner checks a player's total against a hand count.
- Reuse: `standings` and the cup in `shared/league.ts` and `api/_lib/cup.ts`; the run's points.
- Neighbors: series 1's league and cup.
- Forbidden: a weight in code instead of the settings; series 1's points or cup changed.

**Touches:** `pkmn/site/`, `docs/pkmn/site/`
**After:** Score series 2's run from the game's events; Play series 2's league in its own Showdown format

**Needs the author:**
- Are the battles' points, the total standings and series 2's cup (six from the PC at Hall of Fame, locked at the cup's start, four brought, no bans) in this idea, though Discovery's "The site's share" does not list them?
- Do the cup's six and four become settings, as the rulebook's Settings does not list them now?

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

## Decide what the game does with the settings no package rule reads

The settings hold `megaEvolution`, `megasPerBattle` and `oneCompetitiveEach`, each `live` ([The pkmn Site → Series](../../pkmn/site/explanation/site.md#series), "Settings"), and the rulebook says each setting reaches a running game ([Series 2 Rules → Settings](../../pkmn/series/2/reference/rules.md#settings)); but their rules (Mega Evolution allowed from the Mega Ring, one Mega Evolution per battle, one of each competitive item bought) are not marked (package), and no entry reads them.

**Do:**
- [ ] Apply the answer, reading each from the settings.
- [ ] Add `z check` runs for whatever the package then enforces.

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; the `z check` runs.
- Human-run: none.
- Reuse: [Mega Evolution → In Battle](../../pkmn/games/z/reference/mega-evolution.md#in-battle); [Items and Shops → Competitive Held Items](../../pkmn/games/z/reference/items.md#competitive-held-items).
- Neighbors: the shops entry.
- Forbidden: a switch or count in code instead of the settings.

**Touches:** `pkmn/games/z/`, `docs/pkmn/games/z/`, `docs/pkmn/index.md`, `docs/pkmn/series/2/reference/rules.md`

**Needs the author:**
- Does the package enforce Mega Evolution's switch (no Mega Evolution while it is off), the Megas per battle and one of each competitive item bought, or are they settings the players honour and the series page only shows?
