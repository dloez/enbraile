# Series 2 — Tasks

Series 2's work after its questions were settled and the group accepted them on 2026-12-10, updated as it is worked on. **Done:** the rulebook, its points and its settings ([Series 2 Rules](../../pkmn/series/2/reference/rules.md)); the game facts behind them checked in game ([Story and Fights](../../pkmn/games/z/reference/story.md), [Shinies](../../pkmn/games/z/reference/shinies.md), [Species and Forms](../../pkmn/games/z/reference/species.md), [Mega Evolution](../../pkmn/games/z/reference/mega-evolution.md), [Items and Shops](../../pkmn/games/z/reference/items.md), [Challenge Modes](../../pkmn/games/z/reference/modes.md), [Randomizer](../../pkmn/games/z/reference/randomizer.md), [Saves](../../pkmn/games/z/reference/saves.md)), with how Z changes official species, moves and learnsets ([Changes to Official Data](../../pkmn/games/z/reference/official-data.md), [Changes to Official Learnsets](../../pkmn/games/z/reference/official-learnsets.md)); the package scoped ([Discovery → The Package's Build](discovery.md#the-packages-build)) and the rules held as settings on the site, which the package ships as its default settings file ([The pkmn Site → Series](../../pkmn/site/explanation/site.md#series), "Settings"); and the package itself, as far as Package Design's "Built so far" goes: the new game set up for series 2 with no mode menu, official Gen 7 species and move data, the fixed draw and random pools, the Nuzlocke, captures, nicknames, the strong-Pokémon limit, level caps, autosave, shops, gym rewards and shinies ([Package Design](../../pkmn/games/z/explanation/package-design.md)). For battle effects, Z's ability tests in its move, battler, effects and round code and its move classes 000 to 0FF are compared with Showdown's Gen 7 ([Changes to Official Data → Ability Effects](../../pkmn/games/z/reference/official-data.md#ability-effects), [Effect Classes](../../pkmn/games/z/reference/official-data.md#effect-classes)), and the package plays Gen 7's for the abilities and the critical-hit chance [Package Design → Z's Own Effects](../../pkmn/games/z/explanation/package-design.md#zs-own-effects) lists. **Left, in this order:** one chain of fixes, each playing a group of the differences found as Showdown's Gen 7; the Mega Evolution switch and one of each competitive item, from the settings; the site's share (each player's build, the sync, the settings and updates reaching a running game, the finale's events, milestone saves, the run's and the battles' points, the feed, the maps, series 2's Showdown format and the calc limits); and last, the package played through the whole game. Waiting on the author: Zen Mode's missing form, and the admin's tools for a player's game. What is settled and the evidence behind it are in [Discovery](discovery.md); the meeting's own words are in [Discovery → The Meeting of 2026-12-10](discovery.md#the-meeting-of-2026-12-10).

## Skip what follows a hit under Sheer Force, Pickpocket, Berserk and Magician as official Gen 7

From "Compare the abilities Z's battler code tests with Gen 7" (2026-12-12). After the hit, Z's tests differ from Gen 7's ([Changes to Official Data → Ability Effects](../../pkmn/games/z/reference/official-data.md#ability-effects)):
- **Sheer Force** skips Red Card, Eject Button, Shell Bell, Life Orb and Color Change for a move whose effect chance is above 0 (`080_PokeBattle_Battler.rb:1876`), the same wrong test as its boost; Gen 7 skips them for the moves it boosts (`secondaries`), and also skips Pickpocket and Berserk (`AfterMoveSecondary`).
- **Pickpocket** takes the attacker's item after any damaging hit (`:1957`); Gen 7's only after a contact move, and not after a move Sheer Force boosts.
- **Berserk** needs the holder below half its HP, the half rounded down (`:1749`, `target.hp<target.totalhp/2`); Gen 7's acts at exactly half too (`target.hp <= target.maxhp / 2`), and not after a move Sheer Force boosts.
- **Magician** takes the target's item whenever the user holds none after a damaging hit (`:1934`), so also after a Gem the move consumed (`082_PokeBattle_Move.rb:980`); Gen 7's does not after a Gem boosted the move.

**Do:**
- [ ] Play each as Showdown does in Gen 7, Sheer Force's moves read from `sheer_force_moves`, which its boost already reads ([Package Design → Z's Own Effects](../../pkmn/games/z/explanation/package-design.md#zs-own-effects), step 7).
- [ ] Add `z check abilities` cases for each, and list them under [Package Design → Z's Own Effects](../../pkmn/games/z/explanation/package-design.md#zs-own-effects).

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; `z check abilities`.
- Human-run: none.
- Reuse: `ZAbilities.sheer_force_move?` and the data file's `sheer_force_moves`; the `abilities` check's in-memory battle.
- Neighbors: none.
- Forbidden: a value written by hand.

**Touches:** `pkmn/games/z/src/z/package/ruby/z_abilities.rb`, `pkmn/games/z/src/z/harness/check.py`, `docs/pkmn/games/z/explanation/package-design.md`

## Roll added effects and flinches with Shield Dust, Serene Grace, Stench and Disguise as official Gen 7

From "Compare the abilities Z's battler code tests with Gen 7" (2026-12-12). In `pbProcessMoveAgainstTarget`, Z's tests differ from Gen 7's ([Changes to Official Data → Ability Effects](../../pkmn/games/z/reference/official-data.md#ability-effects)):
- **Shield Dust** blocks added effects and flinching only when the holder also holds a Covert Cloak (`080_PokeBattle_Battler.rb:3252`, `:3282`, `!…SHIELDDUST) || !…COVERTCLOAK)`), so alone it does nothing; Gen 7's blocks every secondary alone.
- **Serene Grace** does not double Secret Power's chance (`:3254`) or King's Rock's and Razor Fang's flinch; Gen 7's doubles both.
- **Stench** flinches at 11 in 100 (`:3314`, `pbRandom(100) <= chance*100`); Gen 7's at 10%. Found in passing, and not an ability: King's Rock and Razor Fang roll on the same line, so they flinch at 11 in 100 too, where Gen 7's do at 10%.
- **Disguise** takes 1/8 of the holder's maximum HP when it breaks (`:3234`); Gen 7's takes nothing (the 1/8 is Gen 8's).

**Do:**
- [ ] Play each as Showdown does in Gen 7, King's Rock's and Razor Fang's 10% included.
- [ ] Add `z check abilities` cases for each, and list them under [Package Design → Z's Own Effects](../../pkmn/games/z/explanation/package-design.md#zs-own-effects).

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; `z check abilities`.
- Human-run: none.
- Reuse: the package's Stench masking in `pbProcessMoveAgainstTarget` ([Package Design → Added Abilities](../../pkmn/games/z/explanation/package-design.md#added-abilities), step 4); the `abilities` check's in-memory battle.
- Neighbors: none.
- Forbidden: a value written by hand.

**Touches:** `pkmn/games/z/src/z/package/ruby/z_abilities.rb`, `pkmn/games/z/src/z/harness/check.py`, `docs/pkmn/games/z/explanation/package-design.md`
**After:** Skip what follows a hit under Sheer Force, Pickpocket, Berserk and Magician as official Gen 7

## Switch in with Download, Illuminate, Imposter, Forecast and the weather abilities as official Gen 7

From "Compare the abilities Z's battler code tests with Gen 7" (2026-12-12). Z's switch-in and form tests in `080_PokeBattle_Battler.rb` differ from Gen 7's ([Changes to Official Data → Ability Effects](../../pkmn/games/z/reference/official-data.md#ability-effects)):
- **Download** compares the foes' defences without their stat stages, and with two foes adds the first one's Special Defense twice (`:1272`); Gen 7 reads each foe's own, with stages.
- **Illuminate** lowers each foe's accuracy by one stage on switching in (`:1251`); Gen 7's has no battle effect.
- **Imposter** does not transform while the Pokémon opposite is semi-invulnerable or in Sky Drop (`:1456`); Gen 7's does.
- **Drizzle, Drought, Sand Stream and Snow Warning** set their own weather again to 5 rounds, or 8 with the rock (`:1124`, `:1137`, `:1150`, `:1163`); Gen 7's fail in their own weather, which keeps its rounds.
- **Forecast** turns Castform into Z's form 4, Rock-type, in a sandstorm (`:995`); Gen 7's keeps it in its base form.

**Do:**
- [ ] Play each as Showdown does in Gen 7.
- [ ] Add `z check abilities` cases for each, and list them under [Package Design → Z's Own Effects](../../pkmn/games/z/explanation/package-design.md#zs-own-effects).

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; `z check abilities`.
- Human-run: none.
- Reuse: `ZAbilities`' hook on `pbAbilitiesOnSwitchIn` (Trace's); the `abilities` check's in-memory battle.
- Neighbors: none.
- Forbidden: a value written by hand.

**Touches:** `pkmn/games/z/src/z/package/ruby/z_abilities.rb`, `pkmn/games/z/src/z/harness/check.py`, `docs/pkmn/games/z/explanation/package-design.md`
**After:** Roll added effects and flinches with Shield Dust, Serene Grace, Stench and Disguise as official Gen 7

## Order moves with Prankster, Gale Wings and Queenly Majesty as official Gen 7

From "Compare the abilities Z's battler code tests with Gen 7" (2026-12-12). Z's priority tests differ from Gen 7's ([Changes to Official Data → Ability Effects](../../pkmn/games/z/reference/official-data.md#ability-effects)):
- **Prankster** status moves hit Dark-type targets (`080_PokeBattle_Battler.rb:2771`); from Gen 7 a move Prankster raised fails against an opposing Dark-type target.
- **Gale Wings** raises Flying-type moves at any HP (`080_PokeBattle_Battler.rb:2772`, and the round's order at `084_PokeBattle_Battle.rb:1208`); Gen 7's only at full HP. The package's `ZAbilities.priority` (`z_abilities.rb:371`, Dazzling's) copies Z's test.
- **Queenly Majesty** stops a priority move aimed at the holder, its ally's included, and not one aimed at its ally (`080_PokeBattle_Battler.rb:2792`); Gen 7's stops a foe's priority move aimed at the holder or its ally, as the package's Dazzling does.

**Do:**
- [ ] Play each as Showdown does in Gen 7, in both the move's success check and the round's order.
- [ ] Add `z check abilities` cases for each, and list them under [Package Design → Z's Own Effects](../../pkmn/games/z/explanation/package-design.md#zs-own-effects).

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; `z check abilities`.
- Human-run: none.
- Reuse: `ZAbilities.priority` and `dazzling_holder`; the `abilities` check's in-memory battle.
- Neighbors: none.
- Forbidden: a value written by hand.

**Touches:** `pkmn/games/z/src/z/package/ruby/z_abilities.rb`, `pkmn/games/z/src/z/harness/check.py`, `docs/pkmn/games/z/explanation/package-design.md`
**After:** Switch in with Download, Illuminate, Imposter, Forecast and the weather abilities as official Gen 7

## Aim moves with Lightning Rod, Storm Drain, Magic Bounce, Pressure and Protean as official Gen 7

From "Compare the abilities Z's battler code tests with Gen 7" (2026-12-12). Z's targeting and move-use tests in `080_PokeBattle_Battler.rb` differ from Gen 7's ([Changes to Official Data → Ability Effects](../../pkmn/games/z/reference/official-data.md#ability-effects)):
- **Lightning Rod and Storm Drain** draw a single-target move also from a Mold Breaker user (`:2503`, `:2516`); Gen 7's are `breakable`, so they do not.
- **Magic Bounce** never bounces Spikes, Toxic Spikes, Stealth Rock or Sticky Web: its test is in `pbChangeTarget` (`:2598`), which a move with no target never reaches; Gen 7's bounces them.
- **Pressure** takes no extra PP for a move with no target in Z (`:2560`): Haze, Perish Song, Rain Dance and other moves on the whole field, Spikes, Stealth Rock, Toxic Spikes, Imprison and Snatch; Gen 7's takes one per foe with Pressure for moves on the whole field and for the five `mustpressure` moves.
- **Protean** changes the holder's type only when it lacks the move's type (`:3661`), so a dual-typed holder keeps both; Gen 7's makes it the move's type alone.

**Do:**
- [ ] Play each as Showdown does in Gen 7.
- [ ] Add `z check abilities` cases for each, and list them under [Package Design → Z's Own Effects](../../pkmn/games/z/explanation/package-design.md#zs-own-effects).

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; `z check abilities`.
- Human-run: none.
- Reuse: `@pkmn/dex`'s `mustpressure` flag as the build reads it (`official.py`'s `flagged`); the `abilities` check's in-memory battle.
- Neighbors: the package's absorbing abilities, which already play the two abilities' immunity and sure hit ([Package Design → Z's Own Effects](../../pkmn/games/z/explanation/package-design.md#zs-own-effects), step 2).
- Forbidden: a value written by hand.

**Touches:** `pkmn/games/z/src/z/package/ruby/z_abilities.rb`, `pkmn/games/z/src/z/package/official.py`, `pkmn/games/z/src/z/package/sources.py`, `pkmn/games/z/src/z/package/data/official.json`, `pkmn/games/z/src/z/harness/check.py`, `docs/pkmn/games/z/explanation/package-design.md`
**After:** Order moves with Prankster, Gale Wings and Queenly Majesty as official Gen 7

## Switch out with Emergency Exit as official Gen 7

From "Compare the abilities Z's battler code tests with Gen 7" (2026-12-12). Z's Emergency Exit switches its holder out, as U-turn, after the holder's own Bug-type contact move hits (`080_PokeBattle_Battler.rb:1709`), and does nothing at half HP. Gen 7's is Wimp Out under another name (Showdown's `onEmergencyExit` is Wimp Out's code): it switches the holder out when damage takes it from above half its HP to half or below ([Changes to Official Data → Ability Effects](../../pkmn/games/z/reference/official-data.md#ability-effects)).

**Do:**
- [ ] Have Emergency Exit play as the package's Wimp Out ([Package Design → Added Abilities](../../pkmn/games/z/explanation/package-design.md#added-abilities), step 6), at the same points, and never on the holder's own Bug-type move.
- [ ] Add `z check abilities` cases for both, and list it under [Package Design → Z's Own Effects](../../pkmn/games/z/explanation/package-design.md#zs-own-effects).

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; `z check abilities`.
- Human-run: none.
- Reuse: `ZAbilities`' Wimp Out (`wimp_out`, `wimp_out_flag` and the rest); the `abilities` check's Wimp Out cases.
- Neighbors: none.
- Forbidden: a second copy of Wimp Out's switching code.

**Touches:** `pkmn/games/z/src/z/package/ruby/z_abilities.rb`, `pkmn/games/z/src/z/harness/check.py`, `docs/pkmn/games/z/explanation/package-design.md`
**After:** Aim moves with Lightning Rod, Storm Drain, Magic Bounce, Pressure and Protean as official Gen 7

## Play Klutz, Soundproof's uproar and Water Bubble's cure as official Gen 7

From "Compare the abilities Z's battler code tests with Gen 7" (2026-12-12). Z's item, sleep and burn tests in `080_PokeBattle_Battler.rb` differ from Gen 7's ([Changes to Official Data → Ability Effects](../../pkmn/games/z/reference/official-data.md#ability-effects)):
- **Klutz** cancels Macho Brace's and the six Power items' Speed halving (`:801`) but not Iron Ball's (`:822`); in Gen 7 those seven keep halving (`ignoreKlutz`) and Klutz cancels Iron Ball's.
- **Soundproof** keeps a sleeping holder from waking in an uproar (`:3851`; the end of the round tests it again at `084_PokeBattle_Battle.rb:4211`); Gen 7's Uproar wakes every sleeping Pokémon.
- **Water Bubble** cures the holder's burn only after its own damaging move (`:1871`), and the message after the cure names `showMessages`, which `PokeBattle_Battler` does not define; Gen 7's cures a burn at once, whenever the holder has one.

**Do:**
- [ ] Play each as Showdown does in Gen 7, the items Klutz leaves working read from `@pkmn/dex`'s `ignoreKlutz`.
- [ ] Add `z check abilities` cases for each, and list them under [Package Design → Z's Own Effects](../../pkmn/games/z/explanation/package-design.md#zs-own-effects).

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; `z check abilities`.
- Human-run: none.
- Reuse: `@pkmn/dex` as the build reads it (`official.py`); the `abilities` check's in-memory battle.
- Neighbors: none.
- Forbidden: a value written by hand.

**Touches:** `pkmn/games/z/src/z/package/ruby/z_abilities.rb`, `pkmn/games/z/src/z/package/official.py`, `pkmn/games/z/src/z/package/sources.py`, `pkmn/games/z/src/z/package/data/official.json`, `pkmn/games/z/src/z/harness/check.py`, `docs/pkmn/games/z/explanation/package-design.md`
**After:** Switch out with Emergency Exit as official Gen 7

## Halve Speed under paralysis and hit itself in confusion as official Gen 7

From "Compare the abilities Z's battler code tests with Gen 7" (2026-12-12), found in passing, and not abilities: Z quarters a paralysed Pokémon's Speed (`080_PokeBattle_Battler.rb:841`, `speedmult/4`), where Gen 7 halves it (Showdown's `par`, `spe * 50 / 100`), and a confused Pokémon hits itself half the time (`080_PokeBattle_Battler.rb:3078`, `pbRandom(2)==0`), where Gen 7's does 33 times in 100 (`confusion`, `randomChance(33, 100)`).

**Do:**
- [ ] Play both as Showdown does in Gen 7, Quick Feet still ignoring the paralysis drop.
- [ ] Add `z check` cases for both, and record them under [Package Design → Z's Own Effects](../../pkmn/games/z/explanation/package-design.md#zs-own-effects) and in [Changes to Official Data](../../pkmn/games/z/reference/official-data.md).

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; the `z check` cases.
- Human-run: none.
- Reuse: the `abilities` check's in-memory battle.
- Neighbors: none.
- Forbidden: a value written by hand.

**Touches:** `pkmn/games/z/src/z/package/ruby/`, `pkmn/games/z/src/z/harness/check.py`, `docs/pkmn/games/z/explanation/package-design.md`, `docs/pkmn/games/z/reference/official-data.md`
**After:** Play Klutz, Soundproof's uproar and Water Bubble's cure as official Gen 7

## Play Early Bird, Flower Veil, Infiltrator, Soundproof's sleep and Synchronize as official Gen 7

From "Compare the abilities Z's status, stat and round code tests with Gen 7" (2026-12-12). Z's status checks in `081_PokeBattle_BattlerEffects.rb` differ from Gen 7's ([Changes to Official Data → Ability Effects](../../pkmn/games/z/reference/official-data.md#ability-effects)):
- **Early Bird** halves the sleep counter once when the holder falls asleep (`:89`, `:107`), so it wakes on its first try two times in three, and at once after Rest (`083_PokeBattle_MoveEffects.rb:6277`); Gen 7's counter goes down by two on each try to move, so it wakes on its first try one time in three and on its second after Rest.
- **Flower Veil** also stops a status a Grass holder or Grass ally gives itself: its own Rest (`:40`, `:48`) and a Toxic Orb's or Flame Orb's (`:138`, `:144`, `:263`, `:269`, from `084_PokeBattle_Battle.rb:4330` and `:4336`); Gen 7's stops only a status from another Pokémon.
- **Infiltrator** passes Safeguard (`:56`, `:151`, `:276`, `:367`, `:456`, `:548`) and Mist (`:811`) also with a move on its own ally; Gen 7's only against a foe.
- **Soundproof** lets its holder fall asleep during an uproar (`:28`, `:66`); Gen 7's Uproar keeps every Pokémon from falling asleep.
- **Synchronize** passes its status back past Safeguard, a poison or burn past Misty Terrain, and a burn past Water Bubble (`:158`, `:283`, `:291`, `:374`); in Gen 7 each of them stops it.

**Do:**
- [ ] Play each as Showdown does in Gen 7.
- [ ] Add `z check abilities` cases for each, and list them under [Package Design → Z's Own Effects](../../pkmn/games/z/explanation/package-design.md#zs-own-effects).

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; `z check abilities`.
- Human-run: none.
- Reuse: `ZAbilities`' wrappers around the `pbCan…?` status checks (Comatose's); the `abilities` check's in-memory battle.
- Neighbors: none.
- Forbidden: a value written by hand.

**Touches:** `pkmn/games/z/src/z/package/ruby/z_abilities.rb`, `pkmn/games/z/src/z/harness/check.py`, `docs/pkmn/games/z/explanation/package-design.md`
**After:** Halve Speed under paralysis and hit itself in confusion as official Gen 7

## Play Heatproof, Liquid Ooze, Multitype, Pickup, Shed Skin, Truant and the weather heals as official Gen 7

From "Compare the abilities Z's status, stat and round code tests with Gen 7" (2026-12-12). Z's tests in `084_PokeBattle_Battle.rb`, most of them at the end of the round, differ from Gen 7's ([Changes to Official Data → Ability Effects](../../pkmn/games/z/reference/official-data.md#ability-effects)):
- **Dry Skin, Ice Body and Rain Dish** heal in their weather also under Heal Block (`:3573`, `:3581`, `:3596`, through `pbRecoverHP`, which does not test it); in Gen 7 Heal Block stops them.
- **Heatproof** leaves a burn's damage at 1/16 (`:3787`); Gen 7's halves it to 1/32.
- **Liquid Ooze** hurts a Leech Seed user with Magic Guard, by the HP drained without the user's Big Root (`:3729`); in Gen 7 Magic Guard prevents it and Big Root's 5324/4096 raises it first.
- **Multitype** keeps a plate on a holder of any species and lets an Arceus without it lose one (`:492`); in Gen 7 a plate cannot be taken from or by an Arceus, whatever its ability.
- **Pickup** takes the item another Pokémon consumed last, in any round (`:4258`, from `080_PokeBattle_Battler.rb:2040`); Gen 7's takes only an item an adjacent Pokémon used this turn, one at random.
- **Shed Skin** cures at 30% (`:3642`); Gen 7's at 33%.
- **Truant** alternates its loafing with every round (`:4366`), and loafs before sleep is tested (`080_PokeBattle_Battler.rb:3047`); Gen 7's alternates with each try to move that gets past sleep and freeze.

**Do:**
- [ ] Play each as Showdown does in Gen 7.
- [ ] Add `z check abilities` cases for each, and list them under [Package Design → Z's Own Effects](../../pkmn/games/z/explanation/package-design.md#zs-own-effects).

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; `z check abilities`.
- Human-run: none.
- Reuse: `ZAbilities`' wrapper around `pbEndOfRoundPhase` and the lines it finds in the game's script text (Bad Dreams'); the `abilities` check's in-memory battle.
- Neighbors: none.
- Forbidden: a value written by hand.

**Touches:** `pkmn/games/z/src/z/package/ruby/z_abilities.rb`, `pkmn/games/z/src/z/harness/check.py`, `docs/pkmn/games/z/explanation/package-design.md`
**After:** Play Early Bird, Flower Veil, Infiltrator, Soundproof's sleep and Synchronize as official Gen 7

## Play freeze as official Gen 7

From "Compare the abilities Z's status, stat and round code tests with Gen 7" (2026-12-12), found in passing, and not abilities: Z plays freeze as Legends: Arceus' frostbite. A frozen Pokémon moves as usual, with no chance to thaw (the check is deleted, `080_PokeBattle_Battler.rb:3068`), loses 1/16 of its maximum HP at the end of each round (`084_PokeBattle_Battle.rb:3801`) and deals half damage with its special moves (`082_PokeBattle_Move.rb:1424`). Gen 7's frozen Pokémon cannot move, thaws at 20% on each try (`frz`, `randomChance(1, 5)`) or by using a move with the `defrost` flag, takes no damage and deals full damage. The package restores official Gen 7 effects ([Discovery](discovery.md), "The package restores official Gen 7 values").

**Do:**
- [ ] Play freeze as Showdown does in Gen 7, the `defrost` moves read from `@pkmn/dex` as the build reads it; Z's thaw when hit by a Fire move or Scald (`080_PokeBattle_Battler.rb:3322`) and Magma Armor's stay.
- [ ] Add `z check` cases, and record it under [Package Design → Z's Own Effects](../../pkmn/games/z/explanation/package-design.md#zs-own-effects) and in [Changes to Official Data](../../pkmn/games/z/reference/official-data.md).

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; the `z check` cases.
- Human-run: none.
- Reuse: the `abilities` check's in-memory battle; `official.py`'s reading of `@pkmn/dex`.
- Neighbors: none.
- Forbidden: a value written by hand.

**Touches:** `pkmn/games/z/src/z/package/ruby/`, `pkmn/games/z/src/z/package/official.py`, `pkmn/games/z/src/z/package/sources.py`, `pkmn/games/z/src/z/package/data/official.json`, `pkmn/games/z/src/z/harness/check.py`, `docs/pkmn/games/z/explanation/package-design.md`, `docs/pkmn/games/z/reference/official-data.md`
**After:** Play Heatproof, Liquid Ooze, Multitype, Pickup, Shed Skin, Truant and the weather heals as official Gen 7

## Deal hail and poison damage as official Gen 7

From "Compare the abilities Z's status, stat and round code tests with Gen 7" (2026-12-12), found in passing, and not abilities: Z plays hail as Gen 9's snow, dealing no damage (`084_PokeBattle_Battle.rb:3424`, `if false`) and raising an Ice-type's Defense ×1.5 against physical moves (`082_PokeBattle_Move.rb:1281`), where Gen 7's hail takes 1/16 of each Pokémon's maximum HP at the end of each round, but an Ice-type's or one with Ice Body, Snow Cloak, Overcoat, Magic Guard or Safety Goggles, or one underground or underwater, and changes no stat. And a poisoned Pokémon loses 1/12 of its maximum HP (`084_PokeBattle_Battle.rb:3770`), where Gen 7's loses 1/8 (`psn`, `baseMaxhp / 8`). The package restores official Gen 7 effects ([Discovery](discovery.md), "The package restores official Gen 7 values").

**Do:**
- [ ] Play both as Showdown does in Gen 7; Z's own `PODERGELIDO` keeps the hail immunity Z's dead code gives it, and Z's own `ALQUIMIAVIL` its sixth.
- [ ] Add `z check` cases for both, and record them under [Package Design → Z's Own Effects](../../pkmn/games/z/explanation/package-design.md#zs-own-effects) and in [Changes to Official Data](../../pkmn/games/z/reference/official-data.md).

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; the `z check` cases.
- Human-run: none.
- Reuse: the `abilities` check's in-memory battle; Bad Dreams' replacement of a loss on a line of `pbEndOfRoundPhase`.
- Neighbors: none.
- Forbidden: a value written by hand.

**Touches:** `pkmn/games/z/src/z/package/ruby/`, `pkmn/games/z/src/z/harness/check.py`, `docs/pkmn/games/z/explanation/package-design.md`, `docs/pkmn/games/z/reference/official-data.md`
**After:** Play freeze as official Gen 7

## Compare Z's contact flags with Gen 7

Found while closing "Boost power with Analytic, the auras, Rivalry, Sheer Force, Technician and Tough Claws as official Gen 7" (2026-12-12). Z's `PBS/moves.txt` marks Razor Wind, Spirit Shackle and Final Gambit as contact moves (flag `a`), and `@pkmn/dex`'s Gen 7 data does not (`flags.contact`). Every ability and item that reads `isContactMove?` reads Z's flag, the package's own Tough Claws and Fluffy too (`z_abilities.rb`, `power_modifiers` and `fluffy_fire_contact?`): Tough Claws still boosts Razor Wind and Spirit Shackle, Fluffy halves them as contact moves, and Rough Skin, Iron Barbs, Rocky Helmet, Static and the other contact abilities react to them. The other flags, the targets and the critical-hit ratios are compared in [Changes to Official Data → Flags, Targets and Critical-Hit Ratios](../../pkmn/games/z/reference/official-data.md#flags-targets-and-critical-hit-ratios), which lists contact alone as not compared.

**Do:**
- [ ] Compare every Gen 1–7 move's contact flag in Z with `@pkmn/dex`'s Gen 7 `flags.contact` as the build reads it, and record the differences in Changes to Official Data.
- [ ] Play the official flag for the moves that differ, read from the data file and not written by hand, and add `z check abilities` or `z check official` cases for it.

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; `z check official`; `z check abilities`.
- Human-run: none.
- Reuse: `@pkmn/dex` as the build reads it (`official.py`'s `flagged`); the package's `isContactMove?` hook (Long Reach).
- Neighbors: none.
- Forbidden: a value written by hand.

**Touches:** `pkmn/games/z/src/z/package/official.py`, `pkmn/games/z/src/z/package/sources.py`, `pkmn/games/z/src/z/package/data/official.json`, `pkmn/games/z/src/z/package/ruby/z_abilities.rb`, `pkmn/games/z/src/z/harness/check.py`, `docs/pkmn/games/z/reference/official-data.md`, `docs/pkmn/games/z/explanation/package-design.md`
**After:** Deal hail and poison damage as official Gen 7

## Play Spirit Shackle, Pollen Puff, Nuzzle, Dragon Rush, Heat Crash, Heavy Slam, Steam Eruption and the elemental fangs as official Gen 7

From "Compare Z's move effects 000 to 07F with Gen 7" (2026-12-12), Heat Crash and Heavy Slam from "Compare Z's move effects 080 to 0FF with Gen 7", as their Minimize test is Dragon Rush's. These moves play a class that leaves out or changes their Gen 7 effect ([Changes to Official Data → Effect Classes](../../pkmn/games/z/reference/official-data.md#effect-classes)):
- **Spirit Shackle** plays 000, plain damage (`083_PokeBattle_MoveEffects.rb:111`); Gen 7's traps the target while the user stays in (`secondary` at 100, the `trapped` volatile).
- **Pollen Puff** plays 000 and damages an ally; Gen 7's heals an ally half its maximum HP, rounded down, instead, and fails under Heal Block (the Gen 7 mod's `onHit`; `onTryMove`).
- **Nuzzle** plays Thunder's 008: it never misses in rain, has 50 accuracy in sun (`083_PokeBattle_MoveEffects.rb:320`) and hits a target in Fly, Bounce or Sky Drop (`080_PokeBattle_Battler.rb:2918`, `:2934`, `:2944`); Gen 7's is a plain 100-accuracy paralysing move.
- **Dragon Rush** plays 00F, and **Heat Crash and Heavy Slam** 09B, with no Minimize effect: `PokeBattle_Move`'s `tramplesMinimize?` names only Body Slam, Flying Press and Phantom Force (`082_PokeBattle_Move.rb:350`); Gen 7's deal double damage and skip the accuracy check against a Pokémon that used Minimize, as 010's Stomp does.
- **Thunder Fang, Fire Fang and Ice Fang** roll the move's effect chance and then 1 in 10 for each effect (`083_PokeBattle_MoveEffects.rb:339`, `:391`, `:462`), so at the package's chance of 10 each effect lands 1% of the time; Gen 7's are two secondaries of 10% each, each doubled by Serene Grace.
- **Steam Eruption** does not thaw a frozen target (`080_PokeBattle_Battler.rb:3322` thaws for a Fire-type move or Scald); Gen 7's does (`thawsTarget`).

**Do:**
- [ ] Play each as Showdown does in Gen 7, by the move's function code and effect chance where a class already plays it (the build's rules for them, [Package Design → Decisions](../../pkmn/games/z/explanation/package-design.md#decisions)) and by the package's Ruby where none does.
- [ ] Add `z check` cases for each, and list them under [Package Design → Z's Own Effects](../../pkmn/games/z/explanation/package-design.md#zs-own-effects).

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; the `z check` cases.
- Human-run: none.
- Reuse: `official.py`'s function-code derivation; the `abilities` check's in-memory battle.
- Neighbors: "Play freeze as official Gen 7", which keeps Z's thaw on a hit that Steam Eruption joins.
- Forbidden: a value written by hand.

**Touches:** `pkmn/games/z/src/z/package/ruby/`, `pkmn/games/z/src/z/package/official.py`, `pkmn/games/z/src/z/package/sources.py`, `pkmn/games/z/src/z/package/data/official.json`, `pkmn/games/z/src/z/harness/check.py`, `docs/pkmn/games/z/explanation/package-design.md`
**After:** Compare Z's contact flags with Gen 7

## Play Dark Void, Relic Song, Corrosion, V-create, the one-hit KO moves and Earthquake as official Gen 7

From "Compare Z's move effects 000 to 07F with Gen 7" (2026-12-12). These classes' conditions differ from Gen 7's ([Changes to Official Data → Effect Classes](../../pkmn/games/z/reference/official-data.md#effect-classes)):
- **Dark Void** works for any user (`083_PokeBattle_MoveEffects.rb:147`); Gen 7's only for Darkrai, or bounced (`onTry`).
- **Relic Song** changes Meloetta's form after each target it hits (`083_PokeBattle_MoveEffects.rb:167`, in `pbEffectAfterHit`, run per target at `080_PokeBattle_Battler.rb:3397`), so hitting both foes leaves it in its form; Gen 7's changes it once per move (`onAfterMoveSecondarySelf`).
- **Corrosion** poisons any target with no status past every check of `pbCanPoison?` (`083_PokeBattle_MoveEffects.rb:210`, `:226`, `:243`, `:259`, and Twineedle's 0BE at `:5356`, from "Compare Z's move effects 080 to 0FF with Gen 7"): Safeguard, Misty Terrain, Immunity, Leaf Guard, Flower Veil, Comatose; Gen 7's lifts only the Poison and Steel types' immunity.
- **V-create** takes 1/16 of the user's ally's maximum HP (`083_PokeBattle_MoveEffects.rb:1663`); Gen 7's does not.
- **Sheer Cold** hits at 30 plus the level difference for any user and hits Ice-types (`083_PokeBattle_MoveEffects.rb:3127`); in Gen 7 a user that is not Ice-type has 20, and an Ice-type target is immune. And the one-hit KO moves (Fissure, Guillotine, Horn Drill, Sheer Cold) roll their accuracy against a No Guard user or target: their class's own `pbAccuracyCheck` (`083_PokeBattle_MoveEffects.rb:3118`) never reaches `PokeBattle_Move`'s No Guard sure hit (`082_PokeBattle_Move.rb:607`), nor the package's accuracy hook on it; in Gen 7 No Guard makes them always hit a target at or below the user's level.
- **Earthquake** against a target in Dig under Grassy Terrain deals ×0.5, the halving replacing the doubling (`083_PokeBattle_MoveEffects.rb:3272`); Gen 7's deals ×2, the terrain halving it only against a grounded target that is not semi-invulnerable.

**Do:**
- [ ] Play each as Showdown does in Gen 7; the other poisoning checks of Corrosion's moves, Twineedle's included, are Z's `pbCanPoison?` with the type immunity lifted.
- [ ] Add `z check` cases for each, and list them under [Package Design → Z's Own Effects](../../pkmn/games/z/explanation/package-design.md#zs-own-effects).

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; the `z check` cases.
- Human-run: none.
- Reuse: `ZAbilities`' wrappers around the `pbCan…?` status checks (Comatose's) and its `pbAccuracyCheck` hook on `PokeBattle_Move`; the `abilities` check's in-memory battle.
- Neighbors: none.
- Forbidden: a value written by hand.

**Touches:** `pkmn/games/z/src/z/package/ruby/`, `pkmn/games/z/src/z/harness/check.py`, `docs/pkmn/games/z/explanation/package-design.md`
**After:** Play Spirit Shackle, Pollen Puff, Nuzzle, Dragon Rush, Heat Crash, Heavy Slam, Steam Eruption and the elemental fangs as official Gen 7

## Play Defog, Heal Bell, Aromatherapy, the Fusion moves and the status-doubled moves as official Gen 7

From "Compare Z's move effects 000 to 07F with Gen 7" (2026-12-12). These classes' field, party and power tests differ from Gen 7's ([Changes to Official Data → Effect Classes](../../pkmn/games/z/reference/official-data.md#effect-classes)):
- **Defog** also clears Reflect, Light Screen, Mist and Safeguard on the user's side and any terrain (`083_PokeBattle_MoveEffects.rb:1955`); Gen 7's clears only the hazards on the user's side and no terrain (the Gen 7 mod's `onHit`).
- **Heal Bell** cures an active Soundproof holder (`083_PokeBattle_MoveEffects.rb:736`); Gen 7's does not, the user included.
- **Aromatherapy** raises an active Sap Sipper ally's Attack instead of curing it (`083_PokeBattle_MoveEffects.rb:736`, `pbTypeImmunityByAbility`), and cures an ally behind a substitute; Gen 7's skips the Sap Sipper ally with no boost, and skips one behind a substitute.
- **Fusion Bolt and Fusion Flare** double when the other, or Blue Flare or Bolt Strike, hit earlier in the round, whatever moved in between (`083_PokeBattle_MoveEffects.rb:276`, `:360`, `:3330`, `:3363`); Gen 7's double only when the last successful move this turn was the other, and Blue Flare and Bolt Strike power nothing.
- **Venoshock, Smelling Salts, Wake-Up Slap and Hex** are not doubled against a substitute (`083_PokeBattle_MoveEffects.rb:3395`, `:3425`, `:3448`, `:3488`); Gen 7's are.

**Do:**
- [ ] Play each as Showdown does in Gen 7.
- [ ] Add `z check` cases for each, and list them under [Package Design → Z's Own Effects](../../pkmn/games/z/explanation/package-design.md#zs-own-effects).

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; the `z check` cases.
- Human-run: none.
- Reuse: the package's Comatose hooks on Wake-Up Slap and Hex; the `abilities` check's in-memory battle.
- Neighbors: none.
- Forbidden: a value written by hand.

**Touches:** `pkmn/games/z/src/z/package/ruby/`, `pkmn/games/z/src/z/harness/check.py`, `docs/pkmn/games/z/explanation/package-design.md`
**After:** Play Dark Void, Relic Song, Corrosion, V-create, the one-hit KO moves and Earthquake as official Gen 7

## Copy stats and change types with Shell Smash, Belly Drum, Psych Up, Transform, Mimic and the type-changing moves as official Gen 7

From "Compare Z's move effects 000 to 07F with Gen 7" (2026-12-12). These classes' stat and type tests differ from Gen 7's ([Changes to Official Data → Effect Classes](../../pkmn/games/z/reference/official-data.md#effect-classes)):
- **Shell Smash** fails when Attack, Special Attack and Speed are all at +6 (`083_PokeBattle_MoveEffects.rb:1446`); Gen 7's still lowers Defense and Special Defense then.
- **Belly Drum** on a Pokémon of 1 maximum HP takes its 1 HP (`083_PokeBattle_MoveEffects.rb:1584`, `pbReduceHP` taking at least 1), so Shedinja faints; Gen 7's fails.
- **Psych Up and Transform** do not copy Focus Energy (`083_PokeBattle_MoveEffects.rb:2316`, `:3023`), and Transform drops the target's third type (`:3014`); in Gen 7 both copy Focus Energy, and Transform the added type.
- **Mimic** fails on Metronome and copies Transform (`083_PokeBattle_MoveEffects.rb:2466`); Gen 7's fails on Chatter, Mimic, Sketch, Struggle and Transform (`failmimic`).
- **Conversion, Conversion 2, Camouflage, Soak and Reflect Type** fail on a Multitype holder (`083_PokeBattle_MoveEffects.rb:2557`, `:2594`, `:2641`, `:2699`, `:2728`); Gen 7's fail on Arceus and Silvally by species, whatever the ability.
- **Conversion** takes the first move's type the user lacks, leaving itself out (`:2565`); Gen 7's takes the first slot's and fails when the user has it. **Camouflage** fails when the user has the type among its types (`:2672`); Gen 7's only when it is that type alone. **Reflect Type** fails when the two share their types and drops the target's third type (`:2732`, `:2744`); Gen 7's fails only on a typeless target and copies the added type.

**Do:**
- [ ] Play each as Showdown does in Gen 7; Camouflage's types by battle environment stay Z's.
- [ ] Add `z check` cases for each, and list them under [Package Design → Z's Own Effects](../../pkmn/games/z/explanation/package-design.md#zs-own-effects).

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; the `z check` cases.
- Human-run: none.
- Reuse: `@pkmn/dex`'s `failmimic` flag as the build reads it; the `abilities` check's in-memory battle.
- Neighbors: none.
- Forbidden: a value written by hand.

**Touches:** `pkmn/games/z/src/z/package/ruby/`, `pkmn/games/z/src/z/package/official.py`, `pkmn/games/z/src/z/package/sources.py`, `pkmn/games/z/src/z/package/data/official.json`, `pkmn/games/z/src/z/harness/check.py`, `docs/pkmn/games/z/explanation/package-design.md`
**After:** Play Defog, Heal Bell, Aromatherapy, the Fusion moves and the status-doubled moves as official Gen 7

## Play the power of Round, Payback, Weather Ball, Solar Beam, Electro Ball, Gyro Ball, Crush Grip, Fury Cutter, Present and Magnitude as official Gen 7

From "Compare Z's move effects 080 to 0FF with Gen 7" (2026-12-12). These classes' power differs from Gen 7's ([Changes to Official Data → Effect Classes](../../pkmn/games/z/reference/official-data.md#effect-classes)):
- **Round** deals ×2 for each earlier Round on the user's side this round that dealt damage, and moves up only the user's partner (`083_PokeBattle_MoveEffects.rb:3553`, `:3561`, `:3563`); Gen 7's moves up every active Pokémon that chose Round, foes included, and the one moved up deals ×2 whether the first dealt damage or not (`onTry`; `basePowerCallback`).
- **Payback** deals ×2 against a target that switched in this round (`:3585`); Gen 7's does not (`target.newlySwitched`).
- **Weather Ball** deals ×2 under Strong Winds (`:3632`), and **Solar Beam and Solar Blade** are halved under it (`:5529`); in Gen 7 Delta Stream does neither.
- **Electro Ball** has 60 power against a faster target (`:4090`); Gen 7's has 40. **Gyro Ball** has 25 × the target's Speed / the user's, rounded down (`:3731`); Gen 7's adds 1. **Crush Grip and Wring Out** round their power down (`:3719`); Gen 7's round half down, through 4096ths.
- **Fury Cutter** reaches 320 on the fourth hit in a row (`:3832`, the count at `080_PokeBattle_Battler.rb:3188`); Gen 7's stops at 160.
- **Present** has 90, 140 or 200 power (`:3888`); Gen 7's 40, 80 or 120, at the same odds.
- **Magnitude** against a target in Dig under Grassy Terrain deals ×1, the terrain halving it against any target (`:3940`, `:3943`); Gen 7's deals ×2, the terrain halving it only against a grounded target that is not semi-invulnerable.

**Do:**
- [ ] Play each as Showdown does in Gen 7.
- [ ] Add `z check` cases for each, and list them under [Package Design → Z's Own Effects](../../pkmn/games/z/explanation/package-design.md#zs-own-effects).

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; the `z check` cases.
- Human-run: none.
- Reuse: the `abilities` check's in-memory battle.
- Neighbors: "Play Dark Void, Relic Song, Corrosion, V-create, the one-hit KO moves and Earthquake as official Gen 7", whose Earthquake takes the same Grassy Terrain halving.
- Forbidden: a value written by hand.

**Touches:** `pkmn/games/z/src/z/package/ruby/`, `pkmn/games/z/src/z/harness/check.py`, `docs/pkmn/games/z/explanation/package-design.md`
**After:** Copy stats and change types with Shell Smash, Belly Drum, Psych Up, Transform, Mimic and the type-changing moves as official Gen 7

## Play Hidden Power as official Gen 7

From "Compare Z's move effects 080 to 0FF with Gen 7" (2026-12-12). Z's Hidden Power differs from Gen 7's in power, category and type ([Changes to Official Data → Effect Classes](../../pkmn/games/z/reference/official-data.md#effect-classes)):
- It has power 70 (`083_PokeBattle_MoveEffects.rb:3792`, `USENEWBATTLEMECHANICS`); Gen 7's has 60.
- It is physical when the user's Attack plus its Attack stage is above its Special Attack plus its Special Attack stage (`:3786`); Gen 7's is always special.
- Its type is one of 17, Fairy included, at ⌊n × 16 / 63⌋ (`pbHiddenPower`, `:3799`); Gen 7's is one of 16, no Fairy, at ⌊n × 15 / 63⌋ (`getHiddenPower`). `pbHiddenPower` also gives the type the party, summary and storage screens and the AI show (`133_PScreen_Party.rb`, `134_PScreen_Summary.rb`, `144_PScreen_Storage.rb`, `085_PokeBattle_AI.rb`).

**Do:**
- [ ] Play Hidden Power as Showdown does in Gen 7, and show its Gen 7 type wherever Z shows it.
- [ ] Add `z check` cases for it, and list them under [Package Design → Z's Own Effects](../../pkmn/games/z/explanation/package-design.md#zs-own-effects).

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; the `z check` cases.
- Human-run: none.
- Reuse: the `abilities` check's in-memory battle.
- Neighbors: none.
- Forbidden: a value written by hand.

**Touches:** `pkmn/games/z/src/z/package/ruby/`, `pkmn/games/z/src/z/harness/check.py`, `docs/pkmn/games/z/explanation/package-design.md`
**After:** Play the power of Round, Payback, Weather Ball, Solar Beam, Electro Ball, Gyro Ball, Crush Grip, Fury Cutter, Present and Magnitude as official Gen 7

## Play Protect's odds, Feint, Shadow Force and Destiny Bond as official Gen 7

From "Compare Z's move effects 080 to 0FF with Gen 7" (2026-12-12). These classes' protection tests differ from Gen 7's ([Changes to Official Data → Effect Classes](../../pkmn/games/z/reference/official-data.md#effect-classes)):
- **Protect, Detect, Quick Guard, Wide Guard and Endure** double the odds against the next success in a row, 1/2, 1/4… (`083_PokeBattle_MoveEffects.rb:4576`, `:4622`, `:4673`, `:6683`); Gen 7's triple them, up to 1/729 (`stall`). Quick Guard's and Endure's lists of the moves sharing the odds leave out Baneful Bunker (`:4594`, `:6656`); in Gen 7 all of them share one count.
- **Feint and Shadow Force** lift protection for the target alone, and Crafty Shield from its side, after the hit (`:4694`, `:5879`); Gen 7's remove Quick Guard, Wide Guard and Crafty Shield from the target's side, its ally's cover with them, and reset the target's Protect odds (`breaksProtect`).
- **Destiny Bond** works when used again while the last is still on (`:6642`); Gen 7's fails then.

**Do:**
- [ ] Play each as Showdown does in Gen 7.
- [ ] Add `z check` cases for each, and list them under [Package Design → Z's Own Effects](../../pkmn/games/z/explanation/package-design.md#zs-own-effects).

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; the `z check` cases.
- Human-run: none.
- Reuse: the `abilities` check's in-memory battle.
- Neighbors: none.
- Forbidden: a value written by hand.

**Touches:** `pkmn/games/z/src/z/package/ruby/`, `pkmn/games/z/src/z/harness/check.py`, `docs/pkmn/games/z/explanation/package-design.md`
**After:** Play Hidden Power as official Gen 7

## Play Disable, Taunt, Encore, Sleep Talk and Assist as official Gen 7

From "Compare Z's move effects 080 to 0FF with Gen 7" (2026-12-12). These classes' durations and lists differ from Gen 7's ([Changes to Official Data → Effect Classes](../../pkmn/games/z/reference/official-data.md#effect-classes)):
- **Disable** lasts 5 rounds whether or not the target has moved yet (`083_PokeBattle_MoveEffects.rb:5199`, counted down at `084_PokeBattle_Battle.rb:3929`); Gen 7's 5, less one when the target has yet to move this turn.
- **Taunt** lasts 4 rounds (`:5236`) and **Encore** 4 (`:5312`); Gen 7's last 3, plus one when the target has already moved this turn.
- **Encore** takes hold of Assist, Me First, Metronome, Nature Power and Sleep Talk (`:5280`); Gen 7's fails on them (`failencore`).
- **Sleep Talk** calls Belch (`:4910`) and draws only among the moves the user could choose (`:4947`, `pbCanChooseMove?`); Gen 7's never calls Belch (`nosleeptalk`) and draws among every move but those flagged `nosleeptalk` and the charging moves.
- **Assist** never calls Razor Wind, Solar Beam, Solar Blade, Freeze Shock, Ice Burn, Sky Attack, Skull Bash or Metal Burst, and calls Baneful Bunker (`:4968`, `:5004`); Gen 7's the other way round (`noassist`).

**Do:**
- [ ] Play each as Showdown does in Gen 7, the lists read from `@pkmn/dex`'s flags.
- [ ] Add `z check` cases for each, and list them under [Package Design → Z's Own Effects](../../pkmn/games/z/explanation/package-design.md#zs-own-effects).

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; the `z check` cases.
- Human-run: none.
- Reuse: `@pkmn/dex`'s `failencore`, `nosleeptalk` and `noassist` flags as the build reads them; the package's Comatose hook on Sleep Talk; the `abilities` check's in-memory battle.
- Neighbors: "Copy stats and change types with Shell Smash, Belly Drum, Psych Up, Transform, Mimic and the type-changing moves as official Gen 7", whose Mimic reads `failmimic` the same way.
- Forbidden: a value written by hand.

**Touches:** `pkmn/games/z/src/z/package/ruby/`, `pkmn/games/z/src/z/package/official.py`, `pkmn/games/z/src/z/package/sources.py`, `pkmn/games/z/src/z/package/data/official.json`, `pkmn/games/z/src/z/harness/check.py`, `docs/pkmn/games/z/explanation/package-design.md`
**After:** Play Protect's odds, Feint, Shadow Force and Destiny Bond as official Gen 7

## Play Lock-On, Foresight, Miracle Eye, Helping Hand, Heal Block, Embargo and Bestow as official Gen 7

From "Compare Z's move effects 080 to 0FF with Gen 7" (2026-12-12). These classes' tests for failing differ from Gen 7's ([Changes to Official Data → Effect Classes](../../pkmn/games/z/reference/official-data.md#effect-classes)):
- **Lock-On and Mind Reader** work again while the user's lock is on (`083_PokeBattle_MoveEffects.rb:4475`); Gen 7's fail then.
- **Foresight, Odor Sleuth and Miracle Eye** fail only under Crafty Shield (`:4498`, `:4519`); Gen 7's also fail on a target already identified, Foresight on one under Miracle Eye and Miracle Eye on one under Foresight.
- **Helping Hand** fails on a partner that switched in this round (`:4144`); Gen 7's works on it.
- **Heal Block and Embargo** go through a substitute (`:5248`, `:7317`); Gen 7's are stopped by it. **Bestow** fails on a substitute (`:7006`); Gen 7's goes through it.

**Do:**
- [ ] Play each as Showdown does in Gen 7.
- [ ] Add `z check` cases for each, and list them under [Package Design → Z's Own Effects](../../pkmn/games/z/explanation/package-design.md#zs-own-effects).

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; the `z check` cases.
- Human-run: none.
- Reuse: the `abilities` check's in-memory battle.
- Neighbors: none.
- Forbidden: a value written by hand.

**Touches:** `pkmn/games/z/src/z/package/ruby/`, `pkmn/games/z/src/z/harness/check.py`, `docs/pkmn/games/z/explanation/package-design.md`
**After:** Play Disable, Taunt, Encore, Sleep Talk and Assist as official Gen 7

## Play Natural Gift, Knock Off, Bug Bite, Pluck, Incinerate and Recycle as official Gen 7

From "Compare Z's move effects 080 to 0FF with Gen 7" (2026-12-12). These classes' item tests differ from Gen 7's ([Changes to Official Data → Effect Classes](../../pkmn/games/z/reference/official-data.md#effect-classes)):
- **Natural Gift** fails while a foe has Unnerve (`083_PokeBattle_MoveEffects.rb:3963`), and drops the berry only after it dealt damage, in a test that reads `turneffects[PBEffects::TotalDamage]>0>0` (`:4041`), comparing `true` or `false` with 0; Gen 7's has no Unnerve test and drops the berry before the hit, whatever follows (`onPrepareHit`).
- **Knock Off** deals ×1.5 against a target with no item (`:6897`, `pbIsUnlosableItem` answering false for none); Gen 7's only when the target holds an item it can lose.
- **Bug Bite and Pluck** give a user with Klutz or under Embargo nothing from the berry (`:7048`); Gen 7's give it the berry's effect whatever.
- **Incinerate** burns the berry or gem past Sticky Hold (`:7082`); Gen 7's is stopped by it (`takeItem`).
- **Recycle** works while the user holds an item, replacing it (`:7101`, `:7108`); Gen 7's fails then.

**Do:**
- [ ] Play each as Showdown does in Gen 7.
- [ ] Add `z check` cases for each, and list them under [Package Design → Z's Own Effects](../../pkmn/games/z/explanation/package-design.md#zs-own-effects).

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; the `z check` cases.
- Human-run: none.
- Reuse: the `abilities` check's in-memory battle.
- Neighbors: none.
- Forbidden: a value written by hand.

**Touches:** `pkmn/games/z/src/z/package/ruby/`, `pkmn/games/z/src/z/harness/check.py`, `docs/pkmn/games/z/explanation/package-design.md`
**After:** Play Lock-On, Foresight, Miracle Eye, Helping Hand, Heal Block, Embargo and Bestow as official Gen 7

## Play the multi-hit and recoil moves, Secret Power, Wish, Synthesis and Heal Pulse as official Gen 7

From "Compare Z's move effects 080 to 0FF with Gen 7" (2026-12-12). These classes' hits, added effects and HP fractions differ from Gen 7's ([Changes to Official Data → Effect Classes](../../pkmn/games/z/reference/official-data.md#effect-classes)):
- **The two-to-five-hit moves** hit 2, 3, 4 or 5 times, 2, 2, 1 and 1 times in 6 (`083_PokeBattle_MoveEffects.rb:5407`); Gen 7's 35%, 35%, 15% and 15%.
- **Triple Kick** rolls accuracy for each hit under Skill Link (`:5385`, `!…SKILLLINK || !…LOADEDDICE`); Gen 7's Skill Link drops the roll.
- **Secret Power** under Misty Terrain lowers Special Attack only when it cannot (`:4376`), and under a terrain falls back to the battle environment's effect when the terrain's cannot land, and under Psychic Terrain always (`:4366`, `:4371`, `:4381`); Gen 7's plays only the terrain's under one: paralysis, sleep, −1 Special Attack or −1 Speed.
- **Brave Bird, Wood Hammer, Double-Edge, Volt Tackle and Flare Blitz** take 1/3 of the damage as recoil, rounded (`:7391`, `:7440`, `:7472`), 117 for a hit of 350; Gen 7's take 33/100, 116.
- **Wish** heals half the maximum HP rounded up (`:6215`); Gen 7's rounded down. **Synthesis, Moonlight and Morning Sun** heal a quarter under Strong Winds (`:6241`), and round 2/3, 1/4 and 1/2 down (`:6240`); Gen 7's heal a half under Delta Stream, and round ×2732/4096, ×0.25 and ×0.5 half down. **Heal Pulse** with Mega Launcher heals 3/4 rounded down (`:6443`); Gen 7's rounded half down.

**Do:**
- [ ] Play each as Showdown does in Gen 7; Secret Power's effects by battle environment, with no terrain, stay Z's.
- [ ] Add `z check` cases for each, and list them under [Package Design → Z's Own Effects](../../pkmn/games/z/explanation/package-design.md#zs-own-effects).

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; the `z check` cases.
- Human-run: none.
- Reuse: the package's Ash-Greninja hook on `PokeBattle_Move_0C0`; the `abilities` check's in-memory battle.
- Neighbors: "Play Dark Void, Relic Song, Corrosion, V-create, the one-hit KO moves and Earthquake as official Gen 7", which plays Twineedle's Corrosion; "Roll added effects and flinches with Shield Dust, Serene Grace, Stench and Disguise as official Gen 7", whose Serene Grace doubles Secret Power's chance.
- Forbidden: a value written by hand.

**Touches:** `pkmn/games/z/src/z/package/ruby/`, `pkmn/games/z/src/z/harness/check.py`, `docs/pkmn/games/z/explanation/package-design.md`
**After:** Play Natural Gift, Knock Off, Bug Bite, Pluck, Incinerate and Recycle as official Gen 7

## Play the Pledges, Aurora Veil, Gravity and the terrains as official Gen 7

From "Compare Z's move effects from 100 up with Gen 7" (2026-12-12). These field and side effects differ from Gen 7's ([Changes to Official Data → Effect Classes](../../pkmn/games/z/reference/official-data.md#effect-classes)):
- **Grass, Fire and Water Pledge** never combine: the line meant to mark the partner compares instead of setting, `attacker.pbPartner.effects[PBEffects::FirstPledge]==@function` (`083_PokeBattle_MoveEffects.rb:7767`, `:7867`, `:7967`), so the partner's Pledge hits alone and no sea of fire, swamp or rainbow forms; were they to combine, ×2, 160, with no STAB forced (`:7706`, `:7806`, `:7906`). Gen 7's combine at 150 with STAB forced, the second Pledge's type set by the pair, and set the sea of fire, swamp or rainbow for 4 turns.
- **Aurora Veil** sets Reflect and Light Screen, each only when it is not up, for 5 turns, Light Clay never giving 8 (`:10526`–`10529`); Gen 7's is its own side condition, 5 turns or 8 with Light Clay, failing only while it is up.
- **Gravity** is −2 to the target's evasion stage, lost against Foresight, Miracle Eye, Chip Away, Unaware and a −6 stage (`082_PokeBattle_Move.rb:619`–`625`); Gen 7's is ×6840/4096 on the accuracy whatever the stages.
- **Grassy Terrain** heals a Pokémon in Dig or Dive (`084_PokeBattle_Battle.rb:3688`); **Misty Terrain** does not stop confusion (`081_PokeBattle_BattlerEffects.rb:531`); **Psychic Terrain** stops a priority move against an ally (`080_PokeBattle_Battler.rb:2787`). Gen 7's heal and protect only a grounded Pokémon that is not semi-invulnerable, Misty Terrain stops confusion, and Psychic Terrain spares an ally's move.

**Do:**
- [ ] Play each as Showdown does in Gen 7; the sea of fire, swamp and rainbow through Z's own side effects where they match Gen 7's.
- [ ] Add `z check` cases for each, and list them under [Package Design → Z's Own Effects](../../pkmn/games/z/explanation/package-design.md#zs-own-effects).

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; the `z check` cases.
- Human-run: none.
- Reuse: the `abilities` check's in-memory battle.
- Neighbors: "Play Defog, Heal Bell, Aromatherapy, the Fusion moves and the status-doubled moves as official Gen 7", whose Defog clears screens Aurora Veil sets.
- Forbidden: a value written by hand.

**Touches:** `pkmn/games/z/src/z/package/ruby/`, `pkmn/games/z/src/z/harness/check.py`, `docs/pkmn/games/z/explanation/package-design.md`
**After:** Play the multi-hit and recoil moves, Secret Power, Wish, Synthesis and Heal Pulse as official Gen 7

## Play King's Shield, Spiky Shield, Baneful Bunker and Phantom Force as official Gen 7

From "Compare Z's move effects from 100 up with Gen 7" (2026-12-12). These protection classes differ from Gen 7's ([Changes to Official Data → Effect Classes](../../pkmn/games/z/reference/official-data.md#effect-classes)):
- **King's Shield, Spiky Shield and Baneful Bunker** double the odds against the next success in a row (`083_PokeBattle_MoveEffects.rb:9428`, `:9475`, `:10345`); Gen 7's triple them, one count shared with Protect, Detect, Quick Guard, Wide Guard and Endure.
- **King's Shield** lowers a contact attacker's Attack by 1 (`080_PokeBattle_Battler.rb:2830`); Gen 7's by 2.
- **Spiky Shield** hurts a Magic Guard attacker (`080_PokeBattle_Battler.rb:2842`); Gen 7's Magic Guard prevents it.
- **Phantom Force** doubles damage against and never misses a Pokémon that used Minimize (`083_PokeBattle_MoveEffects.rb:9522`, `:9523`); Gen 7's has no Minimize effect. It lifts protection as Feint and Shadow Force do (`:9515`); Gen 7's breaks it as they do (`breaksProtect`).

**Do:**
- [ ] Play each as Showdown does in Gen 7, the odds in the one count "Play Protect's odds, Feint, Shadow Force and Destiny Bond as official Gen 7" plays, and Phantom Force's protection breaking as that entry plays Feint's and Shadow Force's.
- [ ] Add `z check` cases for each, and list them under [Package Design → Z's Own Effects](../../pkmn/games/z/explanation/package-design.md#zs-own-effects).

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; the `z check` cases.
- Human-run: none.
- Reuse: the Protect odds and protection breaking "Play Protect's odds, Feint, Shadow Force and Destiny Bond as official Gen 7" adds; the `abilities` check's in-memory battle.
- Neighbors: "Play Spirit Shackle, Pollen Puff, Nuzzle, Dragon Rush, Heat Crash, Heavy Slam, Steam Eruption and the elemental fangs as official Gen 7", which plays the Minimize test (`tramplesMinimize?`) for Dragon Rush, Heat Crash and Heavy Slam.
- Forbidden: a value written by hand.

**Touches:** `pkmn/games/z/src/z/package/ruby/`, `pkmn/games/z/src/z/harness/check.py`, `docs/pkmn/games/z/explanation/package-design.md`
**After:** Play the Pledges, Aurora Veil, Gravity and the terrains as official Gen 7

## Play Strength Sap, Tearful Look, Toxic Thread, Venom Drench, Diamond Storm, Fell Stinger, Parting Shot and Rapid Spin as official Gen 7

From "Compare Z's move effects from 100 up with Gen 7" (2026-12-12). These classes' stat changes differ from Gen 7's ([Changes to Official Data → Effect Classes](../../pkmn/games/z/reference/official-data.md#effect-classes)):
- **Strength Sap, Tearful Look and Toxic Thread** lower the target's stats with the target as its own attacker (`083_PokeBattle_MoveEffects.rb:10291`, `:9914`, `:9918`, `:10726`, `:10744`), so the substitute, Mist, Clear Body, White Smoke, Hyper Cutter and Flower Veil do not stop them and Defiant and Competitive never trigger (`081_PokeBattle_BattlerEffects.rb:793`, `:805`); in Gen 7 the user is the source. **Strength Sap** heals against a target at −6 Attack (`:10289`); Gen 7's fails. **Toxic Thread** lowers Speed by 2 (`:10726`, `:10744`); Gen 7's by 1; and with Corrosion it poisons without `pbCanPoison?` (`:10728`, `:10747`), where Gen 7's Corrosion lifts only the Poison and Steel types' immunity.
- **Venom Drench** lowers the stats of a foe that is not poisoned: `next if !i.status==PBStatuses::POISON` is always false (`:9113`); Gen 7's only a poisoned or badly poisoned target.
- **Diamond Storm** raises Defense by 1, rolled for each target (`:8841`, `:881`–`884`); Gen 7's by 2, rolled once per move.
- **Fell Stinger** raises Attack by 2 (`:9620`); Gen 7's by 3.
- **Parting Shot** switches the user out when neither stat drops, Soundproof included (`:9640`–`:9652`); Gen 7's does not, and fails against Soundproof.
- **Rapid Spin** raises the user's Speed by 1 (`:8191`); Gen 7's does not (the Gen 7 mod's `secondary: undefined`; `@pkmn/dex` 0.10.11 keeps Gen 8's boost in its data, so read Showdown's server code here).

**Do:**
- [ ] Play each as Showdown does in Gen 7.
- [ ] Add `z check` cases for each, and list them under [Package Design → Z's Own Effects](../../pkmn/games/z/explanation/package-design.md#zs-own-effects).

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; the `z check` cases.
- Human-run: none.
- Reuse: the `abilities` check's in-memory battle; the Corrosion poisoning "Play Dark Void, Relic Song, Corrosion, V-create, the one-hit KO moves and Earthquake as official Gen 7" plays.
- Neighbors: "Play Dark Void, Relic Song, Corrosion, V-create, the one-hit KO moves and Earthquake as official Gen 7".
- Forbidden: a value written by hand.

**Touches:** `pkmn/games/z/src/z/package/ruby/`, `pkmn/games/z/src/z/harness/check.py`, `docs/pkmn/games/z/explanation/package-design.md`
**After:** Play King's Shield, Spiky Shield, Baneful Bunker and Phantom Force as official Gen 7

## Play Smack Down, Thousand Arrows, Flying Press, Telekinesis, Rage Powder and the draining moves as official Gen 7

From "Compare Z's move effects from 100 up with Gen 7" (2026-12-12). These classes' grounding, effectiveness and heals differ from Gen 7's ([Changes to Official Data → Effect Classes](../../pkmn/games/z/reference/official-data.md#effect-classes)):
- **Smack Down and Thousand Arrows** deal ×2 against a target in Fly or Bounce (`083_PokeBattle_MoveEffects.rb:8564`–`8569`) and ground every target they damage (`:8577`–`8578`); Gen 7's deal no ×2 and ground only a Flying type, a Levitate holder, or one under Magnet Rise, Telekinesis, Fly or Bounce. **Thousand Arrows** against a Flying type counts its other type (`082_PokeBattle_Move.rb:545`–`549`); Gen 7's is neutral on an ungrounded Flying type.
- **Flying Press** is usable under Gravity (no `unusableInGravity?`, `:9229`) and applies Flying's effectiveness as a damage multiplier (`:9230`–`9235`), so Expert Belt, Tinted Lens, Filter, Solid Rock and the message read Fighting's alone; Gen 7's is blocked by Gravity and adds Flying's effectiveness to the move's.
- **Telekinesis** works on Diglett, Dugtrio, Sandygast, Palossand and Mega Gengar (`:8532`); Gen 7's fails on them.
- **Rage Powder** draws a foe immune to powder (`080_PokeBattle_Battler.rb:2549`–`2554`); Gen 7's does not draw a Grass type, Overcoat or Safety Goggles.
- **Absorb, Mega Drain, Giga Drain, Leech Life, Horn Leech, Drain Punch, Parabolic Charge, Dream Eater, Draining Kiss and Oblivion Wing** round their heal down (`:6376`, `:6406`, `:9593`); Gen 7's round half up.

**Do:**
- [ ] Play each as Showdown does in Gen 7.
- [ ] Add `z check` cases for each, and list them under [Package Design → Z's Own Effects](../../pkmn/games/z/explanation/package-design.md#zs-own-effects).

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; the `z check` cases.
- Human-run: none.
- Reuse: the `abilities` check's in-memory battle.
- Neighbors: "Play Heatproof, Liquid Ooze, Multitype, Pickup, Shed Skin, Truant and the weather heals as official Gen 7", whose Liquid Ooze turns the same heals.
- Forbidden: a value written by hand.

**Touches:** `pkmn/games/z/src/z/package/ruby/`, `pkmn/games/z/src/z/harness/check.py`, `docs/pkmn/games/z/explanation/package-design.md`
**After:** Play Strength Sap, Tearful Look, Toxic Thread, Venom Drench, Diamond Storm, Fell Stinger, Parting Shot and Rapid Spin as official Gen 7

## Play Stockpile, Future Sight, Sucker Punch, After You, Quash, Last Resort, Trick-or-Treat and Forest's Curse as official Gen 7

From "Compare Z's move effects from 100 up with Gen 7" (2026-12-12). These classes' conditions differ from Gen 7's ([Changes to Official Data → Effect Classes](../../pkmn/games/z/reference/official-data.md#effect-classes)):
- **Spit Up** ends Stockpile and lowers what it raised only after dealing damage (`083_PokeBattle_MoveEffects.rb:8318`, `080_PokeBattle_Battler.rb:3183`); **Swallow** rounds its quarter down (`:8362`), and at full HP with neither stat raised by Stockpile fails and keeps the stockpile (`:8368`–`8370`). Gen 7's end Stockpile whatever the outcome, and Swallow rounds half down.
- **Future Sight and Doom Desire** fail when their user has fainted (`084_PokeBattle_Battle.rb:3546`, `:3553`); Gen 7's still hit.
- **Sucker Punch** fails against Me First (`:8428`); Gen 7's counts it as an attack.
- **After You and Quash** work in a single battle (`:8604`, `:8629`), and quashed Pokémon move in Speed order (`084_PokeBattle_Battle.rb:3306`–`3311`); Gen 7's fail in one, and move quashed Pokémon in the order they were quashed.
- **Last Resort** works for a user that does not know it (`:8774`); Gen 7's fails.
- **Trick-or-Treat and Forest's Curse** fail on a Multitype holder (`:9180`, `:9210`), and Forest's Curse on a target under Leech Seed (`:9205`); Gen 7's do not.

**Do:**
- [ ] Play each as Showdown does in Gen 7.
- [ ] Add `z check` cases for each, and list them under [Package Design → Z's Own Effects](../../pkmn/games/z/explanation/package-design.md#zs-own-effects).

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; the `z check` cases.
- Human-run: none.
- Reuse: the `abilities` check's in-memory battle.
- Neighbors: "Copy stats and change types with Shell Smash, Belly Drum, Psych Up, Transform, Mimic and the type-changing moves as official Gen 7", whose type changes take the same Multitype test.
- Forbidden: a value written by hand.

**Touches:** `pkmn/games/z/src/z/package/ruby/`, `pkmn/games/z/src/z/harness/check.py`, `docs/pkmn/games/z/explanation/package-design.md`
**After:** Play Smack Down, Thousand Arrows, Flying Press, Telekinesis, Rage Powder and the draining moves as official Gen 7

## Play the protect, Magic Coat, Snatch, Mirror Move and powder flags as official Gen 7

From "Compare Z's move flags, targets and critical-hit ratios with Gen 7" (2026-12-12). Z's move-use tests read Z's own flags in `PBS/moves.txt`, which the package leaves as shipped, and these differ from Gen 7's ([Changes to Official Data → Flags, Targets and Critical-Hit Ratios](../../pkmn/games/z/reference/official-data.md#flags-targets-and-critical-hit-ratios)):
- **Protect** and the other protections (`080_PokeBattle_Battler.rb:2762`–`2849`, flag `b`) stop Bestow, Block, Mean Look, Roar and Whirlwind, and do not stop Memento. In Gen 7 it is the other way round (`protect`).
- **Magic Coat and Magic Bounce** (`:2583`, flag `c`) do not reflect Trick-or-Treat or Confide. Gen 7's reflect both (`reflectable`).
- **Snatch** (`:2451`, `:2565`, flag `d`) takes Misty Terrain and Trick-or-Treat, and does not take Aqua Ring. In Gen 7 it is the other way round (`snatch`).
- **Mirror Move** (`083_PokeBattle_MoveEffects.rb:4710`, flag `e`) fails on Chatter, Feather Dance, Feint, Trick-or-Treat, Venom Drench, Eerie Impulse, Noble Roar and Strength Sap, and copies Belch. In Gen 7 it is the other way round (`mirror`).
- **Grass types, Overcoat and Safety Goggles** (`080_PokeBattle_Battler.rb:2862`, flag `l`) stop Telekinesis and do not stop Cotton Spore, and Overcoat and Safety Goggles stop Leech Seed, to which a Grass type is immune either way. Gen 7's `powder` is Cotton Spore's and not theirs.

**Do:**
- [ ] Give every official Gen 1–7 move Gen 7's `protect`, `reflectable`, `snatch`, `mirror` and `powder` as Z's flags `b`, `c`, `d`, `e` and `l`. Read them from `@pkmn/dex` as the build reads it into the data file, and set them where the package overwrites `PBMoveData`, so that every test above reads them, Mirror Move's read of the move data included.
- [ ] Add `z check` cases for each move above, and list them under [Package Design → Z's Own Effects](../../pkmn/games/z/explanation/package-design.md#zs-own-effects).

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; the `z check` cases.
- Human-run: none.
- Reuse: `official.py`'s reading of `@pkmn/dex`; `ZOfficial.apply_move`; the official contact flag as "Compare Z's contact flags with Gen 7" plays it.
- Neighbors: "Aim moves with Lightning Rod, Storm Drain, Magic Bounce, Pressure and Protean as official Gen 7", whose Magic Bounce reads `c`; "Play Smack Down, Thousand Arrows, Flying Press, Telekinesis, Rage Powder and the draining moves as official Gen 7", whose Rage Powder tests the same powder immunity; "Play King's Shield, Spiky Shield, Baneful Bunker and Phantom Force as official Gen 7", which works in the same protection tests that `b` feeds.
- Forbidden: a value written by hand.

**Touches:** `pkmn/games/z/src/z/package/official.py`, `pkmn/games/z/src/z/package/sources.py`, `pkmn/games/z/src/z/package/data/official.json`, `pkmn/games/z/src/z/package/ruby/z_official.rb`, `pkmn/games/z/src/z/harness/check.py`, `docs/pkmn/games/z/explanation/package-design.md`
**After:** Play Stockpile, Future Sight, Sucker Punch, After You, Quash, Last Resort, Trick-or-Treat and Forest's Curse as official Gen 7

## Play the biting, pulse and bomb flags and the high critical-hit ratio as official Gen 7

From "Compare Z's move flags, targets and critical-hit ratios with Gen 7" (2026-12-12). Z's damage and critical-hit tests in `082_PokeBattle_Move.rb` read Z's own flags, and these differ from Gen 7's ([Changes to Official Data → Flags, Targets and Critical-Hit Ratios](../../pkmn/games/z/reference/official-data.md#flags-targets-and-critical-hit-ratios)):
- **Strong Jaw** (`:842`, flag `i`) raises Bug Bite's power ×1.5. Gen 7's Bug Bite has no `bite`. Z also gives `i` to 17 healing status moves, which no official test reaches.
- **Mega Launcher** (`:845`, flag `m`) raises Flash Cannon's power and not Origin Pulse's. In Gen 7 it is the other way round (`pulse`).
- **Bulletproof** (`:489`, flag `n`) does not stop Barrage or Pollen Puff. Gen 7's stops both (`bullet`).
- **Twineedle, Drill Peck and Spirit Shackle** carry `h`, one critical-hit stage more (`:706`). Gen 7's have `critRatio` 1.

**Do:**
- [ ] Give every official Gen 1–7 move Gen 7's `bite`, `punch`, `sound`, `pulse` and `bullet` as Z's flags `i`, `j`, `k`, `m` and `n`, and `h` where its `critRatio` is 2. Read them from `@pkmn/dex` as the build reads it, the way "Play the protect, Magic Coat, Snatch, Mirror Move and powder flags as official Gen 7" sets its flags. `j` and `k` differ on no move that reaches a test.
- [ ] Add `z check` cases for Bug Bite, Flash Cannon, Origin Pulse, Barrage, Pollen Puff and the three critical-hit stages, and list them under [Package Design → Z's Own Effects](../../pkmn/games/z/explanation/package-design.md#zs-own-effects).

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; the `z check` cases.
- Human-run: none.
- Reuse: the flags the entry before sets; the package's critical-hit chance ([Package Design → Z's Own Effects](../../pkmn/games/z/explanation/package-design.md#zs-own-effects)); the `abilities` check's in-memory battle.
- Neighbors: "Play Spirit Shackle, Pollen Puff, Nuzzle, Dragon Rush, Heat Crash, Heavy Slam, Steam Eruption and the elemental fangs as official Gen 7", which plays those two moves' effects.
- Forbidden: a value written by hand.

**Touches:** `pkmn/games/z/src/z/package/official.py`, `pkmn/games/z/src/z/package/sources.py`, `pkmn/games/z/src/z/package/data/official.json`, `pkmn/games/z/src/z/package/ruby/z_official.rb`, `pkmn/games/z/src/z/harness/check.py`, `docs/pkmn/games/z/explanation/package-design.md`
**After:** Play the protect, Magic Coat, Snatch, Mirror Move and powder flags as official Gen 7

## Roll King's Rock and Razor Fang on Gen 7's moves

From "Compare Z's move flags, targets and critical-hit ratios with Gen 7" (2026-12-12). Z rolls King's Rock and Razor Fang on a move carrying its flag `f` (`080_PokeBattle_Battler.rb:3285`–`3286`). Gen 7's add a 10% flinch to every move that is not a status move, unless one of the move's secondaries already flinches (Showdown's `data/items.ts`, `kingsrock` and `razorfang`). The two differ on 115 moves ([Changes to Official Data → Flags, Targets and Critical-Hit Ratios](../../pkmn/games/z/reference/official-data.md#flags-targets-and-critical-hit-ratios)):
- Z rolls them on top of the move's own flinch for Dark Pulse, Dragon Rush, Twister, Thunder Fang, Rolling Kick, Fire Fang, Sky Attack, Air Slash, Ice Fang, Snore, Zen Headbutt, Iron Head, Waterfall and Zing Zap.
- Z does not roll them on 98 damaging moves on which Gen 7's do. The page lists them.
- Parting Shot's and Noble Roar's `f` does nothing, since they deal no damage. Double Iron Bash already plays Gen 7's rule through the package's class E00.

**Do:**
- [ ] Set Z's flag `f` on every official Gen 1–7 move by Gen 7's rule, from `@pkmn/dex`'s `category` and `secondaries` as the build reads them, the way the flag entries before set theirs.
- [ ] Add `z check` cases for a move of each kind, and list them under [Package Design → Z's Own Effects](../../pkmn/games/z/explanation/package-design.md#zs-own-effects).

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; the `z check` cases.
- Human-run: none.
- Reuse: the flags the entries before set; `official.py`'s reading of `secondaries`; the `abilities` check's in-memory battle.
- Neighbors: "Roll added effects and flinches with Shield Dust, Serene Grace, Stench and Disguise as official Gen 7", which plays King's Rock's 10% and Serene Grace's doubling of it on the same roll (`080_PokeBattle_Battler.rb:3281`–`3314`).
- Forbidden: a value written by hand.

**Touches:** `pkmn/games/z/src/z/package/official.py`, `pkmn/games/z/src/z/package/sources.py`, `pkmn/games/z/src/z/package/data/official.json`, `pkmn/games/z/src/z/package/ruby/z_official.rb`, `pkmn/games/z/src/z/harness/check.py`, `docs/pkmn/games/z/explanation/package-design.md`
**After:** Play the biting, pulse and bomb flags and the high critical-hit ratio as official Gen 7

## Aim Cotton Spore, Razor Wind, Venom Drench, Thousand Arrows, Curse and Nature Power as official Gen 7

From "Compare Z's move flags, targets and critical-hit ratios with Gen 7" (2026-12-12). These moves' targets in Z play differently from Gen 7's, in a double battle only ([Changes to Official Data → Flags, Targets and Critical-Hit Ratios](../../pkmn/games/z/reference/official-data.md#flags-targets-and-critical-hit-ratios)):
- **Cotton Spore, Razor Wind, Venom Drench and Thousand Arrows** are `SingleNonUser` (00) in Z and hit only the foe chosen. Wide Guard (`080_PokeBattle_Battler.rb:2798`) does not stop Razor Wind or Thousand Arrows. Gen 7's are `allAdjacentFoes` and hit both foes.
- **Curse**, used by a Ghost type, hits the foe opposite the user (`080_PokeBattle_Battler.rb:2475`). Gen 7's hits the foe chosen, or a random one when none is.
- **Nature Power** has no target in Z (`NoTarget`, 01), so the move it calls hits a random foe (`083_PokeBattle_MoveEffects.rb:4887`). Gen 7's calls the move on the foe chosen.

**Do:**
- [ ] Give the four moves Gen 7's target, read from `@pkmn/dex`'s `target` as the build reads it, through the `PBTargets` value the page pairs with it, set where the package overwrites `PBMoveData`.
- [ ] Play Curse's and Nature Power's targets as Showdown does in Gen 7.
- [ ] Add `z check` cases in a double battle, and list them under [Package Design → Z's Own Effects](../../pkmn/games/z/explanation/package-design.md#zs-own-effects).

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; the `z check` cases.
- Human-run: none.
- Reuse: `ZOfficial.apply_move`; the `abilities` check's in-memory battle.
- Neighbors: "Play Strength Sap, Tearful Look, Toxic Thread, Venom Drench, Diamond Storm, Fell Stinger, Parting Shot and Rapid Spin as official Gen 7" and "Play Smack Down, Thousand Arrows, Flying Press, Telekinesis, Rage Powder and the draining moves as official Gen 7", which play Venom Drench's and Thousand Arrows' effects. Z's Wide Guard test also asks for a damaging move (`080_PokeBattle_Battler.rb:2798`, `!pbIsStatus?`), so it still lets Cotton Spore and Venom Drench through once they hit both foes; that is Wide Guard's own condition, not this entry's.
- Forbidden: a value written by hand.

**Touches:** `pkmn/games/z/src/z/package/official.py`, `pkmn/games/z/src/z/package/sources.py`, `pkmn/games/z/src/z/package/data/official.json`, `pkmn/games/z/src/z/package/ruby/`, `pkmn/games/z/src/z/harness/check.py`, `docs/pkmn/games/z/explanation/package-design.md`
**After:** Roll King's Rock and Razor Fang on Gen 7's moves

## Play Zen Mode as official Gen 7

From "Compare the abilities Z's battler code tests with Gen 7" (2026-12-12). Z's Zen Mode does nothing: no battle code changes a form for it, and Z's Darmanitan has no Zen form, its form 1 being the Galarian one ([Species and Forms](../../pkmn/games/z/reference/species.md)). Gen 7's turns Darmanitan into its Zen form (Fire/Psychic, its own stats) at the end of a turn at half its HP or below, and back above half ([Changes to Official Data → Ability Effects](../../pkmn/games/z/reference/official-data.md#ability-effects)).

**Do:**
- [ ] Give Darmanitan its official Zen form in a battle, with the form's types and stats from `@pkmn/dex` as the build reads them, and change into and out of it as Showdown does in Gen 7, as the package's Schooling and Shields Down do ([Package Design → Added Abilities](../../pkmn/games/z/explanation/package-design.md#added-abilities), step 7).
- [ ] Add `z check abilities` cases, and list it under [Package Design → Z's Own Effects](../../pkmn/games/z/explanation/package-design.md#zs-own-effects).

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; `z check abilities`.
- Human-run: the Zen form drawn in a battle.
- Reuse: `ZAbilities.change_form`; `official.py`'s form pairing.
- Neighbors: none.
- Forbidden: a value written by hand.

**Touches:** `pkmn/games/z/src/z/package/ruby/z_abilities.rb`, `pkmn/games/z/src/z/package/official.py`, `pkmn/games/z/src/z/package/sources.py`, `pkmn/games/z/src/z/package/data/official.json`, `pkmn/games/z/src/z/harness/check.py`, `docs/pkmn/games/z/explanation/package-design.md`
**After:** Aim Cotton Spore, Razor Wind, Venom Drench, Thousand Arrows, Curse and Nature Power as official Gen 7

**Needs the author:**
- Z has no form or sprite for Zen Darmanitan (its form 1 is Galarian): add it as a new form number with sprites the install generates from the game's own files, as Minior's Cores are (recommended, so the ability plays as in Gen 7), or leave Zen Mode without effect and record it under Package Design → What Still Cannot Match?
- The owner noted (2026-12-12) that Añil's files show how to recreate a Pokémon's files: Añil's game holds Darmanitan's forms (`pkmn/games/anil/game/base/es-v4.14/Graphics/Pokemon/Front/DARMANITAN_1.png` to `_3`, and its follower graphics). The install generates new graphics only from Z's own files (`pkmn/games/z/CLAUDE.md`), so drawing Zen Darmanitan from Añil's is a third option for the owner to allow, not one this entry may take by itself.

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
**After:** Skip what follows a hit under Sheer Force, Pickpocket, Berserk and Magician as official Gen 7; Roll added effects and flinches with Shield Dust, Serene Grace, Stench and Disguise as official Gen 7; Switch in with Download, Illuminate, Imposter, Forecast and the weather abilities as official Gen 7; Order moves with Prankster, Gale Wings and Queenly Majesty as official Gen 7; Aim moves with Lightning Rod, Storm Drain, Magic Bounce, Pressure and Protean as official Gen 7; Switch out with Emergency Exit as official Gen 7; Play Klutz, Soundproof's uproar and Water Bubble's cure as official Gen 7; Halve Speed under paralysis and hit itself in confusion as official Gen 7; Play Early Bird, Flower Veil, Infiltrator, Soundproof's sleep and Synchronize as official Gen 7; Play Heatproof, Liquid Ooze, Multitype, Pickup, Shed Skin, Truant and the weather heals as official Gen 7; Play freeze as official Gen 7; Deal hail and poison damage as official Gen 7; Compare Z's contact flags with Gen 7; Play Spirit Shackle, Pollen Puff, Nuzzle, Dragon Rush, Heat Crash, Heavy Slam, Steam Eruption and the elemental fangs as official Gen 7; Play Dark Void, Relic Song, Corrosion, V-create, the one-hit KO moves and Earthquake as official Gen 7; Play Defog, Heal Bell, Aromatherapy, the Fusion moves and the status-doubled moves as official Gen 7; Copy stats and change types with Shell Smash, Belly Drum, Psych Up, Transform, Mimic and the type-changing moves as official Gen 7; Play the power of Round, Payback, Weather Ball, Solar Beam, Electro Ball, Gyro Ball, Crush Grip, Fury Cutter, Present and Magnitude as official Gen 7; Play Hidden Power as official Gen 7; Play Protect's odds, Feint, Shadow Force and Destiny Bond as official Gen 7; Play Disable, Taunt, Encore, Sleep Talk and Assist as official Gen 7; Play Lock-On, Foresight, Miracle Eye, Helping Hand, Heal Block, Embargo and Bestow as official Gen 7; Play Natural Gift, Knock Off, Bug Bite, Pluck, Incinerate and Recycle as official Gen 7; Play the multi-hit and recoil moves, Secret Power, Wish, Synthesis and Heal Pulse as official Gen 7; Enforce the Mega Evolution switch and one of each competitive item; Build each player's game on the site; Sync the game with the site; Apply the site's settings in a running game; Update the game by itself; Report El Arma Definitiva, the Pokémon League and the credits; Keep milestone saves and snapshots for series 2; Score series 2's battles and run its cup on the site; Keep the calc and matchups away from rivals in series 2; Play the Pledges, Aurora Veil, Gravity and the terrains as official Gen 7; Play King's Shield, Spiky Shield, Baneful Bunker and Phantom Force as official Gen 7; Play Strength Sap, Tearful Look, Toxic Thread, Venom Drench, Diamond Storm, Fell Stinger, Parting Shot and Rapid Spin as official Gen 7; Play Smack Down, Thousand Arrows, Flying Press, Telekinesis, Rage Powder and the draining moves as official Gen 7; Play Stockpile, Future Sight, Sucker Punch, After You, Quash, Last Resort, Trick-or-Treat and Forest's Curse as official Gen 7; Play the protect, Magic Coat, Snatch, Mirror Move and powder flags as official Gen 7; Play the biting, pulse and bomb flags and the high critical-hit ratio as official Gen 7; Roll King's Rock and Razor Fang on Gen 7's moves; Aim Cotton Spore, Razor Wind, Venom Drench, Thousand Arrows, Curse and Nature Power as official Gen 7
