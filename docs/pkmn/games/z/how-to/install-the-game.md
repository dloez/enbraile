# How to Install the Game

Install Pokémon Z v2.19 into a Windows working copy, with series 2's package, with the bridge for the harness or without it, and build the game zip, the package installed over the base, that the site sends players. How install works is in [Runtime Design](../explanation/runtime-design.md), the package in [Package Design](../explanation/package-design.md).

## Prerequisites

- WSL2 with Windows interop, and [`uv`](https://docs.astral.sh/uv/) installed.
- The game's archive at `%USERPROFILE%\Downloads\POKEMON Z V2.19.zip`, or already in `pkmn/games/z/game/archives/es-v2.19.zip`. It is the download linked from the author's page, `https://lostiefangames.blogspot.com/p/pokemon-z.html`. Install checks its SHA-256 against the build table and refuses any other file.
- Añil v4.14's archive, for the package's [Official Looks](../explanation/official-gen7-data.md#official-looks): in `pkmn/games/anil/game/archives/es-v4.14.zip`, as [Añil's install](../../anil/how-to/install-the-game.md) leaves it, or at `%USERPROFILE%\Downloads\POKEMON ANIL v4.14.zip`. Install checks its SHA-256 and reads 332 sprites from it once, into `game/anil/es-v4.14/`. Without the archive, copy the files `anil_members()` (`src/z/package/sprites.py`) lists from any unpacked Añil v4.14, such as the group's players' copy, into that folder under the same paths, and add a file named `_complete`: install and release then never ask for the archive. The owner's PC was filled so on 2026-12-31 from `%USERPROFILE%\Desktop\pokemon-anil-randomlocke-v1-es-v4.14-players\`; when the package takes a new sprite from Añil, copy again. Not needed with `--plain`.
- About 2.7 GB free in WSL for `game/` (1.8 GB without a release zip) and about 920 MB on the Windows drive for the working copy.

## Steps

### 1. Choose the working copy (optional)

The working copy defaults to `%USERPROFILE%\Documents\Pokemon\Pokemon Z-enbraile`. To put it elsewhere, set a Windows path:

```sh
export Z_GAME_DIR='C:\Users\<you>\Documents\Pokemon\Somewhere Else'
```

Install refuses a folder that exists, is not empty and has no `z_stamp.json`, so it never overwrites another copy of the game.

### 2. Install

From `pkmn/games/z/`:

```sh
uv sync
uv run z install --harness
```

The first run copies the archive into `game/archives/` if it is not there, unpacks it into `game/base/es-v2.19/`, extracts its scripts into `game/extracted/es-v2.19/scripts/`, copies the base to the working copy (about 6½ minutes) and writes the package, Minior's Core sprites and the official looks among it ([Official Gen 7 Data → Minior's Core Sprites](../explanation/official-gen7-data.md#miniors-core-sprites), [Official Looks](../explanation/official-gen7-data.md#official-looks)), and the bridge over it. Later runs write only what changed, and remove the files an earlier install wrote that this one leaves out. Options:

- `--harness` adds the bridge, so `z run` can launch the game ([How to Run the Harness](run-the-harness.md)). Without it the working copy is the game with the package, as players get it.
- `--plain` leaves the package out. With `--harness`, it is how the game as shipped is checked; alone, it is the game as shipped.
- `--full` copies the base to the working copy again, for a broken working copy.
- `--no-cache` ignores `game/` and copies the archive from Downloads afresh.

### 3. Build the game zip (for the site)

The site takes a package only inside the whole game's zip, built and tested here ([Package Design → Decisions](../explanation/package-design.md#decisions), "The package release is one game zip"): the base archive's files under its `Pokemon Z v2.19/` folder with the package installed over them, as `install` without `--harness` writes it, and `z_release.json`. From `pkmn/games/z/`:

```sh
uv run z release
```

It needs `game/base/es-v2.19/` and `game/archives/es-v2.19.zip` as step 2 leaves them (it fetches them the same way when missing, and checks the archive's SHA-256), and no working copy or game session. It writes `game/releases/es-v2.19-package-v<N>.zip`, or the path given with `--out`, in about a minute: about 831 MB, 19,526 entries. `<N>`, here and under Verification, is the package version, `VERSION` in `pkmn/games/z/src/z/package/sources.py` (20 at this writing). `z_release.json`, beside the game's files and the last entry, names the base build, the package version, the commit it was built from (`+dirty` when `pkmn/games/z/` had changes, so build the zip to upload from a clean, merged checkout) and each package file, every file the package adds or replaces over the base, with its SHA-256 and size, paths below the game's folder. Its `z_settings.json` is the package's default settings; a player's download carries the series' own.

To put it on the site, upload it as the Pokémon Z game's zip with Replace zip at `/admin/games`: the site checks every package file against `z_release.json` and refuses the zip, naming the files, when one differs. It also refuses a zip whose package version is below a minimum held by a series on the game that is not finished (the Package section of `/admin/series/<id>`), since every game below that minimum would be refused and no update could lift it; upload a newer release, or lower the minimum first, to put an older one back ([Site Games](../../../site/explanation/games.md#base-game-and-package-release), "Base game and package release").

## Verification

- A second `uv run z install --harness` copies no base and prints `overlay: 0 written, 417 unchanged`.
- `z_stamp.json` in the working copy names build `es-v2.19`, the bridge hash and `package_version` `<N>`.
- The game window's title is `Pokémon Z Randomlocke v<N>`; with `--plain` it is `Pokemon Z`.
- `uv run z release` prints `release written: …, 830853743 bytes, build es-v2.19, package v<N>: 19117 base entries, 408 package files and z_release.json under Pokemon Z v2.19/` (the size changes with the package), and `unzip -l` of the zip lists 19,526 entries, `Pokemon Z v2.19/z_release.json` last.
