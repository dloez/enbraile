# Series 2 — Tasks

Series 2's work after its questions were settled and the group accepted them on 2026-12-10, updated as it is worked on: the rulebook is written ([Series 2 Rules](../../pkmn/series/2/reference/rules.md)); the points formula is set ([Series 2 Rules → Points](../../pkmn/series/2/reference/rules.md#points)); the points formula's game facts are checked in game ([Story and Fights](../../pkmn/games/z/reference/story.md)); the Élite Azoth grunts are settled as story trainers ([Story and Fights → El Arma Definitiva's Dungeon](../../pkmn/games/z/reference/story.md#el-arma-definitivas-dungeon)); Pokémon Z's shinies are checked in game ([Shinies](../../pkmn/games/z/reference/shinies.md)); its species, forms and Megas are checked in game ([Species and Forms](../../pkmn/games/z/reference/species.md), [Mega Evolution](../../pkmn/games/z/reference/mega-evolution.md)); its items, modes, randomizer and saves are checked in game ([Items and Shops](../../pkmn/games/z/reference/items.md), [Challenge Modes](../../pkmn/games/z/reference/modes.md), [Randomizer](../../pkmn/games/z/reference/randomizer.md), [Saves](../../pkmn/games/z/reference/saves.md)); the shiny rate is set ([Series 2 Rules → Shinies](../../pkmn/series/2/reference/rules.md#shinies)); how Z changes official species, moves and learnsets is checked in game ([Changes to Official Data](../../pkmn/games/z/reference/official-data.md), [Changes to Official Learnsets](../../pkmn/games/z/reference/official-learnsets.md)); the package is scoped ([Discovery → The Package's Build](discovery.md#the-packages-build)); the rules are held as settings on the site, which the package ships as its default settings file ([The pkmn Site → Series](../../pkmn/site/explanation/site.md#series), "Settings"); the package's new game starts set up for series 2 with no mode menu, and plays on official Gen 7 species and move data ([Package Design](../../pkmn/games/z/explanation/package-design.md)); left is building the rest, below. What is settled and the evidence behind it are in [Discovery](discovery.md); the meeting's own words are in [Discovery → The Meeting of 2026-12-10](discovery.md#the-meeting-of-2026-12-10).

## Compare the abilities Z's battler code tests with Gen 7

Split from "Find where Z's own effects of official abilities and moves differ from Gen 7" (2026-12-12). As "Compare the abilities Z's move code tests with Gen 7" is, for every test of an official Gen 1–7 ability in `080_PokeBattle_Battler.rb`: switch-in, using a move, being hit, contact and fainting (about 164 `hasWorkingAbility` calls).

**Do:**
- [ ] Compare each such test with Showdown's Gen 7 rule (the fractions, chances, stages, multipliers and conditions): `@pkmn/dex`'s Gen 7 texts as the build reads them (`src/z/package/official.py`), and the code of the Showdown server `pkmn/showdown/` pins where a text leaves a value out.
- [ ] Record every difference in [Changes to Official Data → Ability Effects](../../pkmn/games/z/reference/official-data.md#ability-effects), with Z's line and Showdown's rule, and update what "How the Two Are Compared" and "Not Checked" say was covered.
- [ ] Queue what differs as entries of one pass each, grouped by where Z's code deals with them; fix nothing here.

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; the differences listed with Z's line and Showdown's rule for each.
- Human-run: none.
- Reuse: `@pkmn/dex` and Showdown's Gen 7 data as the build reads them (`src/z/package/official.py`).
- Neighbors: none.
- Forbidden: a value written by hand; a difference fixed here.

**Touches:** `docs/pkmn/games/z/reference/official-data.md`

## Compare the abilities Z's status, stat and round code tests with Gen 7

Split from "Find where Z's own effects of official abilities and moves differ from Gen 7" (2026-12-12). As "Compare the abilities Z's move code tests with Gen 7" is, for every test of an official Gen 1–7 ability in `081_PokeBattle_BattlerEffects.rb` (statuses, confusion, stat stages; about 114 `hasWorkingAbility` calls) and `084_PokeBattle_Battle.rb` (the end of the round, weather, switching and escape; about 68), Bad Dreams' already fixed.

**Do:**
- [ ] Compare each such test with Showdown's Gen 7 rule (the fractions, chances, stages, multipliers and conditions): `@pkmn/dex`'s Gen 7 texts as the build reads them (`src/z/package/official.py`), and the code of the Showdown server `pkmn/showdown/` pins where a text leaves a value out.
- [ ] Record every difference in [Changes to Official Data → Ability Effects](../../pkmn/games/z/reference/official-data.md#ability-effects), with Z's line and Showdown's rule, and update what "How the Two Are Compared" and "Not Checked" say was covered.
- [ ] Queue what differs as entries of one pass each, grouped by where Z's code deals with them; fix nothing here.

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; the differences listed with Z's line and Showdown's rule for each.
- Human-run: none.
- Reuse: `@pkmn/dex` and Showdown's Gen 7 data as the build reads them (`src/z/package/official.py`).
- Neighbors: none.
- Forbidden: a value written by hand; a difference fixed here.

**Touches:** `docs/pkmn/games/z/reference/official-data.md`
**After:** Compare the abilities Z's battler code tests with Gen 7

## Compare Z's move effects 000 to 07F with Gen 7

Split from "Find where Z's own effects of official abilities and moves differ from Gen 7" (2026-12-12). [Changes to Official Data → Effects](../../pkmn/games/z/reference/official-data.md#effects) checks only which function code each move has, not what each code's class does. This part takes the classes `PokeBattle_Move_000` to `PokeBattle_Move_07F` in `083_PokeBattle_MoveEffects.rb` that official Gen 1–7 moves play in the package (each move's `function` in `src/z/package/data/official.json`), with the abilities those classes test.

**Do:**
- [ ] Compare each such class, for each official move on it, with Showdown's Gen 7 move (the fractions, chances, stages, durations and conditions): `@pkmn/dex`'s Gen 7 texts as the build reads them, and the code of the Showdown server `pkmn/showdown/` pins where a text leaves a value out.
- [ ] Record every difference in [Changes to Official Data → Effects](../../pkmn/games/z/reference/official-data.md#effects), with Z's line and Showdown's rule, and update what "How the Two Are Compared" and "Not Checked" say was covered.
- [ ] Queue what differs as entries of one pass each, grouped by where Z's code deals with them; fix nothing here.

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; the differences listed with Z's line and Showdown's rule for each.
- Human-run: none.
- Reuse: `@pkmn/dex` and Showdown's Gen 7 data as the build reads them (`src/z/package/official.py`).
- Neighbors: none.
- Forbidden: a value written by hand; a difference fixed here.

**Touches:** `docs/pkmn/games/z/reference/official-data.md`
**After:** Compare the abilities Z's status, stat and round code tests with Gen 7

## Compare Z's move effects 080 to 0FF with Gen 7

Split from "Find where Z's own effects of official abilities and moves differ from Gen 7" (2026-12-12). As "Compare Z's move effects 000 to 07F with Gen 7" is, for the classes `PokeBattle_Move_080` to `PokeBattle_Move_0FF` that official Gen 1–7 moves play in the package.

**Do:**
- [ ] Compare each such class, for each official move on it, with Showdown's Gen 7 move (the fractions, chances, stages, durations and conditions): `@pkmn/dex`'s Gen 7 texts as the build reads them, and the code of the Showdown server `pkmn/showdown/` pins where a text leaves a value out.
- [ ] Record every difference in [Changes to Official Data → Effects](../../pkmn/games/z/reference/official-data.md#effects), with Z's line and Showdown's rule, and update what "How the Two Are Compared" and "Not Checked" say was covered.
- [ ] Queue what differs as entries of one pass each, grouped by where Z's code deals with them; fix nothing here.

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; the differences listed with Z's line and Showdown's rule for each.
- Human-run: none.
- Reuse: `@pkmn/dex` and Showdown's Gen 7 data as the build reads them (`src/z/package/official.py`).
- Neighbors: none.
- Forbidden: a value written by hand; a difference fixed here.

**Touches:** `docs/pkmn/games/z/reference/official-data.md`
**After:** Compare Z's move effects 000 to 07F with Gen 7

## Compare Z's move effects from 100 up with Gen 7

Split from "Find where Z's own effects of official abilities and moves differ from Gen 7" (2026-12-12). As "Compare Z's move effects 000 to 07F with Gen 7" is, for the classes from `PokeBattle_Move_100` up that official Gen 1–7 moves play in the package: Essentials' 100 to 158, the codes past Essentials v16's (Z's own, such as 902, 903, 905 and 927) and the package's own (E00, Double Iron Bash's, already checked by `z check abilities`).

**Do:**
- [ ] Compare each such class, for each official move on it, with Showdown's Gen 7 move (the fractions, chances, stages, durations and conditions): `@pkmn/dex`'s Gen 7 texts as the build reads them, and the code of the Showdown server `pkmn/showdown/` pins where a text leaves a value out.
- [ ] Record every difference in [Changes to Official Data → Effects](../../pkmn/games/z/reference/official-data.md#effects), with Z's line and Showdown's rule, and update what "How the Two Are Compared" and "Not Checked" say was covered.
- [ ] Queue what differs as entries of one pass each, grouped by where Z's code deals with them; fix nothing here.

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; the differences listed with Z's line and Showdown's rule for each.
- Human-run: none.
- Reuse: `@pkmn/dex` and Showdown's Gen 7 data as the build reads them (`src/z/package/official.py`).
- Neighbors: none.
- Forbidden: a value written by hand; a difference fixed here.

**Touches:** `docs/pkmn/games/z/reference/official-data.md`
**After:** Compare Z's move effects 080 to 0FF with Gen 7

## Stop moves with the absorbing abilities as official Gen 7

From "Compare the abilities Z's move code tests with Gen 7" (2026-12-12). Z stops a move with Dry Skin, Flash Fire, Lightning Rod, Motor Drive, Sap Sipper, Storm Drain, Volt Absorb or Water Absorb only in the damage calculation (`082_PokeBattle_Move.rb:372`, from `:1405`), after the type test and the accuracy roll (`080_PokeBattle_Battler.rb:2904`, `:2959`). So a holder its type makes immune gets no boost or healing, the move can miss, and Storm Drain's and Lightning Rod's sure hit (`082:609`, `:611`) also holds against a Mold Breaker user. Under Heal Block, Dry Skin, Volt Absorb and Water Absorb let the move hit (`082:423`). Gen 7 runs them before the type test and the accuracy check, and stops the move whether or not the holder heals ([Changes to Official Data → Ability Effects](../../pkmn/games/z/reference/official-data.md#ability-effects)).

**Do:**
- [ ] Have damaging moves meet these abilities as Showdown plays them in Gen 7: before the type test and the accuracy roll, stopped under Heal Block, and none of it against a Mold Breaker user. Leave the status moves' own calls in `083_PokeBattle_MoveEffects.rb` to the move-effect entries.
- [ ] Add `z check abilities` cases for a Ground-type Lightning Rod holder hit by an Electric move, a Water move against a Water Absorb holder under Heal Block, and a Water move against Storm Drain from a Mold Breaker user. List the abilities under [Package Design → Z's Own Effects](../../pkmn/games/z/explanation/package-design.md#zs-own-effects).

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; `z check abilities`.
- Human-run: none.
- Reuse: `ZAbilities`' hooks on `PokeBattle_Battler#pbSuccessCheck`; the `abilities` check's in-memory battle.
- Neighbors: none.
- Forbidden: a value written by hand.

**Touches:** `pkmn/games/z/src/z/package/ruby/z_abilities.rb`, `pkmn/games/z/src/z/harness/check.py`, `docs/pkmn/games/z/explanation/package-design.md`

## Change move types with Normalize and Liquid Voice as official Gen 7

From "Compare the abilities Z's move code tests with Gen 7" (2026-12-12). Z's Normalize multiplies power by 1.5 (`082_PokeBattle_Move.rb:905`), where Gen 7's multiplies by 1.2 (4915/4096). Z's Liquid Voice turns every Normal-type move into a Water-type move with ×1.2 power (`:111`, `:897`), where Gen 7's turns sound-based moves of any type into Water-type moves with no power change ([Changes to Official Data → Ability Effects](../../pkmn/games/z/reference/official-data.md#ability-effects)).

**Do:**
- [ ] Play Normalize's boost and Liquid Voice's type change as Showdown does in Gen 7, reading Liquid Voice's sound-based moves from Showdown's Gen 7 `sound` flag as the build reads its data (`src/z/package/official.py`).
- [ ] Add `z check abilities` cases for both, and list them under [Package Design → Z's Own Effects](../../pkmn/games/z/explanation/package-design.md#zs-own-effects).

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; `z check abilities`.
- Human-run: none.
- Reuse: `@pkmn/dex` as the build reads it; `ZAbilities::MoveDamage`.
- Neighbors: none.
- Forbidden: a value written by hand.

**Touches:** `pkmn/games/z/src/z/package/ruby/z_abilities.rb`, `pkmn/games/z/src/z/package/official.py`, `pkmn/games/z/src/z/package/data/official.json`, `pkmn/games/z/src/z/harness/check.py`, `docs/pkmn/games/z/explanation/package-design.md`
**After:** Stop moves with the absorbing abilities as official Gen 7

## Roll accuracy with Keen Eye, Tangled Feet and Wonder Skin as official Gen 7

From "Compare the abilities Z's move code tests with Gen 7" (2026-12-12). In `pbAccuracyCheck`, Z's Keen Eye ignores only raised evasion (`082_PokeBattle_Move.rb:622`). Tangled Feet multiplies evasion by 1.2 while confused (`:659`). Wonder Skin caps the accuracy factor of a foe's status move at 50% after the other modifiers, so the move hits at half its accuracy or less (`:655`). Gen 7 ignores lowered evasion too, doubles evasion while confused, and sets a status move's accuracy to 50% before the other modifiers, whoever uses it ([Changes to Official Data → Ability Effects](../../pkmn/games/z/reference/official-data.md#ability-effects)).

**Do:**
- [ ] Play the three as Showdown does in Gen 7.
- [ ] Add `z check abilities` cases for each, and list them under [Package Design → Z's Own Effects](../../pkmn/games/z/explanation/package-design.md#zs-own-effects).

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; `z check abilities`.
- Human-run: none.
- Reuse: the `abilities` check's in-memory battle.
- Neighbors: none.
- Forbidden: a value written by hand.

**Touches:** `pkmn/games/z/src/z/package/ruby/z_abilities.rb`, `pkmn/games/z/src/z/harness/check.py`, `docs/pkmn/games/z/explanation/package-design.md`
**After:** Change move types with Normalize and Liquid Voice as official Gen 7

## Roll critical hits as official Gen 7

From "Compare the abilities Z's move code tests with Gen 7" (2026-12-12). In `pbIsCritical?`, Z's Merciless makes a critical hit against a poisoned target before Lucky Chant is tested (`082_PokeBattle_Move.rb:699`, `:701`), where Gen 7's Lucky Chant still prevents it. Found in passing, and not an ability: Z's critical-hit chances by stage are 1/16, 1/8, 1/2 and 1 (`:704`), where Gen 7's are 1/24, 1/8, 1/2 and 1 (Showdown's `critMult`) ([Changes to Official Data → Ability Effects](../../pkmn/games/z/reference/official-data.md#ability-effects)).

**Do:**
- [ ] Have Lucky Chant prevent Merciless's critical hits, and make the stage-0 chance 1/24, as Showdown does in Gen 7.
- [ ] Add `z check abilities` cases for both, and record them under [Package Design → Z's Own Effects](../../pkmn/games/z/explanation/package-design.md#zs-own-effects) and in Changes to Official Data.

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; `z check abilities`.
- Human-run: none.
- Reuse: the `abilities` check's in-memory battle.
- Neighbors: none.
- Forbidden: a value written by hand.

**Touches:** `pkmn/games/z/src/z/package/ruby/z_abilities.rb`, `pkmn/games/z/src/z/harness/check.py`, `docs/pkmn/games/z/explanation/package-design.md`, `docs/pkmn/games/z/reference/official-data.md`
**After:** Roll accuracy with Keen Eye, Tangled Feet and Wonder Skin as official Gen 7

## Boost power with Analytic, the auras, Rivalry, Sheer Force, Technician and Tough Claws as official Gen 7

From "Compare the abilities Z's move code tests with Gen 7" (2026-12-12). Z's base-power multipliers differ from Gen 7's ([Changes to Official Data → Ability Effects](../../pkmn/games/z/reference/official-data.md#ability-effects)):
- **Analytic** checks only the target (`082_PokeBattle_Move.rb:863`); Gen 7 checks every active Pokémon.
- **Dark Aura, Fairy Aura and Aura Break** give 5461/4096, or 2730/4096 with Aura Break, and ignore Mold Breaker (`:910`, `:913`); Gen 7 gives 5448 or 3072, and they are `breakable` in Gen 7.
- **Rivalry** has no ×0.75 against the other gender (`:868`).
- **Sheer Force** boosts any move whose effect chance is above 0 (`:886`); Gen 7 boosts moves with `secondaries`. In the package's data this boosts Draco Meteor, Overheat, Leaf Storm, Psycho Boost, Fleur Cannon, Skull Bash, Smack Down, Thousand Arrows, Fell Stinger, Smart Strike, Psychic Fangs, Darkest Lariat and Accelerock, which Gen 7 does not, and misses Chatter and Spirit Shackle, which Gen 7 boosts. Re-read the list against the data before fixing it; `ZAbilities.wimp_out` uses the same test (`z_abilities.rb:429`).
- **Technician** never boosts Struggle and reads the power before the auras' boost (`:802`).
- **Tough Claws** gives 5461/4096 (`:889`); Gen 7 gives 5325.

**Do:**
- [ ] Play each as Showdown does in Gen 7, Sheer Force's moves read from Showdown's Gen 7 `secondaries` as the build reads its data.
- [ ] Add `z check abilities` cases for each, and list them under [Package Design → Z's Own Effects](../../pkmn/games/z/explanation/package-design.md#zs-own-effects).

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; `z check abilities`.
- Human-run: none.
- Reuse: `ZAbilities::MoveDamage`; `@pkmn/dex` as the build reads it.
- Neighbors: none.
- Forbidden: a value written by hand.

**Touches:** `pkmn/games/z/src/z/package/ruby/z_abilities.rb`, `pkmn/games/z/src/z/package/official.py`, `pkmn/games/z/src/z/package/data/official.json`, `pkmn/games/z/src/z/harness/check.py`, `docs/pkmn/games/z/explanation/package-design.md`
**After:** Roll critical hits as official Gen 7

## Weigh damage with Parental Bond, Fluffy, Marvel Scale, Flower Gift and Water Bubble as official Gen 7

From "Compare the abilities Z's move code tests with Gen 7" (2026-12-12). Z's stat and final-damage tests differ from Gen 7's ([Changes to Official Data → Ability Effects](../../pkmn/games/z/reference/official-data.md#ability-effects)):
- **Parental Bond's** second hit deals ×0.5 (`082_PokeBattle_Move.rb:1454`); Gen 7 deals ×0.25. Its exclusions (`:190`) leave in Rollout, Ice Ball, Future Sight, Doom Desire and a two-turn move's hitting turn.
- **Fluffy** gives a Fire contact move ×2 (`:1473`, `elsif`); Gen 7 gives ×1.
- **Marvel Scale** tests a physical move (`:1299`), so Psyshock, Psystrike and Secret Sword miss it.
- **Flower Gift** works for any holder (`:1209`, `:1308`), gives its defence boost against Psyshock, and ignores a Mold Breaker ally; Gen 7 works for Cherrim only.
- **Water Bubble** halves Fire against a Mold Breaker user (`:762`).

**Do:**
- [ ] Play each as Showdown does in Gen 7.
- [ ] Add `z check abilities` cases for each, and list them under [Package Design → Z's Own Effects](../../pkmn/games/z/explanation/package-design.md#zs-own-effects).

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; `z check abilities`.
- Human-run: none.
- Reuse: `ZAbilities::MoveDamage`; the `abilities` check's in-memory battle.
- Neighbors: none.
- Forbidden: a value written by hand.

**Touches:** `pkmn/games/z/src/z/package/ruby/z_abilities.rb`, `pkmn/games/z/src/z/harness/check.py`, `docs/pkmn/games/z/explanation/package-design.md`
**After:** Boost power with Analytic, the auras, Rivalry, Sheer Force, Technician and Tough Claws as official Gen 7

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
**After:** Build each player's game on the site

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
**After:** Build each player's game on the site; Sync the game with the site; Apply the site's settings in a running game; Update the game by itself; Report El Arma Definitiva, the Pokémon League and the credits; Keep milestone saves and snapshots for series 2; Enforce the Mega Evolution switch and one of each competitive item; Compare Z's move effects from 100 up with Gen 7; Weigh damage with Parental Bond, Fluffy, Marvel Scale, Flower Gift and Water Bubble as official Gen 7
