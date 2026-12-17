# Save Format

How Pokémon Z v2.19 saves: the files it writes, when, what each holds, and whether a save can be read outside the game. Where saves go under the harness, the in-game save through `z eval 'pbSave'` and the hand start's refusal are in [Runtime → Saves](runtime.md#saves).

Checked on 2026-12-11 on `es-v2.19`, in sessions `20261211-134819` (a new game, save folder `zitems`: `Game.rxdata` saved on the carriage and again after the whiteouts) and `20261211-141249` (booted from `zfacts-postgame`, save folder `zitems3`: `pbAutoSave` run once); and in sessions `20261211-225116` and `20261211-225215` (booted from `wq-capture-final`, save folder `wq-autosave`: the package's autosave, then the game closed and Continuar). Evidence is labelled as in [Items and Shops](items.md): **Game data** (scripts cited as `NNN_Name.rb:line` from `game/extracted/es-v2.19/scripts/`, and event commands read in the running game) and **Observed**.

## Files

| Item | Value | How verified |
|------|-------|--------------|
| The save | `Game.rxdata`, or `Game_N.rxdata` when V99 (the save slot, "Archivo") is above 1; written by `pbSave` (`142_PScreen_Save.rb:160`), called by the save screen (`pbSaveScreen`, from the pause menu, `130_PScreen_PauseMenu.rb:246` and `273` and `206_Menu_Mejorado.rb:1391`, and from the "¿Reiniciar el juego?" prompt, `234_Vsync.rb:30`; the event command "call save screen" (352, `098_PField_Field.rb:2729`) is defined, but no event uses it), by three calls in Biblioteca Yantra (map 410 event 8) and by the unused organised-battle code (`155_PBattle_OrgBattle.rb`). It opens the slot and empties it before writing, so a stop or a full disk halfway leaves it cut; the package has it write beside the slot and replace it whole ([Package Design → The Autosave](../explanation/package-design.md#the-autosave)) | Observed: `pbSave` wrote `Game.rxdata`, 84,095 bytes on the carriage and 166,715 after a randomized party; the load screen labels the slot "Partida 1". Game data: the callers |
| The autosave | `Game_autosave.rxdata` (or `Game_N_autosave.rxdata`), written by `pbAutoSave` (`142_PScreen_Save.rb:121`), the same 15 dumps as `pbSave`. **Nothing calls `pbAutoSave`:** no script and no event command. The load screen can open an autosave (`141_PScreen_Load.rb:438`) | Observed by eval: `pbAutoSave` wrote a 153,588-byte `Game_autosave.rxdata` and nothing else into the save folder. Game data: the search for callers |
| The backup | `Game.rxdata.bak`, written only by `pbEmergencySave` (no other script writes a `.bak` save) (`142_PScreen_Save.rb:99`), when `254_Main.rb:86` catches a `Hangup`; it copies `Game.rxdata` whatever the slot. The load screen falls back to it when a save fails to load ("Se ha corrompido la partida, se cargará una anterior.") and deletes it after a good load (`141_PScreen_Load.rb:470`, `497`) | Game data |
| A damaged save | Full of zeros: an error box for each of four reads before the title and five more at the load screen, then "Se ha corrompido la partida." and the offer to delete it. Empty: the same first box. Cut after the first five dumps: the load screen offers Continuar, which shows an error box per missing dump and closes the game, every time | Observed, 2026-12-17: an empty save, one of zeros and two cut after the 11th dump. Game data: `Marshal.load` shows its error and goes on (`050_SpriteWindow.rb:1743`) |
| Choosing a file | Continuar on the load screen opens the file `LastSave.dat` names. "Otras partidas" lists each slot; a slot with both a save and an autosave asks which, left and right switching between them (`141_PScreen_Load.rb:821`), so a player can pick an older manual save over a newer autosave, or the reverse | Observed: after `pbSave`, Continuar loaded `Game.rxdata`. Game data: the slot list and its choice |
| Last played | `LastSave.dat` in the game's own folder, not the save folder: the slot and, after an autosave, `true` (`141_PScreen_Load.rb:1075`) | Observed: after `pbSave` it held `0` and an empty second line; after `pbAutoSave`, `0` and `true`, in the working copy |

## What a Save Holds

| Item | Value | How verified |
|------|-------|--------------|
| Order | 15 Marshal dumps in a row: `$Trainer` (`PokeBattle_Trainer`), `Graphics.frame_count`, `$game_system`, `$PokemonSystem`, the map id, `$game_switches`, `$game_variables`, `$game_self_switches`, `$game_screen`, `$MapFactory`, `$game_player`, `$PokemonGlobal`, `$PokemonMap`, `$PokemonBag`, `$PokemonStorage` | Observed: the saves read outside the game (below) held exactly these 15 objects in this order. Game data: `pbSave` |
| Trainer | Name, ID, money, the 8-entry `@badges` array, the party (`PokeBattle_Pokemon`: species, `@exp`, IVs, EVs, held item, moves, HP, `@personalID`, and `@abilityflag` and `@natureflag` only when changed); no level, ability or nature is stored | Observed: Zeta, money 3,000, eight false badges, the Diglett and Sobble with exp, IVs, items 757 and 428 and move ids; neither had `@abilityflag`, `@natureflag` or a level. Game data: the level comes from exp, the ability index from `@personalID & 1` and the nature from `@personalID % 25` unless flagged (`122_PokeBattle_Pokemon.rb:124`, `232`, `300`) |
| Play time | `Graphics.frame_count` at 60 frames a second (`Graphics.frame_rate` 60, which the carriage sets); the save screen shows it as hours and minutes | Observed: 47,655 frames saved, frame rate 60 |
| Switches and variables | `Game_Switches` and `Game_Variables` with `@data` arrays | Observed: S109, S322, S409 and S804 and V104, V803–V805 and V926 read as the game had them |
| `$PokemonGlobal` | 81 to 85 instance variables, among them the nuzlocke flag, `monotype_type` and the randomizer's state: `random_ability_mode`, `progressive_random`, `random_abs_pokemon` (each species' random abilities), `random_moves` | Observed: `@random_abs_pokemon` held Diglett's [100, 47, 213] and Sobble's [230, 47], and `@random_moves` Diglett's 13 level-move pairs, the same as in game |
| Bag and PC | `PokemonBag` with its pockets; `PokemonStorage` with 36 boxes of 30 | Observed |
| Difficulty | `$PokemonSystem.difficulty`, with the options (volumes, text speed, battle style) | Observed: difficulty 0 |

## A Save Made Mid-Event

| Item | Value | How verified |
|------|-------|--------------|
| The interpreter | `$game_system` holds the map interpreter, so a save keeps the event running and its command index. The index moves past a command only after the command returns (`038_Interpreter.rb:193`), so a save made inside a script call (a trainer battle's `pbTrainerBattle`, an eval) loads back at that same call and runs it again | Game data |
| `safesave` | A save with the flag set (`pbSave(true)`) is loaded with the interpreter cleared (`pbMapInterpreter.setup(nil,0)`) and the map set up afresh (`141_PScreen_Load.rb:577`): the event's remaining commands never run. Only the unused organised-battle code passes it (`155_PBattle_OrgBattle.rb:403`, `418`, `458`) | Game data |

## Reading a Save Outside the Game

| Item | Value | How verified |
|------|-------|--------------|
| `rubymarshal` | Version 1.2.10 fails on the first dump: "invalid link destination: Object id 2 is not yet unmarshaled": a link back to an object still being read | Observed: `uv run --with rubymarshal` on the carriage save |
| A small reader | A Marshal 4.8 reader that registers each object before reading its contents read all 15 dumps of both saves and of the autosave, with no game class needed | Observed: a throwaway script in the session's scratchpad |

## Not Checked

- **The pause menu's save** and the load screen's Continuar for an autosave were not used; saving was by eval and by the package's autosave, which calls `pbSave`.
- **A save made mid-event** was not loaded: its row is from the scripts.
- **A `.bak`** was never produced.
- **Saves in other slots** (`Game_N.rxdata`).
- **The site's reader**, `pkmn/site/api/_lib/export/marshal.ts`, was not tried on a Pokémon Z save.
