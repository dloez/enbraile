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
- Z already ships Zen Darmanitan's battle strips as its form 2 (`Graphics/Battlers/555_2.png`, `555b_2`, `555s_2`, `555sb_2`), and `555_2.png` is byte-identical to Añil's `DARMANITAN_1.png`; the owner's choice of 2026-12-13 to draw it from Añil's files was made before this was known. Keep Añil's copies as a new form 4, as built on branch `wq/zen-mode`, or play Zen Mode on Z's own form 2 and drop the exception for Añil's files?
- Z's `ABILITYBLACKLIST` (`247_RandomMain.rb:22`), which the package's random abilities keep (Package Design → The Random Pools, item 1; Decision of 2026-12-12), holds Zen Mode, so no Pokémon in a package game ever holds it and the form change never happens in play. Take Zen Mode off the blacklist for the package, or keep it blacklisted and say so in item 49?

**Attempted once:** 2026-12-13, built and checked in game (gate, `z check abilities`, `z check sprites`, `z check official` pass); the validator failed round 2 only on a line reference (`:21` for `:22`), fixed after the verdict but unvalidated. The work is kept on branch `wq/zen-mode`.

## Compare the damage step of the ability multipliers with Gen 7

Found by the mid-run gardener of 2026-12-13. [Changes to Official Data → Ability Effects](../../pkmn/games/z/reference/official-data.md#ability-effects) compared each ability test in `082_PokeBattle_Move.rb` for its multiplier, condition, the Pokémon it reads and Mold Breaker, but "Not compared: the step of the formula a multiplier applies at (base power, the stat or the final damage) and the rounding that follows from it"; [Not Checked](../../pkmn/games/z/reference/official-data.md#not-checked) repeats it, now with the final multiplier's own rounding taken out. A multiplier Z applies at another step than Showdown's (Technician's at base power, Huge Power's at the stat, Tinted Lens's at the final damage, and the rest) deals a different damage after rounding even where the factor matches.

**Do:**
- [ ] For every ability test compared there, compare the step it applies at and its rounding with the Showdown server commit `pkmn/showdown/Dockerfile` pins (`onBasePower`, `onModifyAtk` and the other stat events, `onModifyDamage` and `onSourceModifyDamage`), and record each that differs under Ability Effects, with Z's line.
- [ ] Take the item out of Not Checked and the paragraph's "Not compared", or narrow it to what is left.
- [ ] For each difference found, queue an entry playing it as official Gen 7 at Showdown's step.

**Acceptance:**
- Claude-run: every claim read from the extracted scripts and the pinned server's code; the change is docs only.
- Human-run: none.
- Reuse: [Package Design → Z's Own Effects](../../pkmn/games/z/explanation/package-design.md#zs-own-effects), items 3, 7 and 8, which already play some of these at Showdown's step.
- Neighbors: "Compare the abilities Z's move code tests with Gen 7" (`d1f4d32`).
- Forbidden: playing a difference in this entry; a value written by hand.

**Touches:** `docs/pkmn/games/z/reference/official-data.md`

## Settle Spit Up, Foul Play, Rapid Spin, Pursuit, Rage and Bide against Gen 7

Found by the mid-run gardener of 2026-12-13. [Changes to Official Data → Effect Classes](../../pkmn/games/z/reference/official-data.md#effect-classes) leaves these out: Spit Up against a substitute and Foul Play under Unaware, "which the pass could not settle from the code"; Rapid Spin's clearing on a substitute, "which turns on whether Z counts damage to one"; Pursuit's hit on a Pokémon switching out, "played in the battle's own code"; and Rage's and Bide's counting of the damage taken. Sucker Punch, the third case the pass could not settle, has its own entry ("Make Sucker Punch fail against a recharging target as official Gen 7").

**Do:**
- [ ] Settle each on the Showdown server commit `pkmn/showdown/Dockerfile` pins and in Z's code, with an in-memory battle through `z eval` where the code alone does not settle it, and record each under Effect Classes in place of its "Not compared" mention.
- [ ] For each difference found, queue an entry playing it as official Gen 7.

**Acceptance:**
- Claude-run: every claim read from the extracted scripts and the pinned server's code, or from the battle read in game; the change is docs only.
- Human-run: none.
- Reuse: the `abilities` check's in-memory battle, as the shape of a battle read through `z eval`.
- Neighbors: "Compare Z's move effects from 100 up with Gen 7" (`3e9beda`).
- Forbidden: playing a difference in this entry; a value written by hand.

**Touches:** `docs/pkmn/games/z/reference/official-data.md`

## Compare which moves go past a substitute and which Gravity and Heal Block stop with Gen 7

Found by the mid-run gardener of 2026-12-13. [Changes to Official Data → Not Checked](../../pkmn/games/z/reference/official-data.md#not-checked) lists "the `@pkmn/dex` flags Z has no flag for (such as `bypasssub`, `charge`, `gravity`, `heal`, `nonsky`)". The package reads some of them already, each for its own moves: `bypasssub` for Heal Block, Embargo and Bestow ([Package Design → Z's Own Effects](../../pkmn/games/z/explanation/package-design.md#zs-own-effects), item 31), `charge` for Sleep Talk (item 30), `gravity` for Flying Press (item 39) and `heal` for Triage (Ability Effects). Z decides the rest in code (`ignoresSubstitute?`, each class's `unusableInGravity?`, Heal Block's test in `pbTryUseMove`), and nobody has compared those against the flags for every official move. `nonsky` matters only in Sky Battles, which Showdown's Gen 7 formats do not play.

**Do:**
- [ ] For every official move the package plays, compare whether it goes past a substitute, is unusable under Gravity and is stopped by Heal Block in Z against `@pkmn/dex`'s Gen 7 `bypasssub`, `gravity` and `heal`, and record each that differs, under Flags, Targets and Critical-Hit Ratios.
- [ ] Narrow the Not Checked item to what is left.
- [ ] For each difference found, queue an entry playing it from the flag, read by the build into `official.json` as the other flags are.

**Acceptance:**
- Claude-run: every figure read from `src/z/package/data/official.json`, `@pkmn/dex` and the extracted scripts; the change is docs only.
- Human-run: none.
- Reuse: `official.py`'s reading of `@pkmn/dex` flags.
- Neighbors: "Compare Z's move flags, targets and critical-hit ratios with Gen 7" (`2f7acf2`).
- Forbidden: playing a difference in this entry; a value written by hand.

**Touches:** `docs/pkmn/games/z/reference/official-data.md`

## Play Gust's and Twister's doubling at Showdown's step

From "Compare the damage step of Gust, Twister, Whirlpool, Mud Sport, Water Sport and the terrains with Gen 7" (2026-12-13). Z's 077 and 078 double the base power against a target in Fly or Bounce before every base power multiplier (`083:3291`, `083:3311`), so Technician reads 80 and never boosts them. Showdown's Gen 7 doubles the damage against Fly (`fly`'s `onSourceModifyDamage`) and the base power chain against Bounce (`bounce`'s `onSourceBasePower`), and its Technician, at priority 19, reads 40 ([Changes to Official Data → Effect Classes](../../pkmn/games/z/reference/official-data.md#effect-classes), row "Gust, Twister").

**Do:**
- [ ] Make 077's and 078's `pbBaseDamage` answer the power undoubled; double the final damage multiplier against a target in Fly (`pbModifyDamage`) and the base power chain against one in Bounce (`pbBaseDamageMultiplier`), so the package's Technician reads the undoubled power.
- [ ] Add `z check abilities` cases (37 against 38 at level 50, equal stats, top roll, against Fly; Technician against Bounce), and list it under [Package Design → Z's Own Effects](../../pkmn/games/z/explanation/package-design.md#zs-own-effects).

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; `z check abilities`.
- Human-run: none.
- Reuse: Magnitude's and Earthquake's overrides in `z_official.rb` (`PokeBattle_Move_076`, `PokeBattle_Move_095`).
- Neighbors: "Compare the damage step of the ability multipliers with Gen 7".
- Forbidden: a value written by hand.

**Touches:** `pkmn/games/z/src/z/package/ruby/z_official.rb`, `pkmn/games/z/src/z/harness/check.py`, `docs/pkmn/games/z/explanation/package-design.md`, `docs/pkmn/games/z/reference/official-data.md`

## Round the base power multiplier and chain Mud Sport and Water Sport as official Gen 7

From "Compare the damage step of Gust, Twister, Whirlpool, Mud Sport, Water Sport and the terrains with Gen 7" (2026-12-13). Z applies the chained base power multiplier rounded half up (`082:1116`); Showdown's `runEvent` applies it through `modify`, rounded half down, and deals no damage at power 0 ([Changes to Official Data → The Base Power Multiplier](../../pkmn/games/z/reference/official-data.md#the-base-power-multiplier); Spark under Electric Terrain 98 against 97). Mud Sport and Water Sport chain ×0.33 as a decimal, before the terrains (`082:1078`–`082:1094`); Showdown chains ×1352/4096 at priority 1, after the terrains (row "Mud Sport, Water Sport").

**Do:**
- [ ] Apply the base power chain to the power rounded half down, as Showdown's `modify`, with no damage at power 0, as item 48 does for the final multiplier.
- [ ] Chain Mud Sport's and Water Sport's 1352/4096 after the terrains, as `chainModify` does.
- [ ] Add `z check abilities` cases (Spark under Electric Terrain; Thunder Punch under Mud Sport after Charge, 50), and list it under [Package Design → Z's Own Effects](../../pkmn/games/z/explanation/package-design.md#zs-own-effects).

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; `z check abilities`.
- Human-run: none.
- Reuse: item 48's final-multiplier hook (`ZAbilities.final_damage`).
- Neighbors: "Compare the damage step of the ability multipliers with Gen 7", whose multipliers all go through this rounding.
- Forbidden: a value written by hand.

**Touches:** `pkmn/games/z/src/z/package/ruby/z_abilities.rb`, `pkmn/games/z/src/z/package/ruby/z_official.rb`, `pkmn/games/z/src/z/harness/check.py`, `docs/pkmn/games/z/explanation/package-design.md`, `docs/pkmn/games/z/reference/official-data.md`
**After:** Play Gust's and Twister's doubling at Showdown's step

## Play Bulldoze's, Misty Terrain's and Minimize's multipliers at Showdown's step

From "Compare the damage step of Gust, Twister, Whirlpool, Mud Sport, Water Sport and the terrains with Gen 7" (2026-12-13). Z's 044 halves Bulldoze's final damage multiplier under Grassy Terrain against any target (`083:1839`); Showdown's Gen 7 `grassyterrain` halves its base power only against a grounded target that is not semi-invulnerable. Z's Misty Terrain halves a Dragon move against a semi-invulnerable target that is not airborne (`082:1106`); Showdown's does not. Z doubles the Minimize trampling moves' base power chain (`082:1114`); Showdown's `minimize` doubles the damage (`onSourceModifyDamage`) ([Changes to Official Data → Effect Classes](../../pkmn/games/z/reference/official-data.md#effect-classes), rows "Bulldoze", "Misty Terrain", "Minimize").

**Do:**
- [ ] Move Bulldoze's halving to its `pbBaseDamageMultiplier` under `ZOfficial.terrain_weakened?`, as Earthquake's is.
- [ ] Leave Misty Terrain's halving out against a semi-invulnerable target.
- [ ] Move Minimize's ×2 from the base power chain to the final damage multiplier.
- [ ] Add `z check abilities` cases, and list them under [Package Design → Z's Own Effects](../../pkmn/games/z/explanation/package-design.md#zs-own-effects).

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; `z check abilities`.
- Human-run: none.
- Reuse: `ZOfficial.terrain_weakened?`, `ZOfficial.semi_invulnerable?`, the 076 and 095 overrides.
- Neighbors: none.
- Forbidden: a value written by hand.

**Touches:** `pkmn/games/z/src/z/package/ruby/z_official.rb`, `pkmn/games/z/src/z/harness/check.py`, `docs/pkmn/games/z/explanation/package-design.md`, `docs/pkmn/games/z/reference/official-data.md`
**After:** Round the base power multiplier and chain Mud Sport and Water Sport as official Gen 7

## Chain the semi-invulnerable doublings in Showdown's order

From "Compare the damage step of Gust, Twister, Whirlpool, Mud Sport, Water Sport and the terrains with Gen 7" (2026-12-13). Whirlpool's and Surf's ×2 against Dive, and the package's Earthquake's and Magnitude's against Dig, double the final damage multiplier after all of Z's own (`082:1540`); Showdown's `dive` and `dig` handlers have no priority and are sorted among the other final multipliers by the holder's speed (`comparePriority`, `sim/battle.ts:409`), so with Expert Belt and Life Orb the chain is 12778 or 12777 ([Changes to Official Data → Effect Classes](../../pkmn/games/z/reference/official-data.md#effect-classes), the paragraph "Compared on 2026-12-13").

**Do:**
- [ ] Place the doubling in the final multiplier chain where Showdown's sort puts it against the attacker's item and the target's ability handlers, as item 48's chain is built.
- [ ] Add `z check abilities` cases with Expert Belt and Life Orb, a faster and a slower target, and list it under [Package Design → Z's Own Effects](../../pkmn/games/z/explanation/package-design.md#zs-own-effects).

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; `z check abilities`.
- Human-run: none.
- Reuse: item 48's final-multiplier hook.
- Neighbors: none.
- Forbidden: a value written by hand.

**Touches:** `pkmn/games/z/src/z/package/ruby/z_abilities.rb`, `pkmn/games/z/src/z/package/ruby/z_official.rb`, `pkmn/games/z/src/z/harness/check.py`, `docs/pkmn/games/z/explanation/package-design.md`, `docs/pkmn/games/z/reference/official-data.md`
**After:** Play Bulldoze's, Misty Terrain's and Minimize's multipliers at Showdown's step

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

## Show a general feed with reactions

The pkmn site's home page shows one live feed across series, not a series' own: catches, deaths, shinies, gyms, Mega Stones obtained and blackouts from the events, each naming its series, filterable by player and series, with emoji reactions (owner, 2026-12-12: comments dropped). It shows on the home page only once a series that reports events has started, so it first appears when an admin starts series 2 (owner, 2026-12-12). Series 2 is its first source ([Discovery → The Package's Build](discovery.md#the-packages-build)).

**Do:**
- [ ] Build the feed from every series' events; emoji reactions per entry; player and series filters.
- [ ] Show the feed on the home page only while a series that reports events is `running` or `finished`; before series 2 starts, the home page shows no feed.
- [ ] Group captures when the feed is built, never by upload batch (online play uploads after each autosave, offline play sends several events at once): a group is a run of captures by one player in one series, each within 45 minutes of the one before, with no other event of that player's (death, shiny, gym, Mega Stone, blackout) between them; other players' events do not break it. A group sits at its newest capture's time and moves up as it grows; its reactions belong to the group, keyed to its first capture. A lone capture stays a single post. The newest catch is drawn as a full capture post with an "Also caught" list under it (small sprite, nickname, species · route, level), showing the first three and a "+N more" toggle from four extra catches on (owner, 2026-12-12; the 45 minutes may be tuned later).

**Acceptance:**
- Claude-run: `npm run gate` from `pkmn/site/`; driven through `verify-site`.
- Human-run: two players react to a capture; a player's captures made close together, online and offline alike, show as one group that keeps its reactions as it grows; the home page shows no feed while series 2 is a draft, and shows it once series 2 is started.
- Reuse: the stored events; `PlayerBadge` for each player, their generated avatar and never their initial ([The pkmn Site → Decisions](../../pkmn/site/explanation/site.md#decisions)).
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
**After:** Enforce the Mega Evolution switch and one of each competitive item; Build each player's game on the site; Sync the game with the site; Apply the site's settings in a running game; Update the game by itself; Report El Arma Definitiva, the Pokémon League and the credits; Keep milestone saves and snapshots for series 2; Score series 2's battles and run its cup on the site; Keep the calc and matchups away from rivals in series 2; Play Zen Mode as official Gen 7; Compare the damage step of the ability multipliers with Gen 7; Settle Spit Up, Foul Play, Rapid Spin, Pursuit, Rage and Bide against Gen 7; Compare which moves go past a substitute and which Gravity and Heal Block stop with Gen 7
