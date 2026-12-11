# Mega Evolution

How Pokémon Z v2.19 does Mega Evolution: the Mega Ring and when it comes, Mega Evolution in battle and the switch that turns it off, the Mega Stones and every way the game hands them out, the trainers that Mega Evolve, what its randomizer does with stones, and the absence of Z-Moves. How series 2 uses these facts is in [Series 2 Rules](../../../series/2/reference/rules.md); this doc only gives the facts. Species and forms are in [Species and Forms](species.md).

Checked on 2026-12-11 on `es-v2.19`, in sessions `20261211-110520` (booted from the snapshot `zfacts-prison`, with `zfacts-lent` restored in it) and `20261211-111821` (booted from `zmega-ring`, taken in the first session on map 223 just after the Mega Ring scene). Two kinds of evidence are used:

- **Game data:** the game's own tables and code. Read in the running game through `z eval` unless the row says otherwise: `PBItems` and `$ItemData`, `PBMoves` and the move data, the form handlers (`MultipleForms`), `Data/trainers.dat`, and every map's and common event's commands (`load_data` of `Data/MapNNN.rxdata` and `CommonEvents.rxdata`). Scripts are cited as `NNN_Name.rb:line` from `game/extracted/es-v2.19/scripts/`. Events are cited as map, event, page and command, pages counted from 0; switches (S) and variables (V) carry the names `System.rxdata` gives them.
- **Observed:** played in the game with the driver.

## The Mega Ring

| Item | Value | How verified |
|------|-------|--------------|
| The item | "Megaevolución" (`BRAZALESPIRITUAL`, item 659), a key item in the Obj. Claves pocket: "Ahora podrás megaevolucionar a tus Pokémon usando megapiedras." It is the battle's only Mega Ring (`MEGARINGS`, `084_PokeBattle_Battle.rb:253`) | Game data |
| Where it comes | One event gives it: Escena Mega 1 (map 252) event 1 page 1 cmd 307, `Kernel.pbReceiveItem(:BRAZALESPIRITUAL)`, inside the prison section ([Story and Fights → The Prison Section](story.md#the-prison-section)). The scene starts from a floor strip in Prisión del Olvido (map 224 event 39, at (31, 21)) while V179 is 3 or 4; V179 is set to 3 by map 226 event 38 and to 20 only by the warehouse that gives the party back. After the ring the scene sets S443 "MEGAEVOLUCION", which nothing reads, sets the lent Pokémon's stone as its held item (by V174 "Inicial Prision": Aggronita, Cameruptita or Lopunnyta) and leaves the player in map 223 | Observed: from `zfacts-lent` (the lent Aggron Lv 60, V179 0), V179 set to 3 by eval and the player put at map 224 (31, 23); walking up onto the strip played the scene, which put "Megaevolución" in Obj. Claves (V180 11), left the player at map 223 (31, 11) and gave the Aggron Aggronita |
| When in the story | The prison is entered from Ciudad Luminalia - Sur (map 160 event 41, on S424 "AZ vencido") by the carriage (maps 220, 221). S424 is set only by Escenas Finales P1 (map 219 event 24), reached from Palacio Luminalia's scene (map 216 event 4, on S423 "Combate Final AZ", with the fight `AZ2`), which follows the fight `AZ1` in map 217 event 14. After the prison the story points to Batik ([Story and Fights → The Prison Section](story.md#the-prison-section), Pinot's row), where Torre Oscura, gym 7 (`LIDER7`, `badges[6]`), is entered (map 247 events 41 and 47) | Game data |
| The lent Pokémon's stone afterwards | The warehouse ([Story and Fights → The Prison Section](story.md#the-prison-section), "Party given back") stores it still holding its stone | Observed: after the warehouse, box 1 held Aggron Lv 60 holding Aggronita and the party was the own six |

## In Battle

| Item | Value | How verified |
|------|-------|--------------|
| The check | `pbCanMegaEvolve?` (`084_PokeBattle_Battle.rb:2049`): no if S34 is on; no if the battler has no Mega form for its held item; a wild Pokémon never; the player's own battlers need the ring in the bag, every other battler (foes and partners alike) does not (`pbHasMegaRing`, line 688); one Mega per side and trainer per battle | Game data |
| Choosing it | The fight menu shows the Mega button when the check passes; `A` registers the Mega, which happens before the move (`087_PokeBattle_Scene.rb:2413–2441`) | Observed: in a wild battle against a Lv 5 Rattata started by eval, with the Aggron holding Aggronita and the ring in the bag, the button read 1, `A` turned it to 2 and registered the Mega, and the attack showed "¡Aron ha Mega Evolucionado en Mega Aggron!", naming the battler by the name it kept from its Aron stage; the battler was form 1, Mega Aggron, Acero/Acero, ability Filtro, base stats 70/140/230/50/60/80 |
| After battle | The Pokémon is back in form 0 and still holds its stone: Mega Evolution does not use it up | Observed: after the battle, form 0 and Aggronita held |
| S34 | `NO_MEGA_EVOLUTION` is 34 (`000_Settings.rb:309`); while on, no side can Mega Evolve. No event turns it on or reads it | Observed: in the same battle `pbCanMegaEvolve?(0)` read false with S34 on and true with it off; with S34 on the fight menu showed no button (0) and `A` registered nothing. Without the ring in the bag it read false. Game data: no event command sets S34 or tests it |
| Trainers | The AI Mega Evolves whenever the check passes (`pbEnemyShouldMegaEvolve?`, `085_PokeBattle_AI.rb:4081`) | Game data |

## Mega Stones

| Item | Value | How verified |
|------|-------|--------------|
| Count | **114 items** give some species a Mega form, read by setting every item on a Pokémon of each species with a Mega handler and calling its `getMegaForm`. They cover 108 species: 85 in the game's Gen 1–7 range (1–809, [Species and Forms](species.md#species-by-generation)) and 23 past it, whose 21 stones are Rillaboomita, Cinderacita, Inteleonita, Corvinightita, Orbeetleita, Drednawita, Coalossalita, Megapiedra Manzánida (Flapple, Appletun and Hydrapple), Sandacondita, Toxtricitita, Centiskorchita, Hatterenita, Grimmsnarlita, Alcremita, Falinksita, Copperajita, Duraludonita, Scovillainita, Baxcalibrita, Tatsugirinita and Glimmoranita. Six stones carry "Z" (Absolita Z, Garchompita Z, Lucarionita Z, Chesnaughtita Z, Delphoxita Z, Greninjita Z), a second Mega of a species that has another. Greninjita Ash, and Pikachuita (only on the form 1 Pikachu) and Zygardita work the same way | Game data |
| Stones that do nothing | Braviarita, Seviperita, Gasteslita, Lunayita and Narvalorita lie in the Megapiedras pocket but no species Mega Evolves with them. Groudon's Mega and Kyogre's Primal handlers name `GROUDONITE` and `KYOGRITE`, which are not items, so neither form can be reached | Game data |
| Pocket and kind | All in the Megapiedras pocket (pocket 6, 131 items: the 114, the 5 above and 12 mails). Ordinary items, not key items (`ITEMTYPE` 0, `pbIsImportantItem?` false), so they can be held, given and sold. Priced 100,000 (87), 150,000 (15), 200,000 (7) or 300,000 (5) | Game data. Observed: the Aggron held Aggronita (above) |
| `pbIsMegaStone?` | Its list (`115_PItem_Items.rb:98`) leaves out 13 working stones (Toxtricitita, Greninjita Ash, Pikachuita, Rayquazita, Abomasnowita, Diancita, Chesnaughtita Z, Delphoxita Z, Greninjita Z, Rillaboomita, Cinderacita, Inteleonita, Zygardita) and names Braviarita and Seviperita; it leaves Toxtricitita out because it names `:TOXTRICITA`, which is not an item. It sets Fling's power (`083_PokeBattle_MoveEffects.rb:7219`) and the randomizer's trainer handling (below) | Game data |
| Wild held items | No species holds a stone in the wild | Game data: `wildHoldItems` of every species |
| From scripts | No script hands out a stone: crafting, drops, the Battle Tower and the points system name none | Game data: the scripts searched for every stone's name |

## Where Each Stone Comes From

Read from every event command that names a stone: `pbItemBall`, `pbReceiveItem`, `setItem` and `pbPokemonMart`. 111 of the 114 working stones appear; **Duraludonita, Pikachuita and Rayquazita appear in no event.**

| Item | Value | How verified |
|------|-------|--------------|
| Item balls (42, the same for every player) | Pidgeotita (Estación de Servicio, map 130 event 11), Florgesita (Ciudad Luminalia - Norte, 163/49), Centiskorchita (Prisión del Olvido, 223/5), Coalossalita (Prisión del Olvido, 225/42), Machampita (Fábrica de Pokéball, 236/14), Manectrita (Ruta 16, 237/15), Glalieita (Gruta Helada, 238/13), Ampharosita (Ruta 17, 242/10), Laprasita (Gruta Helada, 243/7), Abomasnowita (Pirineos de Kalos, 256/4), Alakazamita and Gengarita (Torre Oscura P0, 263/48 and 49), Beedrillita (Ruta 14, 269/15), Cameruptita (Ruta 15, 270/30), Kangaskhanita (Pueblo Fresco, 283/10), Houndoomita (Ruta 16, 284/10), Gyaradosita and Butterfreeita (Pueblo Mosaico, 290/8 and 9), Toxtricitita (Ruta 20, 292/2), Slowbrita (Ruta 19, 299/22), Aggronita and Steelixita (Cueva Desenlace, 303/24 and 25), Kinglerita (Isla Montesanto, 315/38), Sableyita and Drednawita (Antigua Forja Inundada, 318/14 and 16), Aerodactylita (Antigua Forja Inundada, 326/3 page 2, on its self switch A), Lopunnyta (Ruta 21, 339/24), Megapiedra Manzánida (Ruta 23, 354/3), Absolita (Ruta 22, 359/9), Heracrossita (Bosque Errante, 366/5), Pinsirita (Bosque Errante, 372/11), Sharpedita (Pesadilla del Circo, 374/21), Corvinightita (Ruta 24, 376/1), Copperajita (Pesadilla del Circo, 380/26), Scizorita (Maraña Oscura, 388/14), Orbeetleita (Torre Prisma, 389/37), Lucarita and Lucarionita Z (Torre Maestra, 424/10 and 11), Zygardita (Sala del Árbol Eterno, 451/3), Magearnita (Cueva de los Reflejos, 465/17), Greninjita Ash (Balneario Oculto, 468/26 page 1, on S778 "Urano vencido"), Grimmsnarlita (Corazón del Arma, 491/1) | Game data |
| Gifts and rewards (the same for every player) | Galladita (Casa in Pueblo Profano, map 50 event 2 page 1, on S430 "TIMESKIP"); Gardevoirita (an NPC in Ciudad Romantis, 233/34); Garbodorita (Ciudad Fluxus, 297/23, the Mosquetero's reward for catching "la ladrona esquiva"); Medichamita and Hatterenita together (Casa in Ciudad Fractal, 313/13, a quiz's prize); Alcremita (Casa, 313/15, for one Agua Fresca); Sandacondita (Casa, 406/3, for one Limonada); Floettita (Casa in Pueblo Cromlech, 478/3); Altarita (Café Pedrín, 302/10, with a Fairy-type Pokémon in the party); Enteita (Rosmarino, Catedral Señorial, 419/8, on V247 "Mision Jorobado" ≥ 3); Volcaronita (Eric, Ruta 26, 487/7); Delphoxita Z (Villa Pokémon, 356/30, Olivier's last scene, on V235 "Xerneas" ≥ 36); Chesnaughtita Z (Torre Prisma, 431/2 page 1, on S718 "Zygarde derrotado"); Greninjita Z (Costa Sanguina, 444/7, the Yveltal scene on V241 ≥ 8); Heatranita, Darkranita and Zeraorita (Gran Hotel Luminalia, 405/29, 12 Battle Points each, V225 "PUNTOS BATALLA"). All but Altarita are handed out through `pbItemBall`, as the item balls are | Game data; the `pbItemBall` calls read from every map's events by the `placed-stones` check |
| By the starter (V56 "Pokémon Inicial" 0, 1 or 2) | Ruta 26 (map 487 event 21): Chesnaughtita, Delphoxita or Greninjita, one page per value. After the game is beaten (S800 "JUEGO PASADO"): Crisanto (Ciudad Luminalia - Sur, 160/48) gives Greninjita, Chesnaughtita or Delphoxita, and Melia (Pirineos de Kalos, 258/26) Delphoxita, Greninjita or Chesnaughtita | Game data |
| The prison's lent Pokémon | Aggronita, Cameruptita or Lopunnyta by V174, set as the held item (Escena Mega 1, map 252 event 1 page 1 cmds 316–331) | Observed: Aggronita on the Aggron (V174 1). Game data: the other two branches |
| Shops (`pbPokemonMart`, 49 stones) | Estación de Servicio (map 130 event 8), 14: Drampita, Victreebelita, Malamarita, Hawluchita, Clefablita, Starmita, Skarmorita, Froslassita, Scolipedita, Excadrillita, Scraftita, Eelektrossita, Chandelurita, Pyroarita. Ruta 15 (map 270 event 29), 14: Barbaraclita, Dragalgita, Falinksita, Raichuita, Chimechita, Absolita Z, Staraptita, Golurkita, Meowsticita, Crabominita, Golisopita, Scovillainita, Tatsugirinita, Glimmoranita. Orfebrería in Ciudad Fluxus (map 304), event 5, 13: Venusaurita, Charizardita Y and X, Blastoisita, Sceptilita, Blazikenita, Swampertita, Rillaboomita, Cinderacita, Inteleonita, Feraligatrita, Emboarita, Meganiumita; event 6, once V926 "RECETAS" is 42 or more, 8: Salamencita, Metagrossita, Garchompita, Garchompita Z, Dragonitita, Tyranita, Baxcalibrita, Diancita | Game data |

## Trainers' Megas

| Item | Value | How verified |
|------|-------|--------------|
| Stone holders | 64 party slots in `Data/trainers.dat` hold a working stone. Among them: gym 7 Hibis (`LIDER7`, Malamar Lv 66, Malamarita), the first gym leader with one; gyms 8–12 (Anturia's Scovillain, Rupico's Diancie, Cendera's Baxcalibur, Siempreviva's Darkrai, Arrayan's Scolipede); every gym leader's rematch (`LIDER1R`–`LIDER12R`, Lv 98–99); `AZ2` (Áster y Angeline, Florges Lv 60, Florgesita), fought in Palacio Luminalia before the ring; `AZ3` (Golurk Lv 74); Olivier, Lysson, the Heraldo del Oro, Volus, Cornelio, Malvo (`MALVO1`, Corviknight), Rosmarino, Urano, three Élite Azoth grunts (Batin, Harvey, Antoine), Alca (`ALCA1` and `ALCAFINAL1`, Grimmsnarl Lv 100); the finale's Tornasola (Garchomp), Aure (Sceptile), Primula (Drampa) and Malvo "del linaje Rojo" (Charizard, Charizardita X); and the allies' teams (`CRISANTOALIADO3`–`8`, `MELIAALIADA6`–`8`). Gyms 1–6 and the Elite Four hold none | Game data |
| Scripted Megas | No event Mega Evolves a Pokémon or forces one (`makeMega` appears in no event). The player is given a stone with a Pokémon only in the prison (above). The S482 handler would make a wild Blastoise or Coalossal form 1, their Mega forms, but the scripted fights with them are boss fights, which set the form again to a plain one ([Species and Forms → How a Player Gets a Form](species.md#how-a-player-gets-a-form)) | Game data |

## The Game's Randomizer and Stones

| Item | Value | How verified |
|------|-------|--------------|
| Items | A stone handed out by an item ball or event is never replaced (`unrandomizable_item?` true for all 114), and no random item is ever a stone (`excluded_item?` true for all 114) | Game data |
| Trainers | With the species randomizer on and `MEGAS_RANDOMIZE_TO_MEGAS` true, a trainer Pokémon holding a stone that `pbIsMegaStone?` names becomes a random species of `POKEMON_MEGA_STONES` holding its stone (`247_RandomMain.rb:1313–1346`); holders of the 13 stones `pbIsMegaStone?` leaves out are not handled this way | Game data |

## No Z-Moves, Z-Crystals, Dynamax or Terastal

| Item | Value | How verified |
|------|-------|--------------|
| Items | No item is a Z-Crystal: of the 905 named items, those whose internal or Spanish name carries a Z, "cristal", Dynamax or Tera are the six "Z" Mega Stones (Megapiedras pocket), Cristal Prisma and Frasco Cristalino; no item description mentions Z-Moves, Dynamax or Terastal; the shipped English names (`Data/items_en.txt`) have no "-ium Z" | Game data |
| Moves | No move description among the 732 mentions Z-Moves, Dynamax or Terastal, and `Data/moves_en.txt` has no such names. Every move's function code but one (0x162, Belch's) has its move class in the battle code | Game data |
| Battle code | The fight menu's only extra command is the Mega button (`A`); no script names Z-Moves, Z-Crystals, Dynamax or Terastal | Game data: the scripts searched; `087_PokeBattle_Scene.rb:2401–2448` |

## Not Checked

- **That the Elite Four comes before the AZ fights,** and so before the ring; the chain was traced from `AZ1` on. Nor whether gym 7 can be reached before the prison: what opens Ciudad Batik was not traced.
- **When Alca's `ALCA1` (Petrocueva, map 127) comes** relative to the ring.
- **A fight between the ring and the warehouse,** in which the lent Pokémon could Mega Evolve.
- **A trainer's or an ally's Mega in a real battle;** read from the AI and `pbHasMegaRing`, not played.
- **Shops:** what the marts charge and whether they open as listed; the Battle Points exchange; the conditions of the quiz, Ciudad Romantis, the Casas and Ruta 26's gifts beyond the page conditions above.
- **Which Megas past Gen 7 are official and which are the game's own:** the game's data does not say. How the Gen 6–7 Megas and Primals differ from the official ones is in [Changes to Official Data](official-data.md).
- **The Z-Move search** rests on names, descriptions and code; a move the game itself calls a Z-Move under another name would not be caught.
