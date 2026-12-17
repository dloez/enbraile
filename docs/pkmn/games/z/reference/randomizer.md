# Randomizer

Pokémon Z v2.19's own randomizer ("Modo Random"): how it is unlocked and chosen, its options, what it randomizes and how, and what the Pokédex and the move relearner show under it. What it does with Mega Stones is in [Mega Evolution → The Game's Randomizer and Stones](mega-evolution.md#the-games-randomizer-and-stones). How series 2 uses these facts is in [Series 2 Rules](../../../series/2/reference/rules.md); series 1's randomizer, the model, is Añil's [Randomizer](../../anil/reference/randomizer.md).

Checked on 2026-12-11 on `es-v2.19`, in session `20261211-134819`: a new game from the title (seed 4242, save folder `zitems`) in which the random mode was turned on, progressive, on the carriage; the snapshot `zitems-random` was taken right after. Evidence is labelled as in [Items and Shops](items.md): **Game data** (the game's tables, scripts cited as `NNN_Name.rb:line` from `game/extracted/es-v2.19/scripts/`, and event commands read in the running game) and **Observed** (seen in the game with the driver; "by eval" where the game's own code was run through `z eval`).

## Unlocking and Choosing It

| Item | Value | How verified |
|------|-------|--------------|
| The unlock | The carriage (map 66 event 1) offers the mode only if `Data/amadeus.dat` exists in the game folder (it then sets S804). The credits' scene (map 504 event 4, on S800 "JUEGO PASADO") creates the empty file. So it is unlocked per installation, not per save, once any game on it has been beaten | Game data. Observed: the working copy held a 0-byte `Data/amadeus.dat` from 2026-12-11 01:05, written when session `20261211-005406` reached the credits for the `zfacts-postgame` snapshot; with it, the new game's carriage offered the mode |
| The offer | "¿Quieres activar el MODO RANDOM? Esto podrá randomizar los Pokémon salvajes, Pokémon de entrenadores, movimientos, habilidades, objetos...": "No activar Modo Random", "Activar Modo Random", "Activar Modo Semi-Random". Random then asks "¿Quieres que el MODO RANDOM sea progresivo?" ("Sí (Recomendado)", "No") | Observed: both choices, answered Activar and Sí |
| Turning it on | `enable_random` (`247_RandomMain.rb:641`) sets S409, draws three random starters into V803–V805, and fixes the options below; non-progressive calls `toggle_progressive_random`, semi-random `toggle_semi_random` | Observed: after the choice S409 was on, the starters were Flabebe, Fletchling and Shinx |
| Options a player can change | None after the carriage. `show_config_options` (ability mode, progressive, moves, evolutions, TM compatibility, types, items, wild held items, semi-random), `show_gens_chooser` (generations) and `toggle_ev_train` exist, but no event or script calls them | Game data: every event command and script searched |

## What It Randomizes

| Item | Value | How verified |
|------|-------|--------------|
| Settings after "Activar", progressive | Abilities full random per species, moves on, TM compatibility on, items and wild held items on, evolutions off, types off, all generations | Observed: `$PokemonGlobal` after the choice: `:FULL_RANDOM_ABS`, moves true, TM compatibility true, evolutions false, types false, items true, held items true; `@random_gens` an empty array in the save written later |
| Species | Every new `PokeBattle_Pokemon` (wild, gift, starter, trainer) gets a species drawn at random from every species number (`rand(PBSpecies.maxValue - 1) + 1`) that fits the window, each time it is created; no route keeps a table (`KEEP_SAME_WILD_IN_ROUTES` false). So a trainer's team is drawn again each time the fight loads | Observed by eval: six `pbGenerateWildPokemon` calls for Pidgey gave Darumaka, Boldore, Mudbray, Koffing, Deerling, Eevee; `LIDER7` loaded twice gave two different teams of five, Lv 66–67 |
| The window | Progressive: a species' own base stat total must lie between `min_bst_cap` and `max_bst_cap` by the player's badges (`247_RandomMain.rb:728`, `756`). Maximum 420 up to 1 badge, then 460, 500, 520, 560, 600, 650, 700, 750, and 800 from 10 badges. Minimum 0 up to 2 badges, then 360, 380, 400, 420, and 440 from 7. Trainers use the player's badges, not their level | Observed by eval, 300 draws per badge count: 0 badges 180–420, 3 badges 360–500, 5 badges 405–560, 7 badges 440–600, 10 badges 440–734; the Lv 66 gym team above was drawn with 0 badges |
| Abilities | Each species (and form, where its forms differ) gets as many random abilities as its own list, none from a blacklist, kept for the save in `$PokemonGlobal.random_abs_pokemon` | Observed: a gift Diglett had Rezagado, Sebo and Silvano (index 2), against its own Velo arena, Trampa Arena and Poder Arena (`random_getAbilityList`) |
| Moves | Each species gets its level-up list with every move replaced by a random one, at the same levels; while progressive, moves up to the third gym's level are drawn with power at most 70; kept in `$PokemonGlobal.random_moves` | Observed: the Diglett's list read Calcinación, Hueso Cortante (1), Restricción (4), Pirotecnia (7) … Voltio Cruel (45), against Arañazo, Ataque Arena, Gruñido, Impresionar … Fisura |
| Items | Item balls (`pbItemBall`) give a random item instead, except key items, HMs, Mega Stones and a long list of quest items, berries and crafting ingredients (`246_RandomObjects.rb:81`); TMs become other TMs with random moves; marts are not randomized. The replacement is any item with a name except key items, Mega Stones and `ITEM_BLACK_LIST` (`246_RandomObjects.rb:23`, which holds Cenizas Sagradas and Pokésencia Refinada but no mint, Chapa, vitamin, Mini Seta, Master Ball or Poción Brillante), so any randomized item ball can give one of those. Gifts (`pbReceiveItem`) are never swapped: its swap needs `random_items_enabled?`, which is false in semi-random, and semi-random at once (`246_RandomObjects.rb:178`, `472`); so an Alpha nest's random draw stays as listed while its fixed `pbItemBall` item is swapped. Gift Pokémon hold a random item 30% of the time; wild held items are replaced per species | Game data. Observed: the two gift Pokémon held items 757 and 428 |
| Boss fights | Z's wrapper of `pbBossFight` (`247_RandomMain.rb:1567`–`1575`) starts no fight while the randomizer is on and not semi-random, and answers `nil`. An event that calls it in a conditional branch, as every one does, then runs neither the branch nor its else (`038_Interpreter.rb:727`) and goes on as after a win. The 17 story fights turn S409 off first, with S747 on until a win turns S409 back on, and are fought; a loss leaves S409 off, which the package puts right ([Package Design → The Story's Bosses](../explanation/package-design.md#the-storys-bosses)); the other 25, the Alpha nests and their like, are not, and still give their items ([Package Design → The Alpha Nests](../explanation/package-design.md#the-alpha-nests)) | Observed with the package before it fought the nests: Bosque Ladera's nest (map 28 event 8) answered Sí showed "¡El Pokémon Alfa ha huido!" with no fight, gave MT108 and Polvo Brillo, and left S215, S482, S661 and S855 off and its self switch A on. The 42 calls read from the map data |
| Semi-random | Only wild and gift species are randomized: trainers keep their teams (`247_RandomMain.rb:1281`), and abilities, moves, types and wild held items stay the game's own | Game data |
| Mega Stones | [Mega Evolution → The Game's Randomizer and Stones](mega-evolution.md#the-games-randomizer-and-stones) | — |

## What the Pokédex and the Relearner Show

| Item | Value | How verified |
|------|-------|--------------|
| The Pokémon | A Diglett given by `pbAddPokemonSilent` under the randomizer, owned in the dex; `getAbilityList` [Rezagado, Sebo, Silvano (H)], ability Rezagado, moves Pirotecnia, Danza Lluvia, Maquinación, Beso Dulce | Observed |
| The Advanced Pokédex (S200, on from the intro) | Shows the game's own data, not the run's: page 2 "HABILIDADES: Velo arena", "HABILIDAD OCULTA: Poder Arena"; pages 4–5 "MOVIMIENTOS POR NIVEL" 01 Arañazo, 01 Ataque Arena, 04 Gruñido, 07 Impresionar, 12 Bofetón Lodo, 15 Magnitud, 18 Terratemblor, 23 Golpe Bajo, 26 Bomba Fango, 29 Tierra Viva, 37 Cuchillada, 40 Terremoto, 45 Fisura. It lists one of the species' two regular abilities | Observed: the page opened for Diglett by running, through the map interpreter, the same `AdvancedPokedex.new(AdvancedPokedexScene.new).pbStartScreen` call the Pokédex's fourth page makes; screenshots of pages 1, 2, 4 and 5 and the scene's `@infoArray` and `@levelMovesArray` |
| The move relearner ("Recordar Movs") | Offers the run's randomized moves: for the Lv 20 Diglett, Calcinación, Hueso Cortante and Restricción, the randomized level 1–4 moves it no longer knows | Observed: `pbRelearnMoveScreen` on the Diglett run through the map interpreter, as the "Recordar Movs" assistant's event in Laboratorio Flare (map 5 event 27) runs it; screenshot and the scene's `@moves` |
| The ability change | Offers `getAbilityList`, so the randomized abilities ([Items and Shops](items.md#ability-change-mini-seta)) | Game data |

## Reuse

| Item | Value | How verified |
|------|-------|--------------|
| What it does that bears on reuse | It draws from every species, Gen 8–9 and the game's own included (a Sobble and a Toxel were drawn), since `random_gens` stays empty and its chooser is unreachable; its caps reach 800; every Pokémon is drawn again each time it is created, trainer teams included; the Pokédex shows the game's own abilities and moves | The observations above |

## Not Checked

- **Non-progressive and semi-random** were not chosen in game.
- **A randomized item ball, TM or evolution** was not picked up or seen.
- **What the summary screen shows** for the randomized abilities.
- **Wild encounters walked into** under the randomizer; the species draw was seen through `pbGenerateWildPokemon` only.
