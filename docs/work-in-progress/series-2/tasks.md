# Series 2 — Tasks

Series 2's work after its questions were settled and the group accepted them on 2026-12-10, updated as it is worked on: the rulebook is written ([Series 2 Rules](../../pkmn/series/2/reference/rules.md)); the points formula is set ([Series 2 Rules → Points](../../pkmn/series/2/reference/rules.md#points)); left are the Pokémon Z package and the shiny rate. What is settled and the evidence behind it are in [Discovery](discovery.md); the meeting's own words are in [Discovery → The Meeting of 2026-12-10](discovery.md#the-meeting-of-2026-12-10).

## Check Pokémon Z and scope series 2's package

With the build chosen ([Discovery → The Game](discovery.md#the-game), [The Package](discovery.md#the-package)), what the game itself holds decides how much the package has to change. What its files say is in [Pokémon Z Findings](pokemon-z-findings.md), read on 2026-12-10, not seen in game.

**Do:**
- [x] The `z` harness runs v2.19 (2026-12-10: launch, state, eval, saves, snapshots; [How to Run the Harness](../../pkmn/games/z/how-to/run-the-harness.md)).
- [ ] With the harness, settle the points formula's open game facts ([Points Simulation → What the Owner Should Confirm](points-simulation.md#what-the-owner-should-confirm)): whether the Lv 95 fights before the finale are story, the finale's combats, which mini-bosses are optional, and whether Ferrofaz and Pinot are fought with the prison's lent Pokémon.
- [ ] With the harness, check in game what [Pokémon Z Findings](pokemon-z-findings.md) read from its files, and what it left unsettled: its Pokédex (Gen 1–7?), regional forms, Mega Evolution and when the Mega Ring comes, Z-Moves, mints and where they are sold, a Shiny Potion or other shiny item, Mini Setas, how it rolls shinies, any Challenge Modes or randomizer, and its save format.
- [ ] Write the facts, each with its evidence, in a Pokémon Z reference doc under `docs/pkmn/games/`, and add it to `docs/pkmn/index.md`.
- [ ] Scope the package's build (`/scope`) as its own idea from the rulebook and these facts: one `/next-task` pass cannot build it. It covers every rule the game holds ([Discovery → The Package](discovery.md#the-package), [Configuration](discovery.md#configuration)): the randomizer and its base-stat-total limits, the death counter, the shiny odds, the shops, gym rewards and eggs granted as earned, live reporting of deaths and captures to the site, the configuration pulled from the site, and local autosaves sent to the site as snapshots and backups. Two edges to settle there: Z's windows rise to 800 but nothing above 600 is allowed, so a late gym may unlock no new slice at or below 600 for an Egg+; and the group's Showdown needs a series 2 format (Gen 7 doubles, no Z-Crystals) beside series 1's presets, which stay. The site's share (the series' rules as a settings structure that admins edit, the game pulls and the series page shows visually, each setting as a check, number or list rather than a sentence; the item map with uncaught routes; the calc limits; reading Z saves) is scoped with it or beside it.

**Acceptance:**
- Claude-run: the reference doc lists each fact with how it was seen; the package idea dir exists with its tasks.
- Human-run: the owner confirms the build that was checked is the one the group will play.
- Reuse: series 1's Randomlocke mod as the model ([Randomlocke Design](../../pkmn/games/anil/explanation/randomlocke-design.md)).
- Neighbors: `docs/pkmn/games/anil/reference/`.
- Forbidden: a fact written from memory, not seen in game.

**Touches:** `docs/pkmn/games/`, `docs/pkmn/index.md`, `docs/work-in-progress/`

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
**After:** Check Pokémon Z and scope series 2's package
