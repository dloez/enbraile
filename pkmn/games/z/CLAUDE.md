# pkmn/games/z

Adds to the root and `pkmn/` `CLAUDE.md`; never repeats them. Pokémon Z's docs live in `docs/pkmn/games/z/`: [Runtime Design](../../../docs/pkmn/games/z/explanation/runtime-design.md), [Runtime Reference](../../../docs/pkmn/games/z/reference/runtime.md), [Dictionary](../../../docs/pkmn/games/z/reference/dictionary.md), [Story and Fights](../../../docs/pkmn/games/z/reference/story.md), [Shinies](../../../docs/pkmn/games/z/reference/shinies.md), [How to Install the Game](../../../docs/pkmn/games/z/how-to/install-the-game.md) and [How to Run the Harness](../../../docs/pkmn/games/z/how-to/run-the-harness.md).

- **Gate:** `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check`, from `pkmn/games/z/`. It must pass before a change is done.
- **Environment:** WSL2 with Windows interop and mirrored networking. Only the game runs on Windows, from the working copy on the Windows filesystem (`Z_GAME_DIR`, default `%USERPROFILE%\Documents\Pokemon\Pokemon Z-enbraile`); nothing is installed there. The game window needs a Windows desktop session.
- **Game files:** `game/` holds the game as downloaded and is gitignored; it never enters the repository, and nor do saves. `%USERPROFILE%\Saved Games\Pokemon Z\` is the owner's own and is never written.
- **Game changes are preloaded Ruby only,** in `src/z/bridge/ruby/`; the game's `Scripts.rxdata`, PBS and compiled data are never edited.
- **The game is Essentials v16 on Ruby 1.8.7:** no keyword arguments or other 1.9 syntax, no `socket` library to require (the bridge uses `ws2_32` through `Win32API`), v16 class names (`PokeBattle_Pokemon`, `$Trainer`). The game redefines `Array#+` and `Array#-` to change the receiver in place, so bridge Ruby never uses them on arrays it keeps.
- **`pkmn/games/anil/` is not touched from here:** what Z shares with Añil's tooling is copied, not imported.
