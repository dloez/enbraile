# Pokémon Z

Pokémon Z v2.19, the Spanish fan game series 2 is played on, and its tooling in `pkmn/games/z/`: the `z` command installs the game into a Windows working copy, builds the game zip with the package installed over the base that an admin uploads to the site, and with the bridge launches it held under a pinned clock and seed, reads its state, runs Ruby in it, drives it, saves it into its own data root and takes and boots snapshots. Series 2's package of the game is built on it: install writes it over the game, and a new game starts set up for series 2 with no mode menu and the monotype challenge closed. What the release's files say about the game itself is gathered in [series 2's findings](../../../work-in-progress/series-2/pokemon-z-findings.md).

## Key Facts

- Essentials v16 (Spanish edition) on an mkxp-z of November 2020 with Ruby 1.8.7; Añil is Essentials v21, so Añil's bridge and mod do not run here. The bridge is Wonder's Pokémon Z bridge of v2.18, renamed ([Runtime Design → Where It Comes From](explanation/runtime-design.md#where-it-comes-from)).
- The game's own saves are in `%USERPROFILE%\Saved Games\Pokemon Z\`; harness games save into `~/.local/share/enbraile/z/saves/` instead, and a hand start of the working copy refuses to save.
- Game changes are preloaded Ruby only: the bridge and the package.

## Reference

- [Runtime](reference/runtime.md): what was verified on the running game
- [Dictionary](reference/dictionary.md)
- [Shinies](reference/shinies.md): the shiny roll and its measured wild rate, the Shiny Charm and Poké Radar no event gives, and S457, which the Poción Brillante and a Torre Oscura floor tile turn on
- [Species and Forms](reference/species.md): the 1,018 species by the game's own generation ranges, the alternate forms its data holds (Alolan only for final stages), the 35 species whose plain sprites Z redraws, and the transformers and places that give them
- [Changes to Official Data](reference/official-data.md): how the game changes the official Gen 1–7 species, forms, moves and abilities it holds against Gen 7 data read from PokeAPI at a pinned commit: types, base stats, abilities, evolutions, moves' values and effects, and the official moves, abilities and forms it lacks
- [Changes to Official Learnsets](reference/official-learnsets.md): the same for level-up, TM and tutor, and egg learnsets, against Ultra Sun and Ultra Moon
- [Mega Evolution](reference/mega-evolution.md): the Mega Ring in the prison section, Mega Evolution in battle and S34, the 114 working Mega Stones and every item ball, gift and shop that gives one, the trainers that Mega Evolve, and no Z-Moves
- [Items and Shops](reference/items.md): the 21 mints and where they are sold and found, the Mini Seta's ability change, the competitive held items and their shops, the IV and EV items, crafting, the Battle Points exchange and the Cenizas Sagradas
- [Challenge Modes](reference/modes.md): the difficulty and nuzlocke modes chosen at a new game and what each enforces, whiteouts included, the monotype challenge and the inverse battles
- [Randomizer](reference/randomizer.md): how the game's own random mode is unlocked and chosen, what it randomizes and how, and what the Pokédex and the move relearner show under it
- [Save Format](reference/saves.md): the save, autosave and backup files, the 15 Marshal dumps and what they hold, and reading a save outside the game
- [Level Caps](reference/level-caps.md): the game's own soft cap by gym switches and where experience and levels get past it (battles, captures, the Rare Candy, the Day Care), series 2's default caps, and each gym leader's highest level
- [Story and Fights](reference/story.md): the prison's party swap, which late named fights the story needs, the Lv 95 fights, El Arma Definitiva's dungeon and which of its grunts the route forces, the finale's fights in order, and the gym each trainer belongs to with each gym's maps

## Explanation

- [Runtime Design](explanation/runtime-design.md)
- [Package Design](explanation/package-design.md): series 2's package, the preloaded layer `z install` writes, and `z check`: a new game set to Normal, Set style, no Nuzlocke and the game's own randomizer, progressive, with no menu, the settings file read, the save marked, official Gen 7 species and move data in play and on every screen, move descriptions included, every random Pokémon drawn fixed per save from official Gen 1–7 species in the settings' windows, no evolution outside them, the Nuzlocke's deaths, one capture per map, forced nicknames, at most two strong Pokémon in the party, a hard level cap per gym, the Battle Tower and the leaders' rematches kept shut, the autosave after each event, and the marts, crafting, Battle Points prizes and gifts held to the settings' bans, each competitive item sold once and one Mega Stone sold at the League, no Mega Evolution while the settings turn it off, a gym reward chosen in a menu right after each gym, and the shinies rolled at the settings' odds, none at the shiny cap, a shiny hatch's bonus egg and no shiny released, the families the player has lost back in the eggs with another egg after each, every egg it gives hatching after the settings' steps, the settings in force and the shiny odds shown in the game's options, the 35 species Z redraws drawn with their official looks from Añil's sprites, and the game's events and state sent to the site after each autosave, signed with the player's key, from an outbox that waits while offline, with a battle that never ended or was never saved told in the feed

## How-to

- [Install the Game](how-to/install-the-game.md): the working copy, and the game zip for the site
- [Run the Harness](how-to/run-the-harness.md)
