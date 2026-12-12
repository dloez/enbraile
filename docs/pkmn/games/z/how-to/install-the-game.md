# How to Install the Game

Install Pokémon Z v2.19 into a Windows working copy, with series 2's package, with the bridge for the harness or without it. How install works is in [Runtime Design](../explanation/runtime-design.md), the package in [Package Design](../explanation/package-design.md).

## Prerequisites

- WSL2 with Windows interop, and [`uv`](https://docs.astral.sh/uv/) installed.
- The game's archive at `%USERPROFILE%\Downloads\POKEMON Z V2.19.zip`, or already in `pkmn/games/z/game/archives/es-v2.19.zip`. It is the download linked from the author's page, `https://lostiefangames.blogspot.com/p/pokemon-z.html`. Install checks its SHA-256 against the build table and refuses any other file.
- About 1.8 GB free in WSL for `game/` and about 920 MB on the Windows drive for the working copy.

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

The first run copies the archive into `game/archives/` if it is not there, unpacks it into `game/base/es-v2.19/`, extracts its scripts into `game/extracted/es-v2.19/scripts/`, copies the base to the working copy (about 6½ minutes) and writes the package, Minior's Core sprites among it ([Package Design → Minior's Core Sprites](../explanation/package-design.md#miniors-core-sprites)), and the bridge over it. Later runs write only what changed, and remove the files an earlier install wrote that this one leaves out. Options:

- `--harness` adds the bridge, so `z run` can launch the game ([How to Run the Harness](run-the-harness.md)). Without it the working copy is the game with the package, as players get it.
- `--plain` leaves the package out. With `--harness`, it is how the game as shipped is checked; alone, it is the game as shipped.
- `--full` copies the base to the working copy again, for a broken working copy.
- `--no-cache` ignores `game/` and copies the archive from Downloads afresh.

## Verification

- A second `uv run z install --harness` copies no base and prints `overlay: 0 written, 48 unchanged`.
- `z_stamp.json` in the working copy names build `es-v2.19`, the bridge hash and `package_version` 1.
- The game window's title is "Pokémon Z Randomlocke v1"; with `--plain` it is "Pokemon Z".
