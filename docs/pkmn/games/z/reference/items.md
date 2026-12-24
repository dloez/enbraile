# Items and Shops

What Pokémon Z v2.19 sells and hands out that series 2's shop, nature and ability rules depend on: the mints, the Mini Seta's ability change, the competitive held items, the IV and EV items, the Rare Candies, crafting, the Battle Points exchange and the Cenizas Sagradas. How series 2 uses these facts is in [Series 2 Rules](../../../series/2/reference/rules.md); this doc only gives the facts. Mega Stones are in [Mega Evolution](mega-evolution.md), the Poción Brillante in [Shinies](shinies.md), the game's randomizer and what it does to items in [Randomizer](randomizer.md).

Checked on 2026-12-11 on `es-v2.19`, in sessions `20261211-134819` (a new game from the title, seed 4242, save folder `zitems`), `20261211-140203` (booted from the snapshot `zfacts-postgame`, which has S800 "JUEGO PASADO" on, save folder `zitems2`) and `20261211-141249` (the same snapshot, save folder `zitems3`). Two kinds of evidence are used:

- **Game data:** the game's own tables and code. Read in the running game through `z eval` unless the row says otherwise: `$ItemData`, `PBItems`, the item handlers, `dexdata.dat`, and every map's and common event's commands (`load_data` of `Data/MapNNN.rxdata` and `CommonEvents.rxdata`). Scripts are cited as `NNN_Name.rb:line` from `game/extracted/es-v2.19/scripts/`. Events are cited as map, event and page, pages counted from 0; switches (S) and variables (V) carry the names `System.rxdata` gives them. A shop's stock is its `pbPokemonMart` list.
- **Observed:** seen in the game with the driver. Every shop and NPC below was reached by a map transfer run through `z eval`, with money, Mini Setas, ingredients and switches set by eval where a row says so; the talk, menus, choices and purchases were then driven with button presses. Where a row says "by eval", the game's own code was run through `z eval` (an item handler on a party Pokémon, or a scene started through the map interpreter) instead of through the menus.

## Prices

| Item | Value | How verified |
|------|-------|--------------|
| What a shop charges | The item's own price: no event sets `$game_temp.mart_prices`, so every mart charges `$ItemData` price (`149_PScreen_Mart.rb:17`) | Game data. Observed: the Herbolario, Briof, two Luminalia Oeste shops, the Hospicio mint seller and the Casa de Entrenamiento showed those prices; the Herbolario charged them |

## Mints

| Item | Value | How verified |
|------|-------|--------------|
| The items | 21 mints, items 682–702 (`HASTYMINT` Menta Activa … `SERIOUSMINT` Menta Seria), one for each of the 20 natures that change a stat plus Menta Seria (neutral); pocket 5, price 30,000 each | Game data |
| Effect | Using one sets the Pokémon's nature (`natureflag`) | Observed by eval: a Menta Activa's handler turned a Garchomp from Miedosa to Activa ("Garchomp ha cambiado su naturaleza.") |
| Herbolario, Ciudad Romantis (map 275, event 1) | Sells all 21 at 30,000; no page condition | Observed: in `20261211-140203` the buy list showed the mints at ₽30000, and each one bought took 30,000 |
| Hospicio Acrílico, Pueblo Acrílico (map 26, event 11) | Madame Caléndula sells all 21 at 30,000, on S683 "AncianitaAcrilica". S683 is set only by Estación Luminalia event 16 page 1 (maps 375 and 430, on S685 "Anillo Calendula"), when the player returns her ring and she leaves for Pueblo Acrílico | Observed: with S683 off she was absent; with S683 set by eval her "Comerciar" opened the 21 mints at 30,000. Game data: the S683 and S685 chain |
| Item balls | Menta Firme (Ruta 5, map 55 event 7); Menta Modesta (Ciudad Luminalia - Este, map 161 event 15) | Game data |
| A trade | A house in Ciudad Grisalla (map 19, event 23) gives Menta Osada and Menta Mansa once for Pelaje Fino: it asks for 2, checks for more than 1 and takes up to 3. It gives them through `Kernel.pbItemBall`, so under Z's randomizer they would be swapped like an item ball | Game data |
| Alpha nests ("Nido Alfa") | After its boss fight each nest gives a fixed item and one item drawn at random from five (`[...][rand(5)]`), and some nests two such draws. Mints in those draws: Bosque Ladera (map 28 event 8: Seria), Pantano Profano (44/5: Modesta, Firme), Ruta 5 (56/19: Seria), Ruta 10 (96/11: Osada, Agitada; Grosera, Osada, Agitada), Ruta 11 (110/21: Firme, Modesta), Santuario Prosperidad (118/15: Agitada, Serena; Mansa, Alegre, Activa), Ruta 12 (137/13: Firme, Modesta), Ciudad Batik (247/23: Firme, Modesta) | Game data |
| Other sources | No species holds a mint in the wild, Pickup's lists hold none, and no crafting recipe, Battle Points prize or script names one | Game data: `dexdata.dat` held items of every species, `Kernel.pbPickup` (`098_PField_Field.rb:1061`), `222_Crafteo.rb`, the exchange events below, every script searched for the 21 names |
| Under Z's randomizer | Any randomized item ball can give a mint, as it can a Chapa, a vitamin or a Poción Brillante; gifts and nest draws are not swapped ([Randomizer](randomizer.md#what-it-randomizes)) | Game data |

## Ability Change (Mini Seta)

| Item | Value | How verified |
|------|-------|--------------|
| The Mini Seta | `TINYMUSHROOM`, item 38, price 20,000 | Game data |
| The two NPCs | The "Experto en Habilidades" in Academia Novarte (Ciudad Novarte, map 90 event 52, no condition) and Dendro in Pueblo Acrílico (map 25 event 33, on S257 "Dendro Acrílico", which Estación de Servicio event 4 page 2 sets). Both run `pbChangeAbility` (`244_Cambia_Habilidades.rb:1`) | Game data. Observed: the Novarte expert |
| What it costs | One Mini Seta, taken after a successful change. The event also requires money of at least 1 (`111` money ≥ 1); with less it says "Ah, ya veo que eres pobre. Vuelve cuando tengas 10.000 pokécuartos." No money is taken | Observed: with 3,000 money the change went through, the Mini Seta was used up and the money stayed 3,000; with 0 money and a Mini Seta the expert gave the "pobre … 10.000" lines and changed nothing |
| Which Pokémon | Any party member that is not an egg or Shadow and has more than one ability in its list, chosen on the party screen; Dendro's line says "del primer Pokémon", but his event runs the same chooser | Observed: the party screen opened and a Scizor in the fifth slot was picked. Game data: the chooser's filter and Dendro's event |
| Which ability | Any of `getAbilityList`, the hidden one marked "(H)" and allowed; choosing the current one does nothing and keeps the Mini Seta | Observed: Scizor was offered Enjambre, Experto and "Metal Liviano (H)"; choosing Metal Liviano gave it ability index 2. Game data: the current-ability branch |
| Under Z's randomizer | `getAbilityList` returns the run's randomized list, so the change offers those abilities | Game data (`247_RandomMain.rb:1155`); see [Randomizer](randomizer.md) |
| Where Mini Setas come from | 33 events: 32 item balls across the region (four in Ciudad Romantis, map 233 events 13, 14, 15 and 39; six in Bosque Errante) and one gift in Ciudad Novarte (map 80 event 29). In the wild, Paras, Parasect, Foongus, Amoonguss, Morelull and Shiinotic hold one in their common slot; Shroomish and Breloom, which the NPCs' line names, hold none. A wild Pokémon's held item drops into the bag when it faints in battle (`223_Dropeo.rb`) | Game data. Observed: 400 wild Paras generated by `pbGenerateWildPokemon` held Mini Seta 279 times, Seta Grande 87, Seta Aroma 34 |

## Competitive Held Items

| Item | Value | How verified |
|------|-------|--------------|
| Briof, Pueblo Acrílico (map 25 event 46) | Page 0, on S595 "Furfrou varicolor 4" (set in Pueblo Mosaico, map 331 event 7, at the end of the Furfrou quest, where Briof says he is moving to Pueblo Acrílico): Restos 200, Casco Dentado 200, Banda Focus 5,000, Mineral Evolutivo 70,000, Cinta Experto 200, Garra Rápida 100, Globo Helio 20,000, Llamasfera 100, Toxisfera 100, Raíz Grande 200, Seguro Debilidad 1,000, Roca del Rey 100. Page 1, on S800 "JUEGO PASADO" alone: the same plus Vidasfera 200, Pañuelo Elección 200, Cinta Elección 100, Gafas Elección 200, Chaleco Asalto 9,800 and Coraza Asalto 9,800. Page 1 does not need S595 | Observed: page 1, with S595 off and S800 on, in `20261211-140203`; its 18 items and prices read from the open shop and its screenshot. Game data: page 0 and both conditions |
| Ciudad Luminalia - Oeste (map 162), no conditions | Event 11: Mineral Evolutivo 70,000, Tarjeta Roja 20,000, Hierba Blanca 5,000, Hierba Única 5,000, Botón Escape 20,000. Event 13: Cinta Fuerte 20,000, Gafas Especiales 20,000, Banda Focus 5,000, Garra Afilada 21,000, Colmillo Agudo 2,100. Event 12: Polvo Brillo, Periscopio, Telescopio, Lupa | Observed: events 11 and 13 opened, stock and prices read. Game data: event 12 |
| Other held-item shops | Ciudad Relieve (map 133 event 41): Hierba Única, Hierba Mental, Hierba Blanca. Gems: Pueblo Profano (map 42 events 18, 19) and the Orfebrería in Ciudad Fluxus (map 304 events 10, 11). Pueblo Sanguino (map 360 event 11) sells a Globo Helio | Game data |
| Item balls | Restos (Ruta 6, map 41 event 15), Vidasfera (Catacumbas Orientales, map 330 event 17, on S339 and S430 "TIMESKIP"), Pañuelo Elección (Torre Prisma, 389/15), Cinta Elección (Maraña Oscura, 388/13), Gafas Elección (Pesadilla del Circo, 374/20), Chaleco Asalto (Ruta 18, 288/3), Banda Focus (Ruta 9, 103/6 and 97/11; a house in Ciudad Grisalla, 19/22), Casco Dentado (a house, 98/10), Mineral Evolutivo (Ciudad Óleo, 59/12; a gift in Academia Novarte, 90/49) | Game data |
| Wild and Pickup | Munchlax holds Restos in all three slots; Pickup's rare list includes Restos | Game data |

## IV and EV Items

| Item | Value | How verified |
|------|-------|--------------|
| Chapas | Chapa Vigor, Fuerte, Robusta, Sabia, Espíritu and Ímpetu (`SCapsula`, `ACapsula`, `DCapsula`, `AECapsula`, `DECapsula`, `VCapsula`, items 542–547, 20,000 each): +7 to one IV, to at most 31. Chapa Radiante (`CHAPADORADA`, item 803, 100,000): +7 to every IV | Observed by eval: Chapa Vigor took an HP IV from 10 to 17; Chapa Ímpetu took a Speed IV from 25 to 31. Game data: the descriptions and prices |
| Where Chapas come from | No shop sells them. Each of the six lies in 24 to 28 events: item balls, Alpha nest draws, gym leaders' rewards, and the Battle Points exchange (below). Chapa Radiante: item balls on Ruta 13 (159/28), Ruta 20 (292/24), El Arma Definitiva (471/43), two gym leaders' rewards (Bastión Pokémon 84/4 and 276/43) and a gift at the Cuartel Mosquetero (22/3 page 7, on S345) | Game data |
| Vitamins | Polvo Más PS … Polvo Carburante (items 251–256, +10 EVs, 1,500): no shop; 0 to 3 events each | Game data |
| Inyecciones | Inyección PS … Inyección Carburante (+20 EVs, 3,000): sold in the Casa de Entrenamiento, Pueblo Vánitas (map 155 event 2, no condition) and in Hospicio Acrílico (map 26 event 7, on V198 "Paciente Acrilica" ≥ 2, which Torre Oscura P3 event 15 sets); 0 to 3 other events give each, and crafting (below) | Observed: the Casa de Entrenamiento shop, six Inyecciones at 3,000. Game data: the Hospicio shop and the other sources |
| Wings | Pluma Vigor … Pluma Ímpetu (+1 EV, 300): Ciudad Relieve (map 133 event 5) and Hospicio Acrílico (map 26 event 4, on S380 "Plumanegra Acrilico") | Game data |
| Power items | Pesa Recia … Franja Recia: Casa de Entrenamiento (map 155 event 3) and Pueblo Acrílico (map 25 event 42, on S495 "Mario y Luigi") | Game data |
| EV-lowering berries | Baya Grana … Baya Tamate: Pueblo Acrílico (map 24 event 38) and Huerto Vánitas (map 156 event 4) | Game data: the maps' `pbPokemonMart` stocks and `MapInfos.rxdata` names, read by `z check shops` and `z eval` on 2026-12-12 |
| Pokésencia Refinada | `POKESENCIAREFINADA`, item 675, 100,000: "Aumenta los Puntos de Esfuerzo del Pokémon en todas las estadísticas y no se consume al usarla". No event names it, and of the scripts only its handler and the randomizer's lists do | Game data |
| Imbuida stones | Piedra Fuego, Agua, Hoja, Trueno, Lunar, Solar, Alba, Día and Noche Imbuida (`FIRESTONEIMBUIDA` … `DUSKSTONEIMBUIDA`, items 847–855, 40,000): evolve a Pokémon as the plain stone does and raise each of its IVs by 7, to at most 31 each and 186 in all (`116_PItem_ItemEffects.rb:784`–`821`); crafting makes them ([Crafting](#crafting)) | Game data |

## Rare Candies

Read on 2026-12-16 from the base game's map and common event files (`Data/MapNNN.rxdata`, `CommonEvents.rxdata`) and the extracted scripts, not in the running game.

| Item | Value | How verified |
|------|-------|--------------|
| The cups | An event the player examines, with no condition, message or limit, runs `$PokemonBag.pbStoreItem(:RARECANDY,10)`: 10 Caramelos Raros straight to the bag each time. They stand in the "Centro Pokémon" maps (such as map 10 event 19 and map 18 event 9) and in Pueblo Acrílico (25/27), Casa Grande (68/27), Fort Leviatán (125/39), Palacio Luminalia (193/29), Almacén de Pokémon (254/3) and the Gran Hotel Luminalia (405 and 429, events 10 and 11) | Game data |
| The game's own hint | Pueblo Lienzo (3/47, and 504/47): "Puedes conseguir Caramelos Raros infinitos \"hablando\" con las tazas de los Centros Pokémon." | Game data |
| Otro Lugar (445/12, on S739) | "Conseguir caramelos" gives 100 | Game data |
| Other sources | The lottery in Ciudad Luminalia - Oeste (162/18), for its last four digits; Pickup's common list (`098_PField_Field.rb:1075`) | Game data |
| Under Z's randomizer and series 2's package | The cups are not swapped: they store the item directly, through neither `pbItemBall` nor `pbReceiveItem`, and the package's two wrappers of `pbStoreItem` (`z_captures.rb`, `z_stones.rb`) leave it alone | Read in the code |

## Crafting

| Item | Value | How verified |
|------|-------|--------------|
| How it opens | "Crear" in the pause menu (`206_Menu_Mejorado.rb:1373`) runs `pbItemCrafter` (`222_Crafteo.rb:17`) | Game data. Observed: `pbItemCrafter` opened "LISTA DE RECETAS" |
| Which recipes | Recipe N is listed while V926 "RECETAS" ≥ N, for N from 0 to 49. The carriage sets V926 to 2 at the start, Cueva Grisalla sets it to 3, and 47 "Alquimia Pokémon" pages around the region add 1 each | Observed: V926 was 2 on the carriage of the new game; with V926 set to 49 by eval the list held 50 recipes. Game data: the setters |
| Recipes that break a rule (discovery: shiny potions, IV and EV items, Pokémon outside the rules, mints; and revives) | 31–36 Inyección PS … Inyección Carburante (one ingredient each: Azúcar Meloso, Fibra Elástica, Virutas Férreas, Fluido Onírico, Esquirlas Frías, Pluma Suave); 39–41 and 44–46 the six Chapas (Grava Seca plus one other); the nine "Imbuida" evolution stones, which raise every IV by 7 ([IV and EV Items](#iv-and-ev-items)); the Hierba Revivir, a revive; 48 Poción Brillante (Polvo Brillante, Rocío Matinal, Escama Dura); 49 Embrión M (3 Polvo de Hueso, 3 Fluido Onírico, Gen Misterioso), which the tank in Laboratorio Flare (map 5 event 25) grows into a wild Lv 95 Mewtwo battle (event 26, on S734). No recipe makes a mint, a Mega Stone or a Chapa Radiante | Observed: one Inyección PS crafted from one Azúcar Meloso ("¿Quieres crear 1 Inyección PS?", Sí). Game data: the recipe list and the tank |
| The other recipes | Poké Balls Caseras, type Amuletos (more encounters of one type for 500 steps), Polvo Explosivo, Hachuela Endeble, Llave Mercúrica, PP Máximos, 47 Master Ball (3 Baya Zidra, Guijarro, Escama Dura) | Game data |

Read on 2026-12-17, in the map data and, where said, in the running game with series 2's package:

| Item | Value | How verified |
|------|-------|--------------|
| The order | The 47 pages are alike: each adds 1 to V926, so whichever page is found gives the next recipe of the list. Recipe N comes with page N − 3 | Game data: all 47 events |
| What series 2 leaves | 8 of the 50: the Poké, Super and Ultra Ball Caseras, Polvo Explosivo, Hachuela Endeble, Llave Mercúrica, PP Máximos (43) and Master Ball (47) | In game: `pbItemCrafter`'s list at V926 49, less the Hierba Revivir |
| Where Amuletos lie | Six item balls: Chateau Rosillon (35/49) and Ruta 19 (299/13) Acero, Cueva Grisalla (54/17) Dragón, Ruta 13 (157/23) Psíquico, Prisión del Olvido (225/26) Fuego, Gruta Helada (243/11) Hielo. No mart, gift or wild Pokémon gives one. Series 2 draws another item in each | Game data |
| Baya Kebia | One item ball, Ruta 3 (23/19); no mart | Game data |
| Ingredients sold | Guijarro (100) in every Poké Mart; Madera (100) in the Aserradero (map 31 event 8); and Guijarro, Madera, Brasa Candente, Polvo Brillante, Virutas Férreas, Ectoplasma and Mineral Extraño in Pueblo Acrílico (25/48) on S691, which Cerúleo of Barco Encallado sets (404/10) once the book of the Biblioteca Yantra is taken (S689, 413/2). None of it needs the credits | Game data |
| Baya Meloc, Aranja and Zidra | No mart sells them | Game data: every `pbPokemonMart` |
| The Amuletos | For 500 steps, one encounter in two is picked among the map's own species of that type, when it has one. With the Amuleto Planta on Ruta 3, Morelull's place went from 217 encounters in 1,000 to 605. Under the randomizer the Pokémon in that place is the drawn one, of any type | In game, by eval |

## Obstacles

Read on 2026-12-16 from the base game's map files and tilesets, with a passability search over every map of the world, transfers and connections included, story switches ignored; only Gruta Tierraunida's rock and Ruta 15's door were tried in the running game, on the package.

| Item | Value | How verified |
|------|-------|--------------|
| Kinds | 121 events take a crafted item to open: cracked rocks (Polvo Explosivo), small trees (Hachuela Endeble) and sealed doors (Llave Mercúrica), one item each | Game data |
| When Z offers to craft one there | Common events 58, 59 and 61, with V926 at 3 or more for the Polvo Explosivo, 12 for the Hachuela Endeble and 13 for the Llave Mercúrica, two past the recipe for the last two | Game data |
| The tutorial's rock | Cueva Grisalla (map 16 events 14 and 15), the way to gym 1. Olivier gives the recipe and both ingredients with `pbReceiveItem`, and event 17 gives either again when it is missing | Game data |
| The rock on the way to gym 5 | Gruta Tierraunida (map 136 event 9), between Ruta 11 and Ciudad Relieve (map 133), which has gym 5. No other way leads there without Surf, and the Surf item (`SURFMONTURA`) is given in Ciudad Relieve (event 64) | Game data: the search |
| The rest | No other rock or tree separates the player from a map but Lugar Misterioso (maps 411 and 412, from Estación Luminalia). The sealed doors alone lead to side rooms, among them Volcanion's (map 464), Eternatus' (403) and the Árbol Yantra's with the Zygardita (451) | Game data: the search. What the rooms are for in the story was not read further |
| Supply before gym 5 | About 14 Brasas Candentes in item balls the player can reach, against some 30 optional rocks; the one mart that sells Brasa Candente and Polvo Brillante (Pueblo Acrílico, map 25 event 48) opens on S691, set in Barco Encallado (map 404) | Game data |
| Under Z's randomizer | Item balls of ingredients are never swapped (`UNRANDOMIZABLE_ITEMS`), but what wild Pokémon hold, and so drop, is random (`wildHoldItems`, `247_RandomMain.rb:1035`); series 2's package gives each species its own ingredients and berries back ([Package Design → Shops, Crafting and Prizes](../explanation/package-design.md#shops-crafting-and-prizes)) | Game data |

## Battle Points, the Battle Tower and the Points System

| Item | Value | How verified |
|------|-------|--------------|
| Battle Points | V225 "PUNTOS BATALLA". Earned: 7 for a night of the Battle Tower in Gran Hotel Luminalia (map 415 event 15, `battle_tower_start` of `252_TorreBatalla.rb`, paid when V246 reaches 4), and 3 for each leader rematch in Gran Hotel Luminalia (map 418 event 19). The way to both, map 405 event 24, opens on S758, after Malvo's fight in Ciudad Yantra and before El Arma Definitiva (game data, 2026-12-16); series 2's package keeps it shut ([Package Design → The Battle Tower and the Rematches](../explanation/package-design.md#the-battle-tower-and-the-rematches)). The tower sets `$PokemonGlobal.nuzlocke` off and does not set it back on ([Challenge Modes](modes.md#nuzlocke)), and its lobby deletes healing and reviving items from the bag; its foes are Lv 100 with all IVs 31, drawn from the script's list | Game data |
| The exchange, Gran Hotel Luminalia (map 405) | Event 25: Chapa Sabia, Espíritu or Ímpetu, 1 BP each. Event 26: Chapa Vigor, Fuerte or Robusta, 1 BP each. Event 28: Master Ball 5 BP, Poción Brillante 7 BP. Event 29: Heatranita, Darkranita or Zeraorita, 12 BP each. Map 429, the hotel's other copy, has events 25 and 26 only | Game data |
| The points system | `230_Sistema_de_Puntos.rb` adds 3 to V234 "PUNTOS" per trainer win and takes 2 per fainted party Pokémon. Nothing reads V234: no script, no conditional branch and no page condition | Game data |

## Fossils and Digs

| Item | Value | How verified |
|------|-------|--------------|
| The fossils | Nine: Domo, Helix, Raíz, Garra, Cráneo, Coraza, Tapa and Pluma, and the Ámbar Viejo. Z has no Jaw or Sail Fossil | Observed by eval |
| Who revives them | Pueblo Mosaico (map 290 event 63), all nine and the Piedra Espíritu, one of each kind per talk, at Lv 50; a Centro Pokémon (307/8), one Helix, Domo, Raíz and Garra, once each, at Lv 75. No other event gives a Pokémon for one. With the party and the PC full, Pueblo Mosaico's refuses a party of six Pokémon but not one holding an egg, takes the fossil before `pbAddPokemon` and gives nothing; the researcher takes the fossil and turns on its switch (S584 to S587) and V211 whatever `pbAddPokemon` returns | Game data, every map and common event; observed on 2026-12-18 with the PC filled by eval: both took the fossil and gave nothing |
| Where the dig is | Petrocueva (132/4) and Andrea in Pueblo Acrílico (24/57, on S827), with the Martillo (item ball, Ciudad Luminalia - Este, 161/24) and the Cincel (item ball, Fondo del Lago, 324/6). Neither sets a switch, so the story needs no dig | Game data |
| What a dig holds | 2, 3 or 4 items buried, 3 on average, drawn by weight from a list of 2,220 once the package takes the revives out: 140 are the seven fossils that can be buried (all but Tapa and Pluma), at most one a board, and 100 the Piedra Espíritu. So 18.4% of boards hold a fossil and 13.4% a Piedra Espíritu. Only what is uncovered before the wall falls is kept | Script (`165_PMinigame_Mining.rb`). Calculated: 400,000 boards drawn by the same rules outside the game; 300 by the game's own code gave 17.7% and 11.7% |
| What series 2's two digs give | At most 8 items, 6 buried on average, with 0.37 fossils and 0.27 Piedras Espíritu: 0.64 revivals if everything is uncovered | Calculated from the row above |
| Fossils elsewhere, under the randomizer | Nine of the 460 items an item ball can turn into, about 2%, and the 538 item balls the randomizer swaps, TMs left out, would hold some 10 in all if every one were picked up. The same 2% holds for each swapped item of an Alpha nest, and for a story gift the package swaps because it breaks a rule; every nest turns itself off once won. A gift Pokémon holds a random item 3 times in 10, a fossil 9 times in 352 of those. A placed Mega Stone's ball rolled as an item has the same 9 in 352. Beaten trainers give no random item (`random_items_from_trainers?` is off) and wild Pokémon hold none ([Package Design → Shops, Crafting and Prizes](../explanation/package-design.md#shops-crafting-and-prizes)). The only two laid by the game, Tapa and Pluma in Maraña Oscura (388/8 and 9), are swapped as any ball. No mart, character, recipe or Pickup list has one, so no source repeats. The Piedra Espíritu is on the randomizer's excluded list, so it comes only from a dig | Observed by eval: the pool by `excluded_item?`, the item balls by `unrandomizable_item?` and the trainers' switch. Game data and scripts for the rest |

Series 2's package draws what a fossil gives and limits the digs ([Package Design → Fossils and Digs](../explanation/package-design.md#fossils-and-digs)).

## Cenizas Sagradas

| Item | Value | How verified |
|------|-------|--------------|
| The item | `Cenizas`, item 535, 4,000: "Reaniman a un Pokemon. Funcionan incluso en un Nuzlocke." It revives a fainted Pokémon to full while `$PokemonGlobal.nuzlocke` is on | Observed by eval: with the nuzlocke flag on, its handler took a fainted Metagross to 207/207 |
| Where they come from | Only the "Nuzlocke con ayuda" mode's gifts: 12 events give two each on S322 "NUZASISTIDO": the ten gym leaders' events, `LIDER1` to `LIDER10` (Bastión Pokémon maps 20, 61, 84, 85, 173, 276, 305 and 322, La Tarasque 143, Torre Oscura 266), Villa Pokemon (356 event 30) and Costa Sanguina (444 event 7) | Game data. The mode is in [Challenge Modes](modes.md#nuzlocke) |

## Not Checked

- **The quests behind the shop switches:** when in the story S595 (the Furfrou quest), S683 (Madame Caléndula's ring), S257 (Dendro), S380, S495 and V198 can first be reached; only their setters were read.
- **The Hospicio, Ciudad Relieve and Pueblo Acrílico shops not opened:** the wings, power items, Hospicio Inyecciones and Briof's page 0 rest on game data.
- **An Alpha nest in the game as shipped and a Battle Tower night** were not played; their rewards rest on the events. One nest was played under the randomizer, with and without the package's fight ([Package Design → The Alpha Nests](../explanation/package-design.md#the-alpha-nests)).
- **The Battle Points prizes** were not exchanged.
- **The wild held-item odds** were measured on one species; the code rolls 70, 20 and 10 in 100 for the three slots, 50, 30 and 20 with Compound Eyes or Frisk first in the party, and always the item when the three are the same (`098_PField_Field.rb:832`).
- **Revivir and Revivir Máximo** are sold in the Pokémon Centers; their nuzlocke behaviour is in [Challenge Modes](modes.md#nuzlocke).
