# Series 2 — Tasks

Series 2's work after its questions were settled and the group accepted them on 2026-12-10, updated as it is worked on: the rulebook is written ([Series 2 Rules](../../pkmn/series/2/reference/rules.md)); the points formula is set ([Series 2 Rules → Points](../../pkmn/series/2/reference/rules.md#points)); the points formula's game facts are checked in game ([Story and Fights](../../pkmn/games/z/reference/story.md)); the Élite Azoth grunts are settled as story trainers ([Story and Fights → El Arma Definitiva's Dungeon](../../pkmn/games/z/reference/story.md#el-arma-definitivas-dungeon)); Pokémon Z's shinies are checked in game ([Shinies](../../pkmn/games/z/reference/shinies.md)); its species, forms and Megas are checked in game ([Species and Forms](../../pkmn/games/z/reference/species.md), [Mega Evolution](../../pkmn/games/z/reference/mega-evolution.md)); its items, modes, randomizer and saves are checked in game ([Items and Shops](../../pkmn/games/z/reference/items.md), [Challenge Modes](../../pkmn/games/z/reference/modes.md), [Randomizer](../../pkmn/games/z/reference/randomizer.md), [Saves](../../pkmn/games/z/reference/saves.md)); left are how Z changes official species and moves, the package's scoping and the shiny rate. What is settled and the evidence behind it are in [Discovery](discovery.md); the meeting's own words are in [Discovery → The Meeting of 2026-12-10](discovery.md#the-meeting-of-2026-12-10).

## Check how Pokémon Z changes official species and moves

Añil changed official species: 33 of the allowed ones had other types (Sceptile Grass/Dragon among them), which series 1's mod restored ([Añil's Battle Mechanics → Types](../../pkmn/games/anil/reference/battle-mechanics.md#types)). Whether Pokémon Z does the same to the Gen 1–7 species and moves series 2 allows decides how much the package has to restore. The owner asked for it on 2026-12-11.

**Do:**
- [ ] Compare, for every Gen 1–7 species and official form Z holds, its base stats, types and their order, abilities (the hidden one included), evolutions and learnsets (level-up, TM, tutor and egg) with official Gen 7 data, read from a pinned source as Añil's build read PokeAPI at a pinned commit ([Randomlocke Design](../../pkmn/games/anil/explanation/randomlocke-design.md)). Read Z's side in the running game with the harness (`z eval`), not only from `PBS/`.
- [ ] Do the same for every Gen 1–7 move (type, category, power, accuracy, PP, effect) and ability Z holds.
- [ ] Write each difference, with its evidence, in a reference doc under `docs/pkmn/games/z/reference/`, and list it in `docs/pkmn/games/z/index.md`, `docs/pkmn/index.md` and `pkmn/games/z/CLAUDE.md`. Whether the package restores the official values is a question for its scoping, not decided here.

**Acceptance:**
- Claude-run: the reference doc lists every difference found and names the source and commit compared against.
- Human-run: none.
- Reuse: Añil's allow-list build and its types comparison ([Randomlocke Design](../../pkmn/games/anil/explanation/randomlocke-design.md)).
- Neighbors: `docs/pkmn/games/anil/reference/battle-mechanics.md`.
- Forbidden: an official value written from memory, not read from the pinned source.

**Touches:** `docs/pkmn/games/z/`, `docs/pkmn/index.md`, `pkmn/games/z/CLAUDE.md`, `docs/work-in-progress/series-2/`

## Scope series 2's package

Scope the package's build (`/scope`) as its own idea from the rulebook and the checked facts: one `/next-task` pass cannot build it.

**Do:**
- [ ] Scope it. It covers every rule the game holds ([Discovery → The Package](discovery.md#the-package), [Configuration](discovery.md#configuration)): the randomizer and its base-stat-total limits, the death counter, the shiny odds, the shops, gym rewards and eggs granted as earned, live reporting of deaths and captures to the site, the configuration pulled from the site, and local autosaves sent to the site as snapshots and backups. Two edges to settle there: Z's windows rise to 800 but nothing above 600 is allowed, so a late gym may unlock no new slice at or below 600 for an Egg+; and the group's Showdown needs a series 2 format (Gen 7 doubles, no Z-Crystals) beside series 1's presets, which stay. Z's free move relearner (every Pokémon Center's assistant, no cost, offering level-up moves and the moves of TMs in the bag) reads the Pokémon's `getMoveList`, which Z's own randomizer already replaces, as Añil's did, so it follows a randomized learnset built the same way; its Advanced Pokédex (on from the intro, S200, showing abilities and learnsets of owned species) reads `dexdata.dat` directly, so it shows Z's own abilities and learnsets unless the package changes it. In Añil the randomizer replaced `GameData::Species#abilities`, so the Pokédex showed the run's abilities, but not `#moves`, which its Pokédex move page reads (all read from the games' scripts and events, 2026-12-11, not seen in game). The gym rewards on offer are a configuration setting, and where the player picks one (in the game, on the site or both) is settled there ([Discovery → Gym Rewards](discovery.md#gym-rewards)). The site's share (the series' rules as a settings structure that admins edit, the game pulls and the series page shows visually, each setting as a check, number or list rather than a sentence; the item map with uncaught routes; the calc limits; reading Z saves) is scoped with it or beside it.

**Acceptance:**
- Claude-run: the package idea dir exists with its tasks.
- Human-run: the owner answers the scoping interview.
- Reuse: series 1's Randomlocke mod as the model ([Randomlocke Design](../../pkmn/games/anil/explanation/randomlocke-design.md)).
- Neighbors: `docs/work-in-progress/`.
- Forbidden: none.

**Touches:** `docs/work-in-progress/`
**After:** Check how Pokémon Z changes official species and moves

## Set the shiny rate

The base rate is double Añil's, rising per gym without a shiny up to double the base and resetting when one is caught, as a series setting ([Discovery → Shinies](discovery.md#shinies)). The figures depend on how Pokémon Z rolls shinies.

**Do:**
- [ ] From Añil's measured rate ([Shinies](../../pkmn/games/anil/reference/shinies.md)) and Z's shiny roll, set the base rate the game can hold closest to double Añil's, and the step per gym up to double the base.
- [ ] With the series' expected encounters per gym, say how many shinies a player should see, against the cap of 6.
- [ ] Record it as a decision in series 2's `explanation/competition-format.md`, the rule in its `reference/rules.md`, each figure a setting.

**Acceptance:**
- Claude-run: the figures and their reasoning recorded; the expected shinies per player computed from a stated encounter count.
- Human-run: the owner overturns it or not.
- Reuse: none.
- Neighbors: series 1's Shinies; `docs/pkmn/games/anil/reference/shinies.md`.
- Forbidden: none.

**Touches:** `docs/pkmn/series/2/`
