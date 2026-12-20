# Runtime Reference

Facts about Pokémon Z v2.19's files and runtime under the `z` harness, each verified on `es-v2.19` on 2026-12-10 with the command named, in sessions `20261210-234059` (title to a new game and its first save and snapshot), `20261210-234408` (boot into that snapshot), `20261210-234503` (title to Continuar) and `20261210-235006` (the final bridge `27b3264a…`: a party, the volumes and a restore), with seed 4242 and the default clock unless said otherwise. Facts Wonder verified on v2.18 and not run again here are not listed. The design is in [Runtime Design](../explanation/runtime-design.md).

## Game Files

Verified with `z install --harness` (`src/z/install/game_files.py`, `deploy.py`).

| Item | Value | How verified |
|------|-------|--------------|
| Source | `POKEMON Z V2.19.zip`, the download behind the author's page `https://lostiefangames.blogspot.com/p/pokemon-z.html` (a MEGA link) | The archive [How to Install the Game → Prerequisites](../how-to/install-the-game.md#prerequisites) names, placed in `game/archives/` by hand |
| Archive | 826,876,564 bytes, SHA-256 `c0724f52dfd04eeef6e0d72220ecf911bc314ca29f22b88d14143cbe15b3b514`; one top-level folder `Pokemon Z v2.19/` | `sha256sum`; fetch strips the folder |
| Base | 19,070 files, 915 MB in `game/base/es-v2.19/` | `find -type f`, `du` |
| `Data/Scripts.rxdata` | 1,017,953 bytes, SHA-256 `0d2fb0bc24bb5a69d6df8d8d7fc787a6dc804ceaff94209171394e5e0cc6abec`; 255 sections, as v2.18 had; every section Wonder's v2.18 docs name has the same number and name | `extracted 255 sections`; `_index.txt` against those docs |
| Engine | Ruby 1.8.7 with `$KCODE` `"UTF8"`; `Binding#eval` exists; `require "socket"` fails (`no such file to load -- socket`); no `PluginScripts.rxdata` | `z eval '[RUBY_VERSION, $KCODE, $scene.class.name]'` answered `["1.8.7", "UTF8", "NilClass"]`; `z eval '[binding.respond_to?(:eval), (begin; require "socket"; …; rescue LoadError => e; e.message; end)]'` answered `[true, "no such file to load -- socket"]` |
| Integers | `Fixnum#*` wraps at 32 bits instead of growing into a `Bignum`: `65536 * 65536` is `0`, `259862641 * 31` is `-534192721`; `<<`, `+`, `%` and a `Bignum` on either side of `*` are right (`0x3FFFFFFF << 5` is `34359738336`, a `Bignum`), so package code that multiplies two `Fixnum`s past 2^32 gets a wrong answer | `z eval '[65536 * 65536, 259862641 * 31, 46341 * 46341, 0x3FFFFFFF << 5]'` answered `[0, -534192721, 2147488281, 34359738336]` on 2026-12-19 |
| Floats | Kept in the x87's extended precision between operations: `q / 2739` with the same `q` came out one unit in the last place off Python's double division, at round 2738 of the PC check's `compute` loop, so a float worked out in the game matches the game, on any x86 CPU, and not Python | `z eval` against Python's `struct.pack('<d', …)` on 2026-12-19 ([Package Design → The PC Check](../explanation/package-design.md#the-pc-check)) |
| Shipped `mkxp.json` | `vsync` and `syncToRefreshrate` false, `windowTitle` "Pokemon Z", no `preloadScript`; parses once `//` lines and trailing commas go | Deploy's parse; the written file |
| F12 | With the shipped `mkxp.json` the engine raises `Reset`, the scripts run again in the same process and the title shows; the next C closes the game (`193_LetrasBien.rb` aliases `draw_text` twice and recurses). With `"enableReset": false`, which the package writes, F12 does nothing | F12 and C posted to the window, 2026-12-17 |
| Base copy | 387 s to `C:\Users\david\Documents\Pokemon\Pokemon Z-enbraile`; a second install 0.33 s; with the final bridge, `overlay: 0 written, 12 unchanged`; with the package too (2026-12-11), 16 files, and 18 with the official data; with Minior's Core sprites (2026-12-12), `overlay: 14 written, 34 unchanged` on the first install and 48 files; with the official looks (2026-12-20, package v49), `overlay: 320 written, 64 unchanged` and 384 files, the Añil archive's hash checked and its 308 sprites extracted on the first run | `time uv run z install --harness`, twice |
| Plain install | `z install` without `--harness` (since 2026-12-11, `z install --plain`) writes back the shipped `mkxp.json`, byte for byte (`overlay: 1 written`), and stamps `no bridge` (since 2026-12-11 it reports `no bridge, no package`); since 2026-12-12 it also removes the 47 files the package and the bridge wrote, `overlay … removed` for each, leaving no `774_N` or `774b_N` in `Graphics/Battlers/`, and a `--harness` install after it writes all 48 again | `cmp` of the working copy's `mkxp.json` with the base's |

## Launch and Bridge Start

Verified with `z run`, `z stop` and the bridge log (`src/z/harness/launch.py`, `src/z/bridge/ruby/z_bridge.rb`).

| Item | Value | How verified |
|------|-------|--------------|
| Preload | The bridge files listed in `preloadScript` (eleven with `z_version.rb`) load before `Scripts.rxdata`; the bridge logs `start ruby=1.8.7` at tick 0 | `bridge.log` |
| Hooks at preload | `pinned RTP.getSaveFolder` and `pinned pbGetTimeNow` at tick 0, as the scripts define them | `bridge.log` |
| Handshake | 7.3 s after `CreateProcess` (23:41:00.3 to 23:41:07.6), at tick 1, with the PID `CreateProcess` returned (15312 both) and the stamp's bridge hash | `harness.log` |
| Boot hold | The first poll is `Main`'s own `Graphics.update` (`254:Main:75` in `mainFunctionDebug`), with `$scene` nil and a black screen. The game stayed at tick 1 while `z eval`, `z stack`, `z rng`, `z state` and `z shot` answered | Tick 1 in each reply |
| Window | Started hidden, then placed on `\\.\DISPLAY1` at (3576, 508)–(4104, 931) and shown; the foreground was not taken | `z run` output and `harness.log` |
| Launch file | `z_launch.json` is gone from the working copy about 4 s after `z run` writes it (written by 23:23:18.6, gone by 23:23:22, handshake at 23:23:26.6): the bridge logs `z_launch.json deleted on read` at tick 0, before it listens | Polling `ls` of the working copy during `z run`, and `bridge.log` |
| Second start before the handshake | A `Game.exe` started by hand from the same working copy once the bridge had logged `deleted on read`, whose bridge started at 23:24:55, before the handshake at 23:24:56.3, logged `no save folder in z_launch.json: saves refused` to the fallback `z_bridge.log` and opened no port, as a restart by the package update would, since it passes the same `ZBridge.start`; `z run` shook hands with its own game (the PID `CreateProcess` returned), and the session's `bridge.log` holds one start | `harness.log`, the session's `bridge.log` and the fallback `z_bridge.log`, deleted afterwards |
| Stop | `z stop` kills the game; `tasklist.exe` lists no `Game.exe` afterwards | `z stop`, `tasklist.exe` |

## Investigation Commands

| Item | Value | How verified |
|------|-------|--------------|
| Fresh eval scope | `eval("proc { binding }", TOPLEVEL_BINDING).call` works on 1.8.7: after `z eval 'zz = 5'`, `z eval 'defined?(zz).inspect'` answered `"nil"` | The two evals |
| Stack | Six game frames wrap `Graphics.update`, as on v2.18: `061:Transitions` `_update_eye`, `196:Lente de la Verdad` `trainer_detection_update`, `207:Barras Entrenador` `fast_forward_update`, `228:TurboNuevo` `_old_update_turbo` and `_update_poke_animado`, `245:MostrarInicial` `update`; the snapshot's idle check, which takes only these as wrappers over `Scene_Map#main`, passed on map 66 | `z stack` at the boot hold and on map 1; `z snapshot save` on map 66 |
| Screenshot | `z shot` writes `shot-<tick>.png`, 512×384 | The PNGs of the title, load screen and intro |
| RNG | `z rng` answered 0 calls at tick 1, and 352 on the carriage at tick 21,871 | `z rng` |
| Clock | `pbGetTimeNow` answered `Thu Jan 01 12:00:00 +0100 2026` | `z eval 'pbGetTimeNow'` |

## Contexts Seen

Classified by `z state` from the stack (`src/z/harness/context.py`).

| Screen | Context and frame |
|--------|-------------------|
| Boot hold | `transition`, `254:Main:75` `mainFunctionDebug` (added on v2.19) |
| Title ("PULSA ENTER", "V2.19") | `menu (title)`, `179:Titulo:123` `update`, scene `Scene_Intro` |
| Load screen | `menu (load)`, `141:PScreen_Load:327` `pbChoose` |
| Intro messages | `message`, `052:Messages:1530` `z_bridge_message_display`, with the text |
| Intro choices | `choice`, `238:Zoom:225` `z_bridge_show_commands`, with `options`, `cancel`, `default` and the live `cursor` (DOWN moved it from 0 to 1) |
| Intro cutscenes | `event` on maps 1, 168, 170, 171 and 65 |
| Carriage, player free | `overworld`, `056:Scene_Map:66` `main` |
| Party screen choosing a Pokémon, with the package | `menu (party)`, `133:PScreen_Party:654` `z_nuzlocke_choose_pokemon`, the package's name for Z's `pbChoosePokemon` (seen on 2026-12-18) |

## Input

Verified with `z press`, `z advance` and a throwaway driver script on `z.harness.drive`.

| Item | Value | How verified |
|------|-------|--------------|
| Title to load screen | 600 empty ticks from the hold reach the title; `C` reaches the load screen | `z advance 600`, `z press C`, screenshots |
| Empty save folder | The load screen offers only Nuevo juego, Otras partidas and Opciones | Screenshot |
| Character picker | Map 1's event 3 is a parallel process that checks `Input.press?` for LEFT, RIGHT and C between 2-frame waits, with no message or choice open (context `overworld`, interpreter not running). A 1-tick `C` was missed three times; `C` held 8 ticks picked | `z press C`, then `z advance 8 --hold C`; the event in `events.tsv` |
| Name entry | `z advance 1 --text Zeta`, then `z advance 4 --key RETURN`, named the player Zeta, and the game asked "¿El nombre es \PN?" | `z state` after |
| Map name during name entry | `$game_map.name` raises `TypeError: can't convert nil into String` from the name prompt until the player is named | `z state` errors at ticks 4,657–5,311 |
| New game to control | Through map 1 (Intro), 168 (Intro Auxiliar, mode Normal, the help messages, "¿Saltar la intro del juego?" answered No), 170, 171 and 65 (the intro), to map 66 Carruaje at (8, 7) facing down with the player free at tick 21,444 | `z state` along the way |
| New trainer | Money 3,000, a badges array of 8 entries, one key item, an empty party | `z state` on map 66 |

## State

Verified with `z state` in `20261210-235006` (`src/z/harness/state.py`).

| Item | Value | How verified |
|------|-------|--------------|
| Before a game | At the boot hold and on the title, scene, context and stack read with no trainer, map or party | `z state` at ticks 1 and 622 |
| Trainer and bag | `$Trainer` name, public ID, money and badges, and the bag's nine pockets named from `PokemonBag.pocketNames` | `z state` on map 66 |
| Party | A Pokémon added by eval (`PokeBattle_Pokemon.new(PBSpecies::PIKACHU, 7, $Trainer)`, appended with `<<`) read as Pikachu (25) Lv 7, HP 23/23, with nature, ability, status and four moves with their PP, named from the game's tables. It came out with Toque Tóxico and Picotazo Ven, which a plain Pikachu does not have; why was not looked into | `z state` |
| Fainted | With `hp = 0` by eval, the same Pokémon read `HP 0/23 fainted` | `z state` |

## Saves

| Item | Value | How verified |
|------|-------|--------------|
| Save folder | `RTP.getSaveFolder` answered `\\wsl.localhost\Ubuntu\home\david\.local\share\enbraile\z\saves\main` | `z eval 'RTP.getSaveFolder'` |
| In-game save | `pbSave` answered true and wrote an 83,279-byte `Game.rxdata` into `saves/main/` | `z eval 'pbSave'`, `ls` |
| Load back | The next `z run` showed Continuar with Zeta, Carruaje, 0 badges, 5 min; `C` loaded map 66 at (8, 7) with money 3,000 | Screenshot and `z state` in `20261210-234503` |
| Player's folder untouched | `%USERPROFILE%\Saved Games\Pokemon Z\` held only `SebiLinkConfig` (dated 2026-10-01, no game file names it) before the first launch and after the last, with its times unchanged | `ls --time-style=full-iso` before and after |
| Hand start | `Game.exe` started without `z_launch.json` logged `no save folder in z_launch.json: saves refused`, pinned the save folder, and hooked the `pbSave` and `pbAutoSave` refusals at tick 2; no save file appeared anywhere. The refusal message itself was not shown, since no save was tried | The fallback `z_bridge.log` in the working copy, deleted afterwards |

## Sound

| Item | Value | How verified |
|------|-------|--------------|
| Volume readers | With the defaults, `hooked PokemonSystem volumes (music 20, sound 50)` at tick 1. Booted with `--music 35 --sound 60` into a snapshot whose `$PokemonSystem` holds 20 and 50, `bgmvolume` and `sevolume` answered 35 and 60 while `@bgmvolume` and `@sevolume` still held 20 and 50 | `bridge.log` in `20261210-234503`; `z eval` in `20261210-235006` |

## Snapshots

| Item | Value | How verified |
|------|-------|--------------|
| Save | On the carriage, `z snapshot save carriage` wrote an 86,793-byte `globals.dat` (hash `ea47f5d6`, seed 4008342447, tick 21,871, 352 RNG calls) and continued from its restore | `z snapshot save`, `z snapshot list` |
| Restore on the final bridge | In `20261210-235006`, after a Pokémon was added to the party by eval, `z snapshot restore carriage` gave back the empty party, map 66 (8, 7) and money 3,000 | `z state` before and after |
| Restore | After the player turned up (the carriage's walls stopped the moves) and `$Trainer.money = 12345` by eval, `z snapshot restore carriage` put back tick 21,872, facing down, money 3,000 and 352 RNG calls | `z state` and `z rng` before and after |
| Boot | `z run --snapshot carriage` restored at preload (`snapshot carriage restored (boot) at tick 21871`), opened the port only after, answered the handshake at tick 21,872 and held there; `z state` read the same map, position, money and bag, `z rng` 352, the clock 2026-01-01 12:00 | `bridge.log` and the commands in `20261210-234408` |

## Package

Verified on 2026-12-11 with package v1 ([Package Design](../explanation/package-design.md)): session `20261211-174309` (`z install --harness`, a new game with seed 4242 driven from the title past the carriage, with `Data/amadeus.dat` in the working copy, then `z check`), session `20261211-174101` (the same new game, ended by the save read below), session `20261211-182333` (`z install --harness` at commit `8c61795`, which adds the official data, then the same new game with seed 4242 driven past the carriage with `Data/amadeus.dat` moved out of the working copy, as on a fresh install, then `z check`) and a launch of `Game.exe` after `z install`, with no bridge.

| Item | Value | How verified |
|------|-------|--------------|
| Install | At tick 0: `package settings version 0 read from z_settings.json: 44 settings`, then `package v1 installed, settings version 0`; with the official data, `package official data applied: 896 species-forms, 624 moves` between the two | `bridge.log` |
| `mainFunctionDebug` | A public method of `Object`: `Object.method_defined?` true, `private_method_defined?` false | `z eval` |
| Window title | `System.set_window_title` exists; the window reads "Pokémon Z Randomlocke v1", with the bridge and without it | `z check package`; `(Get-Process).MainWindowTitle` of the bridge-less launch, 20 s after start, before it was killed |
| Intro | After "¿El nombre es Zeta?" is answered Sí, the next screen is map 168's "SI EL JUEGO TE VA MUY RÁPIDO…" message at (9, 6), with `package new game set up` logged; no mode menu | `z press C`, `z shot` and `z state` |
| Carriage | `package randomizer on: progressive true, semi-random false, starters [396, 816, 782]` and `package carriage random menu skipped`, once each; the player is left idle on map 66 | `bridge.log`; `z state` |
| Carriage without `Data/amadeus.dat` | S804 stays off, and the package still turns the randomizer on: the same two lines once each, the same starters `[396, 816, 782]`, S60 and S409 on, the player idle on map 66; the file is still absent afterwards | `bridge.log`; `z state`; `z eval` of S804 and `File.exist?("Data/amadeus.dat")`, session `20261211-182333` |
| `z check` | `package`, `settings`, `modes` and `save-mark` all pass; the save read back holds 15 dumps, the mark 1, Set and Normal. In session `20261211-182333` all five pass, `official` included: `896 species-forms read in game against the data file, 0 differ`, `624 moves read in game against the data file, 0 differ`, Pikachu Electric, Greninja Water/Dark, Strength type 0 with function 000 and effect chance 0, Rock Slide type 5 with function 00F and effect chance 30, both classes defined, and one `package official data applied` log line | `z check` |
| The game's `Marshal.load` | On a load error it shows the error as a message box (`p [$!.class, $!.message, $!.backtrace]`), then answers the rest of the file instead of raising (`050_SpriteWindow.rb:1743`); reading a save until `EOFError` therefore stops the game on a dialog, and every further load at the end shows another | Session `20261211-174101`: a first save-mark check read until `EOFError` and the game showed `[EOFError, "end of file reached", …]` |

## Not Yet Checked on v2.19

Battles (the battle hook, its payloads and events), speed presets and their rates, owner input recording, replay, the pause and the `controles_cambiados` condition the game puts on switch 325 after a load, which the snapshot restore sets unconditionally as Wonder's did.
