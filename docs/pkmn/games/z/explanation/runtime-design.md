# Runtime Design

How the `z` tooling in `pkmn/games/z/` gets Pokémon Z v2.19, installs it into a Windows working copy and, with the bridge, launches it, reads it, drives it and snapshots it, so that everything series 2 needs (our own package of the game, its rules, game-to-site reporting) can be built on it and checked by running the real game. It is the first slice of that harness: install, launch, state, eval, input, saves and snapshots. Series 2's package, the layer install writes over the game, is in [Package Design](package-design.md). Facts verified on the game are in [Runtime Reference](../reference/runtime.md); how to install is in [How to Install the Game](../how-to/install-the-game.md) and how to run it in [How to Run the Harness](../how-to/run-the-harness.md).

The code is `src/z/install/` (`builds.py`, `game_files.py`, `deploy.py`, `windows.py`), the bridge in `src/z/bridge/` (its Ruby in `ruby/`, the Python side of the protocol in `protocol.py`, `client.py` and `sources.py`), the harness in `src/z/harness/` (`lock`, `launch`, `session_log`, `investigate`, `context`, `state`, `drive`, `snapshot`), the settings in `src/z/settings.py`, the package in `src/z/package/` ([Package Design](package-design.md)), the checks in `src/z/harness/check.py`, and the `z` command in `src/z/cli.py` with its state view in `src/z/state_text.py`. Script references are to `game/extracted/es-v2.19/scripts/`, as `NNN_Name.rb:line`.

## Where It Comes From

Two harnesses came before it, and this one is made of both:

- **Añil's `anil` tooling** ([Añil Runtime Design](../../anil/explanation/runtime-design.md)) gives the Python shape: one uv project, the build table, fetch and extraction, the layered deploy with its stamp, the Windows interop and window placement, the data-root lock, launch, the session log, the attached investigation commands, the driver and snapshots on disk.
- **Wonder's harness for Pokémon Z v2.18** gives the Ruby. Wonder (the owner's agent project, outside Enbraile) built its whole runtime on Pokémon Z first, from 2026-09-30, and moved to Añil on 2026-10-02 ([Añil Game Setup](../../anil/explanation/game-setup.md)). Its last Z commit (`1994ca2` in Wonder's repository) holds a bridge written for this engine: Essentials v16, an mkxp-z of November 2020 and Ruby 1.8.7. Añil's bridge cannot run here, since it is written for Ruby 3.1 and Essentials v21 (`TCPServer`, `System.uptime`, `SaveData`, `GameData`). So the Ruby is Wonder's Z bridge, renamed, with the Añil-era decisions that were not about the engine added back ([Bridge](#bridge)).

v2.19's scripts have 255 sections, as v2.18's did, and every section Wonder's docs name keeps its number and name (the whole list was not compared, since v2.18's files are gone); the code the bridge copies from the game still matches (the load screen's Continue at `141_PScreen_Load.rb:553`–`625`, the save at `142_PScreen_Save.rb`, `RTP.getSaveFolder` at `050_SpriteWindow.rb:598`, the in-place `Array#+` and `Array#-` at `206_Menu_Mejorado.rb:253`). What Wonder verified on v2.18 is not taken as verified on v2.19: the reference holds only what was run on v2.19.

## What the Runtime Does

From WSL, `uv run z install --harness` verifies the archive into `pkmn/games/z/game/`, extracts its scripts, copies the game to the Windows working copy and writes the package and the bridge over it. `uv run z run` launches the game held at its first tick under a pinned clock and seed; `z state`, `z eval`, `z stack`, `z shot` and `z rng` read it; `z advance` and `z press` drive it as the driver; `z control take` hands it to the keyboard; `z snapshot save|restore|list` take and restore snapshots; `z run --snapshot` boots into one; `z check` checks a new game against the package; `z stop` kills it. In-game saves go to the harness's data root, never to the player's own save folder.

## Decisions

### Project Layout

- **A new game project, `pkmn/games/z/`, with a `z` command:** a uv project of its own (Python 3.12, package `z`, the click group `z.cli:z`), with ruff and ty as its dev group and Añil's ruff configuration, so the gate is Añil's. Why: the owner asked for a Pokémon Z harness as a new game project on 2026-12-10. _(owner, 2026-12-10)_
- **Nothing is shared with Añil's code; it is copied:** the engine-neutral modules (`windows`, `lock`, `session_log`, `client`, `investigate`, `drive`, `launch`, `deploy`, `game_files`) are Añil's with the names changed, and `pkmn/games/anil/` is not touched. Why: series 1 must keep working exactly as it is, so a common project is left as a proposal, not done now. _(owner, 2026-12-10)_
- **Names follow Añil's pattern with `z`:** `Z_*` settings, `z_stamp.json`, `z_launch.json`, `z_version.rb`, the bridge module `ZBridge` in `z_*.rb` files (with `ZJSON`, `ZVersion` and `ZRestoreScene`), its aliases `z_bridge_*`, the PowerShell type `[Z.Win]`, and client names `z …`. _(the agent's choice, 2026-12-10)_
- **This pass leaves out** replay, the battle reader, navigation, dialog, menus, a game database, the rules engine and Wonder's panel. The bridge still records every session (`record.jsonl`) and events, since its replies, advances and snapshots are written around them, so replay can come later on the same records. _(the agent's choice, 2026-12-10)_

### Game Files

- **The game lives in a gitignored `game/` beside `src/`,** as Añil's does: `game/archives/es-v2.19.zip` (the archive, kept), `game/base/es-v2.19/` (the pristine unpack) and `game/extracted/es-v2.19/scripts/` (the scripts, read-only, one file per section with `_index.txt`). Fetch takes the first that holds: a base whose `Data/Scripts.rxdata` matches its pinned hash; an archive in `game/archives/` whose SHA-256 matches; a copy of `%USERPROFILE%\Downloads\POKEMON Z V2.19.zip`. Why: Añil's decisions, kept for the same reasons ([Añil Runtime Design → Game Files](../../anil/explanation/runtime-design.md#game-files)). _(owner, 2026-12-10, mirroring Añil)_
- **The build is pinned by two hashes, the archive's and `Scripts.rxdata`'s:** Essentials v16 has no `PluginScripts.rxdata`, so extraction is the scripts only. _(forced by evidence, 2026-12-10)_
- **No download step:** the official link is a MEGA folder behind the author's page ([Runtime Reference → Game Files](../reference/runtime.md#game-files)), so the archive comes from Downloads or is placed in `game/archives/` by hand. _(the agent's choice, 2026-12-10)_

### Data Root and Settings

- **Layout under `~/.local/share/enbraile/z/`:** `saves/<name>/`, `snapshots/<name>/`, `sessions/<id>/` and `game.lock`. _(the agent's choice, 2026-12-10, mirroring Añil)_
- **Config through pydantic-settings, no secrets:** `Z_DATA`, the data root; `Z_GAME_DIR`, the Windows working copy, default `%USERPROFILE%\Documents\Pokemon\Pokemon Z-enbraile`; `Z_BRIDGE_PORT`, default 24741, outside Linux's ephemeral range (44619–48715 here) and beside Añil's 24731 and Wonder's 24711 and 24721, so they can run alongside. _(owner for the working copy, 2026-12-10; the port, the agent's choice)_

### Deploy

- **Añil's deploy, with the bridge as a layer:** the base is copied to the working copy only when its stamp is missing, names another build or records an unfinished copy, or with `--full`; the overlay writes only the files whose bytes changed; `z_stamp.json` records the build, the commit (`+dirty` for uncommitted changes under `pkmn/games/z/`), the bridge hash and each overlay file's hash; a non-empty folder without a stamp is refused; install is refused while a game runs. `--harness` adds the `bridge` layer (`z_version.rb`, then the bridge files in preload order) and appends them to `mkxp.json`'s `preloadScript`. Without either layer, `z install --plain` deploys the game as shipped, with the shipped `mkxp.json` bytes. Why: Añil's reasons ([Añil Runtime Design → Deploy](../../anil/explanation/runtime-design.md#deploy)). _(the agent's choice, 2026-12-10)_ Since 2026-12-11 the package is a layer too, written first and by default; `--plain` leaves it out ([Package Design → Decisions](package-design.md#decisions)). _(Claude, 2026-12-11)_
- **Frame sync is already off as shipped:** Z's `mkxp.json` sets `vsync` and `syncToRefreshrate` to false, which the bridge's speed needs, so the harness layer changes nothing there. _(forced by evidence, 2026-12-10)_
- **Game changes are preloaded Ruby only;** `Scripts.rxdata`, the PBS files and the compiled data are never edited. _(owner, 2026-12-10)_

### Bridge

- **Wonder's Z bridge, renamed:** `z_json.rb`, `z_read.rb`, `z_context.rb`, `z_drive.rb`, `z_speed.rb`, `z_record.rb`, `z_events.rb`, `z_snapshot.rb`, `z_audio.rb` and `z_bridge.rb`, preloaded in that order after `z_version.rb`. It serves JSON lines on `127.0.0.1` through `ws2_32` sockets called with `Win32API` (`require "socket"` fails in this player, so Añil's `TCPServer` is not available), polled from the wrapped `Graphics.update`; it carries its own JSON coder; it takes the game's PID from `GetCurrentProcessId`. The protocol (`hello`, `eval`, `stack`, `shot`, `rng`, `read`, `advance`, `control`, `speed`, `pause`, `status`, `snapshot`, `note`; replies with `caller`, `payloads`, `events` and `digest`) is Añil's protocol 1 without `sound`. Why: written and checked for this engine on v2.18; checked again on v2.19 ([Runtime Reference](../reference/runtime.md)). _(the agent's choice, 2026-12-10)_
- **Every launch is held at its first tick** until a driver attaches or `z control take` hands the game over, as Añil's are; the bridge serves requests meanwhile. Wonder's Z bridge held only snapshot boots. Why: Añil's decision of 2026-10-21, so a session's first ticks are the driver's. On Z the first poll is `Main`'s own `Graphics.update` before the title (`254_Main.rb:75`), with `$scene` still nil. _(the agent's choice, 2026-12-10, from Añil)_
- **Each eval runs in a fresh local scope at the top level,** written as `eval(source, eval("proc { binding }", TOPLEVEL_BINDING).call, "z_eval", 1)`, a form Ruby 1.8.7 is sure to take. Why: Añil's decision of 2026-10-22, after a local shared between evals broke a later block. _(the agent's choice, 2026-12-10, from Añil)_
- **The bridge never uses `Array#+` or `Array#-` on arrays it keeps:** the game redefines both to change the receiver in place (`206_Menu_Mejorado.rb:253`, `:263`). _(forced by evidence, 2026-12-10, as on v2.18)_

### Saves

- **In-game saves go straight to the data root:** the bridge pins `RTP.getSaveFolder` (`050_SpriteWindow.rb:598`), which every save, autosave and load goes through (`RTP.getSaveFileName`), to `saves/<name>/` through its `\\wsl.localhost` path, the moment the game defines it, by `RTP.singleton_method_added`. `%USERPROFILE%\Saved Games\Pokemon Z\` is never written. `z run --save NAME` names the folder, `main` by default, and copies it into `sessions/<id>/save/` before launch. Why: harness games must not clobber each other or a player's saves; no script reaches a save path any other way (the other `ENV` reads are `%TEMP%` and the fonts folder). The one file outside it is `LastSave.dat`, which the load screen writes by a relative path into the game's own folder, the working copy ([Saves](../reference/saves.md)). _(owner, 2026-12-10, as Añil's)_
- **A game started by hand from the working copy refuses to save:** with no `z_launch.json`, the save folder is pinned to the game folder (`.`), `pbSave` shows "Esta copia de Pokémon Z solo guarda la partida bajo z run. No se ha guardado nada." and answers false, and `pbAutoSave` answers false. `z run` removes `z_launch.json` once the handshake is in or the launch has failed. Why: Añil's decisions; without them a hand start after a harness install would read and write the owner's own Pokémon Z saves. _(the agent's choice, 2026-12-10, from Añil)_

### Clock and Seed

- **A pinned clock by default:** `pbGetTimeNow` (`110_PField_Time.rb`) answers 2026-01-01 12:00 unless `--clock` picks another time or `real`; the bridge redefines it the moment the game defines it, by `Object.method_added`. **A pinned seed:** `srand(seed)` at preload, a bare `srand` reseeded from the seed and the tick; `--seed`, or a random seed recorded in the session. Why: Añil's and Wonder's reasons: encounters and day and night read the clock, and seeded restores only reproduce with both pinned. _(owner, 2026-12-10, "with a pinned clock and seed")_

### Sound

- **Harness games play quietly by default: music at 20 %, sound effects at 50 %,** set by `z run --music N --sound N`. The bridge wraps `PokemonSystem#bgmvolume` and `#sevolume`, through which the game scales every BGM, ME, BGS and SE (`009_Game_System.rb:56`, `:169`, `:186`, `:255`), to answer the launch's values; it does it on the first tick, since `$PokemonSystem` is loaded before the title (`170_PSystem_System.rb:91`). The player's own settings in the save are left as they are, and the options screen shows the harness's values while it runs. A hand start keeps the game's own volume. Why: the owner asked to lower the game's music on 2026-12-10, during this pass, and to keep low volume as the harness default. Añil's harness mutes instead; Z's November-2020 mkxp-z was not checked for Añil's `Audio` calls. _(owner, 2026-12-10; the readers and the figures 20 and 50, the coordinating session's and the agent's)_

### Launch and Control

- **Añil's launch:** check the stamp and bridge hash, write `z_launch.json` (session, port, session and log paths, save folder, clock, seed, volumes, snapshots folder, boot snapshot) and `sessions/<id>/launch.json`, start `Game.exe` hidden through `CreateProcess`, wait up to 60 s for the handshake, check its session and bridge hash, then move the window to the largest non-primary monitor and show it without taking focus. A failed launch kills only `Game.exe` processes running from the working copy. `z stop` kills the locked game by PID. _(the agent's choice, 2026-12-10, from Añil)_
- **`z advance` and `z press` drive from the command line:** each attaches as the driver for one call and detaches, after which the game runs on with no input until the next. `z advance N --hold BUTTON --key KEY --text TEXT` holds buttons or keys on every tick, or types text on the first; `z press B…` presses each button for one tick and lets `--settle` ticks pass. Why: reaching a new game takes a few dozen inputs, and Añil's harness had only Python helpers for them; a navigation or dialog layer is a later slice. _(the agent's choice, 2026-12-10)_

### State

- **Typed state from one generic `read`, trimmed to this slice:** scene, context, trainer (name, public ID, money, badges), party (species, form, level, HP, fainted, status, nature, ability, item, moves, shiny, egg), bag pockets with their items, map and position, a pending transfer, and switches and variables on request, with species, move, item, ability and type names from the game's `MessageTypes` and natures and statuses from `PBNatures` and `PBStatuses`, cached per session in `names.json`. Paths are Wonder's v16 ones. `$game_map.name` is read as optional, since it raises during the player's name entry. _(the agent's choice, 2026-12-10; the optional map name forced by evidence)_
- **Context comes from Wonder's v2.18 table** of call-stack frames, plus `254:Main` `mainFunctionDebug` as `transition` for the boot frame the hold stops at. _(the agent's choice, 2026-12-10)_

### Snapshots

- **Wonder's Z snapshots:** `snapshots/<name>/globals.dat` (the fifteen globals `pbSave` writes, as one Marshal array) and `snapshot.json` (name, seed, tick, RNG count, clock, CRC-32 hash, size, position, session, build, bridge hash, time taken). Taking one restores from it at once, so the live game continues from a restore; a restore replays the load screen's Continue branch (`141_PScreen_Load.rb:553`–`625`); a snapshot is refused off an idle map, during an advance, while paused or on the real clock, and a name is never overwritten. `z run --snapshot NAME` boots into one with its clock and seed. Why: built and checked on v2.18; v2.19's Continue branch is unchanged. _(the agent's choice, 2026-12-10)_

## Open

- None yet. A common project for what `anil` and `z` share is a proposal in this pass's report, not decided.
