# Pokémon Z

Pokémon Z v2.19, the Spanish fan game series 2 is played on, and its tooling in `pkmn/games/z/`: the `z` command installs the game into a Windows working copy, and with the bridge launches it held under a pinned clock and seed, reads its state, runs Ruby in it, drives it, saves it into its own data root and takes and boots snapshots. Series 2's package of the game is built on it. What the release's files say about the game itself is gathered in [series 2's findings](../../../work-in-progress/series-2/pokemon-z-findings.md).

## Key Facts

- Essentials v16 (Spanish edition) on an mkxp-z of November 2020 with Ruby 1.8.7; Añil is Essentials v21, so Añil's bridge and mod do not run here. The bridge is Wonder's Pokémon Z bridge of v2.18, renamed ([Runtime Design → Where It Comes From](explanation/runtime-design.md#where-it-comes-from)).
- The game's own saves are in `%USERPROFILE%\Saved Games\Pokemon Z\`; harness games save into `~/.local/share/enbraile/z/saves/` instead, and a hand start of the working copy refuses to save.
- Game changes are preloaded Ruby only.

## Reference

- [Runtime](reference/runtime.md): what was verified on the running game
- [Dictionary](reference/dictionary.md)
- [Shinies](reference/shinies.md): the shiny roll and its measured wild rate, the Shiny Charm and Poké Radar no event gives, and S457, which the Poción Brillante and a Torre Oscura floor tile turn on
- [Story and Fights](reference/story.md): the prison's party swap, which late named fights the story needs, the Lv 95 fights, El Arma Definitiva's dungeon and which of its grunts the route forces, and the finale's fights in order

## Explanation

- [Runtime Design](explanation/runtime-design.md)

## How-to

- [Install the Game](how-to/install-the-game.md)
- [Run the Harness](how-to/run-the-harness.md)
