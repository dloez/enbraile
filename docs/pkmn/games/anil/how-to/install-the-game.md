# How to Install the Game

Install Pokémon Añil v4.14 with the group's Randomlocke mod into a Windows working copy, so a new game started there is the Randomlocke, and build the game zip the site serves. How install works is in [Runtime Design](../explanation/runtime-design.md); what the mod does is in [Randomlocke Design](../explanation/randomlocke-design.md).

## Prerequisites

- WSL2 with Windows interop, and [`uv`](https://docs.astral.sh/uv/) installed.
- The game's archive at `%USERPROFILE%\Downloads\POKEMON ANIL v4.14.zip`, or already in `pkmn/games/anil/game/archives/es-v4.14.zip`. Install checks its SHA-256 against the build table and refuses any other file.
- About 1.5 GB free in WSL for `game/` and about 830 MB on the Windows drive for the working copy.

## Steps

### 1. Choose the working copy (optional)

The working copy defaults to `%USERPROFILE%\Documents\Pokemon\Pokemon Anil-enbraile`. To put it elsewhere, set a Windows path:

```sh
export ANIL_GAME_DIR='C:\Users\<you>\Documents\Pokemon\Somewhere Else'
```

Install refuses a folder that exists, is not empty and has no `anil_stamp.json`, so it never overwrites another copy of the game.

### 2. Install

From `pkmn/games/anil/`:

```sh
uv sync
uv run anil install
```

The first run copies the archive into `game/archives/`, unpacks it into `game/base/es-v4.14/`, extracts its scripts into `game/extracted/es-v4.14/`, copies the base to the working copy and writes the mod over it. Later runs write only what changed. Options:

- `--full` copies the base to the working copy again, for a broken working copy.
- `--no-cache` ignores `game/` and copies the archive from Downloads afresh.
- `--build` picks another build from the build table; `es-v4.14` is the only one.
- `--harness` adds the bridge, so `anil run` can launch and drive the game ([How to Run the Harness](run-the-harness.md)); a later install without it stops preloading the bridge, whose files stay in the working copy unused.

### 3. Start a new game

Open `Game.exe` in the working copy and start a **new** game. After an install with `--harness`, a game started this way refuses to save; play it through `anil run` instead. Saves go to Añil's own folder, `%APPDATA%\Pokemon Anil`, beside any other Añil install's saves; the new game saves itself once into a new slot and never over an existing one.

### 4. Build the game zip (for the site)

The site takes the mod only inside the whole game's zip, built and checked here, as it takes Pokémon Z's package ([Site Games](../../../site/explanation/games.md#base-game-and-package-release), "Base game and package release"): the base archive's files under its `Pokemon Anil v4.14/` folder with the mod installed over them, as `install` without `--harness` writes it, and `z_release.json`. From `pkmn/games/anil/`:

```sh
uv run anil release
```

It needs `game/base/es-v4.14/` and `game/archives/es-v4.14.zip` as step 2 leaves them (it fetches them the same way when missing, and checks the archive's SHA-256), and no working copy or game session. It writes `game/releases/es-v4.14-package-v1.zip` (the version is the mod's, `VERSION` in `src/anil/mod/sources.py`), or the path given with `--out`, in about a minute: about 633 MB, 27,276 entries. `z_release.json`, beside the game's files and the last entry, names the base build, the package version, the commit it was built from (`+dirty` when `pkmn/games/anil/` had changes, so build the zip to upload from a clean, merged checkout) and each mod file, every file the mod adds or replaces over the base (`mkxp.json` and the five `randomlocke*.rb` and `showdown.rb` files), with its SHA-256 and size, paths below the game's folder. The file keeps Pokémon Z's name because it is the one the site reads. `LEEME-Randomlocke.txt` is not in it ([Site Games → Decisions](../../../site/explanation/games.md#decisions)).

To put it on the site, upload it as the Añil game's zip with Replace zip at `/admin/games`: the site checks every mod file against `z_release.json` and refuses the zip, naming the files, when one differs.

## Verification

- A second `uv run anil install` copies no base and prints `overlay: 0 written, 6 unchanged`.
- The window title reads "Pokémon Añil Randomlocke v1".
- A new game asks no mode questions, and after the rival's name the player wakes in the bedroom with the RULEBOOK ("Libro de Reglas") in the bag.
- Box 50 of the PC, "Huevos", holds 16 eggs.
- `uv run anil release` prints `release written: …, 632772032 bytes, build es-v4.14, package v1: 27269 base entries, 6 package files and z_release.json under Pokemon Anil v4.14/` (the size changes with the mod), and `unzip -l` of the zip lists 27,276 entries, `Pokemon Anil v4.14/z_release.json` last.
