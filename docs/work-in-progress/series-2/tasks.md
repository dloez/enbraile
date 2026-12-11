# Series 2 — Tasks

Series 2's work after its questions were settled and the group accepted them on 2026-12-10, updated as it is worked on: the rulebook is written ([Series 2 Rules](../../pkmn/series/2/reference/rules.md)); the points formula is set ([Series 2 Rules → Points](../../pkmn/series/2/reference/rules.md#points)); the points formula's game facts are checked in game ([Story and Fights](../../pkmn/games/z/reference/story.md)); the Élite Azoth grunts are settled as story trainers ([Story and Fights → El Arma Definitiva's Dungeon](../../pkmn/games/z/reference/story.md#el-arma-definitivas-dungeon)); left are the rest of Pokémon Z's facts, checked in game in three entries (shinies; species, forms and Megas; items, modes and saves), the package's scoping and the shiny rate. What is settled and the evidence behind it are in [Discovery](discovery.md); the meeting's own words are in [Discovery → The Meeting of 2026-12-10](discovery.md#the-meeting-of-2026-12-10).

## Check Pokémon Z's shinies in game

How Pokémon Z rolls shinies decides the figures of [Set the shiny rate](#set-the-shiny-rate). What its files say is in [Pokémon Z Findings → Shinies](pokemon-z-findings.md#shinies), read on 2026-12-10, not seen in game.

**Do:**
- [ ] With the harness, check in game how Z rolls a shiny and its measured wild rate, whether anything raises it (a Shiny Charm, chaining), the Poción Brillante and where it comes from, and the Torre Oscura sign that seems to give its effect for free.
- [ ] Write the facts, each with its evidence, in `docs/pkmn/games/z/reference/shinies.md`, and list it in `docs/pkmn/games/z/index.md`, `docs/pkmn/index.md` and `pkmn/games/z/CLAUDE.md`.

**Acceptance:**
- Claude-run: the reference doc lists each fact with how it was seen.
- Human-run: none.
- Reuse: Añil's [Shinies](../../pkmn/games/anil/reference/shinies.md) as the model.
- Neighbors: `docs/pkmn/games/anil/reference/shinies.md`.
- Forbidden: a fact written from memory, not seen in game.

**Touches:** `docs/pkmn/games/z/`, `docs/pkmn/index.md`, `pkmn/games/z/CLAUDE.md`, `docs/work-in-progress/series-2/`

## Check Pokémon Z's species, forms and Megas in game

What the game holds of the Gen 1–7 limit, Alolan forms, Mega Evolution and Z-Moves decides how much the package has to change ([Discovery → The Game](discovery.md#the-game), [Mega Evolution](discovery.md#mega-evolution)). What its files say is in [Pokémon Z Findings](pokemon-z-findings.md), not seen in game.

**Do:**
- [ ] With the harness, check in game its Pokédex and the species beyond Gen 7 and its own, regional and custom forms, Mega Evolution, its Mega Stones and when the Mega Ring comes, and that there are no Z-Moves or Z-Crystals.
- [ ] Write the facts, each with its evidence, in reference docs under `docs/pkmn/games/z/reference/`, and list them in `docs/pkmn/games/z/index.md`, `docs/pkmn/index.md` and `pkmn/games/z/CLAUDE.md`.

**Acceptance:**
- Claude-run: the reference docs list each fact with how it was seen.
- Human-run: none.
- Reuse: series 1's Randomlocke mod as the model ([Randomlocke Design](../../pkmn/games/anil/explanation/randomlocke-design.md)).
- Neighbors: `docs/pkmn/games/anil/reference/`.
- Forbidden: a fact written from memory, not seen in game.

**Touches:** `docs/pkmn/games/z/`, `docs/pkmn/index.md`, `pkmn/games/z/CLAUDE.md`, `docs/work-in-progress/series-2/`

## Check Pokémon Z's items, modes and saves in game

The shop, nature and ability rules and the package's autosaves depend on what Z sells, what its own modes do and how it saves ([Discovery → The Package](discovery.md#the-package), [Natures](discovery.md#natures)). What its files say is in [Pokémon Z Findings](pokemon-z-findings.md), not seen in game.

**Do:**
- [ ] With the harness, check in game the mints and where they are sold, the Mini Setas' ability change, the competitive items and where they are sold, its Challenge Modes (difficulty, nuzlocke, monotype, inverse) and its randomizer, and its save format.
- [ ] Write the facts, each with its evidence, in reference docs under `docs/pkmn/games/z/reference/`, and list them in `docs/pkmn/games/z/index.md`, `docs/pkmn/index.md` and `pkmn/games/z/CLAUDE.md`.

**Acceptance:**
- Claude-run: the reference docs list each fact with how it was seen.
- Human-run: none.
- Reuse: series 1's Randomlocke mod as the model ([Randomlocke Design](../../pkmn/games/anil/explanation/randomlocke-design.md)).
- Neighbors: `docs/pkmn/games/anil/reference/`.
- Forbidden: a fact written from memory, not seen in game.

**Touches:** `docs/pkmn/games/z/`, `docs/pkmn/index.md`, `pkmn/games/z/CLAUDE.md`, `docs/work-in-progress/series-2/`

## Scope series 2's package

Scope the package's build (`/scope`) as its own idea from the rulebook and the checked facts: one `/next-task` pass cannot build it.

**Do:**
- [ ] Scope it. It covers every rule the game holds ([Discovery → The Package](discovery.md#the-package), [Configuration](discovery.md#configuration)): the randomizer and its base-stat-total limits, the death counter, the shiny odds, the shops, gym rewards and eggs granted as earned, live reporting of deaths and captures to the site, the configuration pulled from the site, and local autosaves sent to the site as snapshots and backups. Two edges to settle there: Z's windows rise to 800 but nothing above 600 is allowed, so a late gym may unlock no new slice at or below 600 for an Egg+; and the group's Showdown needs a series 2 format (Gen 7 doubles, no Z-Crystals) beside series 1's presets, which stay. The site's share (the series' rules as a settings structure that admins edit, the game pulls and the series page shows visually, each setting as a check, number or list rather than a sentence; the item map with uncaught routes; the calc limits; reading Z saves) is scoped with it or beside it.

**Acceptance:**
- Claude-run: the package idea dir exists with its tasks.
- Human-run: the owner answers the scoping interview.
- Reuse: series 1's Randomlocke mod as the model ([Randomlocke Design](../../pkmn/games/anil/explanation/randomlocke-design.md)).
- Neighbors: `docs/work-in-progress/`.
- Forbidden: none.

**Touches:** `docs/work-in-progress/`
**After:** Check Pokémon Z's shinies in game; Check Pokémon Z's species, forms and Megas in game; Check Pokémon Z's items, modes and saves in game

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
**After:** Check Pokémon Z's shinies in game
