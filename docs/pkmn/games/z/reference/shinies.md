# Shinies

How often Pokémon Z v2.19 makes a Pokémon shiny, what raises the chance, and what forces one. How series 2 uses these facts is in [Series 2 Rules → Shinies](../../../series/2/reference/rules.md#shinies); this doc only gives the facts.

Checked on 2026-12-11 on `es-v2.19`, in session `20261211-104155` (seed 4242), booted from the snapshot `zfacts-party`. Two kinds of evidence are used:

- **Game data:** read from the scripts (`game/extracted/es-v2.19/scripts/`, as `NNN_Name.rb:line`), `PBS/items.txt` and every map's and common event's commands (`Data/MapNNN.rxdata`, `CommonEvents.rxdata`, read with `rubymarshal`). Events are cited as map, event and page, pages counted from 0.
- **Observed:** run in the game with `z eval` or played with the driver. Wild Pokémon were made with the game's own `pbGenerateWildPokemon` (random species 1–721, Lv 20, on map 66), which runs every `onWildPokemonCreate` handler. Each one was counted twice: shiny as the game says (`isShiny?`) and shiny by its personal ID, the roll below recomputed. A shiny the personal ID does not explain would have been forced.

## The Shiny Roll

| Item | Value | How verified |
|------|-------|--------------|
| Base chance | `SHINYPOKEMONCHANCE` is 100 (`000_Settings.rb:38`). A Pokémon is shiny when the two 16-bit halves of its personal ID XOR its owner's trainer ID, XORed together, are below 100: 100 in 65,536, about 1 in 655 (0.153%) (`122_PokeBattle_Pokemon.rb:331–338`). A forced flag (`@shinyflag`, set by `makeShiny`) overrides the roll | Game data. Observed: `SHINYPOKEMONCHANCE` read as 100 |
| Wild rate | 100,000 wild Pokémon with nothing in the bag and no switch on: 140 shiny (1 in 714), all 140 by the personal ID. 152.6 were expected at 1 in 655 | Observed |
| Rate per battle | A wild battle meets one wild Pokémon, so at 1 in 655 a player meets 0.15 shinies per 100 wild battles: 0.46 in 300 (37% chance of at least one) and 1.53 in 1,000 (78%). How many wild battles a run fights is the player's | Arithmetic on the base chance |
| What the game says | An NPC in Pueblo Lienzo and one in Pueblo Acrílico say "La probabilidad de Pokémon shiny es de 0.15%" (map 3 event 47, map 25 event 51); after the credits, map 504 event 47 says 0.1%, "1 de cada 1000" | Game data |

## Raising the Chance

| Item | Value | How verified |
|------|-------|--------------|
| Shiny Charm | "Amuleto Iris" (`SHINYCHARM`, item 525, a key item). Held in the bag, a wild Pokémon that is not shiny draws a new personal ID up to twice, three rolls in all (`098_PField_Field.rb:849–854`), about 1 in 219; a bred egg gets two extra rolls (`108_PField_DayCare.rb:336–345`). **No event gives it and no shop sells it,** and the item randomizer's blacklist holds it (`246_RandomObjects.rb:43`), so it is never handed out at random either | Observed: with one added to the bag by eval, 100,000 wild Pokémon gave 457 shiny (1 in 219), all by the personal ID; 457.1 were expected. Game data: no map or common event names it |
| Masuda method | A bred egg whose parents have different languages gets five extra rolls (`108_PField_DayCare.rb:337`) | Game data |
| Poké Radar | Its chains raise the chance of a shiny patch of grass (`118_PItem_PokeRadar.rb:76–81`). **No event gives it and no shop sells it;** the item randomizer's blacklist holds it (`246_RandomObjects.rb:40`) | Game data |
| Chaining | No other chain or extra roll: `isShiny?` is the only roll. Of the `onWildPokemonCreate` handlers, those of `104_PField_EncounterModifiers.rb` force shininess only by S457 (below) and on any wild Ursaring made while S482 ("combates modificados") is on (lines 87–243); the Poké Radar's handler forces it on a shiny patch (`118_PItem_PokeRadar.rb:192–199`) | Game data. Observed: every wild shiny above matched its personal ID |
| A forced Ursaring | S482 is on only around scripted fights: 43 event commands turn it on just before a `pbBossFight` or `pbWildBattle` (a nest's boss, for example map 99 event 21) and off after. None of those fights names an Ursaring, so it is forced shiny only where a scripted fight's Pokémon is an Ursaring, as a randomizer could make it; the package builds the Alpha nests' drawn Pokémon with S482 off, so not there ([Package Design → The Alpha Nests](../explanation/package-design.md#the-alpha-nests)) | Game data: the commands setting S482 and the fight calls beside them |

## Forcing a Shiny: S457

| Item | Value | How verified |
|------|-------|--------------|
| The switch | `SHINY_WILD_POKEMON_SWITCH` is 457 (`000_Settings.rb:303`). While it is on, **every** wild Pokémon made is shiny (`104_PField_EncounterModifiers.rb:9–14`); the end of any wild battle turns it off (`116_PItem_ItemEffects.rb:160–162`) | Observed: with S457 on, 1,000 wild Pokémon were all shiny and S457 stayed on; after `Events.onWildBattleEnd` S457 was off and 1,000 more gave 1 shiny |
| Poción Brillante | `SHINYZADOR`, item 565, an ordinary item priced 400. Used from the bag it says "El siguiente Pokémon salvaje que te encuentres será shiny." and turns S457 on, or refuses with "Ya has bebido una Poción Brillante." while it is on (`116_PItem_ItemEffects.rb:149–158`) | Game data |
| Where the potion comes from | Item balls in Bastión Pokémon (map 84 event 4, map 276 event 43, map 322 event 25), Gran Hotel Luminalia (map 405 event 28) and Bahía Azul (map 432 event 9); nests (`nido`) that give one of five items at random, the potion one of them, in Colina de Tormenta (map 99 event 21), Ruta 15 (map 234 event 26), Ruta 22 (map 359 event 3), Expansiones de Luminalia - Sur (map 361 event 8) and Bosque Errante (map 368 event 13), and two of five in Ruta 23 (map 373 event 17); and crafting, from recipe count 48 (`RECETAS_CRAFTEO` ≥ 48), with one Polvo Brillante, one Rocío Matinal and one Escama Dura (`222_Crafteo.rb:353–359`). Polvo Brillante lies in about 40 item balls. No shop sells the potion | Game data: the events naming `SHINYZADOR`; no shop command or mart script names it |
| Torre Oscura's tile | Torre Oscura P1 (map 264) event 6, at (58, 16), is a floor tile (touch trigger, no graphic), not a sign. Stepping on it (page 0) shows the picture `rotMazmorra1` and turns S457 on, the potion's switch, so the next wild battle anywhere is shiny. Its page 1, on S457, does nothing; its page 2, on S462, does nothing either. So the tile works again whenever S457 is off and the map's events have refreshed (leaving and coming back does it), until S462 is set by Torre Oscura P2 (map 262 event 23). Event 7, an autorun on S457, fades and erases the picture the first time only (self switch A). Torre Oscura P1 has no wild encounters of its own | Observed: on map 264 with S457 and S462 off, stepping onto (58, 16) turned S457 on and showed `rotMazmorra1`; the next wild Pokémon made was shiny. After the end-of-battle handler turned S457 off and the map refreshed, stepping off and back on turned it on again. With S462 on it stayed off. Game data: map 264 events 6 and 7, map 262 event 23, `PBS/encounters.txt` |

## Not Checked

- A real wild battle: the forced shiny and the switch's reset were seen through the game's handlers, not in a played battle. Whether returning from a battle refreshes Torre Oscura P1's events without leaving the map was not run.
- Using the potion from the bag: its handler was read, not run.
- Eggs: the Masuda and Shiny Charm rolls for eggs were read, not sampled.
- Trainer Pokémon marked shiny in `PBS/trainers.txt`.
