# Series 2 — Tasks

Series 2's work after its questions were settled and the group accepted them on 2026-12-10, updated as it is worked on. **Done:** the rulebook, its points and its settings ([Series 2 Rules](../../pkmn/series/2/reference/rules.md)); the game facts behind them checked in game ([Story and Fights](../../pkmn/games/z/reference/story.md), [Shinies](../../pkmn/games/z/reference/shinies.md), [Species and Forms](../../pkmn/games/z/reference/species.md), [Mega Evolution](../../pkmn/games/z/reference/mega-evolution.md), [Items and Shops](../../pkmn/games/z/reference/items.md), [Challenge Modes](../../pkmn/games/z/reference/modes.md), [Randomizer](../../pkmn/games/z/reference/randomizer.md), [Saves](../../pkmn/games/z/reference/saves.md)), with how Z changes official species, moves and learnsets ([Changes to Official Data](../../pkmn/games/z/reference/official-data.md), [Changes to Official Learnsets](../../pkmn/games/z/reference/official-learnsets.md)); the package scoped ([Discovery → The Package's Build](discovery.md#the-packages-build)) and the rules held as settings on the site, which the package ships as its default settings file ([The pkmn Site → Series](../../pkmn/site/explanation/site.md#series), "Settings"); and the package itself, as far as Package Design's "Built so far" goes: the new game set up for series 2 with no mode menu, official Gen 7 species and move data, the fixed draw and random pools, the Nuzlocke, captures, nicknames, the strong-Pokémon limit, level caps, autosave, shops, gym rewards and shinies ([Package Design](../../pkmn/games/z/explanation/package-design.md)). For battle effects, Z's ability tests in its move, battler, effects and round code and its move classes 000 to 0FF are compared with Showdown's Gen 7 ([Changes to Official Data → Ability Effects](../../pkmn/games/z/reference/official-data.md#ability-effects), [Effect Classes](../../pkmn/games/z/reference/official-data.md#effect-classes)), and the package plays Gen 7's for the abilities and the critical-hit chance [Package Design → Z's Own Effects](../../pkmn/games/z/explanation/package-design.md#zs-own-effects) lists. **Left, in this order:** one chain of fixes, each playing a group of the differences found as Showdown's Gen 7; the Mega Evolution switch and one of each competitive item, from the settings; the site's share (each player's build, the sync, the settings and updates reaching a running game, the finale's events, milestone saves, the run's and the battles' points, the feed, the maps, series 2's Showdown format and the calc limits); and last, the package played through the whole game. Waiting on the author: the admin's tools for a player's game (Zen Mode's missing form was answered on 2026-12-13). What is settled and the evidence behind it are in [Discovery](discovery.md); the meeting's own words are in [Discovery → The Meeting of 2026-12-10](discovery.md#the-meeting-of-2026-12-10).

## Leave Rapid Spin out of Sheer Force as official Gen 7

From "Play Strength Sap, Tearful Look, Toxic Thread, Venom Drench, Diamond Storm, Fell Stinger, Parting Shot and Rapid Spin as official Gen 7" (2026-12-13). `data/official.json` lists `RAPIDSPIN` in `sheer_force_moves` and `self_effect_moves`, because `z.package.official` builds them from `@pkmn/dex` 0.10.11's Gen 7 moves, which keep Gen 8's `secondary` (Speed +1) where Showdown's Gen 7 mod sets `secondary: undefined` (`data/mods/gen7/moves.ts`). So a Sheer Force user's Rapid Spin gets ×5325/4096 power and skips Life Orb in the package (`z_abilities.rb`, `sheer_force_move?`), where Gen 7's has no secondary and Sheer Force does nothing to it. The `abilities` check's Sheer Force case lists Rapid Spin as boosted.

**Do:**
- [ ] Build `sheer_force_moves` and `self_effect_moves` from Showdown's Gen 7 moves as the server plays them, so that a Gen 7 mod's `secondary: undefined` removes a later generation's secondary, without writing any move by hand; check whether any other move is affected the same way.
- [ ] Rebuild `data/official.json`, update the `abilities` check's Sheer Force expectations, and update [Package Design](../../pkmn/games/z/explanation/package-design.md) where it lists the moves.

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; the `z check` cases (`abilities`, `official`).
- Human-run: none.
- Reuse: `official.py`'s reading of `@pkmn/dex` and the pinned Showdown server.
- Neighbors: none.
- Forbidden: a value written by hand.

**Touches:** `pkmn/games/z/src/z/package/official.py`, `pkmn/games/z/src/z/package/data/official.json`, `pkmn/games/z/src/z/harness/check.py`, `docs/pkmn/games/z/explanation/package-design.md`

## Play Liquid Ooze and Big Root on the draining moves as official Gen 7

From "Play Smack Down, Thousand Arrows, Flying Press, Telekinesis, Rage Powder and the draining moves as official Gen 7" (2026-12-13). The package's draining moves (classes 0DD, 0DE and 14F, `ZOfficial.drain` in `z_official.rb`) keep Z's Liquid Ooze and Big Root steps, which differ from Showdown's Gen 7 in ways [Changes to Official Data](../../pkmn/games/z/reference/official-data.md) does not record:
- **Liquid Ooze and Magic Guard:** Z's drain takes the amount from a Magic Guard user with `pbReduceHP` (`083_PokeBattle_MoveEffects.rb:6378`, `:6408`, `:9595`). Showdown's Liquid Ooze deals it as the ability's damage (`onSourceTryHeal`, `this.damage`), which Magic Guard stops, and the heal is still cancelled.
- **Liquid Ooze on a holder the hit knocks out:** Z's `hasWorkingAbility(:LIQUIDOOZE)` is false at 0 HP (`080_PokeBattle_Battler.rb:668`), so the user is healed. Showdown's holder is still active, not yet `fainted`, when `spreadDamage` drains (`sim/battle.ts:2187`–`2189`), so its `onSourceTryHeal` runs and the user is hurt. Confirm this on the pinned server.
- **Big Root:** Z raises the drain ×1.3, rounded down. Showdown's `onTryHeal` uses `chainModify([5324, 4096])`, rounded half down by `modify` (3 heals 4 there and 3 in Z). Official Data lists Big Root's step as not compared.

**Do:**
- [ ] Compare each on the pinned Showdown server and record what differs under Changes to Official Data.
- [ ] Play each as Showdown does in Gen 7.
- [ ] Add `z check` cases for each, beside the `abilities` check's DRAIN cases, and list them under [Package Design → Z's Own Effects](../../pkmn/games/z/explanation/package-design.md#zs-own-effects), item 39.

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; the `z check` cases (`abilities` whole).
- Human-run: none.
- Reuse: the `abilities` check's `drain_hit`; `ZOfficial.drain` and `ZOfficial.sapped`; `ZAbilities.ooze_guarded?` for Leech Seed's Magic Guard.
- Neighbors: "Play Strength Sap, Tearful Look, Toxic Thread, Venom Drench, Diamond Storm, Fell Stinger, Parting Shot and Rapid Spin as official Gen 7", whose Strength Sap heal uses the same Big Root step.
- Forbidden: a value written by hand.

**Touches:** `pkmn/games/z/src/z/package/ruby/`, `pkmn/games/z/src/z/harness/check.py`, `docs/pkmn/games/z/explanation/package-design.md`, `docs/pkmn/games/z/reference/official-data.md`
**After:** Leave Rapid Spin out of Sheer Force as official Gen 7

## Make Sucker Punch fail against a recharging target as official Gen 7

From "Play Stockpile, Future Sight, Sucker Punch, After You, Quash, Last Resort, Trick-or-Treat and Forest's Curse as official Gen 7" (2026-12-13). Showdown's Gen 7 Sucker Punch fails against a target that must recharge (`onTry`, `target.volatiles['mustrecharge']`). Z keeps a recharging battler's last round's choice, its attack, since `pbCanShowCommands?` is false while `HyperBeam` is above 0 (`084_PokeBattle_Battle.rb:3001`, `:934`), so class 116's test of the chosen move (the package's `pbMoveFailed`) lets Sucker Punch hit it. [Changes to Official Data → Effect Classes](../../pkmn/games/z/reference/official-data.md#effect-classes) still lists this case as "Not compared"; [Package Design → Z's Own Effects](../../pkmn/games/z/explanation/package-design.md#zs-own-effects) item 40 says it is left as Z's.

**Do:**
- [ ] Make class 116's `pbMoveFailed` fail when the target's `HyperBeam` is above 0, as Showdown's `mustrecharge` test does.
- [ ] Move the case out of official-data.md's "Not compared" list into the Effect Classes Sucker Punch row, and update item 40's Sucker Punch bullet.
- [ ] Add a "recharging" case to the `abilities` check's Sucker Punch cases (`MOVE_SUCKER_CASES`).

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; `z check abilities`.
- Human-run: none.
- Reuse: the `SUCKER_PUNCH` cases of the abilities check.
- Neighbors: none.
- Forbidden: a value written by hand.

**Touches:** `pkmn/games/z/src/z/package/ruby/z_official.rb`, `pkmn/games/z/src/z/harness/check.py`, `docs/pkmn/games/z/explanation/package-design.md`, `docs/pkmn/games/z/reference/official-data.md`
**After:** Play Liquid Ooze and Big Root on the draining moves as official Gen 7

## Give a danced and a bounced move their Gen 7 priority

Found by the validator of "Give a called move its caller's priority as official Gen 7" (2026-12-13). Showdown's Gen 7 Dancer uses the move through `runMove`, which makes the dancer's own copy the active move, so it has its own base priority with no Prankster, Gale Wings or Triage raise and is not Prankster-boosted (`sim/battle-actions.ts` `runMove`, `setActiveMove`; Prankster sets `pranksterBoosted` only in `onModifyPriority`). Magic Coat and Magic Bounce send a move back through `useMove`, so it takes the priority of the move sent back (`useMoveInner`: `move.priority = this.battle.activeMove.priority`), with only `pranksterBoosted` withheld when it `hasBounced`. The package's Dancer (`pbUseMoveSimple`, [Package Design → Added Abilities](../../pkmn/games/z/explanation/package-design.md#added-abilities), step 6) and Z's Magic Coat and Magic Bounce, which swap the user inside one `pbUseMove` (`080_PokeBattle_Battler.rb:2584`–`:2602`), keep Z's own priority with the dancer's or sender's raises in `pbSuccessCheck` (`:2769`), and `ZAbilities.prankster_boosted?` boosts a Prankster dancer's status move. So a Prankster dancer's Feather Dance is stopped by Quick Guard, Psychic Terrain, Queenly Majesty and Dazzling and fails against a Dark-type foe, where Showdown's is not stopped and does not fail; a Prankster Taunt bounced back is not stopped where Showdown stops it ([Package Design → Z's Own Effects](../../pkmn/games/z/explanation/package-design.md#zs-own-effects), item 45, last sentence).

**Do:**
- [ ] Give a danced move its own priority with no raise and no Prankster boost, and a bounced move the priority of the move sent back, in the success check, as Showdown does in Gen 7.
- [ ] Add `z check abilities` cases, and update item 45 of [Package Design → Z's Own Effects](../../pkmn/games/z/explanation/package-design.md#zs-own-effects) and Dancer's step 6.

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; `z check abilities`.
- Human-run: none.
- Reuse: `ZAbilities.calling`, `ZAbilities.called_during` and the `CALLED_PRIORITY` cases; `ZAbilities.prankster_boosted?`; the `abilities` check's in-memory battle.
- Neighbors: "Send a bounced spread move at the right Pokémon as official Gen 7".
- Forbidden: a value written by hand.

**Touches:** `pkmn/games/z/src/z/package/ruby/z_abilities.rb`, `pkmn/games/z/src/z/harness/check.py`, `docs/pkmn/games/z/explanation/package-design.md`
**After:** Make Sucker Punch fail against a recharging target as official Gen 7

## Let Protect and a semi-invulnerable foe go before Magic Coat and Magic Bounce as official Gen 7

Found by the validator of "Send a bounced spread move at the right Pokémon as official Gen 7" (2026-12-13). Z sends a move back in `pbChangeTarget` (`080_PokeBattle_Battler.rb:2583`–`2602`, and the package's spread bounce in `ZAbilities.spread_bounces`, which uses the same test), before `pbSuccessCheck` tests the protections (`:2762`–`2849`) and a semi-invulnerable target. After the swap those tests read the original user, so a Magic Bounce or Magic Coat foe that is protecting, or that is in Fly, Dig, Dive, Bounce, Shadow Force, Phantom Force or Sky Drop, still sends the move back. In Showdown's Gen 7, `hitStepInvulnerabilityEvent` runs before `hitStepTryHitEvent`, Protect's `onTryHit` has priority 3, above Magic Coat's 2 and Magic Bounce's 1, and both send-backs return early on `target.isSemiInvulnerable()`, so the move is stopped by the protection, or misses the semi-invulnerable foe, and is not sent back.

**Do:**
- [ ] Keep a protecting or semi-invulnerable foe from sending a move back, for a single-target move, a spread move and Magic Bounce's side moves alike, as Showdown does in Gen 7, with Z's own protection and miss messages.
- [ ] Add `z check abilities` cases beside the `SPREAD_BOUNCE` and `MAGICBOUNCE` ones, and update item 14 of [Package Design → Z's Own Effects](../../pkmn/games/z/explanation/package-design.md#zs-own-effects).

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; `z check abilities`.
- Human-run: none.
- Reuse: `ZAbilities.bounces?`, `ZAbilities.spread_bounces` and `ZAbilities.side_bounced`; the `abilities` check's in-memory battle and its `SPREAD_BOUNCE` cases.
- Neighbors: "Give a danced and a bounced move their Gen 7 priority".
- Forbidden: a value written by hand.

**Touches:** `pkmn/games/z/src/z/package/ruby/z_abilities.rb`, `pkmn/games/z/src/z/harness/check.py`, `docs/pkmn/games/z/explanation/package-design.md`
**After:** Give a danced and a bounced move their Gen 7 priority

## Let a chosen Me First past Taunt and a move chosen before Torment through as official Gen 7

From "Let a called move past Disable and Imprison as official Gen 7" (2026-12-13). Showdown's Gen 7 Taunt (`onBeforeMove`) lets Me First through (`move.id !== 'mefirst'`), where Z's `pbTryUseMove` stops it as a move of power 0 (`080_PokeBattle_Battler.rb:2995`). Showdown's Torment has only `onDisableMove`, so a move chosen before Torment landed that round is still used, where Z's test stops it at use (`:3005`). [Package Design → Z's Own Effects](../../pkmn/games/z/explanation/package-design.md#zs-own-effects), item 46, names both as remaining differences.

**Do:**
- [ ] Let a chosen Me First past Taunt and let a move chosen before Torment landed that round through, keeping Z's messages for the other cases.
- [ ] Add `z check` cases for both to the `abilities` check's `CALLED_PAST` group, and update item 46.

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; the `z check` cases.
- Human-run: none.
- Reuse: `ZOfficial.unchosen_during`.
- Forbidden: a value written by hand.

**Touches:** `pkmn/games/z/src/z/package/ruby/z_official.rb`, `pkmn/games/z/src/z/harness/check.py`, `docs/pkmn/games/z/explanation/package-design.md`

## Record the final damage multiplier's build choice in Package Design's Decisions

Found by the mid-run gardener of 2026-12-13, reading "Round Z's final damage multiplier half down as official Gen 7" (`9baa3dd`). [Package Design → Z's Own Effects](../../pkmn/games/z/explanation/package-design.md#zs-own-effects), item 48, describes how the package gets around Z's inline rounding (`082_PokeBattle_Move.rb:1541`): the package's `pbModifyDamage`, extended onto the move so it runs after every class's own, keeps the chained multiplier and hands Z's line 4096, and `ZAbilities.final_damage` applies the kept multiplier half down and rewrites `damagestate.calcdamage` once Z's `pbCalcDamage` returns (`z_abilities.rb`, `@z_final_held`, `@z_final_modifier`). That is a build choice of the kind every other item's hook records under [Package Design → Decisions](../../pkmn/games/z/explanation/package-design.md#decisions) (Bad Dreams' eighth, Shield Dust's rolls, the Reflect and Light Screen weakening of the same run), yet the commit added no decision; the three other build choices of the run each have one.

**Do:**
- [ ] Add the dated decision to Package Design's Decisions: what was chosen (holding the multiplier and handing Z's line 4096, then applying it half down after Z's `pbCalcDamage`), over what (writing `pbCalcDamage` again, or answering the line's rounding some other way), and why, from the code as it stands, marked `_(Claude, <date>, build choice)_` as its neighbours are.

**Acceptance:**
- Claude-run: the decision's every claim read back against `pkmn/games/z/src/z/package/ruby/z_abilities.rb` and `082_PokeBattle_Move.rb` in the extracted scripts; the change is docs only.
- Human-run: none.
- Reuse: the wording of the neighbouring decisions on the Reflect and Light Screen weakening and on Magnitude's Dig doubling.
- Neighbors: none.
- Forbidden: a decision that reads as the owner's; a change to code.

**Touches:** `docs/pkmn/games/z/explanation/package-design.md`

## Measure the abilities check's requests again after the run of 2026-12-13

Found by the mid-run gardener of 2026-12-13. [Package Design → How the Checks Run](../../pkmn/games/z/explanation/package-design.md#how-the-checks-run), "`abilities`", says its cases run as thirty-seven requests, "each well inside the harness's 30 s wait for a reply; on a carriage snapshot the slowest took about 4.6 s, where the whole took 31–32 s as one request". `ABILITIES_PARTS` in `check.py` still holds 37 parts, but the six entries landed in `ebfa0ca..9baa3dd` added the `PROTEAN_PLEDGE`, `CALLED_PAST`, `LOCK_LIFETIME`, `HELPING_HAND_STACK`, `SCREEN_DAMAGE`, `FINAL_TIE` (a search of the user's Attack for each of four cases), `SCREEN_CONFUSION` and `SCREEN_BREAK` cases to the existing parts, and none of them changed the figures, so they are no longer known to hold.

**Do:**
- [ ] Run `z check abilities` on a carriage snapshot, time each request, and write the slowest and the whole as measured into the `abilities` line.
- [ ] If a part now comes near the 30 s wait, split it as the parts already are split, and say so in the same line.

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; `z check abilities` passing, with the times it took.
- Human-run: none.
- Reuse: `ABILITIES_PARTS` and `check_abilities` in `pkmn/games/z/src/z/harness/check.py`.
- Neighbors: Double Iron Bash's uses, already split into five requests of 100.
- Forbidden: a figure that this run's own output does not show; a longer wait in place of a split.

**Touches:** `pkmn/games/z/src/z/harness/check.py`, `docs/pkmn/games/z/explanation/package-design.md`

## Bring Changes to Official Data's effect classes up to the package's E01, E02 and Nuzzle's 007

Found by the validator of "Play Spirit Shackle, Pollen Puff, Nuzzle, Dragon Rush, Heat Crash, Heavy Slam, Steam Eruption and the elemental fangs as official Gen 7" (2026-12-12). [Changes to Official Data → Effect Classes](../../pkmn/games/z/reference/official-data.md#effect-classes) reads each move "on the function code and effect chance `src/z/package/data/official.json` gives it". `official.json` now gives Spirit Shackle E01 at chance 100, Pollen Puff (`BOLADEPOLEN`) E02 and Nuzzle 007, where the rows still give 000, 000 and 008, and the counts of moves on the classes 000 to 07F follow from that. The sentence "the package's own E00, Double Iron Bash's, is checked by `z check abilities`" leaves out E01 and E02, which the same check now covers. The fangs' row says "at the package's chance of 10, 1% each" of the class as Z ships it, where the package now plays 10% each ([Package Design → Z's Own Effects](../../pkmn/games/z/explanation/package-design.md#zs-own-effects), item 23).

**Do:**
- [ ] Give the Spirit Shackle, Pollen Puff and Nuzzle rows the code and chance `official.json` gives them, and say what Z as shipped plays, as the other rows where Z as shipped differs do.
- [ ] Recount the moves the classes 000 to 07F play in the package, name E01 and E02 beside E00 as checked by `z check abilities`, and make the fangs' row say what Z as shipped plays against what the package plays.
- [ ] Make [Flags, Targets and Critical-Hit Ratios](../../pkmn/games/z/reference/official-data.md#flags-targets-and-critical-hit-ratios)' sentence on what the package changes (`apply_flags`) name `b`, `c`, `d`, `e`, `i`, `j`, `k`, `l`, `m` and `n` from `move_flags`, `h` from `high_critical_moves` and `f` from `kings_rock_moves` beside `a` and `g`, and Struggle's protect flag and King's Rock flag, linking [Package Design → Z's Own Effects](../../pkmn/games/z/explanation/package-design.md#zs-own-effects) items 22, 41, 42 and 43; the table's "In Z" column describes Z as shipped and stays (found by the validators of "Play the protect, Magic Coat, Snatch, Mirror Move and powder flags as official Gen 7" and "Play the biting, pulse and bomb flags and the high critical-hit ratio as official Gen 7", and named by "Roll King's Rock and Razor Fang on Gen 7's moves", 2026-12-13).
- [ ] Make the same sentence say the package also sets each official move's target from `@pkmn/dex`'s `target` and `nonGhostTarget` (`target` and `ghost_target` in `official.json`, `apply_move` and `pbTarget`), linking [Package Design → Z's Own Effects](../../pkmn/games/z/explanation/package-design.md#zs-own-effects) item 44; the "Targets" list's "In Z" wording describes Z as shipped and stays (found by the validator of "Aim Cotton Spore, Razor Wind, Venom Drench, Thousand Arrows, Curse and Nature Power as official Gen 7", 2026-12-13).

**Acceptance:**
- Claude-run: every figure read from `src/z/package/data/official.json` and the extracted scripts; the change is docs only.
- Human-run: none.
- Reuse: [Package Design → Z's Own Effects](../../pkmn/games/z/explanation/package-design.md#zs-own-effects), item 23.
- Neighbors: none.
- Forbidden: a value written by hand.

**Touches:** `docs/pkmn/games/z/reference/official-data.md`
**After:** Let Protect and a semi-invulnerable foe go before Magic Coat and Magic Bounce as official Gen 7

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
**After:** Let Protect and a semi-invulnerable foe go before Magic Coat and Magic Bounce as official Gen 7

## Compare the damage step of Gust, Twister, Whirlpool, Mud Sport, Water Sport and the terrains with Gen 7

Found by the mid-run gardener of 2026-12-13. [Changes to Official Data → Effect Classes](../../pkmn/games/z/reference/official-data.md#effect-classes) leaves out, in its three "Compared on 2026-12-12" paragraphs, the step of the damage formula of: Gust's and Twister's ×2 (base power in Z, `083:3286`, `083:3306`, damage in Showdown); Whirlpool's ×2 against Dive; Mud Sport's and Water Sport's ×0.33; and the terrains' multipliers. Item 48 of [Package Design → Z's Own Effects](../../pkmn/games/z/explanation/package-design.md#zs-own-effects) now plays the final multiplier as Showdown's does, so a multiplier at the wrong step, rounded apart from the chain it belongs to, is what is left of the damage formula to compare. The same paragraph still lists Magnitude's ×2 against Dig as not compared, though the package plays it at Showdown's step (item 27, and the Decisions entry "Magnitude's Dig doubling moves from its base power to Z's final damage multiplier"). Big Root's step is left to "Play Liquid Ooze and Big Root on the draining moves as official Gen 7".

**Do:**
- [ ] Compare each multiplier's step and rounding in Z (`082_PokeBattle_Move.rb`, the classes' `pbBaseDamage`, `pbBaseDamageMultiplier` and `pbModifyDamage`) with the Showdown server commit `pkmn/showdown/Dockerfile` pins, and record each under Effect Classes as the other rows are, in place of its "Not compared" mention.
- [ ] Move Magnitude's ×2 against Dig into what the package already plays.
- [ ] For each difference found, queue an entry playing it as official Gen 7 at Showdown's step, as Magnitude's and Earthquake's were.

**Acceptance:**
- Claude-run: every claim read from the extracted scripts and the pinned server's code; the change is docs only.
- Human-run: none.
- Reuse: [Changes to Official Data → The Final Damage Multiplier](../../pkmn/games/z/reference/official-data.md#the-final-damage-multiplier) as the shape of a step compared.
- Neighbors: "Compare Z's move effects 080 to 0FF with Gen 7" (`5585a3d`).
- Forbidden: playing a difference in this entry; a value written by hand.

**Touches:** `docs/pkmn/games/z/reference/official-data.md`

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
**After:** Enforce the Mega Evolution switch and one of each competitive item; Build each player's game on the site; Sync the game with the site; Apply the site's settings in a running game; Update the game by itself; Report El Arma Definitiva, the Pokémon League and the credits; Keep milestone saves and snapshots for series 2; Score series 2's battles and run its cup on the site; Keep the calc and matchups away from rivals in series 2; Leave Rapid Spin out of Sheer Force as official Gen 7; Play Liquid Ooze and Big Root on the draining moves as official Gen 7; Make Sucker Punch fail against a recharging target as official Gen 7; Give a danced and a bounced move their Gen 7 priority; Let Protect and a semi-invulnerable foe go before Magic Coat and Magic Bounce as official Gen 7; Let a chosen Me First past Taunt and a move chosen before Torment through as official Gen 7; Record the final damage multiplier's build choice in Package Design's Decisions; Measure the abilities check's requests again after the run of 2026-12-13; Bring Changes to Official Data's effect classes up to the package's E01, E02 and Nuzzle's 007; Play Zen Mode as official Gen 7; Compare the damage step of Gust, Twister, Whirlpool, Mud Sport, Water Sport and the terrains with Gen 7; Compare the damage step of the ability multipliers with Gen 7; Settle Spit Up, Foul Play, Rapid Spin, Pursuit, Rage and Bide against Gen 7; Compare which moves go past a substitute and which Gravity and Heal Block stop with Gen 7
