# Species and Forms

What Pokémon Z v2.19 holds of species and forms: its Pokédex, the species past the game's own Gen 7 range, its alternate forms, and how a player gets them. How series 2 limits them is in [Series 2 Rules](../../../series/2/reference/rules.md); this doc only gives the facts. Mega forms are in [Mega Evolution](mega-evolution.md).

Checked on 2026-12-11 on `es-v2.19`, in sessions `20261211-110520` (booted from the snapshot `zfacts-prison`, with `zfacts-lent` restored in it) and `20261211-111821` (booted from `zmega-ring`, taken in the first session after the Mega Ring scene). Two kinds of evidence are used:

- **Game data:** the game's own tables and code. Read in the running game through `z eval` unless the row says otherwise: `PBSpecies`, the form handlers (`MultipleForms`), the Pokédex list, `Data/encounters.dat`, and every map's and common event's commands (`load_data` of `Data/MapNNN.rxdata` and `CommonEvents.rxdata`). Scripts are cited as `NNN_Name.rb:line` from `game/extracted/es-v2.19/scripts/`. Events are cited as map, event and page, pages counted from 0; switches (S) and variables (V) carry the names `System.rxdata` gives them.
- **Observed:** played in the game with the driver.

Generations below are the game's own: the ranges of `RandomizedChallenge::MAX_NUM_GEN` (`247_RandomMain.rb:132`), the table its randomizer filters by ("rango de numero de pokedex para cada generación"). Type names are the game's Spanish ones.

## The Pokédex

| Item | Value | How verified |
|------|-------|--------------|
| Species | 1,018, numbered 1–1,018, every one named (`PBSpecies.maxValue` 1018) | Game data |
| Pokédex list | One dex, "Pokédex" (`pbDexNames`), with no regional numbers (`Data/regionals.dat` is empty), so its numerical list is every species 1–1,018 in species-number order (`PokemonPokedexScene#pbGetDexList`) | Game data |
| Dex completion | The game's "dex completa" check (`220_ComprobarPokedex.rb`) counts species 1–995 (`TOTALDEPOKESENDEXNACIONAL`), less Missingno (908) | Game data |

## Species by Generation

| Game's generation | Range | Species |
|-------------------|-------|---------|
| 1 | 1–151 | 151 |
| 2 | 152–251 | 100 |
| 3 | 252–386 | 135 |
| 4 | 387–494 | 108 |
| 5 | 495–649 | 155 |
| 6 | 650–721 | 72 |
| 7 | 722–809 | 88 |
| 8 | 810–905 | 96 |
| 9 | 906–1018 | 113 |

Counted in game data from `MAX_NUM_GEN` and `PBSpecies`. Species 1–809 run Bulbasaur to Melmetal.

| Item | Value | How verified |
|------|-------|--------------|
| Past 809 | 209 species. 810–898 run Grookey to Calyrex; then 899 Cefireon, 900 Maidible, 901 Zippectre, 902 Soundow, 903 Kleavor, 904 Wyrdeer, 905 Basculegion, 906 Overqwil, 907 Sneasler, 908 Missingno, 909–995 Sprigatito to Enamorus, 996 Cherrilier, 997 Royaleon, 998 Gourmaus, 999 Dipplin, 1000–1003 Okidogi, Munkidori, Fezandipiti, Ogerpon, 1004–1006 Sinistcha, Archaludon, Hydrapple, 1007–1015 Halcombate, Serdupla, Zanghoul, Freyjynx, Fobeto, Constellar, Luvourne, Marolier, Sudrasil, 1016–1018 Terapagos, Pecharunt, Auretosk | Game data |
| The game's own species | The game's data marks only three: its Showdown export swaps Maidible for Mawile, Zippectre for Banette and Soundow for Audino (`SDWN_PKMN`, `237_Export_to_Showdown.rb:33`) | Game data |
| In the wild | `Data/encounters.dat` holds 524 species over 148 maps: 443 in 1–809 and 81 past it (Greedent, Corvisquire, Wooloo, Applin, Toxel, Dreepy, Missingno, Lechonk, Pawmi, Tinkatink, Glimmora, Sudrasil and others) | Game data |

## Alternate Forms

A form here is one the form handlers (`123_Pokemon_MultipleForms.rb`, `124_Pokemon_MegaEvolution.rb`) give types or base stats that differ from the species' plain form; forms that change only the look or the ability are not listed. Read in game by forcing each form 0–30 on a new Pokémon of each of the 172 species with a handler. Every species' plain form reads the same as `PBS/pokemon.txt` (`__mf_type1`, `__mf_type2`, `__mf_baseStats`), so no handler changes a plain form. Some plain forms read otherwise than the names suggest, such as Pikachu and Raichu, Eléctrico/Veneno in both `PBS/pokemon.txt` and the running game.

| Item | Value | How verified |
|------|-------|--------------|
| Labelled Alolan | The export's `SDWN_ALOLAN` (`237_Export_to_Showdown.rb:6`) names 18 species. Ten have a form 1: Raticate (Normal/Siniestro), Raichu (Eléctrico/Psíquico), Sandslash (Hielo/Acero), Ninetales (Hielo/Hada), Dugtrio (Agua/Tierra), Persian (Siniestro/Normal), Golem (Roca/Eléctrico), Muk (Veneno/Siniestro), Exeggutor (Planta/Dragón), Marowak (Fantasma/Fuego). **The other eight, the pre-evolutions (Rattata, Sandshrew, Vulpix, Diglett, Meowth, Geodude, Graveler, Grimer), have no form data:** their form 1 reads as their form 0 | Game data |
| Labelled Galarian | `SDWN_GALAR` names 17. Nine have a form 1: Rapidash (Psíquico/Hada), Slowbro (Agua/Veneno), Slowking (Psíquico/Veneno), Weezing (Veneno/Hada), Articuno (Psíquico/Volador), Zapdos (Lucha/Volador), Moltres (Siniestro/Volador), Stunfisk (Tierra/Acero), Darmanitan (Fuego/Hielo). Farfetch'd, Mr. Mime, Meowth (labelled form 2, not 1), Corsola, Zigzagoon, Linoone and Yamask have none; Marowak is in both tables | Game data |
| Labelled Hisuian | `SDWN_HISUI` names 8, all with a form 1: Goodra (Dragón/Acero), Avalugg (Hielo/Roca), Lilligant (Planta/Lucha), Zoroark (Normal/Fantasma), Typhlosion (Fuego/Fantasma), Samurott (Agua/Siniestro), Decidueye (Planta/Lucha), Electrode (Eléctrico/Planta) | Game data |
| Unlabelled alternate forms | Magnezone 1 (Eléctrico/Tierra), Voltorb 1 (Eléctrico/Planta), Arcanine 1 (Fuego/Roca), Braviary 1 (Psíquico/Volador), Tauros 1 (Lucha/Normal), Tentacruel 1 (Planta/Tierra), Donphan 1 (Tierra/Lucha), Hariyama 1 (Lucha/Eléctrico), Delibird 1 (Hielo/Agua), Umbreon 1 (Normal/Fantasma), Lugia 1 (Siniestro/Volador), Tyranitar 2 (Acero/Agua), Gengar 3 (Fantasma/Hielo, headed `# GENGAR ARTICO` in the script), Mewtwo 1 and 5 (`#MEWTWO ARMADURA`; form 5 totals 1,030), Pikachu 1 (Eléctrico, `#PIKACHU MODO AMARILLO`), Hoopa 1 (Psíquico/Siniestro), Sawsbuck 1–3 (Hada/Planta, Tierra/Planta, Hielo/Planta), Missingno 1 (Acero) and 2 (`???`) | Game data |
| Other multi-form species | Castform, Deoxys, Wormadam, Rotom, Giratina, Shaymin, Arceus, Basculin, Kyurem, Tornadus, Thundurus, Landorus, Meloetta, Aegislash, Pumpkaboo, Gourgeist, Furfrou, Zygarde, Lycanroc, Urshifu, Constellar | Game data |

## How a Player Gets a Form

| Item | Value | How verified |
|------|-------|--------------|
| Transformador Exótico | Hotel Exótico (map 122, in Pueblo Petroglifo), event 12, calls common event 53: for 20,000 it sets the first party Pokémon to form 1 ("versión exótica") if it is one of 29 species, asking about the first that is not an egg (`$Trainer.pokemonParty[0]`) but changing `$Trainer.party[0]`, so an egg first takes the form, and taking the price with no money check, down to 0: Zoroark, Raichu, Sandslash, Ninetales, Golem, Rapidash, Muk, Exeggutor, Marowak, Weezing, Darmanitan, Slowbro, Slowking, Raticate, Dugtrio, Persian, Arcanine, Electrode, Typhlosion, Tentacruel, Donphan, Braviary, Decidueye, Samurott, Stunfisk, Goodra, Avalugg, Hariyama, Delibird. Event 11 (common event 54) sets it back to form 0 for the same 20,000, asking and changing the same way with no money check; series 2's package holds the sale and the turn back to the first of the party and the money in hand ([Package Design → The Forms Sold](../explanation/package-design.md#the-forms-sold)) | Observed: with a Raichu first in the party and 50,000 money, both added by eval, talking to event 12 and answering "Sí" left it form 1, Eléctrico/Psíquico, ability Psicogénesis, and the money at 30,000; the NPC listed the same 29. On 2026-12-18, common event 53 started by eval with an egg first, a Raichu second and 3,000 gave the egg form 1 and left 0. On 2026-12-18, common event 54 started by eval with an egg first, a Raichu of form 1 second and 3,000 turned the egg to form 0 and left 0. Game data: common events 53 and 54 |
| Ginia | Pueblo Acrílico (map 24) event 43, once V207 "Mision Pintora" is 2 or more: for 10,000 she paints the same 29 species into their "exóticos" (common event 55) or "comunes" (common event 56) form, asking and changing as common event 53 does; her event checks for 10,000 before it calls either and otherwise says "<b>Ginia:</b> No tienes suficiente dinero." | Game data: map 24 event 43 and common events 55 and 56 |
| Evolution | Evolving changes only the species (`126_Pokemon_Evolution.rb:826`), so the form number carries over; no script or event sets a form on evolution, and on creation only a gifted Minior gets a random form 1–7 (`171_PSystem_Utilities_NUEVO.rb:1779`), which the package does not let change the drawn Core ([Package Design → The Fixed Draw](../explanation/package-design.md#the-fixed-draw), step 4). A form-1 Pikachu does not evolve by item (line 954) | Game data: every `form =` in the scripts and events |
| Wild Pokémon | `onWildPokemonCreate` handlers (`104_PField_EncounterModifiers.rb:25–53`) make Exeggutor form 1 on Isla Montesanto (maps 230, 231), Hoopa form 1 in Fábrica de Pokéball (map 235) and Zygarde form 2 in Prisión del Olvido (map 222). While S482 ("combates modificados") is on, the same handlers (lines 87–243) make Moltres, Articuno, Mr. Mime, Blastoise and Coalossal form 1, Lugia form 1 in Pueblo Acrílico, and Missingno form 1 in Molino Fresco (map 286) and form 2 in El Arma Definitiva (map 474). Boss fights (`pbBossFight`, `218_Boss.rb:24–43`) then set the form again: Missingno as above, Blastoise form 2 (which reads as its plain form), any other the call's form, 0 unless given. The Blastoise and Coalossal of the scripted fights come through `pbBossFight` with no form, so they are not Mega forms; Lugia (Pueblo Acrílico, map 24 event 56), Articuno (map 256 event 22) and Moltres (Sima Ardiente, map 349 event 4) come through `pbWildBattle`, which keeps the handler's form | Game data |
| Places | Sawsbuck's season by floor events (maps 2, 56, 110, 157, 257); Rotom's forms in Pueblo Mosaico (map 290 events 45–49, map 331 event 8); Lycanroc's in Ciudad Relieve (map 133 event 66); Urshifu's in Biblioteca Yantra (map 410 event 15); Furfrou's in Salón Furfrou (map 181 event 11) | Game data |
| Randomizer | `ENABLE_RANDOM_FORM` (`247_RandomMain.rb:211`) lets the game's own randomizer pick form 1 for species in its `POKEMON_WITH_FORMS` list; the randomizer is covered elsewhere | Game data |

## Sprites Z Redraws

Z draws 35 of the Gen 1–7 species, in their plain form, as other than the official Pokémon: 32 redrawn and 3 in another official form. Series 2's package draws them with Añil's sprites ([Official Gen 7 Data → Official Looks](../explanation/official-gen7-data.md#official-looks)). Checked on 2026-12-20 on `es-v2.19` against Añil `es-v4.14`.

| Item | Value |
|------|-------|
| How it was read | Each species' plain front sprite (`Graphics/Battlers/NNN.png`) against Añil's (`Graphics/Pokemon/Front/NAME.png`, named by Z's `InternalName`), decoded to pixels: 568 of the 809 are the same image. The other 241 were looked at side by side, first frames, by eye |
| The shared pack | Both games ship the same animated sprite pack: Z's `025_1.png` (Pikachu Modo Amarillo) is byte for byte Añil's `PIKACHU.png`, and Z's `586_1.png` Añil's `SAWSBUCK.png` |
| Same design, other drawing | 206 of the 241: the official Pokémon drawn, posed or animated otherwise (Venusaur, Blastoise, Gyarados, Tyranitar, Rayquaza, most of Gen 6–7 such as Incineroar, Drampa, Noivern and Keldeo). Malamar and Binacle are recoloured a little, the design kept |
| Redrawn to Z's typing | Pikachu, Raichu, Paras, Parasect, Cubone, Marowak, Porygon, Porygon2, Porygon-Z, Wailmer, Wailord, Vibrava, Flygon, Bidoof, Bibarel, Kricketot, Kricketune, Gothitelle, Solosis, Duosion, Reuniclus, Chesnaught, Delphox, Frogadier, Greninja |
| A later regional look as the plain form | Farfetch'd, Zigzagoon, Linoone and Yamask (Galarian), Cofagrigus (a Runerigus-like slab), Lilligant and Avalugg (Hisuian) |
| Another official form as the plain one | Shaymin (Sky Forme, not Land), Landorus (Therian, not Incarnate), Sawsbuck (Summer, not Spring) |
| The rest of each species' files | For all 35, Z's back, shiny front and party icon (`Graphics/Icons/iconNNN.png`) differ from Añil's too, and so does the overworld sheet (`Graphics/Characters/NNN.png`, 4×4 frames, Añil's `Characters/Followers/NAME.png` the same size) where they were looked at (Pikachu, Raichu, Reuniclus, Bibarel). Farfetch'd has no plain shiny in Z (`083s_1` only) |
| Female sprites in Añil | Pikachu, Raichu, Bidoof, Bibarel, Kricketot and Kricketune have `_female` battlers; Pikachu and Raichu also female icons, and Pikachu a female overworld sheet |
| Not compared | The 568 identical species against an official source: a sprite both games changed alike would not show. Z's alternate forms, and Añil's own species and fan forms, which are files of their own |

## Not Checked

- **Which species and forms are official and which are the game's own.** The game labels only the three species of `SDWN_PKMN` and the forms of its export tables; whether the other species past 809 (Cefireon, Royaleon, Gourmaus, Halcombate to Sudrasil, Auretosk and the rest) are official, and how many official Gen 9 species the game lacks need an outside reference. How the Gen 1–7 species and forms differ from the official ones is in [Changes to Official Data](official-data.md). The findings' split (Gen 9 95, 18 fakemon, 25 missing) rests on one.
- **Species 494's generation:** the game's table puts it in Gen 4 (108) where the findings counted it in Gen 5 (156); either way it is inside 1–809.
- **The Pokédex screen:** the list was read, not opened in game.
- **Ginia, the wild and scripted forms and the place events** were read, not played.
- **Forms that change only the look or the ability** (Unown, Vivillon, Minior and the like).
