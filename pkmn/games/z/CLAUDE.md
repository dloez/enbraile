# pkmn/games/z

Adds to the root and `pkmn/` `CLAUDE.md`; never repeats them. Pokémon Z's docs live in `docs/pkmn/games/z/`, listed in the pkmn index.

- **Gate:** `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check`, from `pkmn/games/z/`. It must pass before a change is done.
- **Environment:** WSL2 with Windows interop and mirrored networking. Only the game runs on Windows, from the working copy on the Windows filesystem (`Z_GAME_DIR`, default `%USERPROFILE%\Documents\Pokemon\Pokemon Z-enbraile`); nothing is installed there. The game window needs a Windows desktop session.
- **Game files:** `game/` holds the game as downloaded and is gitignored; it never enters the repository, and nor do saves. `%USERPROFILE%\Saved Games\Pokemon Z\` is the owner's own and is never written.
- **Game changes are preloaded Ruby,** in `src/z/bridge/ruby/` and `src/z/package/ruby/`, **and graphics the install generates** from the game's own files, or takes from Añil v4.14's hash-checked archive, into the working copy, under new file names (owner, 2026-12-12 and 2026-12-20); the game's `Scripts.rxdata`, PBS, compiled data and shipped graphics are never edited, and no graphic enters the repository.
- **The game is Essentials v16 on Ruby 1.8.7:** no keyword arguments or other 1.9 syntax, no `socket` library to require (the bridge uses `ws2_32` through `Win32API`), v16 class names (`PokeBattle_Pokemon`, `$Trainer`). The game redefines `Array#+` and `Array#-` to change the receiver in place, so bridge and package Ruby never use them on arrays they keep.
- **`pkmn/games/anil/` is not touched from here:** what Z shares with Añil's tooling is copied, not imported.
- **A new package version comes with its entry in `pkmn/site/shared/z-changelog.ts`,** in both languages and written for the players, in the same change: the site shows it once that version is uploaded (owner, 2027-01-01).
