# Changes to Official Data

How Pokémon Z v2.19 changes the official Gen 1–7 species, forms, moves and abilities it holds, against official Gen 7 data: base stats, types and their order, abilities, evolutions, and moves' type, category, power, accuracy, PP, priority, secondary effect, flags, target and critical-hit ratio. Learnsets are in [Changes to Official Learnsets](official-learnsets.md). Series 2's package restores the official values ([Official Gen 7 Data](../explanation/official-gen7-data.md)); this page is the game as shipped. Which species and forms the game holds is in [Species and Forms](species.md), and its Mega Stones in [Mega Evolution](mega-evolution.md).

Checked on 2026-12-11 on `es-v2.19`, in session `20261211-144806` (save `zofficial`, held at the first tick, before the title).

## Sources

| Item | Value |
|------|-------|
| Z's side | Read in the running game through `z eval`. For each species 1–1,018, a `PokeBattle_Pokemon` with its form forced (`forceForm`) to 0–31, read through the form-aware methods the game itself calls (`baseStats`, `type1`, `type2`, `getAbilityList`, `getMoveList`), the form handler's `getMoveCompatibility` and, without one, `Data/tm.dat` (the table `pbSpeciesCompatible?` reads); egg moves from `Data/eggEmerald.dat` and evolutions through `pbGetEvolvedFormData`; moves through `PBMoveData` for every move 1–`PBMoves.maxValue`; abilities and items by `getConstantName`. Megas and Primals by setting every item on the species and calling `getMegaForm` and `getPrimalForm`. The randomizer's overrides were bypassed by calling the methods it wraps (`type1_random`, `random_getAbilityList`, `random_getMoveList`). The base forms, egg moves and `tm.dat` match `PBS/pokemon.txt` and `PBS/tm.txt` exactly |
| Official side | PokeAPI's CSV data at commit `bc92d3b6029ef1abe9e7ad424c400b338f3c11fe` (2026-09-30), the commit Añil's allow-list build reads ([Randomlocke Design](../../anil/explanation/randomlocke-design.md)). PokeAPI's main tables hold the latest values, so Gen 7 is rebuilt: types, stats and abilities from `pokemon_types_past`, `pokemon_stats_past` and `pokemon_abilities_past` (each row holds the value up to its generation, so the earliest row of generation 7 or later wins); moves from `move_changelog` (each row holds the value before the change, so for each field the earliest change after Ultra Sun and Ultra Moon wins); learnsets from version group 18, Ultra Sun and Ultra Moon (Meltan and Melmetal, absent there, from 19, Let's Go); evolutions from the rows of version groups up to Ultra Sun and Ultra Moon, the latest per target, trigger and required form, so a location is the Gen 7 games' one |
| Cross-check | `@pkmn/dex` 0.10.11, the version `pkmn/site/package-lock.json` pins, read through `Dex.forGen(7)`: every Gen 1–7 move's type, category, power, accuracy, PP and priority, and every Gen 1–7 species-form's stats, types and abilities. Where the two disagree, both values are given in [Where the Sources Disagree](#where-the-sources-disagree) and the row is not counted as a change unless Z differs from both |
| Matching | Species by name, every one of PokeAPI's 809 Gen 1–7 species matching Z's species of the same number. Moves and abilities by English or Spanish name (`move_names`, `ability_names`), plus five old names (`FAINTATTACK`, `HIJUMPKICK`, `SMELLINGSALT`, `FORESTCURSE`, and `CHATTERI` for Chatter). Forms below |

## How the Two Are Compared

| Item | Rule |
|------|------|
| Forms | Each official Gen 7 form whose types, stats or abilities differ from another form's is compared with one of Z's: a Mega or Primal with the form its stone reaches in Z (`getMegaForm`, `getPrimalForm`; Kyogre's and Groudon's Primal forms, which no item reaches, with their form 1); any other form with Z's form of the same number when its types match and its stats are within 120 in total, otherwise with the closest Z form of the same types within 60. Six are paired by Z's own form comments and the forms Species and Forms names: Castform's Sunny, Rainy and Snowy forms (1–3), Alolan Dugtrio and Persian (1), Ash-Greninja (3, reached by Greninjita Ash), and Pumpkaboo's and Gourgeist's sizes, where Z's form 0 is Small, 1 Average, 2 Large and 3 Super, while the official default is Average. Totem forms, forms with the same data as another (Pikachu's caps and costumes, Minior's Meteor colours, Mimikyu Busted), and Greninja's Battle Bond, Zygarde's Power Construct and Rockruff's Own Tempo forms, which differ only by an ability, are not compared |
| Types | In order; Z stores a single type twice |
| Abilities | Regular and hidden as sets, so their slot order is not compared. Z's slots 0–1 are regular and 2–5 hidden (`getAbilityList`) |
| Evolutions | Each Z method compared with the official one to the same target: the level, the item, the held item, the move known; happiness, trade, party, location and beauty by kind only. Every stone evolution but Eevee's also takes the stone's "Imbuida" version, so those are left out. Rows for a pre-evolution's other forms are left out: Alolan ones, which Z does not have ([Species and Forms](species.md)), and Spewpa's patterns but its default, Icy Snow |
| Moves | Z's power 1 is a power its function code computes; its accuracy 0 never misses, as no accuracy officially; its effect chance 0 is an effect that always happens, as no chance or 100 officially, except on Double Iron Bash, under [Effects](#effects) |
| Effects | Z's effects are function codes in scripts, not data. Four checks only: every Gen 1–7 move whose effect chance is 0 in Z against an official chance below 100, every Gen 1–7 move whose code is past Essentials v16's (above 158; the scripts' own note says new codes start at 159), every move whose code has no class in the running game, and every move whose code differs from the most common one among the moves sharing its official effect (`move_effect_id`). Each found was read in `083_PokeBattle_MoveEffects.rb`. Every class of the official moves' codes, 000 to 0FF and from 100 up, was compared with Showdown's Gen 7 moves on 2026-12-12 ([Effect Classes](#effect-classes)), but the package's own E00, E01 and E02, which `z check abilities` checks. Of the abilities', the tests in `082_PokeBattle_Move.rb`, `080_PokeBattle_Battler.rb`, `081_PokeBattle_BattlerEffects.rb` and `084_PokeBattle_Battle.rb` were compared on 2026-12-12, and Bad Dreams' was found by chance that day ([Ability Effects](#ability-effects)) |
| Flags and targets | Each of Z's flags against the `@pkmn/dex` flag of the same test, its high critical-hit rate against `critRatio`, its King's Rock flag against Gen 7's King's Rock rule, and the classes that always land a critical hit against `willCrit`; the contact flag also as the move's class plays it ([Contact](#contact)). Each target against `@pkmn/dex`'s `target`, through the `PBTargets` value Z's code plays the same way, and each difference read where Z's code reads it ([Flags, Targets and Critical-Hit Ratios](#flags-targets-and-critical-hit-ratios)). Whether each move goes past a substitute, is unusable under Gravity and is stopped by Heal Block, as Z's code decides it, against `bypasssub`, `gravity` and `heal` (same section) |

## Summary

| Item | Value |
|------|-------|
| Species compared | All 809 official Gen 1–7 species, with 87 of their forms: 896 species-forms |
| Changed | Types of 83 species-forms, base stats of 376, abilities of 412; the evolution of 190 species; level-up learnsets of 815 species-forms and egg moves of 234 species ([Changes to Official Learnsets](official-learnsets.md)) |
| Moves compared | 624 Gen 1–7 moves Z holds. Changed: power of 71, accuracy of 35, PP of 29, effect chance of 18, priority of 7, type of 5, category of 1 (before taking out the rows the sources disagree on); flags other than contact and King's Rock, of 53 (the high critical-hit rate of 3 of them); contact, of 3, and of Struggle as played; King's Rock, of 115; the target, in a double battle, of 6; going past a substitute against `bypasssub`, of 8, being unusable under Gravity, of 1, and being stopped by Heal Block, of 2 |
| Abilities | 204 official Gen 1–7 abilities are in Z; 29 are not |

## Missing from Z

| Item | Value |
|------|-------|
| Moves | 52 of the official Gen 1–7 moves outside Z-Moves and Let's Go's own: Anchor Shot, Aromatic Mist, Baby-Doll Eyes, Beak Blast, Brutal Swing, Celebrate, Clanging Scales, Copycat, Core Enforcer, Crafty Shield, Electrify, Fairy Lock, Fling, Floral Healing, Flower Shield, Gear Up, Geomancy, Happy Hour, Hold Back, Hold Hands, Hyperspace Fury, Hyperspace Hole, Instruct, Ion Deluge, Land’s Wrath, Laser Focus, Leafage, Magnetic Flux, Mat Block, Mind Blown, Moongeist Beam, Multi-Attack, Nature’s Madness, Photon Geyser, Plasma Fists, Play Nice, Powder, Precipice Blades, Prismatic Laser, Purify, Revelation Dance, Rototiller, Shell Trap, Sky Drop, Sparkling Aria, Spectral Thief, Speed Swap, Spotlight, Stomping Tantrum, Sunsteel Strike, Throat Chop, Topsy-Turvy. Z has no Z-Moves (53) and none of Let's Go's 13 partner moves |
| Abilities | Aroma Veil, Battery, Battle Bond, Beast Boost, Comatose, Dancer, Dazzling, Delta Stream, Desolate Land, Flower Veil, Full Metal Body, Grass Pelt, Long Reach, Magician, Power Construct, Power of Alchemy, Primordial Sea, Prism Armor, RKS System, Receiver, Schooling, Shadow Shield, Shields Down, Soul-Heart, Stakeout, Sweet Veil, Symbiosis, Tangling Hair, Wimp Out |
| Forms | 27 official Gen 7 forms match no form of Z's: Rattata (alola), Sandshrew (alola), Vulpix (alola), Diglett (alola), Meowth (alola), Geodude (alola), Graveler (alola), Grimer (alola), Mewtwo (mega-x), Mewtwo (mega-y), Mawile (mega), Banette (mega), Latias (mega), Latios (mega), Audino (mega), Darmanitan (zen), Floette (eternal), Meowstic (female), Zygarde (complete), Oricorio (pom-pom), Oricorio (pau), Oricorio (sensu), Wishiwashi (school), Minior (red), Necrozma (dusk), Necrozma (dawn), Necrozma (ultra). For the eight Alolan pre-evolutions, Mewtwo, Mawile, Banette, Latias, Latios, Audino, Oricorio, Wishiwashi, Minior and Necrozma, Z's species has no further form at all, or none with a Mega Stone ([Mega Evolution](mega-evolution.md)) |

Z's forms of Gen 1–7 species that match no official Gen 7 form (Z's own forms, and Galarian, Hisuian and later Megas) are not compared; [Species and Forms](species.md) lists them.

## Types

| Species-form | Z | Official |
|--------------|---|----------|
| Raticate (alola) | Normal/Dark | Dark/Normal |
| Arbok | Poison/Dark | Poison |
| Pikachu | Electric/Poison | Electric |
| Raichu | Electric/Poison | Electric |
| Paras | Bug/Psychic | Bug/Grass |
| Parasect | Bug/Psychic | Bug/Grass |
| Dugtrio (alola) | Water/Ground | Ground/Steel |
| Persian (alola) | Dark/Normal | Dark |
| Golduck | Water/Psychic | Water |
| Farfetch’d | Fighting | Normal/Flying |
| Cubone | Ground/Rock | Ground |
| Marowak | Ground/Steel | Ground |
| Marowak (alola) | Ghost/Fire | Fire/Ghost |
| Jynx | Psychic/Ice | Ice/Psychic |
| Porygon | Normal/Electric | Normal |
| Chikorita | Grass/Fairy | Grass |
| Bayleef | Grass/Fairy | Grass |
| Meganium | Grass/Fairy | Grass |
| Cyndaquil | Fire/Normal | Fire |
| Quilava | Fire/Normal | Fire |
| Typhlosion | Fire/Normal | Fire |
| Croconaw | Water/Dragon | Water |
| Feraligatr | Water/Dragon | Water |
| Politoed | Water/Normal | Water |
| Sunflora | Grass/Fire | Grass |
| Misdreavus | Ghost/Fairy | Ghost |
| Granbull | Fairy/Fighting | Fairy |
| Porygon2 | Normal/Electric | Normal |
| Stantler | Normal/Psychic | Normal |
| Smoochum | Psychic/Ice | Ice/Psychic |
| Sceptile | Grass/Dragon | Grass |
| Zigzagoon | Normal/Dark | Normal |
| Linoone | Normal/Dark | Normal |
| Masquerain | Bug/Water | Bug/Flying |
| Skitty | Normal/Fairy | Normal |
| Delcatty | Normal/Fairy | Normal |
| Volbeat | Bug/Electric | Bug |
| Illumise | Bug/Fairy | Bug |
| Wailmer | Water/Flying | Water |
| Wailord | Water/Flying | Water |
| Vibrava | Bug/Dragon | Ground/Dragon |
| Flygon | Bug/Dragon | Ground/Dragon |
| Swablu | Fairy/Flying | Normal/Flying |
| Altaria | Fairy/Dragon | Dragon/Flying |
| Altaria (mega) | Fairy/Dragon | Dragon/Fairy |
| Glalie | Ice/Dark | Ice |
| Glalie (mega) | Ice/Dark | Ice |
| Luvdisc | Water/Fairy | Water |
| Grotle | Grass/Ground | Grass |
| Prinplup | Water/Steel | Water |
| Bidoof | Normal/Ice | Normal |
| Bibarel | Normal/Ice | Normal/Water |
| Kricketot | Bug/Fighting | Bug |
| Kricketune | Bug/Fighting | Bug |
| Lopunny | Normal/Fighting | Normal |
| Mismagius | Ghost/Fairy | Ghost |
| Porygon-Z | Normal/Electric | Normal |
| Uxie | Psychic/Fairy | Psychic |
| Mesprit | Psychic/Fairy | Psychic |
| Azelf | Psychic/Fairy | Psychic |
| Shaymin (land) | Grass/Flying | Grass |
| Serperior | Grass/Psychic | Grass |
| Dewott | Water/Fighting | Water |
| Samurott | Water/Fighting | Water |
| Lilligant | Grass/Fire | Grass |
| Cofagrigus | Ghost/Steel | Ghost |
| Garbodor | Poison/Steel | Poison |
| Gothitelle | Ghost/Fire | Psychic |
| Solosis | Psychic/Poison | Psychic |
| Duosion | Psychic/Poison | Psychic |
| Reuniclus | Psychic/Poison | Psychic |
| Vanillite | Ice/Fairy | Ice |
| Vanillish | Ice/Fairy | Ice |
| Vanilluxe | Ice/Fairy | Ice |
| Heatmor | Fire/Steel | Fire |
| Quilladin | Grass/Ground | Grass |
| Chesnaught | Grass/Ground | Grass/Fighting |
| Braixen | Fire/Electric | Fire |
| Delphox | Fire/Electric | Fire/Psychic |
| Frogadier | Water/Psychic | Water |
| Greninja | Water/Psychic | Water/Dark |
| Torracat | Fire/Dark | Fire |
| Brionne | Water/Fairy | Water |

## Base Stats

HP, Attack, Defense, Special Attack, Special Defense and Speed, with the total.

| Species-form | Z | Official |
|--------------|---|----------|
| Bulbasaur | 50/49/49/65/65/45 (323) | 45/49/49/65/65/45 (318) |
| Ivysaur | 80/62/73/90/80/60 (445) | 60/62/63/80/80/60 (405) |
| Venusaur | 90/82/83/100/100/80 (535) | 80/82/83/100/100/80 (525) |
| Venusaur (mega) | 90/100/123/122/120/80 (635) | 80/100/123/122/120/80 (625) |
| Charmander | 44/52/43/60/50/65 (314) | 39/52/43/60/50/65 (309) |
| Charmeleon | 78/64/63/90/70/80 (445) | 58/64/58/80/65/80 (405) |
| Charizard | 88/84/78/109/85/100 (544) | 78/84/78/109/85/100 (534) |
| Charizard (mega-x) | 88/130/111/130/85/100 (644) | 78/130/111/130/85/100 (634) |
| Charizard (mega-y) | 88/104/78/159/115/100 (644) | 78/104/78/159/115/100 (634) |
| Squirtle | 49/48/65/50/64/43 (319) | 44/48/65/50/64/43 (314) |
| Wartortle | 79/63/85/75/85/58 (445) | 59/63/80/65/80/58 (405) |
| Blastoise | 89/78/100/90/105/78 (540) | 79/83/100/85/105/78 (530) |
| Blastoise (mega) | 89/103/120/135/115/78 (640) | 79/103/120/135/115/78 (630) |
| Caterpie | 45/40/35/20/20/45 (205) | 45/30/35/20/20/45 (195) |
| Metapod | 50/60/55/25/25/30 (245) | 50/20/55/25/25/30 (205) |
| Butterfree | 60/45/50/100/90/90 (435) | 60/45/50/90/80/70 (395) |
| Weedle | 40/45/30/20/20/50 (205) | 40/35/30/20/20/50 (195) |
| Kakuna | 45/65/50/25/25/35 (245) | 45/25/50/25/25/35 (205) |
| Beedrill | 65/100/40/65/80/95 (445) | 65/90/40/45/80/75 (395) |
| Pidgey | 40/50/40/40/35/56 (261) | 40/45/40/35/35/56 (251) |
| Pidgeotto | 63/83/55/80/50/81 (412) | 63/60/55/50/50/71 (349) |
| Pidgeot | 83/95/75/105/70/101 (529) | 83/80/75/70/70/101 (479) |
| Raticate | 65/100/60/50/70/110 (455) | 55/81/60/50/70/97 (413) |
| Fearow | 65/115/65/61/61/100 (467) | 65/90/65/61/61/100 (442) |
| Arbok | 70/95/69/65/79/95 (473) | 60/95/69/65/79/80 (448) |
| Pikachu | 45/65/40/50/50/90 (340) | 35/55/40/50/50/90 (320) |
| Raichu | 60/100/55/100/80/110 (505) | 60/90/55/90/80/110 (485) |
| Raichu (alola) | 60/100/55/100/80/110 (505) | 60/85/50/95/85/110 (485) |
| Sandslash | 75/110/110/45/55/70 (465) | 75/100/110/45/55/65 (450) |
| Sandslash (alola) | 75/100/120/25/65/80 (465) | 75/100/120/25/65/65 (450) |
| Nidoqueen | 90/92/87/85/85/76 (515) | 90/92/87/75/85/76 (505) |
| Vulpix | 38/41/40/60/65/65 (309) | 38/41/40/50/65/65 (299) |
| Ninetales (alola) | 73/67/75/95/100/109 (519) | 73/67/75/81/100/109 (505) |
| Wigglytuff | 140/65/60/85/60/45 (455) | 140/70/45/85/50/45 (435) |
| Zubat | 50/65/35/30/40/75 (295) | 40/45/35/30/40/55 (245) |
| Golbat | 75/80/70/65/75/100 (465) | 75/80/70/65/75/90 (455) |
| Vileplume | 75/80/85/110/95/50 (495) | 75/80/85/110/90/50 (490) |
| Paras | 55/45/55/70/55/25 (305) | 35/70/55/45/55/25 (285) |
| Parasect | 70/60/80/95/80/30 (415) | 60/95/80/60/80/30 (405) |
| Venonat | 60/55/50/60/55/45 (325) | 60/55/50/40/55/45 (305) |
| Venomoth | 70/65/60/100/90/90 (475) | 70/65/60/90/75/90 (450) |
| Diglett | 30/60/35/35/45/95 (300) | 10/55/25/35/45/95 (265) |
| Dugtrio | 65/100/70/50/70/120 (475) | 35/100/50/50/70/120 (425) |
| Meowth | 40/65/35/40/40/90 (310) | 40/45/35/40/40/90 (290) |
| Persian | 75/105/60/85/65/115 (505) | 65/70/60/65/65/115 (440) |
| Psyduck | 60/52/48/65/50/55 (330) | 50/52/48/65/50/55 (320) |
| Golduck | 80/92/78/95/80/85 (510) | 80/82/78/95/80/85 (500) |
| Primeape | 65/115/60/60/70/105 (475) | 65/105/60/60/70/95 (455) |
| Poliwag | 55/60/40/55/50/75 (335) | 40/50/40/40/40/90 (300) |
| Poliwhirl | 65/80/65/65/55/80 (410) | 65/65/65/50/50/90 (385) |
| Machop | 70/80/60/35/45/35 (325) | 70/80/50/35/35/35 (305) |
| Bellsprout | 60/75/40/70/35/40 (320) | 50/75/35/70/30/40 (300) |
| Victreebel | 80/110/70/95/70/70 (495) | 80/105/65/100/70/70 (490) |
| Geodude | 50/80/100/30/30/20 (310) | 40/80/100/30/30/20 (300) |
| Graveler | 65/95/115/45/45/35 (400) | 55/95/115/45/45/35 (390) |
| Golem | 90/120/130/55/65/45 (505) | 80/120/130/55/65/45 (495) |
| Golem (alola) | 110/120/130/55/65/45 (525) | 80/120/130/55/65/45 (495) |
| Rapidash | 85/110/70/80/80/105 (530) | 65/100/70/80/80/105 (500) |
| Farfetch’d | 52/95/55/60/62/55 (379) | 52/90/55/58/62/60 (377) |
| Dodrio | 70/110/70/60/60/110 (480) | 60/110/70/60/60/110 (470) |
| Dewgong | 90/90/80/90/95/70 (515) | 90/70/80/70/95/70 (475) |
| Grimer | 80/60/50/60/50/25 (325) | 80/80/50/40/50/25 (325) |
| Shellder | 30/65/100/50/25/50 (320) | 30/65/100/45/25/40 (305) |
| Gengar (mega) | 60/75/80/160/95/130 (600) | 60/65/80/170/95/130 (600) |
| Onix | 55/60/160/30/45/70 (420) | 35/45/160/30/45/70 (385) |
| Drowzee | 60/48/45/63/90/42 (348) | 60/48/45/43/90/42 (328) |
| Krabby | 30/105/90/40/35/50 (350) | 30/105/90/25/25/50 (325) |
| Kingler | 75/130/115/50/50/75 (495) | 55/130/115/50/50/75 (475) |
| Electrode | 60/50/70/90/80/150 (500) | 60/50/70/80/80/150 (490) |
| Exeggutor | 95/95/85/125/80/55 (535) | 95/95/85/125/75/55 (530) |
| Exeggutor (alola) | 95/95/85/125/75/55 (530) | 95/105/85/125/75/45 (530) |
| Cubone | 50/70/95/40/50/55 (360) | 50/50/95/40/50/35 (320) |
| Marowak | 60/80/100/50/70/45 (405) | 60/80/110/50/80/45 (425) |
| Marowak (alola) | 60/80/110/50/80/65 (445) | 60/80/110/50/80/45 (425) |
| Hitmonlee | 60/120/53/35/110/87 (465) | 50/120/53/35/110/87 (455) |
| Hitmonchan | 60/105/79/35/110/76 (465) | 50/105/79/35/110/76 (455) |
| Weezing | 65/90/120/95/70/60 (500) | 65/90/120/85/70/60 (490) |
| Seaking | 80/110/65/65/80/90 (490) | 80/92/65/65/80/68 (450) |
| Mr. Mime | 50/45/65/100/120/90 (470) | 40/45/65/100/120/90 (460) |
| Jynx | 65/50/35/115/95/105 (465) | 65/50/35/115/95/95 (455) |
| Tauros | 75/110/95/40/70/110 (500) | 75/100/95/40/70/110 (490) |
| Lapras | 130/75/80/95/95/60 (535) | 130/85/80/85/95/60 (535) |
| Eevee | 65/75/60/65/75/75 (415) | 55/55/50/45/65/55 (325) |
| Flareon | 75/130/60/85/110/65 (525) | 65/130/60/95/110/65 (525) |
| Porygon | 65/60/65/75/70/40 (375) | 65/60/70/85/75/40 (395) |
| Mewtwo | 110/110/100/154/130/130 (734) | 106/110/90/154/90/130 (680) |
| Chikorita | 50/49/65/49/65/45 (323) | 45/49/65/49/65/45 (318) |
| Bayleef | 80/62/85/73/85/60 (445) | 60/62/80/63/80/60 (405) |
| Meganium | 90/82/100/90/100/80 (542) | 80/82/100/83/100/80 (525) |
| Cyndaquil | 44/52/43/60/50/65 (314) | 39/52/43/60/50/65 (309) |
| Quilava | 78/64/63/90/70/80 (445) | 58/64/58/80/65/80 (405) |
| Typhlosion | 88/74/78/109/85/110 (544) | 78/84/78/109/85/100 (534) |
| Totodile | 55/65/64/44/48/43 (319) | 50/65/64/44/48/43 (314) |
| Croconaw | 85/90/85/59/68/58 (445) | 65/80/80/59/63/58 (405) |
| Feraligatr | 95/105/100/79/83/78 (540) | 85/105/100/79/83/78 (530) |
| Sentret | 35/66/34/35/45/70 (285) | 35/46/34/35/45/20 (215) |
| Furret | 85/90/64/45/65/110 (459) | 85/76/64/45/55/90 (415) |
| Hoothoot | 60/30/30/66/56/50 (292) | 60/30/30/36/56/50 (262) |
| Noctowl | 100/50/65/95/96/70 (476) | 100/50/50/86/96/70 (452) |
| Ledyba | 40/40/30/60/80/55 (305) | 40/20/30/40/80/55 (265) |
| Ledian | 70/90/50/55/110/85 (460) | 55/35/50/55/110/85 (390) |
| Spinarak | 40/60/40/40/50/70 (300) | 40/60/40/40/40/30 (250) |
| Ariados | 80/110/70/60/70/70 (460) | 70/90/70/60/70/40 (400) |
| Xatu | 65/75/70/95/70/100 (475) | 65/75/70/95/70/95 (470) |
| Bellossom | 75/80/85/100/100/50 (490) | 75/80/95/90/100/50 (490) |
| Azumarill | 100/50/80/50/80/50 (410) | 100/50/80/60/80/50 (420) |
| Sudowoodo | 80/100/115/30/65/30 (420) | 70/100/115/30/65/30 (410) |
| Hoppip | 35/45/40/45/55/50 (270) | 35/35/40/35/55/50 (250) |
| Skiploom | 55/65/50/45/65/80 (360) | 55/45/50/45/65/80 (340) |
| Jumpluff | 75/90/70/55/95/110 (495) | 75/55/70/55/95/110 (460) |
| Sunkern | 30/50/30/50/30/30 (220) | 30/30/30/30/30/30 (180) |
| Sunflora | 75/75/65/115/95/30 (455) | 75/75/55/105/85/30 (425) |
| Wooper | 55/55/45/35/35/15 (240) | 55/45/45/25/25/15 (210) |
| Quagsire | 95/100/95/65/65/35 (455) | 95/85/85/65/65/35 (430) |
| Unown (a) | 80/72/48/80/80/48 (408) | 48/72/48/72/48/48 (336) |
| Ursaring | 90/110/65/75/65/55 (460) | 90/130/75/75/75/55 (500) |
| Slugma | 60/40/60/70/40/20 (290) | 40/40/40/70/40/20 (250) |
| Magcargo | 80/50/140/100/80/30 (480) | 60/50/120/90/80/30 (430) |
| Corsola | 85/85/85/95/85/35 (470) | 65/55/95/65/95/35 (410) |
| Delibird | 65/100/65/75/65/90 (460) | 45/55/45/65/45/75 (330) |
| Smeargle | 75/70/55/70/65/85 (420) | 55/20/35/20/45/75 (250) |
| Tyrogue | 55/60/60/35/45/65 (320) | 35/35/35/35/35/35 (210) |
| Miltank | 95/90/105/40/70/100 (500) | 95/80/105/40/70/100 (490) |
| Treecko | 45/45/35/65/55/70 (315) | 40/45/35/65/55/70 (310) |
| Grovyle | 70/65/50/95/70/95 (445) | 50/65/45/85/65/95 (405) |
| Sceptile | 80/105/65/85/85/120 (540) | 70/85/65/105/85/120 (530) |
| Sceptile (mega) | 80/145/75/110/85/145 (640) | 70/110/75/145/85/145 (630) |
| Torchic | 50/60/40/70/50/45 (315) | 45/60/40/70/50/45 (310) |
| Combusken | 80/90/65/85/65/55 (440) | 60/85/60/85/60/55 (405) |
| Blaziken | 90/120/70/110/70/80 (540) | 80/120/70/110/70/80 (530) |
| Blaziken (mega) | 90/160/80/130/80/100 (640) | 80/160/80/130/80/100 (630) |
| Mudkip | 55/70/50/50/50/40 (315) | 50/70/50/50/50/40 (310) |
| Marshtomp | 90/85/80/60/80/50 (445) | 70/85/70/60/70/50 (405) |
| Swampert | 105/110/90/85/90/60 (540) | 100/110/90/85/90/60 (535) |
| Swampert (mega) | 105/150/110/95/110/70 (640) | 100/150/110/95/110/70 (635) |
| Mightyena | 70/110/70/60/60/90 (460) | 70/90/70/60/60/70 (420) |
| Zigzagoon | 48/50/41/30/41/60 (270) | 38/30/41/30/41/60 (240) |
| Linoone | 80/70/61/50/61/100 (422) | 78/70/61/50/61/100 (420) |
| Beautifly | 70/55/60/105/75/90 (455) | 60/70/50/100/50/65 (395) |
| Dustox | 70/50/70/90/105/70 (455) | 60/50/70/50/90/65 (385) |
| Ludicolo | 80/80/70/90/100/70 (490) | 80/70/70/90/100/70 (480) |
| Seedot | 50/55/50/50/50/55 (310) | 40/40/50/30/30/30 (220) |
| Nuzleaf | 70/70/50/60/50/90 (390) | 70/70/40/60/40/60 (340) |
| Shiftry | 90/110/60/95/60/90 (505) | 90/100/60/90/60/80 (480) |
| Taillow | 40/65/30/30/30/85 (280) | 40/55/30/30/30/85 (270) |
| Swellow | 75/105/60/50/50/125 (465) | 60/85/60/75/50/125 (455) |
| Pelipper | 80/50/100/95/70/65 (460) | 60/50/100/95/70/65 (440) |
| Ralts | 48/25/40/65/55/40 (273) | 28/25/25/45/35/40 (198) |
| Kirlia | 55/35/55/85/85/55 (370) | 38/35/35/65/55/50 (278) |
| Surskit | 55/30/32/60/60/65 (302) | 40/30/32/50/52/65 (269) |
| Masquerain | 70/60/62/100/90/80 (462) | 70/60/62/100/82/80 (454) |
| Slakoth | 70/70/65/35/45/30 (315) | 60/60/60/35/35/30 (280) |
| Whismur | 64/60/36/51/36/28 (275) | 64/51/23/51/23/28 (240) |
| Loudred | 84/80/43/80/53/48 (388) | 84/71/43/71/43/48 (360) |
| Exploud | 104/101/63/101/73/68 (510) | 104/91/63/91/73/68 (490) |
| Skitty | 50/65/45/35/35/60 (290) | 50/45/45/35/35/50 (260) |
| Delcatty | 90/95/75/90/65/100 (515) | 70/65/65/55/55/90 (400) |
| Sableye | 50/95/90/85/80/50 (450) | 50/75/75/65/65/50 (380) |
| Sableye (mega) | 50/105/135/95/125/50 (560) | 50/85/125/85/115/20 (480) |
| Mawile | 65/85/85/55/55/50 (395) | 50/85/85/55/55/50 (380) |
| Plusle | 60/50/40/105/75/95 (425) | 60/50/40/85/75/95 (405) |
| Minun | 60/40/50/75/105/95 (425) | 60/40/50/75/85/95 (405) |
| Volbeat | 65/53/55/100/75/105 (453) | 65/73/75/47/85/85 (430) |
| Illumise | 65/53/55/95/100/85 (453) | 65/47/75/73/85/85 (430) |
| Roselia | 50/70/45/100/80/65 (410) | 50/60/45/100/80/65 (400) |
| Gulpin | 70/43/53/53/53/40 (312) | 70/43/53/43/53/40 (302) |
| Swalot | 100/80/83/80/83/55 (481) | 100/73/83/73/83/55 (467) |
| Sharpedo | 70/120/50/95/50/100 (485) | 70/120/40/95/40/95 (460) |
| Sharpedo (mega) | 70/140/80/115/75/105 (585) | 70/140/70/110/65/105 (560) |
| Wailmer | 130/80/35/80/35/60 (420) | 130/70/35/70/35/60 (400) |
| Wailord | 170/100/55/100/55/60 (540) | 170/90/45/90/45/60 (500) |
| Camerupt | 70/100/80/110/85/40 (485) | 70/100/70/105/75/40 (460) |
| Camerupt (mega) | 70/120/105/160/110/20 (585) | 70/120/100/145/105/20 (560) |
| Torkoal | 70/85/140/95/70/20 (480) | 70/85/140/85/70/20 (470) |
| Grumpig | 80/45/75/100/110/80 (490) | 80/45/65/90/110/80 (470) |
| Spinda | 70/100/60/100/60/60 (450) | 60/60/60/60/60/60 (360) |
| Trapinch | 50/100/55/45/45/10 (305) | 45/100/45/45/45/10 (290) |
| Vibrava | 70/70/60/50/60/90 (400) | 50/70/50/50/50/70 (340) |
| Flygon | 80/115/80/115/80/110 (580) | 80/100/80/80/80/100 (520) |
| Cacturne | 85/115/60/115/60/55 (490) | 70/115/60/115/60/55 (475) |
| Swablu | 45/60/60/60/75/50 (350) | 45/40/60/40/75/50 (310) |
| Altaria | 75/90/90/90/105/80 (530) | 75/70/90/70/105/80 (490) |
| Altaria (mega) | 75/110/110/120/105/90 (610) | 75/110/110/110/105/80 (590) |
| Barboach | 60/65/43/65/41/60 (334) | 50/48/43/46/41/60 (288) |
| Whiscash | 110/90/73/76/81/60 (490) | 110/78/73/76/71/60 (468) |
| Baltoy | 40/40/55/60/70/55 (320) | 40/40/55/40/70/55 (300) |
| Claydol | 60/60/105/90/120/75 (510) | 60/70/105/70/120/75 (500) |
| Feebas | 50/45/35/60/55/70 (315) | 20/15/20/10/55/80 (200) |
| Castform | 90/70/90/100/90/70 (510) | 70/70/70/70/70/70 (420) |
| Castform (sunny) | 90/70/90/130/90/100 (570) | 70/70/70/70/70/70 (420) |
| Castform (rainy) | 90/70/90/130/90/100 (570) | 70/70/70/70/70/70 (420) |
| Castform (snowy) | 90/70/90/130/90/100 (570) | 70/70/70/70/70/70 (420) |
| Kecleon | 60/100/70/60/120/40 (450) | 60/90/70/60/120/40 (440) |
| Duskull | 20/55/90/30/90/25 (310) | 20/40/90/30/90/25 (295) |
| Tropius | 99/90/83/90/87/51 (500) | 99/68/83/72/87/51 (460) |
| Absol | 80/130/60/75/60/75 (480) | 65/130/60/75/60/75 (465) |
| Absol (mega) | 80/150/60/115/60/115 (580) | 65/150/60/115/60/115 (565) |
| Glalie | 90/90/80/90/80/80 (510) | 80/80/80/80/80/80 (480) |
| Glalie (mega) | 90/130/80/130/80/100 (610) | 80/120/80/120/80/100 (580) |
| Walrein | 110/90/90/95/90/65 (540) | 110/80/90/95/90/65 (530) |
| Clamperl | 65/64/95/94/55/32 (405) | 35/64/85/74/55/32 (345) |
| Relicanth | 100/100/130/45/65/55 (495) | 100/90/130/45/65/55 (485) |
| Luvdisc | 63/30/55/80/65/97 (390) | 43/30/55/40/65/97 (330) |
| Turtwig | 60/68/64/45/55/31 (323) | 55/68/64/45/55/31 (318) |
| Grotle | 90/99/90/55/70/41 (445) | 75/89/85/55/65/36 (405) |
| Torterra | 105/109/105/75/85/56 (535) | 95/109/105/75/85/56 (525) |
| Chimchar | 49/58/44/58/44/61 (314) | 44/58/44/58/44/61 (309) |
| Monferno | 84/88/57/78/57/81 (445) | 64/78/52/78/52/81 (405) |
| Infernape | 86/104/71/104/71/108 (544) | 76/104/71/104/71/108 (534) |
| Piplup | 58/51/53/61/56/40 (319) | 53/51/53/61/56/40 (314) |
| Prinplup | 84/66/73/91/81/50 (445) | 64/66/68/81/76/50 (405) |
| Empoleon | 94/86/88/111/101/60 (540) | 84/86/88/111/101/60 (530) |
| Bibarel | 90/85/70/70/80/71 (466) | 79/85/60/55/60/71 (410) |
| Kricketot | 37/60/41/45/41/25 (249) | 37/25/41/25/41/25 (194) |
| Kricketune | 77/100/61/55/76/65 (434) | 77/85/51/55/51/65 (384) |
| Shinx | 45/65/34/40/34/65 (283) | 45/65/34/40/34/45 (263) |
| Luxio | 60/85/49/65/49/80 (388) | 60/85/49/60/49/60 (363) |
| Luxray | 80/120/79/85/79/80 (523) | 80/120/79/95/79/70 (523) |
| Budew | 50/50/35/55/60/55 (305) | 40/30/35/50/70/55 (280) |
| Rampardos | 97/165/60/65/50/68 (505) | 97/165/60/65/50/58 (495) |
| Bastiodon | 70/52/168/47/138/30 (505) | 60/52/168/47/138/30 (495) |
| Wormadam (plant) | 80/64/95/95/105/36 (475) | 60/59/85/79/105/36 (424) |
| Mothim (plant) | 70/84/60/105/70/86 (475) | 70/94/50/94/50/66 (424) |
| Vespiquen | 70/90/102/70/102/40 (474) | 70/80/102/80/102/40 (474) |
| Pachirisu | 60/45/70/90/90/115 (470) | 60/45/70/45/90/95 (405) |
| Floatzel | 85/110/55/85/50/115 (500) | 85/105/55/85/50/115 (495) |
| Cherrim (overcast) | 65/45/65/72/63/55 (365) | 70/60/70/87/78/85 (450) |
| Lopunny | 65/106/84/54/96/105 (510) | 65/76/84/54/96/105 (480) |
| Lopunny (mega) | 65/156/94/64/96/135 (610) | 65/136/94/54/96/135 (580) |
| Purugly | 85/102/64/64/59/112 (486) | 71/82/64/64/59/112 (452) |
| Chingling | 55/30/50/65/60/45 (305) | 45/30/50/65/50/45 (285) |
| Skuntank | 103/103/67/71/61/84 (489) | 103/93/67/71/61/84 (479) |
| Bonsly | 50/80/95/10/45/50 (330) | 50/80/95/10/45/10 (290) |
| Mime Jr. | 40/25/45/90/90/60 (350) | 20/25/45/70/90/60 (310) |
| Chatot | 76/90/55/100/52/100 (473) | 76/65/45/92/42/91 (411) |
| Spiritomb | 60/92/108/92/108/35 (495) | 50/92/108/92/108/35 (485) |
| Croagunk | 63/71/50/61/50/50 (345) | 48/61/40/61/40/50 (300) |
| Toxicroak | 83/106/65/86/65/90 (495) | 83/106/65/86/65/85 (490) |
| Carnivine | 80/110/72/90/72/46 (470) | 74/100/72/90/72/46 (454) |
| Finneon | 49/49/56/69/61/66 (350) | 49/49/56/49/61/66 (330) |
| Lumineon | 79/69/76/100/86/91 (501) | 69/69/76/69/86/91 (460) |
| Abomasnow | 90/92/85/92/95/60 (514) | 90/92/75/92/85/60 (494) |
| Tangrowth | 100/110/125/110/50/40 (535) | 100/100/125/110/50/50 (535) |
| Froslass | 70/80/70/90/70/110 (490) | 70/80/70/80/70/110 (480) |
| Rotom (fan) | 50/65/86/107/105/107 (520) | 50/65/107/105/107/86 (520) |
| Rotom (mow) | 50/65/86/107/105/107 (520) | 50/65/107/105/107/86 (520) |
| Giratina (origin) | 200/140/110/120/110/100 (780) | 150/120/100/120/100/90 (680) |
| Cresselia | 120/70/110/75/120/85 (580) | 120/70/120/75/130/85 (600) |
| Shaymin (land) | 100/100/75/120/75/130 (600) | 100/100/100/100/100/100 (600) |
| Snivy | 50/50/55/50/55/63 (323) | 45/45/55/45/55/63 (308) |
| Servine | 80/75/80/75/80/83 (473) | 60/60/75/60/75/83 (413) |
| Serperior | 85/85/95/85/95/113 (558) | 75/75/95/75/95/113 (528) |
| Tepig | 70/63/45/45/45/45 (313) | 65/63/45/45/45/45 (308) |
| Pignite | 110/103/60/70/60/55 (458) | 90/93/55/70/55/55 (418) |
| Emboar | 120/123/65/100/65/65 (538) | 110/123/65/100/65/65 (528) |
| Oshawott | 60/55/45/63/45/45 (313) | 55/55/45/63/45/45 (308) |
| Dewott | 95/95/65/83/65/60 (463) | 75/75/60/83/60/60 (413) |
| Samurott | 105/108/85/100/70/70 (538) | 95/100/85/108/70/70 (528) |
| Watchog | 70/95/69/60/69/110 (473) | 60/85/69/60/69/77 (420) |
| Liepard | 70/110/60/88/60/120 (508) | 64/88/50/88/50/106 (446) |
| Pansage | 60/70/48/63/48/64 (353) | 50/53/48/53/48/64 (316) |
| Pansear | 60/63/48/70/48/64 (353) | 50/53/48/53/48/64 (316) |
| Panpour | 60/63/48/70/48/64 (353) | 50/53/48/53/48/64 (316) |
| Pidove | 50/36/50/55/30/43 (264) | 50/55/50/36/30/43 (264) |
| Tranquill | 62/50/62/77/42/65 (358) | 62/77/62/50/42/65 (358) |
| Unfezant | 80/65/80/115/55/93 (488) | 80/115/80/65/55/93 (488) |
| Zebstrika | 75/105/63/80/63/116 (502) | 75/100/63/80/63/116 (497) |
| Boldore | 80/105/105/50/60/20 (420) | 70/105/105/50/40/20 (390) |
| Gigalith | 95/135/130/60/80/25 (525) | 85/135/130/60/80/25 (515) |
| Swoobat | 67/67/55/100/65/114 (468) | 67/57/55/77/55/114 (425) |
| Audino | 80/60/86/90/86/50 (452) | 103/60/86/60/86/50 (445) |
| Timburr | 75/80/65/35/40/35 (330) | 75/80/55/25/35/35 (305) |
| Gurdurr | 85/105/85/50/50/40 (415) | 85/105/85/40/50/40 (405) |
| Seismitoad | 105/95/75/90/75/74 (514) | 105/95/75/85/75/74 (509) |
| Leavanny | 75/110/80/70/80/92 (507) | 75/103/80/70/80/92 (500) |
| Venipede | 40/55/59/30/39/57 (280) | 30/45/59/30/39/57 (260) |
| Whimsicott | 60/67/85/97/75/116 (500) | 60/67/85/77/75/116 (480) |
| Maractus | 75/86/77/106/77/60 (481) | 75/86/67/106/67/60 (461) |
| Crustle | 70/105/135/65/75/45 (495) | 70/105/125/65/75/45 (485) |
| Yamask | 38/65/85/55/65/30 (338) | 38/30/85/55/65/30 (303) |
| Cofagrigus | 58/85/155/50/105/30 (483) | 58/50/145/95/105/30 (483) |
| Trubbish | 65/50/62/50/62/65 (354) | 50/50/62/40/62/65 (329) |
| Garbodor | 100/95/82/85/82/55 (499) | 80/95/82/60/82/75 (474) |
| Gothitelle | 70/50/95/110/110/65 (500) | 70/55/95/95/110/65 (490) |
| Solosis | 45/75/40/75/50/20 (305) | 45/30/40/105/50/20 (290) |
| Duosion | 70/85/60/95/70/30 (410) | 65/40/50/125/60/30 (370) |
| Reuniclus | 110/135/85/55/85/30 (500) | 110/65/75/125/85/30 (490) |
| Ducklett | 62/64/55/64/55/55 (355) | 62/44/50/44/50/55 (305) |
| Swanna | 75/87/63/107/63/98 (493) | 75/87/63/87/63/98 (473) |
| Vanilluxe | 71/75/85/130/95/79 (535) | 71/95/85/110/95/79 (535) |
| Emolga | 55/95/60/95/60/110 (475) | 55/75/60/75/60/103 (428) |
| Karrablast | 50/85/55/40/55/60 (345) | 50/75/45/40/45/60 (315) |
| Foongus | 75/55/50/55/60/15 (310) | 69/55/45/55/55/15 (294) |
| Alomomola | 165/75/80/75/45/65 (505) | 165/75/80/40/45/65 (470) |
| Joltik | 55/47/50/67/50/75 (344) | 50/47/50/57/50/65 (319) |
| Beheeyem | 75/75/85/125/95/40 (495) | 75/75/75/125/95/40 (485) |
| Litwick | 50/50/55/65/65/20 (305) | 50/30/55/65/55/20 (275) |
| Lampent | 60/55/65/95/65/55 (395) | 60/40/60/95/60/55 (370) |
| Cubchoo | 65/90/50/60/50/40 (355) | 55/70/40/60/40/40 (305) |
| Cryogonal | 80/50/50/95/135/95 (505) | 80/50/50/95/135/105 (515) |
| Shelmet | 60/40/85/60/65/25 (335) | 50/40/85/40/65/25 (305) |
| Golett | 69/74/60/35/60/35 (333) | 59/74/50/35/50/35 (303) |
| Golurk | 94/124/85/55/80/55 (493) | 89/124/80/55/80/55 (483) |
| Heatmor | 85/110/86/95/86/65 (527) | 85/97/66/105/66/65 (484) |
| Larvesta | 75/85/55/85/55/70 (425) | 55/85/55/50/55/60 (360) |
| Landorus (therian) | 89/145/90/105/80/71 (580) | 89/145/90/105/80/91 (600) |
| Chespin | 61/61/65/48/45/38 (318) | 56/61/65/48/45/38 (313) |
| Quilladin | 96/88/95/56/58/57 (450) | 61/78/95/56/58/57 (405) |
| Chesnaught | 96/105/80/85/64/115 (545) | 88/107/122/74/75/64 (530) |
| Fennekin | 45/55/40/62/60/60 (322) | 40/45/40/62/60/60 (307) |
| Braixen | 84/90/58/75/70/73 (450) | 59/59/58/90/70/73 (409) |
| Delphox | 84/120/82/74/85/100 (545) | 75/69/72/114/100/104 (534) |
| Froakie | 46/56/40/62/44/71 (319) | 41/56/40/62/44/71 (314) |
| Frogadier | 79/68/52/98/56/97 (450) | 54/63/52/83/56/97 (405) |
| Greninja | 107/75/86/122/93/62 (545) | 72/95/67/103/71/122 (530) |
| Greninja (ash) | 107/115/67/133/71/132 (625) | 72/145/67/153/71/132 (640) |
| Bunnelby | 38/55/38/32/36/57 (256) | 38/36/38/32/36/57 (237) |
| Talonflame | 78/90/71/74/69/126 (508) | 78/81/71/74/69/126 (499) |
| Spewpa (icy-snow) | 45/55/60/55/30/29 (274) | 45/22/60/27/30/29 (213) |
| Vivillon (meadow) | 80/52/50/105/70/89 (446) | 80/52/50/90/50/89 (411) |
| Pyroar (male) | 86/68/72/115/66/106 (513) | 86/68/72/109/66/106 (507) |
| Floette (red) | 74/45/47/75/98/52 (391) | 54/45/47/75/98/52 (371) |
| Gogoat | 123/100/72/77/81/78 (531) | 123/100/62/97/81/68 (531) |
| Meowstic (male) | 74/48/76/103/81/104 (486) | 74/48/76/83/81/104 (466) |
| Aegislash (shield) | 60/50/140/50/140/60 (500) | 60/50/150/50/150/60 (520) |
| Aegislash (blade) | 60/140/50/140/50/60 (500) | 60/150/50/150/50/60 (520) |
| Aromatisse | 101/72/82/99/99/29 (482) | 101/72/72/99/89/29 (462) |
| Slurpuff | 87/90/86/95/75/72 (505) | 82/80/86/85/75/72 (480) |
| Malamar | 86/100/88/68/85/73 (500) | 86/92/88/68/75/73 (482) |
| Heliolisk | 62/55/52/115/94/109 (487) | 62/55/52/109/94/109 (481) |
| Hawlucha | 73/92/70/74/58/118 (485) | 78/92/75/74/63/118 (500) |
| Dedenne | 67/58/57/100/85/101 (468) | 67/58/57/81/67/101 (431) |
| Carbink | 60/50/150/50/150/50 (510) | 50/50/150/50/150/50 (500) |
| Sliggoo | 68/75/83/83/113/40 (462) | 68/75/53/83/113/60 (452) |
| Trevenant | 85/110/91/65/87/56 (494) | 85/110/76/65/82/56 (474) |
| Pumpkaboo (small) | 59/66/70/44/55/41 (335) | 44/66/70/44/55/56 (335) |
| Gourgeist (small) | 85/100/122/58/75/54 (494) | 55/85/122/58/75/99 (494) |
| Noibat | 60/65/55/65/50/80 (375) | 40/30/35/45/40/55 (245) |
| Zygarde (50) | 108/120/121/81/95/95 (620) | 108/100/121/81/95/95 (600) |
| Zygarde (10) | 108/120/51/61/65/115 (520) | 54/100/71/61/85/115 (486) |
| Rowlet | 73/55/55/50/50/42 (325) | 68/55/55/50/50/42 (320) |
| Dartrix | 98/85/80/70/75/52 (460) | 78/75/75/70/70/52 (420) |
| Decidueye | 88/107/75/80/85/105 (540) | 78/107/75/100/100/70 (530) |
| Litten | 50/65/40/60/40/70 (325) | 45/65/40/60/40/70 (320) |
| Torracat | 85/95/55/80/55/90 (460) | 65/85/50/80/50/90 (420) |
| Incineroar | 105/115/90/80/90/60 (540) | 95/115/90/80/90/60 (530) |
| Popplio | 55/54/54/66/56/40 (325) | 50/54/54/66/56/40 (320) |
| Brionne | 80/69/74/101/86/50 (460) | 60/69/69/91/81/50 (420) |
| Primarina | 90/74/74/126/116/60 (540) | 80/74/74/126/116/60 (530) |
| Gumshoos | 88/110/60/55/60/85 (458) | 88/110/60/55/60/45 (418) |
| Crabominable | 107/132/77/62/67/43 (488) | 97/132/77/62/67/43 (478) |
| Ribombee | 60/55/60/95/75/124 (469) | 60/55/60/95/70/124 (464) |
| Lycanroc (midnight) | 85/115/85/55/85/62 (487) | 85/115/75/55/75/82 (487) |
| Lycanroc (dusk) | 75/50/65/120/65/112 (487) | 75/117/65/55/65/110 (487) |
| Wishiwashi (solo) | 95/90/80/85/85/40 (475) | 45/20/20/25/25/40 (175) |
| Lurantis | 70/110/90/75/90/45 (480) | 70/105/90/80/90/45 (480) |
| Morelull | 55/35/55/65/75/15 (300) | 40/35/55/65/75/15 (285) |
| Shiinotic | 75/45/80/90/100/30 (420) | 60/45/80/90/100/30 (405) |
| Golisopod | 75/125/110/60/90/40 (500) | 75/125/140/60/90/40 (530) |
| Silvally (normal) | 95/105/95/105/95/105 (600) | 95/95/95/95/95/95 (570) |
| Komala | 75/115/65/75/95/65 (490) | 65/115/65/75/95/65 (480) |
| Togedemaru | 65/98/98/40/73/96 (470) | 65/98/63/40/73/96 (435) |
| Mimikyu (disguised) | 55/105/80/50/105/96 (491) | 55/90/80/50/105/96 (476) |
| Bruxish | 68/110/70/70/70/100 (488) | 68/105/70/70/70/92 (475) |
| Drampa | 85/60/85/135/91/36 (492) | 78/60/85/135/91/36 (485) |
| Cosmoem | 43/29/131/131/37/37 (408) | 43/29/131/29/131/37 (400) |
| Nihilego | 99/53/47/117/111/93 (520) | 109/53/47/127/131/103 (570) |
| Buzzwole | 97/129/119/53/53/89 (540) | 107/139/139/53/53/79 (570) |
| Pheromosa | 71/127/37/117/37/131 (520) | 71/137/37/137/37/151 (570) |
| Xurkitree | 73/89/61/143/71/83 (520) | 83/89/71/173/71/83 (570) |
| Celesteela | 87/91/93/97/91/61 (520) | 97/101/103/107/101/61 (570) |
| Kartana | 59/151/111/59/31/109 (520) | 59/181/131/59/31/109 (570) |
| Guzzlord | 173/101/53/97/53/43 (520) | 223/101/53/97/53/43 (570) |
| Naganadel | 73/73/73/117/73/121 (530) | 73/73/73/127/73/121 (540) |
| Stakataka | 61/121/181/53/91/13 (520) | 61/131/211/53/101/13 (570) |
| Blacephalon | 53/97/53/141/69/107 (520) | 53/127/53/151/79/107 (570) |

## Abilities

Regular abilities, then the hidden ones after a semicolon. A name in code type is one of Z's own. Ability 0 is a slot whose handler names no existing ability (Alolan Dugtrio's names `BABA`).

| Species-form | Z | Official |
|--------------|---|----------|
| Beedrill | Swarm, Sniper; `PENETRANTE` | Swarm; Sniper |
| Pidgeot | Keen Eye, Tangled Feet; No Guard | Keen Eye, Tangled Feet; Big Pecks |
| Fearow | `PENETRANTE`; Sniper | Keen Eye; Sniper |
| Arbok | Intimidate, Shed Skin; Merciless | Intimidate, Shed Skin; Unnerve |
| Pikachu | Poison Touch; Poison Point | Static; Lightning Rod |
| Raichu | Poison Touch; Poison Point | Static; Lightning Rod |
| Raichu (alola) | Psychic Surge; none | Surge Surfer; none |
| Sandshrew | Rough Skin; Sand Rush | Sand Veil; Sand Rush |
| Sandslash | Rough Skin; Sand Rush | Sand Veil; Sand Rush |
| Sandslash (alola) | Slush Rush; none | Snow Cloak; Slush Rush |
| Clefairy | Unaware; Magic Guard | Cute Charm, Magic Guard; Friend Guard |
| Clefable | Unaware; Magic Guard | Cute Charm, Magic Guard; Unaware |
| Ninetales (alola) | Snow Warning; none | Snow Cloak; Snow Warning |
| Jigglypuff | Competitive; Misty Surge | Cute Charm, Competitive; Friend Guard |
| Wigglytuff | Competitive; Misty Surge | Cute Charm, Competitive; Frisk |
| Paras | `PRESENCIARARA`; Neuroforce | Effect Spore, Dry Skin; Damp |
| Parasect | `PRESENCIARARA`; Neuroforce | Effect Spore, Dry Skin; Damp |
| Dugtrio (alola) | Limber, ability 0, no ability; Technician | Sand Veil, Tangling Hair; Sand Force |
| Psyduck | Swift Swim, Cloud Nine; Berserk | Damp, Cloud Nine; Swift Swim |
| Golduck | Swift Swim, Cloud Nine; Berserk | Damp, Cloud Nine; Swift Swim |
| Mankey | `ACOMETIDA`, Anger Point; Defiant | Vital Spirit, Anger Point; Defiant |
| Primeape | `ACOMETIDA`, Anger Point; Defiant | Vital Spirit, Anger Point; Defiant |
| Poliwag | Water Absorb; Swift Swim | Water Absorb, Damp; Swift Swim |
| Poliwhirl | Water Absorb; Swift Swim | Water Absorb, Damp; Swift Swim |
| Poliwrath | Water Absorb; Swift Swim | Water Absorb, Damp; Swift Swim |
| Abra | Synchronize; Magic Guard | Synchronize, Inner Focus; Magic Guard |
| Kadabra | Synchronize; Magic Guard | Synchronize, Inner Focus; Magic Guard |
| Alakazam | Synchronize; Magic Guard | Synchronize, Inner Focus; Magic Guard |
| Golem (alola) | Galvanize; none | Magnet Pull, Sturdy; Galvanize |
| Ponyta | Run Away, Flash Fire; `ACOMETIDA` | Run Away, Flash Fire; Flame Body |
| Rapidash | Reckless, Flash Fire; `ACOMETIDA` | Run Away, Flash Fire; Flame Body |
| Slowbro | Oblivious, Regenerator; Regenerator | Oblivious, Own Tempo; Regenerator |
| Farfetch’d | Steadfast; Scrappy | Keen Eye, Inner Focus; Defiant |
| Doduo | `CAMORRISTA`, Technician; Tangled Feet | Run Away, Early Bird; Tangled Feet |
| Dodrio | `CAMORRISTA`, Technician; Tangled Feet | Run Away, Early Bird; Tangled Feet |
| Dewgong | Thick Fat, Fur Coat; Ice Body | Thick Fat, Hydration; Ice Body |
| Muk | Stench, Poison Touch; Gluttony | Stench, Sticky Hold; Poison Touch |
| Muk (alola) | Poison Touch; none | Poison Touch, Gluttony; Power of Alchemy |
| Drowzee | Bad Dreams; Inner Focus | Insomnia, Forewarn; Inner Focus |
| Hypno | Bad Dreams; Inner Focus | Insomnia, Forewarn; Inner Focus |
| Krabby | Hyper Cutter, Shell Armor; `BRUTALIDAD` | Hyper Cutter, Shell Armor; Sheer Force |
| Kingler | Hyper Cutter, Shell Armor; `BRUTALIDAD` | Hyper Cutter, Shell Armor; Sheer Force |
| Voltorb | Electric Surge; Static | Soundproof, Static; Aftermath |
| Electrode | Electric Surge; Static | Soundproof, Static; Aftermath |
| Exeggcute | Chlorophyll; Skill Link | Chlorophyll; Harvest |
| Exeggutor | Chlorophyll; Drought | Chlorophyll; Harvest |
| Exeggutor (alola) | Frisk; none | Frisk; Harvest |
| Cubone | Rock Head, Weak Armor; Sheer Force | Rock Head, Lightning Rod; Battle Armor |
| Marowak | Rock Head, Battle Armor; Sheer Force | Rock Head, Lightning Rod; Battle Armor |
| Marowak (alola) | Rock Head; none | Cursed Body, Lightning Rod; Rock Head |
| Hitmonlee | Limber, `CAMORRISTA`; Unburden | Limber, Reckless; Unburden |
| Lickitung | Gooey, Oblivious; Cloud Nine | Own Tempo, Oblivious; Cloud Nine |
| Koffing | Levitate, Neutralizing Gas; Misty Surge | Levitate; Stench (sources disagree) |
| Weezing | Levitate, Neutralizing Gas; Misty Surge | Levitate; Stench (sources disagree) |
| Tangela | Regenerator; Grassy Surge | Chlorophyll, Leaf Guard; Regenerator |
| Kangaskhan | Early Bird, Scrappy; `ACOMETIDA` | Early Bird, Scrappy; Inner Focus |
| Goldeen | Swift Swim, `PENETRANTE`; Lightning Rod | Swift Swim, Water Veil; Lightning Rod |
| Seaking | Swift Swim, `PENETRANTE`; Lightning Rod | Swift Swim, Water Veil; Lightning Rod |
| Mr. Mime | Technician, Filter; Psychic Surge | Soundproof, Filter; Technician |
| Jynx | Oblivious, Own Tempo; Dry Skin | Oblivious, Forewarn; Dry Skin |
| Pinsir | `BRUTALIDAD`, Mold Breaker; Moxie | Hyper Cutter, Mold Breaker; Moxie |
| Tauros | Intimidate, Anger Point; `ACOMETIDA` | Intimidate, Anger Point; Sheer Force |
| Gyarados | Intimidate, `BRUTALIDAD`; Moxie | Intimidate; Moxie |
| Ditto | Imposter; Imposter | Limber; Imposter |
| Kabutops | Swift Swim, Battle Armor; Sharpness | Swift Swim, Battle Armor; Weak Armor |
| Zapdos | Pressure; Lightning Rod | Pressure; Static |
| Chikorita | Overgrow; Triage | Overgrow; Leaf Guard |
| Bayleef | Overgrow; Triage | Overgrow; Leaf Guard |
| Meganium | Overgrow; Triage | Overgrow; Leaf Guard |
| Cyndaquil | Blaze; Berserk | Blaze; Flash Fire |
| Quilava | Blaze; Berserk | Blaze; Flash Fire |
| Typhlosion | Blaze; Berserk | Blaze; Flash Fire |
| Furret | Fur Coat; Frisk | Run Away, Keen Eye; Frisk |
| Hoothoot | Run Away, Keen Eye; Analytic | Insomnia, Keen Eye; Tinted Lens |
| Noctowl | Tinted Lens, Keen Eye; Analytic | Insomnia, Keen Eye; Tinted Lens |
| Ledian | Iron Fist; Aerilate | Swarm, Early Bird; Iron Fist |
| Spinarak | Swarm, Run Away; Sniper | Swarm, Insomnia; Sniper |
| Ariados | Swarm, Poison Touch; Sniper | Swarm, Insomnia; Sniper |
| Crobat | Sniper; Infiltrator | Inner Focus; Infiltrator |
| Chinchou | Volt Absorb, Illuminate; Surge Surfer | Volt Absorb, Illuminate; Water Absorb |
| Lanturn | Volt Absorb, Illuminate; Surge Surfer | Volt Absorb, Illuminate; Water Absorb |
| Cleffa | Unaware; Magic Guard | Cute Charm, Magic Guard; Friend Guard |
| Igglybuff | Competitive; Misty Surge | Cute Charm, Competitive; Friend Guard |
| Togepi | Serene Grace; Super Luck | Hustle, Serene Grace; Super Luck |
| Togetic | Serene Grace; Super Luck | Hustle, Serene Grace; Super Luck |
| Natu | Magic Bounce, Early Bird; Neuroforce | Synchronize, Early Bird; Magic Bounce |
| Xatu | Magic Bounce, Early Bird; Neuroforce | Synchronize, Early Bird; Magic Bounce |
| Ampharos | Static; Mold Breaker | Static; Plus |
| Sudowoodo | Sturdy, Rock Head; Reckless | Sturdy, Rock Head; Rattled |
| Hoppip | Chlorophyll, Wind Rider; Infiltrator | Chlorophyll, Leaf Guard; Infiltrator |
| Skiploom | Chlorophyll, Wind Rider; Infiltrator | Chlorophyll, Leaf Guard; Infiltrator |
| Jumpluff | Chlorophyll, Wind Rider; Infiltrator | Chlorophyll, Leaf Guard; Infiltrator |
| Sunkern | Chlorophyll; Solar Power | Chlorophyll, Solar Power; Early Bird |
| Sunflora | Grassy Surge; Drought | Chlorophyll, Solar Power; Early Bird |
| Espeon | Neuroforce; Magic Bounce | Synchronize; Magic Bounce |
| Murkrow | Run Away, Super Luck; Prankster | Insomnia, Super Luck; Prankster |
| Girafarig | Psychic Surge; Sap Sipper | Inner Focus, Early Bird; Sap Sipper |
| Steelix (mega) | Sheer Force; none | Sand Force; none |
| Snubbull | Intimidate, `ACOMETIDA`; Rattled | Intimidate, Run Away; Rattled |
| Granbull | Intimidate, `ACOMETIDA`; Rattled | Intimidate, Quick Feet; Rattled |
| Qwilfish | Poison Point, Toxic Debris; Intimidate | Poison Point, Swift Swim; Intimidate |
| Sneasel | Inner Focus; Pickpocket | Inner Focus, Keen Eye; Pickpocket |
| Slugma | Gooey, Flame Body; Weak Armor | Magma Armor, Flame Body; Weak Armor |
| Magcargo | Gooey, Flame Body; Weak Armor | Magma Armor, Flame Body; Weak Armor |
| Corsola | Natural Cure; Regenerator | Hustle, Natural Cure; Regenerator |
| Remoraid | Sniper; Moody | Hustle, Sniper; Moody |
| Octillery | Suction Cups, Sniper; Mega Launcher | Suction Cups, Sniper; Moody |
| Houndour | Early Bird, Flash Fire; `ESPANTO` | Early Bird, Flash Fire; Unnerve |
| Houndoom | Early Bird, Flash Fire; `ESPANTO` | Early Bird, Flash Fire; Unnerve |
| Phanpy | Pickup, `ACOMETIDA`; Sand Veil | Pickup; Sand Veil |
| Donphan | Sturdy, `ACOMETIDA`; Sand Veil | Sturdy; Sand Veil |
| Tyrogue | Guts, Steadfast; Run Away | Guts, Steadfast; Vital Spirit |
| Elekid | Static; Run Away | Static; Vital Spirit |
| Magby | Flame Body; Run Away | Flame Body; Vital Spirit |
| Raikou | Pressure; Volt Absorb | Pressure; Inner Focus |
| Entei | Pressure; Flash Fire | Pressure; Inner Focus |
| Suicune | Pressure; Water Absorb | Pressure; Inner Focus |
| Grovyle | Overgrow; `SILVANO` | Overgrow; Unburden |
| Sceptile | Overgrow; `SILVANO` | Overgrow; Unburden |
| Sceptile (mega) | `SILVANO`; none | Lightning Rod; none |
| Combusken | Blaze, `CAMORRISTA`; Speed Boost | Blaze; Speed Boost |
| Blaziken | Blaze, `CAMORRISTA`; Speed Boost | Blaze; Speed Boost |
| Poochyena | Run Away, `BRUTALIDAD`; Rattled | Run Away, Quick Feet; Rattled |
| Mightyena | Intimidate, `BRUTALIDAD`; Moxie | Intimidate, Quick Feet; Moxie |
| Zigzagoon | Pickpocket, Guts; Quick Feet | Pickup, Gluttony; Quick Feet |
| Linoone | Pickpocket, Guts; Quick Feet | Pickup, Gluttony; Quick Feet |
| Dustox | Shield Dust, Poison Puppeteer; Compound Eyes | Shield Dust; Compound Eyes |
| Seedot | `SILVANO`, Wind Rider; Pickpocket | Chlorophyll, Early Bird; Pickpocket |
| Nuzleaf | `SILVANO`, Wind Rider; Pickpocket | Chlorophyll, Early Bird; Pickpocket |
| Shiftry | `SILVANO`, Wind Rider; Sharpness | Chlorophyll, Early Bird; Pickpocket |
| Wingull | Keen Eye; Rain Dish | Keen Eye, Hydration; Rain Dish |
| Breloom | Effect Spore, Technician; Poison Heal | Effect Spore, Poison Heal; Technician |
| Vigoroth | `BRUTALIDAD`; none | Vital Spirit; none |
| Slaking | Truant; Slow Start | Truant; none |
| Whismur | Soundproof, Punk Rock; Rattled | Soundproof; Rattled |
| Loudred | Soundproof, Punk Rock; Scrappy | Soundproof; Scrappy |
| Exploud | Soundproof, Punk Rock; Scrappy | Soundproof; Scrappy |
| Skitty | Pixilate; Wonder Skin | Cute Charm, Normalize; Wonder Skin |
| Delcatty | Pixilate, Normalize; Wonder Skin | Cute Charm, Normalize; Wonder Skin |
| Manectric | Static, Lightning Rod; Competitive | Static, Lightning Rod; Minus |
| Illumise | Illuminate, Tinted Lens; Prankster | Oblivious, Tinted Lens; Prankster |
| Gulpin | Corrosion, Gooey; Poison Puppeteer | Liquid Ooze, Sticky Hold; Gluttony |
| Swalot | Corrosion, Gooey; Poison Puppeteer | Liquid Ooze, Sticky Hold; Gluttony |
| Carvanha | Rough Skin, `ACOMETIDA`; Speed Boost | Rough Skin; Speed Boost |
| Sharpedo | Rough Skin, `ACOMETIDA`; Speed Boost | Rough Skin; Speed Boost |
| Wailmer | Unburden, Aerilate; Flare Boost | Water Veil, Oblivious; Pressure |
| Wailord | Unburden, Aerilate; Flare Boost | Water Veil, Oblivious; Pressure |
| Numel | Oblivious, Simple; Steam Engine | Oblivious, Simple; Own Tempo |
| Camerupt | Sheer Force, Solid Rock; Steam Engine | Magma Armor, Solid Rock; Anger Point |
| Torkoal | White Smoke, Drought; Steam Engine | White Smoke, Drought; Shell Armor |
| Spoink | Thick Fat, `OLORPORCINO`; Gluttony | Thick Fat, Own Tempo; Gluttony |
| Grumpig | Thick Fat, `OLORPORCINO`; Gluttony | Thick Fat, Own Tempo; Gluttony |
| Spinda | Own Tempo, Normalize; Contrary | Own Tempo, Tangled Feet; Contrary |
| Flygon | `COLEOPTERO`; none | Levitate; none |
| Cacturne | Water Absorb; Water Absorb | Sand Veil; Water Absorb |
| Altaria | Pixilate, Levitate; Cloud Nine | Natural Cure; Cloud Nine |
| Zangoose | Immunity, `BRUTALIDAD`; Toxic Boost | Immunity; Toxic Boost |
| Seviper | Merciless; Shed Skin | Shed Skin; Infiltrator |
| Whiscash | Oblivious, Anticipation; Adaptability | Oblivious, Anticipation; Hydration |
| Corphish | Hyper Cutter, Adaptability; Adaptability | Hyper Cutter, Shell Armor; Adaptability |
| Crawdaunt | Hyper Cutter, Adaptability; Adaptability | Hyper Cutter, Shell Armor; Adaptability |
| Anorith | Battle Armor, `BRUTALIDAD`; Swift Swim | Battle Armor; Swift Swim |
| Armaldo | Battle Armor, `BRUTALIDAD`; Swift Swim | Battle Armor; Swift Swim |
| Feebas | Swift Swim; Adaptability | Swift Swim, Oblivious; Adaptability |
| Milotic | Marvel Scale, Competitive; Limber | Marvel Scale, Competitive; Cute Charm |
| Shuppet | Run Away, Frisk; Cursed Body | Insomnia, Frisk; Cursed Body |
| Banette | Cursed Body, Frisk; Cursed Body | Insomnia, Frisk; Cursed Body |
| Duskull | Levitate; none | Levitate; Frisk |
| Dusclops | Pressure; none | Pressure; Frisk |
| Tropius | Chlorophyll, Aerilate; Drought | Chlorophyll, Solar Power; Harvest |
| Chimecho | `TINTINEO`; Levitate | Levitate; none |
| Glalie | Ice Body, `PODERGELIDO`; Moody | Inner Focus, Ice Body; Moody |
| Huntail | Swift Swim, Strong Jaw; Water Veil | Swift Swim; Water Veil |
| Metagross | Clear Body; Iron Fist | Clear Body; Light Metal |
| Kyogre (primal) | Drizzle; none | Primordial Sea; none |
| Groudon (primal) | Drought; none | Desolate Land; none |
| Rayquaza (mega) | Cloud Nine; none | Delta Stream; none |
| Piplup | Torrent; Competitive | Torrent; Defiant |
| Prinplup | Torrent; Competitive | Torrent; Defiant |
| Empoleon | Torrent; Competitive | Torrent; Defiant |
| Bidoof | Simple, Unaware; Thick Fat | Simple, Unaware; Moody |
| Bibarel | Simple, Thick Fat; Fluffy | Simple, Unaware; Moody |
| Kricketune | `CONTRAGUARDIA`; Sharpness | Swarm; Technician |
| Luxray | Strong Jaw, Intimidate; Guts | Rivalry, Intimidate; Guts |
| Cranidos | Mold Breaker, Sheer Force; `ACOMETIDA` | Mold Breaker; Sheer Force |
| Rampardos | Mold Breaker, Sheer Force; `ACOMETIDA` | Mold Breaker; Sheer Force |
| Wormadam (plant) | `CANASTO`; Overcoat | Anticipation; Overcoat |
| Wormadam (sandy) | `CANASTO`; Overcoat | Anticipation; Overcoat |
| Wormadam (trash) | `CANASTO`; Overcoat | Anticipation; Overcoat |
| Vespiquen | Pressure, Intimidate; Unnerve | Pressure; Unnerve |
| Pachirisu | Fur Coat, Pickup; Volt Absorb | Run Away, Pickup; Volt Absorb |
| Cherrim (overcast) | Chlorophyll; none | Flower Gift; none |
| Shellos (west) | Gooey, Storm Drain; Sand Force | Sticky Hold, Storm Drain; Sand Force |
| Gastrodon (west) | Gooey, Storm Drain; Sand Force | Sticky Hold, Storm Drain; Sand Force |
| Drifloon | Run Away, Unburden; Flare Boost | Aftermath, Unburden; Flare Boost |
| Drifblim | Run Away, Unburden; Flare Boost | Aftermath, Unburden; Flare Boost |
| Lopunny | Klutz, `CAMORRISTA`; Scrappy | Cute Charm, Klutz; Limber |
| Lopunny (mega) | Klutz, `CAMORRISTA`; Scrappy | Scrappy; none |
| Honchkrow | Run Away, Super Luck; Moxie | Insomnia, Super Luck; Moxie |
| Chingling | `TINTINEO`; Levitate | Levitate; none |
| Stunky | Stench, Neutralizing Gas; Keen Eye | Stench, Aftermath; Keen Eye |
| Skuntank | Stench, Neutralizing Gas; Aftermath | Stench, Aftermath; Keen Eye |
| Chatot | Keen Eye, Tangled Feet; Punk Rock | Keen Eye, Tangled Feet; Big Pecks |
| Spiritomb | `ESPANTO`; Infiltrator | Pressure; Infiltrator |
| Skorupi | Battle Armor, Sniper; `BRUTALIDAD` | Battle Armor, Sniper; Keen Eye |
| Drapion | Battle Armor, Sniper; `BRUTALIDAD` | Battle Armor, Sniper; Keen Eye |
| Croagunk | Poison Touch, Dry Skin; Adaptability | Anticipation, Dry Skin; Poison Touch |
| Toxicroak | Poison Touch, Dry Skin; Adaptability | Anticipation, Dry Skin; Poison Touch |
| Carnivine | Levitate; Strong Jaw | Levitate; none |
| Snover | Snow Warning, Ice Scales; Soundproof | Snow Warning; Soundproof |
| Abomasnow | Snow Warning, Ice Scales; Soundproof | Snow Warning; Soundproof |
| Abomasnow (mega) | Snow Warning, Ice Scales; Soundproof | Snow Warning; none |
| Weavile | Inner Focus; Pickpocket | Pressure; Pickpocket |
| Lickilicky | Gooey, Oblivious; Cloud Nine | Own Tempo, Oblivious; Cloud Nine |
| Tangrowth | Regenerator; Grassy Surge | Chlorophyll, Leaf Guard; Regenerator |
| Electivire | Motor Drive; Iron Fist | Motor Drive; Vital Spirit |
| Magmortar | Flame Body; Mega Launcher | Flame Body; Vital Spirit |
| Togekiss | Serene Grace; Super Luck | Hustle, Serene Grace; Super Luck |
| Glaceon | Snow Cloak, `PODERGELIDO`; Ice Body | Snow Cloak; Ice Body |
| Gallade | Steadfast, Sharpness; Justified | Steadfast; Justified |
| Gallade (mega) | `ACOMETIDA`; none | Inner Focus; none |
| Probopass | Sturdy, Magnet Pull; Levitate | Sturdy, Magnet Pull; Sand Force |
| Dusknoir | Pressure, Iron Fist; Frisk | Pressure; Frisk |
| Froslass | Snow Cloak, `PODERGELIDO`; Cursed Body | Snow Cloak; Cursed Body |
| Rotom (fan) | Motor Drive; Motor Drive | Levitate; none |
| Giratina (origin) | Levitate; Telepathy | Levitate; none |
| Shaymin (land) | Serene Grace; none | Natural Cure; none |
| Tepig | Blaze; Sheer Force | Blaze; Thick Fat |
| Pignite | Blaze; Sheer Force | Blaze; Thick Fat |
| Emboar | Blaze; Sheer Force | Blaze; Reckless |
| Dewott | Torrent; Sharpness | Torrent; Shell Armor |
| Samurott | Torrent; Sharpness | Torrent; Shell Armor |
| Lillipup | Run Away, Pickup; Run Away | Vital Spirit, Pickup; Run Away |
| Simisage | Gluttony; `PODERSABIO` | Gluttony; Overgrow |
| Simisear | Gluttony; `PODERSABIO` | Gluttony; Blaze |
| Simipour | Gluttony; `PODERSABIO` | Gluttony; Torrent |
| Munna | Forewarn, Synchronize; Misty Surge | Forewarn, Synchronize; Telepathy |
| Musharna | Bad Dreams, Synchronize; Misty Surge | Forewarn, Synchronize; Telepathy |
| Pidove | Super Luck; Rivalry | Big Pecks, Super Luck; Rivalry |
| Tranquill | Super Luck; Rivalry | Big Pecks, Super Luck; Rivalry |
| Unfezant | Super Luck; Rivalry | Big Pecks, Super Luck; Rivalry |
| Blitzle | Motor Drive; Sap Sipper | Lightning Rod, Motor Drive; Sap Sipper |
| Zebstrika | Reckless; Sap Sipper | Lightning Rod, Motor Drive; Sap Sipper |
| Roggenrola | Sturdy; Sand Force | Sturdy, Weak Armor; Sand Force |
| Boldore | Sturdy; Sand Force | Sturdy, Weak Armor; Sand Force |
| Audino | Triage, Regenerator; Normalize | Healer, Regenerator; Klutz |
| Leavanny | Sharpness, `SILVANO`; Overcoat | Swarm, Chlorophyll; Overcoat |
| Venipede | Poison Point, `BRUTALIDAD`; Quick Feet | Poison Point, Swarm; Speed Boost |
| Whirlipede | Poison Point, `BRUTALIDAD`; Quick Feet | Poison Point, Swarm; Speed Boost |
| Scolipede | Poison Point, `BRUTALIDAD`; Speed Boost | Poison Point, Swarm; Speed Boost |
| Lilligant | `DESPIERTALLAMA`; Flame Body | Chlorophyll, Own Tempo; Leaf Guard |
| Darumaka | Sheer Force; Inner Focus | Hustle; Inner Focus |
| Darmanitan (standard) | Sheer Force; Sheer Force | Sheer Force; Zen Mode |
| Sigilyph | Magic Guard; Tinted Lens | Wonder Skin, Magic Guard; Tinted Lens |
| Cofagrigus | Iron Barbs; none | Mummy; none |
| Trubbish | Stench, Sticky Hold; Corrosion | Stench, Sticky Hold; Aftermath |
| Garbodor | Stench, Weak Armor; Corrosion | Stench, Weak Armor; Aftermath |
| Minccino | Technician; Skill Link | Cute Charm, Technician; Skill Link |
| Cinccino | Technician; Skill Link | Cute Charm, Technician; Skill Link |
| Gothita | Frisk; Shadow Tag | Frisk, Competitive; Shadow Tag |
| Gothorita | Frisk; Shadow Tag | Frisk, Competitive; Shadow Tag |
| Gothitelle | Flame Body; `ESPANTO` | Frisk, Competitive; Shadow Tag |
| Solosis | `ALQUIMIAVIL`, Corrosion; Regenerator | Overcoat, Magic Guard; Regenerator |
| Duosion | `ALQUIMIAVIL`, Corrosion; Regenerator | Overcoat, Magic Guard; Regenerator |
| Reuniclus | `ALQUIMIAVIL`, Corrosion; Regenerator | Overcoat, Magic Guard; Regenerator |
| Swanna | Liquid Voice; Hydration | Keen Eye, Big Pecks; Hydration |
| Vanillite | Ice Body, Snow Warning; Weak Armor | Ice Body, Snow Cloak; Weak Armor |
| Vanillish | Ice Body, Snow Warning; Weak Armor | Ice Body, Snow Cloak; Weak Armor |
| Sawsbuck (spring) | Adaptability; `SILVANO` | Chlorophyll, Sap Sipper; Serene Grace |
| Emolga | Static, Wind Power; Motor Drive | Static; Motor Drive |
| Escavalier | Swarm, Shell Armor; No Guard | Swarm, Shell Armor; Overcoat |
| Ferrothorn | Iron Barbs; none | Iron Barbs; Anticipation |
| Klinklang | Levitate; Clear Body | Plus, Minus; Clear Body |
| Tynamo | Levitate; Wind Power | Levitate; none |
| Eelektrik | Levitate; Wind Power | Levitate; none |
| Eelektross | Levitate; Wind Power | Levitate; none |
| Elgyem | Telepathy, Analytic; Analytic | Telepathy, Synchronize; Analytic |
| Beheeyem | Telepathy, Analytic; Analytic | Telepathy, Synchronize; Analytic |
| Axew | Rivalry, Mold Breaker; `BRUTALIDAD` | Rivalry, Mold Breaker; Unnerve |
| Fraxure | Rivalry, Mold Breaker; `BRUTALIDAD` | Rivalry, Mold Breaker; Unnerve |
| Haxorus | Rivalry, Mold Breaker; `BRUTALIDAD` | Rivalry, Mold Breaker; Unnerve |
| Cubchoo | Sheer Force, `BRUTALIDAD`; Rattled | Snow Cloak, Slush Rush; Rattled |
| Beartic | Sheer Force, `BRUTALIDAD`; Slush Rush | Snow Cloak, Slush Rush; Swift Swim |
| Cryogonal | Levitate; `PODERGELIDO` | Levitate; none |
| Accelgor | Hydration, Dry Skin; Unburden | Hydration, Sticky Hold; Unburden |
| Stunfisk | Static, Storm Drain; Sand Veil | Static, Limber; Sand Veil |
| Mienfoo | Reckless, Regenerator; Reckless | Inner Focus, Regenerator; Reckless |
| Mienshao | Reckless, Regenerator; Reckless | Inner Focus, Regenerator; Reckless |
| Druddigon | Rough Skin, Sheer Force; Dragon’s Maw | Rough Skin, Sheer Force; Mold Breaker |
| Golurk | Iron Fist; No Guard | Iron Fist, Klutz; No Guard |
| Bouffalant | Reckless, Sap Sipper; `ACOMETIDA` | Reckless, Sap Sipper; Soundproof |
| Rufflet | Keen Eye, `BRUTALIDAD`; Hustle | Keen Eye, Sheer Force; Hustle |
| Braviary | Keen Eye, `BRUTALIDAD`; Defiant | Keen Eye, Sheer Force; Defiant |
| Heatmor | Flash Fire, Earth Eater; White Smoke | Gluttony, Flash Fire; White Smoke |
| Deino | Intimidate; none | Hustle; none |
| Zweilous | Intimidate; none | Hustle; none |
| Cobalion | Sharpness; none | Justified; none |
| Terrakion | Sharpness; none | Justified; none |
| Virizion | Sharpness; none | Justified; none |
| Tornadus (therian) | Regenerator; Defiant | Regenerator; none |
| Thundurus (incarnate) | Volt Absorb; Defiant | Prankster; Defiant |
| Thundurus (therian) | Volt Absorb; Defiant | Volt Absorb; none |
| Landorus (incarnate) | Intimidate; Sheer Force | Sand Force; Sheer Force |
| Landorus (therian) | Intimidate; Sheer Force | Intimidate; none |
| Keldeo (ordinary) | Sharpness; none | Justified; none |
| Chespin | Overgrow; Super Luck | Overgrow; Bulletproof |
| Quilladin | Overgrow; Super Luck | Overgrow; Bulletproof |
| Chesnaught | Overgrow; Super Luck | Overgrow; Bulletproof |
| Fennekin | Blaze; Static | Blaze; Magician |
| Braixen | Blaze; Static | Blaze; Magician |
| Delphox | Blaze; `RELAMPAGUEO` | Blaze; Magician |
| Froakie | Torrent; Technician | Torrent; Protean |
| Frogadier | Torrent; Technician | Torrent; Protean |
| Greninja | Torrent; `FORMAILUSORIA` | Torrent; Protean (sources disagree) |
| Greninja (ash) | Protean; none | Battle Bond; none |
| Bunnelby | Cheek Pouch; Huge Power | Pickup, Cheek Pouch; Huge Power |
| Diggersby | Cheek Pouch; Huge Power | Pickup, Cheek Pouch; Huge Power |
| Scatterbug (icy-snow) | Shield Dust, Compound Eyes; Tinted Lens | Shield Dust, Compound Eyes; Friend Guard |
| Spewpa (icy-snow) | Shed Skin, Tinted Lens; none | Shed Skin; Friend Guard |
| Vivillon (meadow) | Shield Dust, Compound Eyes; Tinted Lens | Shield Dust, Compound Eyes; Friend Guard |
| Litleo | Rivalry, Unnerve; Intimidate | Rivalry, Unnerve; Moxie |
| Pyroar (male) | Rivalry, Unnerve; Intimidate | Rivalry, Unnerve; Moxie |
| Flabébé (red) | `FLORACION`; Grassy Surge | Flower Veil; Symbiosis |
| Floette (red) | `FLORACION`; Grassy Surge | Flower Veil; Symbiosis |
| Florges (red) | `FLORACION`; Grassy Surge | Flower Veil; Symbiosis |
| Skiddo | Sap Sipper, `ACOMETIDA`; `PIELHERBACEA` | Sap Sipper; Grass Pelt |
| Gogoat | Sap Sipper, `ACOMETIDA`; `PIELHERBACEA` | Sap Sipper; Grass Pelt |
| Espurr | Sheer Force, Neuroforce; Prankster | Keen Eye, Infiltrator; Own Tempo |
| Meowstic (male) | Sheer Force, Neuroforce; Prankster | Keen Eye, Infiltrator; Prankster |
| Spritzee | Big Pecks, Natural Cure; Regenerator | Healer; Aroma Veil |
| Aromatisse | Big Pecks, Natural Cure; Regenerator | Healer; Aroma Veil |
| Swirlix | Gluttony; Unburden | Sweet Veil; Unburden |
| Slurpuff | Gluttony; Unburden | Sweet Veil; Unburden |
| Inkay | Contrary; Infiltrator | Contrary, Suction Cups; Infiltrator |
| Malamar | Contrary; `ESPANTO` | Contrary, Suction Cups; Infiltrator |
| Binacle | Tough Claws, Sniper; Anger Shell | Tough Claws, Sniper; Pickpocket |
| Barbaracle | Tough Claws, Sniper; Anger Shell | Tough Claws, Sniper; Pickpocket |
| Tyrunt | Sheer Force, Sturdy; none | Strong Jaw; Sturdy |
| Tyrantrum | Strong Jaw, Rock Head; none | Strong Jaw; Rock Head |
| Amaura | Refrigerate; Ice Scales | Refrigerate; Snow Warning |
| Aurorus | Refrigerate, Snow Warning; Ice Scales | Refrigerate; Snow Warning |
| Sylveon | Pixilate; Natural Cure | Cute Charm; Pixilate |
| Dedenne | Electric Surge, Cheek Pouch; Pixilate | Cheek Pouch, Pickup; Plus |
| Carbink | Clear Body, Sturdy; none | Clear Body; Sturdy |
| Sliggoo | Sap Sipper; Gooey | Sap Sipper, Hydration; Gooey |
| Goodra | Sap Sipper; Gooey | Sap Sipper, Hydration; Gooey |
| Klefki | Prankster; none | Prankster; Magician |
| Phantump | Natural Cure, Frisk; Cursed Body | Natural Cure, Frisk; Harvest |
| Trevenant | Natural Cure, Frisk; Cursed Body | Natural Cure, Frisk; Harvest |
| Pumpkaboo (average) | Pickup, Frisk; Flame Body | Pickup, Frisk; Insomnia |
| Pumpkaboo (small) | Pickup, Frisk; Flame Body | Pickup, Frisk; Insomnia (sources disagree) |
| Pumpkaboo (large) | Pickup, Frisk; Flame Body | Pickup, Frisk; Insomnia (sources disagree) |
| Pumpkaboo (super) | Pickup, Frisk; Flame Body | Pickup, Frisk; Insomnia |
| Gourgeist (average) | Flash Fire; Flame Body | Pickup, Frisk; Insomnia |
| Gourgeist (small) | Flash Fire; Flame Body | Pickup, Frisk; Insomnia (sources disagree) |
| Gourgeist (large) | Flash Fire; Flame Body | Pickup, Frisk; Insomnia (sources disagree) |
| Gourgeist (super) | Flash Fire; Flame Body | Pickup, Frisk; Insomnia |
| Avalugg | `PODERGELIDO`, Ice Body; Sturdy | Own Tempo, Ice Body; Sturdy |
| Noibat | Wind Rider, Infiltrator; Telepathy | Frisk, Infiltrator; Telepathy |
| Noivern | Wind Rider, Infiltrator; Telepathy | Frisk, Infiltrator; Telepathy |
| Diancie | Magic Bounce; none | Clear Body; none |
| Hoopa (confined) | Magic Bounce; none | Magician; none |
| Hoopa (unbound) | Magic Bounce; none | Magician; none |
| Volcanion | Water Absorb, Flash Fire; none | Water Absorb; none |
| Rowlet | Overgrow; Sniper | Overgrow; Long Reach |
| Dartrix | Overgrow; Sniper | Overgrow; Long Reach |
| Decidueye | Overgrow; `PENETRANTE` | Overgrow; Long Reach |
| Toucannon | Keen Eye, Skill Link; Pickup | Keen Eye, Skill Link; Sheer Force |
| Yungoos | Intimidate; Unaware | Stakeout, Strong Jaw; Adaptability |
| Gumshoos | Strong Jaw; Adaptability | Stakeout, Strong Jaw; Adaptability |
| Charjabug | Static; none | Battery; none |
| Oricorio (baile) | Own Tempo; none | Dancer; none |
| Cutiefly | Tinted Lens; Shield Dust | Honey Gather, Shield Dust; Sweet Veil |
| Ribombee | Tinted Lens; Shield Dust | Honey Gather, Shield Dust; Sweet Veil |
| Lycanroc (midday) | Tough Claws; No Guard | Keen Eye, Sand Rush; Steadfast |
| Lycanroc (midnight) | Intimidate; none | Keen Eye, Vital Spirit; No Guard |
| Lycanroc (dusk) | Berserk; none | Tough Claws; none |
| Wishiwashi (solo) | Drizzle; none | Schooling; none |
| Mudsdale | Stamina; Inner Focus | Own Tempo, Stamina; Inner Focus |
| Fomantis | Leaf Guard; Chlorophyll | Leaf Guard; Contrary |
| Lurantis | Adaptability; Chlorophyll | Leaf Guard; Contrary |
| Stufful | Fluffy, Klutz; Unnerve | Fluffy, Klutz; Cute Charm |
| Bounsweet | Leaf Guard, Oblivious; Queenly Majesty | Leaf Guard, Oblivious; Sweet Veil |
| Steenee | Leaf Guard, Oblivious; Queenly Majesty | Leaf Guard, Oblivious; Sweet Veil |
| Tsareena | `CAMORRISTA`; Queenly Majesty | Leaf Guard, Queenly Majesty; Sweet Veil |
| Comfey | Triage; Natural Cure | Flower Veil, Triage; Natural Cure |
| Oranguru | Inner Focus, Telepathy; Anticipation | Inner Focus, Telepathy; Symbiosis |
| Passimian | Forewarn; Defiant | Receiver; Defiant |
| Wimpod | Unnerve; none | Wimp Out; none |
| Silvally (normal) | Adaptability; none | RKS System; none |
| Minior (red-meteor) | Weak Armor; none | Shields Down; none |
| Komala | Sap Sipper; none | Comatose; none |
| Bruxish | Strong Jaw; Queenly Majesty | Dazzling, Strong Jaw; Wonder Skin |
| Drampa | Berserk; Cloud Nine | Berserk, Sap Sipper; Cloud Nine |
| Jangmo-o | Bulletproof, Skill Link; Overcoat | Bulletproof, Soundproof; Overcoat |
| Hakamo-o | Bulletproof, Skill Link; Overcoat | Bulletproof, Soundproof; Overcoat |
| Kommo-o | Bulletproof, Skill Link; Overcoat | Bulletproof, Soundproof; Overcoat |
| Solgaleo | Clear Body; none | Full Metal Body; none |
| Lunala | Multiscale; none | Shadow Shield; none |
| Nihilego | Levitate; none | Beast Boost; none |
| Buzzwole | Iron Fist; none | Beast Boost; none |
| Pheromosa | Reckless; none | Beast Boost; none |
| Xurkitree | Volt Absorb; none | Beast Boost; none |
| Celesteela | Heavy Metal; none | Beast Boost; none |
| Kartana | Weak Armor; none | Beast Boost; none |
| Guzzlord | Gluttony; none | Beast Boost; none |
| Necrozma | Filter; none | Prism Armor; none |
| Magearna | Pressure; none | Soul-Heart; none |
| Poipole | Infiltrator; none | Beast Boost; none |
| Naganadel | Infiltrator; none | Beast Boost; none |
| Stakataka | Sturdy; none | Beast Boost; none |
| Blacephalon | Prankster; none | Beast Boost; none |

### Ability Effects

What Z's battle code does for an official ability, against Showdown's Gen 7 rule: `@pkmn/dex`'s Gen 7 text, at the version the cross-check reads, and where the text leaves a value or condition out, the code of the Showdown server commit `pkmn/showdown/Dockerfile` pins (`51d66c4`), its Gen 7 and Gen 8 mods applied over the base data. Line numbers are in `game/extracted/es-v2.19/scripts/`; a bare `:n` is in `082_PokeBattle_Move.rb`, `080:n` in `080_PokeBattle_Battler.rb`, `081:n` in `081_PokeBattle_BattlerEffects.rb`, `083:n` in `083_PokeBattle_MoveEffects.rb` and `084:n` in `084_PokeBattle_Battle.rb`. The table is the game as shipped; the package plays Showdown's rule for the rows [Official Gen 7 Data → Z's Own Effects](../explanation/official-gen7-data.md#zs-own-effects) lists.

Compared on 2026-12-12: every ability test in `082_PokeBattle_Move.rb` (type changes, ability immunities, accuracy, critical hits and the damage formula), 103 calls of `hasWorkingAbility` and `pbCheckGlobalAbility` on 78 official Gen 1–7 abilities, matched by name as under [Sources](#sources) (Z's `PIELELECTRICA` is Galvanize and `PIELHELADA` Refrigerate). Its other 37 calls test Z's own abilities (24, on 21), abilities from after Gen 7 (9: Dragon's Maw, Earth Eater, Ice Scales, Punk Rock, Purifying Salt, and Sharpness, Well-Baked Body and Dragonize under Z's symbols `CORTANTE`, `CUERPOHORNEADO` and `PIELDRAGONTINA`) or symbols the game does not define, which never match (4: `REFRIGERATE`, `MAGNETISMO`). Each test was compared for its multiplier (as Z's 4096-based value against Showdown's), its condition, which Pokémon it reads and whether Mold Breaker ignores it (Showdown's `breakable` flag; in Gen 7 a Mold Breaker user's move ignores such abilities on every other Pokémon, not only its target). Not compared: the move flags the tests read (contact, punch, bite, pulse, sound, bullet), which are Z's data: contact is under [Not Checked](#not-checked), the others under [Flags, Targets and Critical-Hit Ratios](#flags-targets-and-critical-hit-ratios). The tests of the other 47 abilities match.

Compared on 2026-12-13, for the same tests in Z's damage formula: the step each multiplier applies at, against the Showdown event its handler runs on (`onBasePower` and the other `BasePower` handlers, `onModifyAtk` and the other stat handlers, `onModifyDamage` and `onSourceModifyDamage`, `onModifySTAB`), and the rounding that follows from it. Water Bubble, Steelworker, Thick Fat and Fur Coat apply at the base power, where Showdown's are stat modifiers; Parental Bond's second hit applies in the final multiplier, where Showdown's comes right after the base damage; and Hustle's ×1.5 is rounded half up (rows below). Every other multiplier sits at Showdown's step: Technician, Iron Fist, Strong Jaw, Mega Launcher, Reckless, Flare Boost, Toxic Boost, Analytic, Rivalry, Sand Force, Sheer Force, Tough Claws, Aerilate, Pixilate, Galvanize, Refrigerate, Normalize, the auras, Heatproof (in Gen 7 a `BasePower` handler, the Gen 8 mod's `onSourceBasePower`, where the base data's is a stat modifier) and Dry Skin at the base power ([The Base Power Multiplier](#the-base-power-multiplier)); Overgrow, Blaze, Torrent, Swarm, Guts, Plus, Minus, Defeatist, Huge Power, Pure Power, Solar Power, Flash Fire, Slow Start, Flower Gift and Marvel Scale on the Attack, Special Attack, Defense or Special Defense ([The Attack and Defense Multipliers](#the-attack-and-defense-multipliers)); Tinted Lens, Sniper, Neuroforce, Multiscale, Fluffy, Solid Rock, Filter and Friend Guard in the final multiplier ([The Final Damage Multiplier](#the-final-damage-multiplier)); and Adaptability's ×2 at STAB. Liquid Voice's ×1.2, which Showdown's does not have, is in its row. Each chain's rounding is in its own section; the order the multipliers are chained in within one step is under [Not Checked](#not-checked).

Compared on 2026-12-12 too: every ability test in `080_PokeBattle_Battler.rb` (Speed, weight, switching in, form changes, contact and being hit, after the hit, berries and items, targets, priority and the success check, flinching and added effects, and using a move), 131 calls of `hasWorkingAbility` and `pbCheckGlobalAbility` on 104 official Gen 1–7 abilities, matched by name as under [Sources](#sources), five of them abilities Z's `PBS/abilities.txt` does not define, whose tests sleep until the package adds them ([Official Gen 7 Data → Added Abilities](../explanation/official-gen7-data.md#added-abilities)) and were compared as the package plays them: Magician, Symbiosis, Primordial Sea, Desolate Land and Delta Stream; with the tests written as `isConst?` or `==` on the ability (Innards Out, Multitype, Illusion's party, Mummy's and Trace's lists). Its other 40 calls test Z's own abilities (19, on 17), abilities from after Gen 7 (20, on 10: Good as Gold, Grim Neigh, Purifying Salt, Steam Engine, Wind Power, Wind Rider, and Thermal Exchange, Electromorphosis, Toxic Debris and Anger Shell under Z's symbols `TERMOCONVERSION`, `DINAMO`, `CAPATOXICA` and `CORAZAIRA`) or a symbol the game does not define, which never matches (1: `TOQUEMAGICO`). Each test was compared for its fraction, chance, stage and condition, which Pokémon it reads, and whether Mold Breaker ignores it, as above. Frisk, Anticipation and Forewarn only show a message there, so their messages were not compared; Trace's and Mummy's tests are replaced by the package's ([Official Gen 7 Data → Added Abilities](../explanation/official-gen7-data.md#added-abilities), step 8). The tests of the other abilities match. The tests of `081_PokeBattle_BattlerEffects.rb` that these call (`pbReduceAttackStatIntimidate` and the status and stat checks) are compared below.

Compared on 2026-12-12 as well: every ability test in `081_PokeBattle_BattlerEffects.rb` (sleep, poison, burn, paralysis, freeze, confusion, attraction, flinching, Synchronize, Intimidate and raising and lowering stat stages), 114 calls of `hasWorkingAbility` on 26 official Gen 1–7 abilities, two of them, Flower Veil and Sweet Veil, abilities Z's `PBS/abilities.txt` does not define, compared as the package plays them ([Official Gen 7 Data → Added Abilities](../explanation/official-gen7-data.md#added-abilities)); its other 5 calls test abilities from after Gen 7 (Mirror Armor and Poison Puppeteer). And every ability test in `084_PokeBattle_Battle.rb` (weather and its damage, the order of moves, switching and trapping, escape, entry hazards and the end of the round), 61 calls of `hasWorkingAbility` on 36 official Gen 1–7 abilities, with the tests written as `isConst?` on the ability (Multitype, Illusion's name on a switch-in, and Primordial Sea's, Desolate Land's and Delta Stream's weather, which ends at the end of a round when no Pokémon on the field that has not fainted holds the ability, as in Gen 7; Z's `pbPrimordialWeather` is replaced by the package's, [Official Gen 7 Data → Added Abilities](../explanation/official-gen7-data.md#added-abilities), step 3); its other 8 calls test Z's own abilities (on 4: `ALQUIMIAVIL`, `GRANPESADILLA`, `PODERGELIDO`, `PODERSABIO`). Each test was compared for its fraction, chance, stage and condition, which Pokémon it reads, and whether Mold Breaker ignores it, as above; Triage's healing moves (the function codes whose class answers `isHealingMove?`, less Z's six named exceptions) were compared with `@pkmn/dex`'s Gen 7 `heal` flag and match for every move the package plays. Run Away's escape and Natural Cure's cure at the end of a battle are wild-battle and out-of-battle rules Showdown does not play, so they were not compared. Z's hail deals no damage (`084:3424`, `if false`), so the hail immunities tested there (Ice Body, Snow Cloak, Overcoat, Magic Guard) never act in Z as shipped; the package deals hail's loss and spares them itself (below, and [Official Gen 7 Data → Z's Own Effects](../explanation/official-gen7-data.md#zs-own-effects)). The tests of the other abilities match.

Compared on 2026-12-14, for the abilities Z's random blacklist kept out of its draw (`247_RandomMain.rb:22`): Contrary's tests in `081_PokeBattle_BattlerEffects.rb` and `083_PokeBattle_MoveEffects.rb`, Harvest's and Honey Gather's in `084_PokeBattle_Battle.rb` and `098_PField_Field.rb`, and Plus's and Minus's, read in the code. Contrary and Harvest differ, below, each confirmed in game; Plus, Minus and Honey Gather match.

| Ability | Z | Showdown's Gen 7 |
|---------|---|------------------|
| Aftermath | Not when the user has Mold Breaker, Teravolt or Turboblaze (`080:1550`, `!user.hasMoldBreaker`) | Not `breakable`: a Mold Breaker user loses a quarter of its maximum HP; its move ignores a Damp on the field instead (Damp is `breakable`) |
| Analytic | ×1.3 when the move's target has moved this round or chose no move (`:863`) | "multiplied by 1.3 if it is the last to move in a turn": no other active Pokémon, ally or foe, still to move |
| Bad Dreams | A sleeping foe loses a sixth of its maximum HP at the end of each round (`084_PokeBattle_Battle.rb:4240`, `(i.totalhp/6).floor`) | "lose 1/8 of their maximum HP, rounded down, at the end of each turn if they are asleep" |
| Berserk | Special Attack +1 when a hit not on a substitute takes the holder from above half its maximum HP to below it (`080:1749`, `target.hp<target.totalhp/2`, the half rounded down), checked after each hit with that hit's damage, also from a move Sheer Force boosts | "at 1/2 or less" (`target.hp <= target.maxhp / 2`), so also at exactly half; checked once after the move, all hits counted (`AfterMoveSecondary`), which a move Sheer Force boosts skips |
| Contrary | A raise turned into a drop through `pbIncreaseStatWithCause` raises `NameError`, as `pbReduceStatWithCause` tests `downanim`, neither a parameter nor a method (`081:935`); each inverted change shows "¡Respondón de … activado!" (`081:724`, `:753`, `:895`, `:935`); whether a raise can be made passes its arguments shifted, `moldbreaker` into `move` (`081:680`) | Inverts every boost but Z-Power's (`onChangeBoost`), with no message of its own |
| Cursed Body | Disables the move for 3 rounds counting the current one (`080:1721`, `Disable=3`, lowered at the end of each round) | Disable's `duration: 5`, one less when it starts during the disabled Pokémon's own move, so 4 turns counting the current one |
| Dark Aura, Fairy Aura, Aura Break | ×4/3 (5461/4096), ×2/3 (2730/4096) with Aura Break, whoever attacks (`:910`, `:913`) | "multiplied by 1.33" (5448/4096); with Aura Break "by 3/4" (3072/4096); all three are `breakable` in Gen 7, so a Mold Breaker user's move gets neither |
| Disguise | After the disguise breaks, the holder loses 1/8 of its maximum HP (`080:3234`) | The Gen 7 mod's `onDamage` returns 0 and takes nothing; the 1/8 is Gen 8's |
| Download | Compares the foes' Defense and Special Defense without their stat stages, and with two foes adds the first one's Special Defense twice (`080:1272`, `ospdef+=pbOpposing1.spdef`) | Each foe's own Defense and Special Defense with their stages (`getStat('def', false, true)`) |
| Drizzle, Drought, Sand Stream, Snow Warning | In its own weather, sets it again to 5 rounds, or 8 with its rock (`080:1124`, `:1137`, `:1150`, `:1163`, `weatherduration!=-1`) | Fails in its own weather from Gen 6 (`setWeather`), which keeps its rounds |
| Dry Skin, Flash Fire, Lightning Rod, Motor Drive, Sap Sipper, Storm Drain, Volt Absorb, Water Absorb | The move is stopped in the damage calculation (`:372`, from `:1405`), after the type test (`080_PokeBattle_Battler.rb:2904`) and the accuracy roll (`080_PokeBattle_Battler.rb:2959`): a holder the type already makes immune (a Ground-type Lightning Rod holder) gets no boost or healing, and the move can miss it; only Storm Drain and Lightning Rod skip the roll (`:609`, `:611`), also against a Mold Breaker user, whose move they do not stop | Gen 7 runs these abilities (`TryHit`) before the type test and the accuracy check, so the move never misses them and an immune holder still absorbs it; Mold Breaker ignores them, the accuracy check included |
| Dry Skin, Ice Body, Rain Dish | Heal in their weather at the end of the round also under Heal Block (`084:3573`, `084:3581`, `084:3596`, through `pbRecoverHP`, which does not test it), while Poison Heal's heal beside them tests it (`084:3758`) | They heal through `this.heal`, which Heal Block's `onTryHeal` stops |
| Dry Skin, Volt Absorb, Water Absorb | Under Heal Block the move is not stopped and hits (`:423`) | The move is stopped whether or not the holder heals ("is immune to …") |
| Early Bird | Halves the sleep counter once, rounded down, when the holder falls asleep (`081:89`, `081:107`): a draw of 2, 3 or 4 becomes 1, 1 or 2, and the counter goes down by one on each try to move, so the holder wakes on its first try two times in three and on its second otherwise; Rest's 3 (`083:6277`) becomes 1, so it wakes on its first try | The counter, 2 to 4, goes down by two on each try to move (`slp`'s `onBeforeMove`): the holder wakes on its first try one time in three (a draw of 2) and on its second otherwise; after Rest's 3, on its second try |
| Effect Spore | 30%, then poison, sleep or paralysis a third each: 10% each (`080:1566`) | "11% chance to sleep, 10% paralysis, 9% poison" (`r < 11`, `< 21`, `< 30`) |
| Emergency Exit | Switches the holder out, as U-turn, after its own Bug-type contact move hits (`080:1709`); nothing happens at half HP | Switches out when damage takes it from above half its maximum HP to half or below, as Wimp Out (`onEmergencyExit`, Wimp Out's code) |
| Flower Gift | ×1.5 Attack for the holder and its ally in sun, and ×1.5 to their defence against a special move, whatever the holder's species (`:1209`, `:1308`); the defence boost also against Psyshock, which reads Defense | Only when the holder is a Cherrim ("If this Pokemon is a Cherrim"); the Special Defense boost, so not against Psyshock, Psystrike and Secret Sword; `breakable`, so a Mold Breaker ally's own move loses the Attack boost |
| Flower Veil | Also stops a status the Pokémon gives itself: the Grass holder's or Grass ally's own Rest (`081:40`, `081:48`, from `083:6265`) and a Toxic Orb's or Flame Orb's (`081:138`, `081:144`, `081:263`, `081:269`, from `084:4330` and `084:4336`, with no attacker) | Only a status from another Pokémon (`onAllySetStatus`: `source && target !== source`) |
| Fluffy | ×2 for a Fire move, otherwise ×0.5 for a contact move (`:1473`, `elsif`), so a Fire contact move takes ×2 | "1/2 damage from contact moves, but double damage from Fire moves": both apply, ×1 for a Fire contact move |
| Forecast | Castform becomes Z's form 4, Rock-type, in a sandstorm (`080:995`) | Castform in a sandstorm: forms for sun, rain and hail only |
| Fur Coat | ×0.5 to the power of a physical move or of Psyshock, Psystrike and Secret Sword, in the base power multiplier (`:937`) | ×2 to the holder's Defense (`onModifyDef`, `chainModify(2)`), among the Defense modifiers. The two agree for an even power and can differ for an odd one: a power-45 physical move at level 50, Attack 190 against Defense 80, top roll, no other modifier, deals 26 in Z and 25 in Showdown's |
| Gale Wings | +1 priority to Flying-type moves at any HP (`080:2772`; `084_PokeBattle_Battle.rb:1208` orders the round with the same test) | Only at full HP (`pokemon.hp === pokemon.maxhp`) |
| Harvest | Sets the item kept after the battle to `item` (`084:4290`), a variable only the Pickup branch assigns, so it is `nil`, or the Pickup item, where it was nothing | Restores the berry (`setItem(pokemon.lastItem)`); the item a Pokémon keeps after a battle is no part of Showdown |
| Heatproof | A burn takes 1/16 of the holder's maximum HP each round, as without it (`084:3787`, both branches `totalhp/16`) | Halves the burn's damage (`onDamage`, `damage / 2`): 1/32 |
| Hustle | ×1.5 to the Attack after its stage, rounded half up, before the Attack multiplier (`:1141`, `(atk*1.5).round`) | Applied to the Attack straight away, not chained (`onModifyAtk`, `this.modify(atk, 1.5)`), rounded half down: an Attack of 81 is 122 in Z and 121 in Showdown's, so a power-50 move at level 50 against Defense 81, top roll, no other modifier, deals 35 in Z and 34 |
| Illuminate | Lowers each foe's accuracy by one stage on switching in (`080:1251`, `pbReduceAccuracyStatIntimidate`) | No battle effect (the Gen 8 mod clears it) |
| Imposter | Does not transform while the Pokémon opposite is in the air, underground, underwater or vanished, or in Sky Drop (`080:1456`), and transforms into a fainted or missing one; a transformation copies neither Focus Energy nor the added type, which it clears (`080:1479`) | `transformInto` fails on a fainted Pokémon, a substitute, Illusion or a Pokémon already transformed, not on a semi-invulnerable one; it copies Focus Energy and the added type, as Transform's does |
| Infiltrator | Passes Safeguard (`081:56`, `081:151`, `081:276`, `081:367`, `081:456`, `081:548`) and Mist (`081:811`) also with a move on its own ally | Only against a foe (`effect.infiltrates && !target.isAlly(source)`): its ally's side's Safeguard and Mist still stop it |
| Innards Out | The user loses the move's total damage also when it has Magic Guard (`080:3390`, `pbReduceHP`) | Damage from the ability, which Magic Guard prevents |
| Keen Eye | Ignores the target's evasion stage when it is above 0 (`:622`) | "ignores a target's evasiveness stat stage", lowered ones too (`ignoreEvasion`) |
| Klutz | Cancels Macho Brace's and the six Power items' Speed halving (`080:801`, `hasWorkingItem`), but not Iron Ball's (`080:822`, `isConst?(self.item…)`) | "Macho Brace, Power Anklet, Power Band, Power Belt, Power Bracer, Power Lens, and Power Weight still have their effects" (`ignoreKlutz`); Iron Ball has no `ignoreKlutz`, so Klutz cancels its Speed halving |
| Lightning Rod, Storm Drain | Draws a single-target Electric (Water) move also from a Mold Breaker user (`080:2503`, `080:2516`) | `breakable`, and the draw (`RedirectTarget`) comes after Mold Breaker's `ModifyMove`, so a Mold Breaker user's move is not drawn |
| Liquid Ooze | The Leech Seed user loses the HP drained, also when it has Magic Guard or is under Heal Block, and not raised by its Big Root (`084:3729`) | The loss is the ability's damage (`onSourceTryHeal`, `this.damage`), which Magic Guard prevents, of the amount drained: the healer's Big Root (`onTryHeal`, priority 1, 5324/4096) does not raise it, as its `chainModify` only sets the event's modifier, which `runEvent` applies once every `TryHeal` handler has run, and Liquid Ooze deals the amount it is handed. Heal Block on the Leech Seed user (`onTryHeal`) stops Liquid Ooze when that user is the faster, as both handlers have the default priority and the faster holder's runs first. On the pinned server a Tentacruel's Liquid Ooze costs a Clefable 45 HP with and without Big Root |
| Liquid Voice | A Normal-type move of any kind becomes Water-type, its power ×1.2 (`:111`, `:897`) | "sound-based moves become Water-type moves", of whatever type; no power change |
| Magic Bounce | Does not bounce Spikes, Toxic Spikes, Stealth Rock or Sticky Web: the bounce is tested in `pbChangeTarget` (`080:2598`), which a move with no target never reaches | Bounces them (`onAllyTryHitSide`, `reflectable`) |
| Magician | Takes the target's item whenever the user holds none after a damaging hit, so also after a Gem the move consumed (`080:1934`; the Gem at `:980`) | Not after a Gem boosted the move (`source.volatiles['gem']`) |
| Marvel Scale | ×1.5 against a physical move when the holder has a status (`:1299`) | ×1.5 Defense, so also against Psyshock, Psystrike and Secret Sword |
| Merciless | A critical hit against a poisoned target, before Lucky Chant is tested (`:699`, `:701`) | Critical ratio raised to always ("attacks are critical hits if the target is poisoned"); Lucky Chant still prevents the critical hit |
| Multitype | A plate cannot be taken from a Multitype holder of any species, while an Arceus without Multitype can lose one (`084:492`, `pbIsUnlosableItem`) | A plate cannot be taken from an Arceus, nor taken by one, whatever its ability (the plates' `onTakeItem`, `baseSpecies.num === 493`) |
| Normalize | Power ×1.5 (`:905`) | "power multiplied by 1.2" (4915/4096) |
| Parental Bond | The second hit deals ×0.5, in the final damage multiplier (`:1454`); not for Endeavor, Explosion and Self-Destruct, Final Gambit and Fling, multi-hit moves, moves with more than one target or a two-turn move on its charging turn (`:190`) | "The second hit has its damage quartered"; also not for "Doom Desire … Future Sight, Ice Ball, Rollout … any two-turn move", the turn that hits included (Solar Beam in sun, Power Herb); the ×0.25 is applied through `modify` right after the base damage's +2, before the weather, the critical hit, the random roll, STAB and the type (`modifyDamage`, `sim/battle-actions.ts:1796`) |
| Pickpocket | Takes the attacker's item after any damaging hit, contact or not, also from a move Sheer Force boosts (`080:1957`) | Only after a contact move (`move.flags['contact']`); checked in `AfterMoveSecondary`, which a move Sheer Force boosts skips |
| Pickup | Picks up the item another Pokémon on the field consumed last, in this round or any earlier one (`084:4258`, from the item and order `080:2040` keeps when an item is consumed) | Only an item an adjacent Pokémon used this turn (`usedItemThisTurn`), one at random among them |
| Poison Touch | Also poisons a Shield Dust holder (`080:1682`) | Not a Shield Dust holder ("Despite not being a secondary, Shield Dust / Covert Cloak block Poison Touch's effect") |
| Prankster | +1 priority to status moves; a Dark-type target is hit as any other (`080:2771`) | From Gen 7 a move Prankster raised fails against an opposing Dark-type target |
| Pressure | One more PP for each opposing target with Pressure (`080:2560`, in `pbChangeTarget`), so none for a move with no target: one on a side or the whole field (Haze, Perish Song, Rain Dance, Spikes, Stealth Rock, Toxic Spikes), Imprison and Snatch | One more per foe with Pressure also for moves on the whole field (target `all`) and for Imprison, Snatch, Spikes, Stealth Rock and Toxic Spikes (`mustpressure`) |
| Protean | Changes the holder's type only when it lacks the move's type (`080:3661`, `pbHasType?`), so a dual-typed holder using a move of one of its types keeps both | Changes it whenever its types are not the move's type alone (`getTypes().join() !== type`), so it becomes that single type |
| Queenly Majesty | Stops a priority move aimed at the holder, its ally's included, and not one aimed at its ally (`080:2792`) | Stops a foe's priority move aimed at the holder or its ally; its ally's own moves pass |
| Rivalry | ×1.25 against the same gender; no change against the other (`:868`) | ×1.25 against the same gender, "multiplied by 0.75 against targets of the opposite gender" |
| Serene Grace | Doubles the added effect's chance except Secret Power's (`080:3254`), and not King's Rock's or Razor Fang's flinch | Doubles every secondary's chance (`onModifyMovePriority` -2, after King's Rock's -1), Secret Power's and King's Rock's 10% flinch included |
| Shed Skin | Cures its status at the end of a round at 30% (`084:3642`, `pbRandom(10)<3`) | 33% (`randomChance(33, 100)`) |
| Sheer Force | ×1.3 for a move whose effect chance is above 0 (`:886`); the same test decides which moves skip Red Card, Eject Button, Shell Bell, Life Orb and Color Change (`080:1876`) | ×1.3 for "attacks with secondary effects" (`secondaries`), which leaves out an effect on the user's own stats (Overheat's) and one that is no secondary (Smack Down's); which moves differ follows from each move's effect chance in Z's data; the moves it boosts skip `AfterMoveSecondary` and `AfterMoveSecondarySelf`, so those items, Color Change, Pickpocket and Berserk |
| Shield Dust | Blocks added effects and flinching only when the holder also holds a Covert Cloak (`080:3252`, `080:3282`, `!…SHIELDDUST) \|\| !…COVERTCLOAK)`) | Blocks every secondary effect alone; `breakable` |
| Soundproof | A sleeping holder is not woken by an uproar (`080:3851`, `084:4211`), and the holder can fall asleep during one (`081:28`, `081:66`) | Uproar wakes every sleeping Pokémon on the field, Soundproof or not, and keeps any from falling asleep (`onAnySetStatus`) |
| Steelworker | ×1.5 to the power of a Steel move, in the base power multiplier (`:767`) | ×1.5 to the Attack or Special Attack (`onModifyAtk`, `onModifySpA`, `chainModify(1.5)`), among the stat modifiers: a power-50 Steel move at level 50, Attack 81 against Defense 81, top roll, no other modifier, deals 35 in Z and 34 in Showdown's |
| Stench | Flinches at 11 in 100 (`080:3314`, `pbRandom(100) <= chance*100`, as King's Rock and Razor Fang) | "10% chance" (`chance: 10`) |
| Synchronize | The status it passes back to the Pokémon that gave it is not stopped by Safeguard, nor a poison or burn by Misty Terrain, nor a burn by Water Bubble (`081:158`, `081:283`, `081:291`, `081:374`) | Passed through `trySetStatus` with the `synchronize` effect, so every `SetStatus` check runs: Safeguard (which names Synchronize), Misty Terrain and Water Bubble stop it |
| Tangled Feet | Evasion ×1.2 while confused (`:659`) | "evasiveness is doubled as long as it is confused" (accuracy ×0.5) |
| Technician | ×1.5 for a power of 60 or less, but never for Struggle (`:802`, `@id>0`); the power read before Dark Aura's and Fairy Aura's boost | "moves of 60 power or less … including Struggle"; in Gen 7 the power read after the auras' boost (base-power priority 19, the auras 20) |
| Thick Fat | ×0.5 to the power of a Fire or Ice move against the holder, in the base power multiplier (`:923`) | ×0.5 to the attacker's Attack or Special Attack (`onSourceModifyAtk`, `onSourceModifySpA`), among its stat modifiers: a power-50 Fire move at level 50, Special Attack 81 against Special Defense 81, top roll, no other modifier, deals 13 in Z and 12 in Showdown's |
| Tough Claws | ×4/3 (5461/4096) for a contact move (`:889`) | "power multiplied by 1.3" (5325/4096) |
| Truant | The round it loafs alternates with every round from its first (`084:4366`, `turncount>0`), whatever it did, and it loafs before sleep is tested (`080:3047`), so a sleeping holder's counter does not go down on a loafing round; waking clears the flag (`080:140`, `status=`), which changes nothing on a try to move, as the counter only runs out on a try that did not loaf, but a sleep cured elsewhere in the round (Shed Skin, Hydration, Wake-Up Slap) clears it before the end-of-round flip, so a holder past its first round loafs the next round whatever it did in this one | Alternates with each try to move that gets past sleep and freeze (`onBeforeMove`, priority 9, after the statuses' 10): a round asleep or frozen leaves it as it was, the `truant` volatile is kept through sleep, so waking does not reset it, and the sleep counter goes down on every try |
| Water Bubble | Halves the power of a Fire move against the holder, and doubles the power of the holder's Water move, in the base power multiplier (`:762`, `:764`); halves also when the user has Mold Breaker (`:762`); cures the holder's burn only after its own damaging move, and then shows a message behind `showMessages`, which `PokeBattle_Battler` does not define (`080:1871`) | Halves the attacker's Attack or Special Attack for a Fire move (`onSourceModifyAtk`, `onSourceModifySpA`) and doubles the holder's for a Water move (`onModifyAtk`, `onModifySpA`), among the stat modifiers: a power-50 Fire move at level 50, Special Attack 81 against Special Defense 81, top roll, no other modifier, deals 13 in Z and 12 in Showdown's; `breakable`: a Mold Breaker user's Fire move is not halved; a burn is cured at once, whenever the holder has one (`onUpdate`) |
| Weak Armor | Defense -1 and Speed +1 after a physical hit (`080:1786`) | Speed +2 from Gen 7 (`spe: 2`) |
| Wonder Guard | Not tested for a Future Sight or Doom Desire, at its use or when it lands: the success check skips the whole type block, Wonder Guard's test with it, for class 111 (`080:2870`–`2871`), and the delayed hit runs through `pbUseMoveSimple` with that class (`084:3556`), so a hit that is not super effective lands | The delayed hit runs `TryHit` (`futuremove`'s `onEnd`, `trySpreadMoveHit`), where Wonder Guard stops a move that is not super effective; the hit is built from the move's data with no `ignoreAbility`, so it stops one whose user has Mold Breaker too |
| Wonder Skin | A status move from a foe has its accuracy stage factor capped at 50%, after the other modifiers, so it hits at half its accuracy or less (Thunder Wave 45%) (`:655`) | "accuracy changed to 50%", before the other modifiers, for a status move from any Pokémon, ally included |
| Zen Mode | No effect: nothing in the battle code changes a form for it, and Z's Darmanitan has no Zen form (its form 1 is the Galarian one, [Species and Forms](species.md)) | Darmanitan becomes its Zen form at the end of a turn at half its HP or below, and back above half |

Not an ability, found in the same comparison: Z's critical-hit chances by stage are 1/16, 1/8, 1/2, 1 and 1 (`:704`, `[16,8,2,1,1]`), where Showdown's Gen 7 are 1/24, 1/8, 1/2 and 1 (`critMult`, `[0, 24, 8, 2, 1]`): a move with no raised ratio lands a critical hit 1 time in 24, not 16. The package plays Showdown's ([Official Gen 7 Data → Z's Own Effects](../explanation/official-gen7-data.md#zs-own-effects)).

Not abilities either, found in the comparison of `080_PokeBattle_Battler.rb`: Z quarters a paralysed Pokémon's Speed (`080:841`, `speedmult/4`), where Showdown's Gen 7 halves it, after every other Speed modifier and rounded down (`par`'s `onModifySpe`, `Math.floor(spe * 50 / 100)`), Quick Feet ignoring the drop in both; and a confused Pokémon hits itself half the time (`080:3078`, `pbRandom(2)==0`), where Showdown's Gen 7 does 33 times in 100 (`confusion`'s `randomChance(33, 100)`). And Z plays freeze as Legends: Arceus' frostbite: a frozen Pokémon moves as usual, its test deleted (`080:3068`), loses a sixteenth of its maximum HP at the end of each round (`084:3798`) and deals half damage with its special moves (`082:1424`), where Showdown's Gen 7 `frz` stops it from moving, thaws it one try in five (`randomChance(1, 5)`) or when it uses a `defrost` move (Burn Up only for a Fire-type user), and takes nothing and halves nothing. The package plays Showdown's for all three ([Official Gen 7 Data → Z's Own Effects](../explanation/official-gen7-data.md#zs-own-effects)).

Not abilities either, found in the comparison of `084_PokeBattle_Battle.rb`: Z plays hail as Gen 9's snow: its end-of-round loss is dead code (`084:3424`, `if false`), which would take nothing if it ran, and an Ice-type's Defense is raised ×1.5 against physical moves (`082:1281`), where Showdown's Gen 7 `hail` takes a sixteenth of each Pokémon's maximum HP at the end of each round (`onWeather`) but an Ice-type's or one with Ice Body, Snow Cloak, Overcoat, Magic Guard or Safety Goggles, or underground or underwater, and changes no stat. And a poisoned Pokémon loses a twelfth of its maximum HP (`084:3770`), where Showdown's Gen 7 `psn` takes an eighth (`baseMaxhp / 8`). And bad poison takes `(totalhp*n)/16` rounded down in its `n`th round (`084:3776`), where Showdown's `tox` takes a sixteenth rounded down and at least 1, times `n` (`this.clampIntRange(pokemon.baseMaxhp / 16, 1) * this.effectState.stage`), so from its second round on a Pokémon whose maximum HP is not a multiple of 16 can lose a different amount: more in Z from 16 HP up (37 against 36 in the second round at 300 HP), less below 16. The package plays Showdown's for all three, keeping Z's own `PODERGELIDO` among the abilities hail spares and Z's own `ALQUIMIAVIL`'s sixth and `(totalhp*n)/8` ([Official Gen 7 Data → Z's Own Effects](../explanation/official-gen7-data.md#zs-own-effects)).

## Evolutions

Z's methods are its `PBEvolution` names with their parameter; the official ones are PokeAPI's trigger and conditions. A target in code type is one of Z's own species; a target past Gen 7 has no official Gen 7 row.

| Species | Into | Z | Official (Gen 7) |
|---------|------|---|------------------|
| Bulbasaur | Ivysaur | `Level 18` | level-up min level=16 |
| Ivysaur | Venusaur | `Level 45` | level-up min level=32 |
| Charmander | Charmeleon | `Level 18` | level-up min level=16 |
| Charmeleon | Charizard | `Level 45` | level-up min level=36 |
| Squirtle | Wartortle | `Level 18` | level-up min level=16 |
| Wartortle | Blastoise | `Level 45` | level-up min level=36 |
| Caterpie | Metapod | `Level 9` | level-up min level=7 |
| Metapod | Butterfree | `Level 16` | level-up min level=10 |
| Weedle | Kakuna | `Level 9` | level-up min level=7 |
| Kakuna | Beedrill | `Level 16` | level-up min level=10 |
| Paras | Parasect | `Level 22` | level-up min level=24 |
| Meowth | Perrserker | `Item DUSKSTONE` | none up to Ultra Sun and Ultra Moon |
| Psyduck | Golduck | `Level 30` | level-up min level=33 |
| Primeape | Annihilape | `Level 45` | none up to Ultra Sun and Ultra Moon |
| Poliwag | Poliwhirl | `Level 22` | level-up min level=25 |
| Poliwhirl | Politoed | `DayHoldItem KINGSROCK` | trade held_item=kings-rock |
| Kadabra | Alakazam | `Level 45` | trade |
| Machop | Machoke | `Level 24` | level-up min level=28 |
| Machoke | Machamp | `Level 45` | trade |
| Graveler | Golem | `Level 45` | trade |
| Slowpoke | Slowking | `DayHoldItem KINGSROCK`, `Item WATERSTONE` | trade held_item=kings-rock |
| Magneton | Magnezone | `Level 45` | level-up location=blush-mountain, level-up location=vast-poni-canyon |
| Farfetch’d | Sirfetch’d | `Item PANDURO` | none up to Ultra Sun and Ultra Moon |
| Grimer | Muk | `Level 32` | level-up min level=38 |
| Haunter | Gengar | `Level 45` | trade |
| Onix | Steelix | `Level 42` | trade held_item=metal-coat |
| Hypno | `FOBETO` | `Level 65` | none up to Ultra Sun and Ultra Moon |
| Marowak | `MAROLIER` | `Level 65` | none up to Ultra Sun and Ultra Moon |
| Koffing | Weezing | `Level 30` | level-up min level=35 |
| Rhyhorn | Rhydon | `Level 30` | level-up min level=42 |
| Rhydon | Rhyperior | `Level 45` | trade held_item=protector |
| Seadra | Kingdra | `Level 50` | trade held_item=dragon-scale |
| Mr. Mime | Mr. Rime | `Item DAWNSTONE` | none up to Ultra Sun and Ultra Moon |
| Scyther | Scizor | `Level 45` | trade held_item=metal-coat |
| Scyther | Kleavor | `HasMove ROCKSMASH` | none up to Ultra Sun and Ultra Moon |
| Jynx | `FREYJYNX` | `Level 65` | none up to Ultra Sun and Ultra Moon |
| Electabuzz | Electivire | `Level 50` | trade held_item=electirizer |
| Magmar | Magmortar | `Level 50` | trade held_item=magmarizer |
| Eevee | Leafeon | `Item LEAFSTONE` | level-up (form eevee) location=lush-jungle |
| Eevee | Glaceon | `Item DAWNSTONE` | level-up (form eevee) location=mount-lanakila |
| Eevee | Sylveon | `Item SHINYSTONE` | level-up (form eevee) known_move_type=fairy min affection=2 |
| Eevee | `CEFIREON` | `Item PLUMAEOLICA` | none up to Ultra Sun and Ultra Moon |
| Eevee | `ROYALEON` | `Item PELUCAREGIA` | none up to Ultra Sun and Ultra Moon |
| Porygon | Porygon2 | `Level 30` | trade held_item=up-grade |
| Omanyte | Omastar | `Level 35` | level-up min level=40 |
| Kabuto | Kabutops | `Level 35` | level-up min level=40 |
| Chikorita | Bayleef | `Level 18` | level-up min level=16 |
| Bayleef | Meganium | `Level 45` | level-up min level=32 |
| Cyndaquil | Quilava | `Level 18` | level-up min level=14 |
| Quilava | Typhlosion | `Level 45` | level-up min level=36 |
| Croconaw | Feraligatr | `Level 45` | level-up min level=30 |
| Sentret | Furret | `Level 25` | level-up min level=15 |
| Hoothoot | Noctowl | `Level 24` | level-up min level=20 |
| Ledyba | Ledian | `Level 21` | level-up min level=18 |
| Spinarak | Ariados | `Level 21` | level-up min level=22 |
| Natu | Xatu | `Level 28` | level-up min level=25 |
| Sudowoodo | `SUDRASIL` | `Level 70` | none up to Ultra Sun and Ultra Moon |
| Wooper | Clodsire | `HasMove POISONJAB` | none up to Ultra Sun and Ultra Moon |
| Girafarig | Farigiraf | `Level 40` | none up to Ultra Sun and Ultra Moon |
| Dunsparce | Dudunsparce | `Level 37` | none up to Ultra Sun and Ultra Moon |
| Gligar | Gliscor | `Level 42` | level-up held_item=razor-fang time_of_day=night |
| Qwilfish | Overqwil | `HasMove TOXICSPIKES` | none up to Ultra Sun and Ultra Moon |
| Sneasel | Weavile | `Level 38` | level-up held_item=razor-claw time_of_day=night |
| Sneasel | Sneasler | `HasMove POISONJAB` | none up to Ultra Sun and Ultra Moon |
| Ursaring | Ursaluna | `Level 45` | none up to Ultra Sun and Ultra Moon |
| Slugma | Magcargo | `Level 33` | level-up min level=38 |
| Corsola | Cursola | `Item DUSKSTONE` | none up to Ultra Sun and Ultra Moon |
| Porygon2 | Porygon-Z | `Level 50` | trade held_item=dubious-disc |
| Stantler | Wyrdeer | `Level 40` | none up to Ultra Sun and Ultra Moon |
| Tyrogue | Hitmonlee | `AttackGreater 23` | level-up min level=20 relative_physical_stats=1 |
| Tyrogue | Hitmonchan | `DefenseGreater 23` | level-up min level=20 relative_physical_stats=-1 |
| Tyrogue | Hitmontop | `AtkDefEqual 23` | level-up min level=20 relative_physical_stats=0 |
| Elekid | Electabuzz | `Level 25` | level-up min level=30 |
| Magby | Magmar | `Level 25` | level-up min level=30 |
| Treecko | Grovyle | `Level 18` | level-up min level=16 |
| Grovyle | Sceptile | `Level 45` | level-up min level=36 |
| Torchic | Combusken | `Level 18` | level-up min level=16 |
| Combusken | Blaziken | `Level 45` | level-up min level=36 |
| Mudkip | Marshtomp | `Level 18` | level-up min level=16 |
| Marshtomp | Swampert | `Level 45` | level-up min level=36 |
| Zigzagoon | Linoone | `Level 15` | level-up min level=20 |
| Linoone | Obstagoon | `Level 35` | none up to Ultra Sun and Ultra Moon |
| Silcoon | Beautifly | `Level 16` | level-up min level=10 |
| Ralts | Kirlia | `Level 18` | level-up min level=20 |
| Surskit | Masquerain | `Level 25` | level-up min level=22 |
| Whismur | Loudred | `Level 18` | level-up min level=20 |
| Nosepass | Probopass | `Item THUNDERSTONE` | level-up location=blush-mountain, level-up location=vast-poni-canyon |
| Mawile | `MAIDIBLE` | `Level 45` | none up to Ultra Sun and Ultra Moon |
| Gulpin | Swalot | `Level 28` | level-up min level=26 |
| Trapinch | Vibrava | `Level 25` | level-up min level=35 |
| Cacnea | Cacturne | `Level 30` | level-up min level=32 |
| Zangoose | `ZANGHOUL` | `Level 52` | none up to Ultra Sun and Ultra Moon |
| Seviper | `SERDUPLA` | `Level 52` | none up to Ultra Sun and Ultra Moon |
| Lunatone | `CONSTELLAR` | `HasInParty SOLROCK` | none up to Ultra Sun and Ultra Moon |
| Solrock | `CONSTELLAR` | `HasInParty LUNATONE` | none up to Ultra Sun and Ultra Moon |
| Baltoy | Claydol | `Level 33` | level-up min level=36 |
| Feebas | Milotic | `Level 37` | level-up min beauty=170, trade held_item=prism-scale |
| Shuppet | Banette | `Level 32` | level-up min level=37 |
| Banette | `ZIPPECTRE` | `Level 40` | none up to Ultra Sun and Ultra Moon |
| Duskull | Dusclops | `Level 30` | level-up min level=37 |
| Dusclops | Dusknoir | `Level 45` | trade held_item=reaper-cloth |
| Snorunt | Froslass | `ItemFemale DAWNSTONE`, `ItemFemale DAWNSTONEIMBUIDA` | use-item trigger_item=dawn-stone gender=female |
| Clamperl | Huntail | `Item DUSKSTONE` | trade held_item=deep-sea-tooth |
| Clamperl | Gorebyss | `Item WATERSTONE` | trade held_item=deep-sea-scale |
| Luvdisc | `LUVOURNE` | `Level 60` | none up to Ultra Sun and Ultra Moon |
| Grotle | Torterra | `Level 45` | level-up min level=32 |
| Chimchar | Monferno | `Level 18` | level-up min level=14 |
| Monferno | Infernape | `Level 45` | level-up min level=36 |
| Piplup | Prinplup | `Level 18` | level-up min level=16 |
| Prinplup | Empoleon | `Level 45` | level-up min level=36 |
| Bidoof | Bibarel | `Level 16` | level-up min level=15 |
| Kricketot | Kricketune | `Level 17` | level-up min level=10 |
| Shinx | Luxio | `Level 16` | level-up min level=15 |
| Budew | Roselia | `Level 20` | level-up min happiness=160 time_of_day=day |
| Cherubi | Cherrim | `Level 18` | level-up min level=25 |
| Cherrim | `CHERRILIER` | `Level 32` | none up to Ultra Sun and Ultra Moon |
| Glameow | Purugly | `Level 28` | level-up min level=38 |
| Chingling | Chimecho | `Level 30` | level-up min happiness=220 time_of_day=night |
| Skorupi | Drapion | `Level 32` | level-up min level=40 |
| Croagunk | Toxicroak | `Level 33` | level-up min level=37 |
| Phione | Manaphy | `Level 40` | none up to Ultra Sun and Ultra Moon |
| Snivy | Servine | `Level 18` | level-up min level=17 |
| Servine | Serperior | `Level 45` | level-up min level=36 |
| Tepig | Pignite | `Level 18` | level-up min level=17 |
| Pignite | Emboar | `Level 45` | level-up min level=36 |
| Oshawott | Dewott | `Level 18` | level-up min level=17 |
| Dewott | Samurott | `Level 45` | level-up min level=36 |
| Roggenrola | Boldore | `Level 23` | level-up min level=25 |
| Boldore | Gigalith | `Level 40` | trade |
| Audino | `SOUNDOW` | `Level 40` | none up to Ultra Sun and Ultra Moon |
| Timburr | Gurdurr | `Level 23` | level-up min level=25 |
| Gurdurr | Conkeldurr | `Level 45` | trade |
| Tympole | Palpitoad | `Level 20` | level-up min level=25 |
| Basculin | Basculegion | `Level 40` | none up to Ultra Sun and Ultra Moon |
| Sandile | Krokorok | `Level 22` | level-up min level=29 |
| Dwebble | Crustle | `Level 32` | level-up min level=34 |
| Scraggy | Scrafty | `Level 32` | level-up min level=39 |
| Yamask | Runerigus | `Item DUSKSTONE` | none up to Ultra Sun and Ultra Moon |
| Trubbish | Garbodor | `Level 26` | level-up min level=36 |
| Gothita | Gothorita | `Level 25` | level-up min level=32 |
| Gothorita | Gothitelle | `Level 38` | level-up min level=41 |
| Solosis | Duosion | `Level 25` | level-up min level=32 |
| Duosion | Reuniclus | `Level 38` | level-up min level=41 |
| Ducklett | Swanna | `Level 30` | level-up min level=35 |
| Vanillite | Vanillish | `Level 25` | level-up min level=35 |
| Vanillish | Vanilluxe | `Level 40` | level-up min level=47 |
| Deerling | Sawsbuck | `Level 32` | level-up (form deerling-spring) min level=34 |
| Karrablast | Escavalier | `Level 32` | trade trade_species=shelmet |
| Foongus | Amoonguss | `Level 36` | level-up min level=39 |
| Frillish | Jellicent | `Level 35` | level-up min level=40 |
| Joltik | Galvantula | `Level 32` | level-up min level=36 |
| Klink | Klang | `Level 25` | level-up min level=38 |
| Klang | Klinklang | `Level 40` | level-up min level=49 |
| Tynamo | Eelektrik | `Level 30` | level-up min level=39 |
| Elgyem | Beheeyem | `Level 33` | level-up min level=42 |
| Litwick | Lampent | `Level 34` | level-up min level=41 |
| Axew | Fraxure | `Level 30` | level-up min level=38 |
| Cubchoo | Beartic | `Level 34` | level-up min level=37 |
| Shelmet | Accelgor | `Level 32` | trade trade_species=karrablast |
| Mienfoo | Mienshao | `Level 34` | level-up min level=50 |
| Golett | Golurk | `Level 35` | level-up min level=43 |
| Pawniard | Bisharp | `Level 30` | level-up min level=52 |
| Bisharp | Kingambit | `Level 42` | none up to Ultra Sun and Ultra Moon |
| Rufflet | Braviary | `Level 35` | level-up min level=54 |
| Vullaby | Mandibuzz | `Level 35` | level-up min level=54 |
| Deino | Zweilous | `Level 36` | level-up min level=50 |
| Zweilous | Hydreigon | `Level 55` | level-up min level=64 |
| Larvesta | Volcarona | `Level 55` | level-up min level=59 |
| Chespin | Quilladin | `Level 18` | level-up min level=16 |
| Quilladin | Chesnaught | `Level 45` | level-up min level=36 |
| Fennekin | Braixen | `Level 18` | level-up min level=16 |
| Braixen | Delphox | `Level 45` | level-up min level=36 |
| Froakie | Frogadier | `Level 18` | level-up min level=16 |
| Frogadier | Greninja | `Level 45` | level-up min level=36 |
| Spewpa | Vivillon | `Level 16` | level-up (form spewpa-icy-snow) min level=12 |
| Litleo | Pyroar | `Level 30` | level-up min level=35 |
| Spritzee | Aromatisse | `Level 27` | trade held_item=sachet |
| Swirlix | Slurpuff | `Level 27` | trade held_item=whipped-dream |
| Skrelp | Dragalge | `Level 35` | level-up min level=48 |
| Clauncher | Clawitzer | `Level 35` | level-up min level=37 |
| Hawlucha | `HALCOMBATE` | `Level 55` | none up to Ultra Sun and Ultra Moon |
| Goomy | Sliggoo | `Level 30` | level-up min level=40 |
| Phantump | Trevenant | `Level 38` | trade |
| Pumpkaboo | Gourgeist | `Level 37` | trade (form pumpkaboo-average), trade (form pumpkaboo-small), trade (form pumpkaboo-large), trade (form pumpkaboo-super) |
| Noibat | Noivern | `Level 42` | level-up min level=48 |
| Rowlet | Dartrix | `Level 18` | level-up min level=17 |
| Dartrix | Decidueye | `Level 45` | level-up min level=34 |
| Litten | Torracat | `Level 18` | level-up min level=17 |
| Torracat | Incineroar | `Level 45` | level-up min level=34 |
| Popplio | Brionne | `Level 18` | level-up min level=17 |
| Brionne | Primarina | `Level 45` | level-up min level=34 |
| Charjabug | Vikavolt | `Item THUNDERSTONE` | level-up location=vast-poni-canyon, level-up location=blush-mountain |
| Crabrawler | Crabominable | `Level 36` | level-up location=mount-lanakila |
| Dewpider | Araquanid | `Level 26` | level-up min level=22 |
| Salandit | Salazzle | `Level 30` | level-up min level=33 gender=female |
| Stufful | Bewear | `Level 30` | level-up min level=27 |
| Sandygast | Palossand | `Level 40` | level-up min level=42 |
| Cosmoem | Solgaleo | `Item SHINYSTONE` | level-up min level=53 |
| Cosmoem | Lunala | `Item DUSKSTONE` | level-up min level=53 |
| Meltan | Melmetal | `Happiness 0` | none up to Ultra Sun and Ultra Moon |

## Moves

Only the fields that differ. Z's category 0 is Physical, 1 Special, 2 Status.

| Move | Z name | Field | Z | Official (Gen 7) |
|------|--------|-------|---|------------------|
| Razor Wind | `RAZORWIND` | power | 75 | 80 |
| Razor Wind | `RAZORWIND` | pp | 15 | 10 |
| Razor Wind | `RAZORWIND` | effect chance | 30 | none |
| Swords Dance | `SWORDSDANCE` | pp | 30 | 20 |
| Cut | `CUT` | power | 60 | 50 |
| Cut | `CUT` | effect chance | 70 | none |
| Whirlwind | `WHIRLWIND` | accuracy | 100 | none |
| Fly | `FLY` | accuracy | 100 | 95 |
| Vine Whip | `VINEWHIP` | pp | 15 | 25 |
| Rolling Kick | `ROLLINGKICK` | power | 90 | 60 |
| Rolling Kick | `ROLLINGKICK` | accuracy | 100 | 85 |
| Horn Attack | `HORNATTACK` | effect chance | 30 | none |
| Poison Sting | `POISONSTING` | power | 25 | 15 |
| Roar | `ROAR` | accuracy | 100 | none |
| Supersonic | `SUPERSONIC` | accuracy | 75 | 55 |
| Ember | `EMBER` | power | 45 | 40 |
| Water Gun | `WATERGUN` | power | 45 | 40 |
| Aurora Beam | `AURORABEAM` | power | 80 | 65 |
| Aurora Beam | `AURORABEAM` | effect chance | 30 | 10 |
| Submission | `SUBMISSION` | pp | 25 | 20 |
| Strength | `STRENGTH` | type | Rock | Normal |
| Strength | `STRENGTH` | power | 100 | 80 |
| Strength | `STRENGTH` | pp | 5 | 15 |
| Absorb | `ABSORB` | power | 30 | 20 |
| Mega Drain | `MEGADRAIN` | power | 55 | 40 |
| Growth | `GROWTH` | pp | 40 | 20 |
| Razor Leaf | `RAZORLEAF` | power | 60 | 55 |
| Razor Leaf | `RAZORLEAF` | accuracy | 100 | 95 |
| Solar Beam | `SOLARBEAM` | power | 140 | 120 |
| Fire Spin | `FIRESPIN` | power | 40 | 35 |
| Fire Spin | `FIRESPIN` | accuracy | 95 | 85 |
| Thunder Shock | `THUNDERSHOCK` | power | 45 | 40 |
| Hypnosis | `HYPNOSIS` | accuracy | 70 | 60 |
| Rage | `RAGE` | power | 30 | 20 |
| Minimize | `MINIMIZE` | pp | 20 | 10 |
| Barrier | `BARRIER` | pp | 30 | 20 |
| Clamp | `CLAMP` | power | 60 | 35 |
| Clamp | `CLAMP` | pp | 10 | 15 |
| Skull Bash | `SKULLBASH` | pp | 15 | 10 |
| Spike Cannon | `SPIKECANNON` | type | Water | Normal |
| Spike Cannon | `SPIKECANNON` | power | 25 | 20 |
| Dream Eater | `DREAMEATER` | power | 110 | 100 |
| Poison Gas | `POISONGAS` | accuracy | 80 | 90 |
| Barrage | `BARRAGE` | type | Psychic | Normal |
| Barrage | `BARRAGE` | power | 25 | 15 |
| Barrage | `BARRAGE` | accuracy | 100 | 85 |
| Sky Attack | `SKYATTACK` | accuracy | 100 | 90 |
| Psywave | `PSYWAVE` | accuracy | 80 | 100 |
| Acid Armor | `ACIDARMOR` | pp | 40 | 20 |
| Crabhammer | `CRABHAMMER` | accuracy | 95 | 90 |
| Rock Slide | `ROCKSLIDE` | power | 80 | 75 |
| Rock Slide | `ROCKSLIDE` | accuracy | 95 | 90 |
| Hyper Fang | `HYPERFANG` | effect chance | 70 | 10 |
| Slash | `SLASH` | effect chance | 30 | none |
| Triple Kick | `TRIPLEKICK` | power | 15 | 10 |
| Thief | `THIEF` | pp | 10 | 25 |
| Snore | `SNORE` | power | 80 | 50 |
| Powder Snow | `POWDERSNOW` | power | 50 | 40 |
| Powder Snow | `POWDERSNOW` | effect chance | 30 | 10 |
| Mud-Slap | `MUDSLAP` | power | 35 | 20 |
| Octazooka | `OCTAZOOKA` | power | 85 | 65 |
| Octazooka | `OCTAZOOKA` | accuracy | 90 | 85 |
| Detect | `DETECT` | priority | 3 | 4 |
| Bone Rush | `BONERUSH` | power | 30 | 25 |
| Outrage | `OUTRAGE` | pp | 15 | 10 |
| Endure | `ENDURE` | priority | 3 | 4 |
| Swagger | `SWAGGER` | accuracy | 90 | 85 |
| Steel Wing | `STEELWING` | accuracy | 100 | 90 |
| Steel Wing | `STEELWING` | pp | 15 | 25 |
| Steel Wing | `STEELWING` | effect chance | 30 | 10 |
| Present | `PRESENT` | type | Ice | Normal |
| Present | `PRESENT` | accuracy | 100 | 90 |
| Megahorn | `MEGAHORN` | effect chance | 20 | none |
| Rapid Spin | `RAPIDSPIN` | power | 50 | 20 |
| Iron Tail | `IRONTAIL` | power | 110 | 100 |
| Iron Tail | `IRONTAIL` | accuracy | 85 | 75 |
| Metal Claw | `METALCLAW` | power | 60 | 50 |
| Hidden Power | `HIDDENPOWER` | power | 70 | 60 |
| Twister | `TWISTER` | power | 60 | 40 |
| Ancient Power | `ANCIENTPOWER` | power | 70 | 60 |
| Future Sight | `FUTURESIGHT` | power | 130 | 120 |
| Rock Smash | `ROCKSMASH` | power | 50 | 40 |
| Whirlpool | `WHIRLPOOL` | power | 40 | 35 |
| Whirlpool | `WHIRLPOOL` | accuracy | 95 | 85 |
| Follow Me | `FOLLOWME` | priority | 3 | 2 |
| Dive | `DIVE` | power | 90 | 80 |
| Arm Thrust | `ARMTHRUST` | power | 20 | 15 |
| Mist Ball | `MISTBALL` | power | 95 | 70 |
| Blaze Kick | `BLAZEKICK` | power | 90 | 85 |
| Needle Arm | `NEEDLEARM` | power | 85 | 60 |
| Poison Fang | `POISONFANG` | power | 70 | 50 |
| Poison Fang | `POISONFANG` | effect chance | 30 | 50 |
| Meteor Mash | `METEORMASH` | power | 100 | 90 |
| Astonish | `ASTONISH` | power | 40 | 30 |
| Air Cutter | `AIRCUTTER` | effect chance | 30 | none |
| Rock Tomb | `ROCKTOMB` | pp | 10 | 15 |
| Grass Whistle | `GRASSWHISTLE` | accuracy | 60 | 55 |
| Shadow Punch | `SHADOWPUNCH` | power | 80 | 60 |
| Extrasensory | `EXTRASENSORY` | pp | 30 | 20 |
| Sky Uppercut | `SKYUPPERCUT` | accuracy | 95 | 90 |
| Sand Tomb | `SANDTOMB` | power | 40 | 35 |
| Sand Tomb | `SANDTOMB` | accuracy | 95 | 85 |
| Bounce | `BOUNCE` | power | 90 | 85 |
| Bounce | `BOUNCE` | accuracy | 90 | 85 |
| Mud Shot | `MUDSHOT` | power | 60 | 55 |
| Covet | `COVET` | type | Fairy | Normal |
| Covet | `COVET` | pp | 40 | 25 |
| Shock Wave | `SHOCKWAVE` | power | 65 | 60 |
| Tailwind | `TAILWIND` | pp | 30 | 15 |
| Last Resort | `LASTRESORT` | power | 70 | 140 |
| Air Slash | `AIRSLASH` | power | 80 | 75 |
| Air Slash | `AIRSLASH` | accuracy | 100 | 95 |
| Air Slash | `AIRSLASH` | pp | 20 | 15 |
| X-Scissor | `XSCISSOR` | effect chance | 20 | none |
| Focus Blast | `FOCUSBLAST` | accuracy | 75 | 70 |
| Thunder Fang | `THUNDERFANG` | effect chance | 100 | 10 |
| Mud Bomb | `MUDBOMB` | power | 70 | 65 |
| Mud Bomb | `MUDBOMB` | accuracy | 95 | 85 |
| Zen Headbutt | `ZENHEADBUTT` | power | 90 | 80 |
| Iron Head | `IRONHEAD` | effect chance | 20 | 30 |
| Wonder Room | `WONDERROOM` | priority | -7 | 0 |
| Rage Powder | `RAGEPOWDER` | priority | 3 | 2 |
| Magic Room | `MAGICROOM` | priority | -7 | 0 |
| Smack Down | `SMACKDOWN` | power | 60 | 50 |
| Synchronoise | `SYNCHRONOISE` | pp | 15 | 10 |
| Soak | `SOAK` | accuracy | 0 | 100 |
| Simple Beam | `SIMPLEBEAM` | accuracy | 10 | 100 |
| Stored Power | `STOREDPOWER` | power | 1 (computed) | 20 |
| Ally Switch | `ALLYSWITCH` | priority | 1 | 2 |
| Scald | `SCALD` | power | 70 | 80 |
| Sacred Sword | `SACREDSWORD` | pp | 20 | 15 |
| Leaf Tornado | `LEAFTORNADO` | effect chance | 30 | 50 |
| Night Daze | `NIGHTDAZE` | power | 90 | 85 |
| Gear Grind | `GEARGRIND` | power | 55 | 50 |
| Gear Grind | `GEARGRIND` | accuracy | 90 | 85 |
| Icicle Crash | `ICICLECRASH` | power | 90 | 85 |
| Icicle Crash | `ICICLECRASH` | accuracy | 95 | 90 |
| Icicle Crash | `ICICLECRASH` | effect chance | 20 | 30 |
| Belch | `BELCH` | power | 130 | 120 |
| Belch | `BELCH` | accuracy | 100 | 90 |
| Parabolic Charge | `PARABOLICCHARGE` | power | 70 | 65 |
| Forest’s Curse | `FORESTCURSE` | accuracy | 0 | 100 |
| Freeze-Dry | `FREEZEDRY` | power | 80 | 70 |
| Draining Kiss | `DRAININGKISS` | power | 65 | 50 |
| Moonblast | `MOONBLAST` | effect chance | 10 | 30 |
| Venom Drench | `VENOMDRENCH` | accuracy | 85 | 100 |
| Venom Drench | `VENOMDRENCH` | pp | 5 | 20 |
| Nuzzle | `NUZZLE` | power | 30 | 20 |
| Infestation | `ACOSO` | category | Physical | Special |
| Infestation | `ACOSO` | power | 40 | 20 |
| Infestation | `ACOSO` | pp | 15 | 20 |
| Origin Pulse | `ORIGINPULSE` | power | 120 | 110 |
| First Impression | `ESCARAMUZA` | power | 100 | 90 |
| Spirit Shackle | `SPIRITSHACKLE` | power | 90 | 80 |
| Solar Blade | `SOLARBLADE` | power | 130 | 125 |
| Fire Lash | `LATIGOIGNEO` | power | 90 | 80 |
| Fire Lash | `LATIGOIGNEO` | pp | 20 | 15 |
| Power Trip | `CHULERIA` | power | 1 (computed) | 20 |
| Smart Strike | `CUERNOCERTERO` | accuracy | 100 | none |
| Trop Kick | `TROPKICK` | power | 85 | 70 |
| Accelerock | `ROCAVELOZ` | pp | 10 | 20 |
| Zing Zap | `ELECTROPUNZADA` | pp | 15 | 10 |
| Double Iron Bash | `DOUBLEIRONBASH` | pp | 15 | 5 |
| Double Iron Bash | `DOUBLEIRONBASH` | effect chance | 0 | 30 |

### Effects

| Move | Z's function code | Official effect (PokeAPI) |
|------|-------------------|---------------------------|
| Cut | 906, Z's own: may inflict Hemorragia, Z's bleeding status | Inflicts regular damage with no additional effect. |
| Horn Attack | 906, Z's own: may inflict Hemorragia, Z's bleeding status | Inflicts regular damage with no additional effect. |
| Strength | 03C: lowers the user's Defense and Special Defense (Close Combat's) | Inflicts regular damage with no additional effect. |
| Megahorn | 906, Z's own: may inflict Hemorragia, Z's bleeding status | Inflicts regular damage with no additional effect. |
| X-Scissor | 906, Z's own: may inflict Hemorragia, Z's bleeding status | Inflicts regular damage with no additional effect. |
| Slash | 906, Z's own: may inflict Hemorragia, Z's bleeding status | Has an increased chance for a critical hit. |
| Air Cutter | 906, Z's own: may inflict Hemorragia, Z's bleeding status | Has an increased chance for a critical hit. |
| Bite | 906, Z's own: may inflict Hemorragia, Z's bleeding status | Has a chance to make the target flinch. |
| Rock Slide | 000: no added effect | Has a chance to make the target flinch. |
| Hyper Fang | 906, Z's own: may inflict Hemorragia, Z's bleeding status | Has a chance to make the target flinch. |
| Air Slash | 000: no added effect | Has a chance to make the target flinch. |
| String Shot | 044: lowers the target's Speed by 1 | Lowers the target’s Speed by two stages. |
| Crush Claw | 906, Z's own: may inflict Hemorragia, Z's bleeding status | Has a chance to lower the target’s Defense by one stage. |
| Light of Ruin | 0FD: Volt Tackle's (recoil, may paralyze) | User receives 1/2 the damage inflicted in recoil. |
| Razor Wind | 906, Z's own: may inflict Hemorragia, Z's bleeding status | Requires a turn to charge before attacking. |
| Double Iron Bash | 0BD: hits twice and nothing else (Double Kick's), with effect chance 0 | Hits twice in one turn. |
| Belch | 162, which no class implements (`PokeBattle_Move_162` is not defined in the running game; Belch is the only move so), so it runs as `PokeBattle_UnimplementedMove`: plain damage, with no Berry needed | Can only be used after the user has eaten a berry. |

Gen 1–7 moves on codes past Essentials v16's, each of which names the official move in its comment in `083_PokeBattle_MoveEffects.rb`: Aurora Veil (927), Baneful Bunker (903), Burn Up (302), First Impression (15A), Psychic Terrain (905), Strength Sap (902), Tearful Look (CF14), Toxic Thread (1B9).

### Effect Classes

What the class of each official move's function code does, against Showdown's Gen 7 move: `@pkmn/dex`'s Gen 7 text and data, at the version the cross-check reads, and where the text leaves a value or condition out, the code of the Showdown server commit `pkmn/showdown/Dockerfile` pins (`51d66c4`), its Gen 7 and Gen 8 mods applied over the base data. Each move is read on the function code and effect chance `src/z/package/data/official.json` gives it, which are Z's but for the codes and chances the package restores ([Effects](#effects); [Official Gen 7 Data](../explanation/official-gen7-data.md)); a row where Z as shipped differs from that says so. The package plays Showdown's rule for the rows [Official Gen 7 Data → Z's Own Effects](../explanation/official-gen7-data.md#zs-own-effects) lists. Line numbers as under [Ability Effects](#ability-effects): `083:n` in `083_PokeBattle_MoveEffects.rb`, `080:n`, `082:n` and `084:n` in the other three.

Compared on 2026-12-12: the classes `PokeBattle_Move_000` to `PokeBattle_Move_07F`, the 128 of them that official Gen 1–7 moves play in the package, for its 336 moves on them, each class for the fractions, chances, stages, durations and conditions it plays and the ability tests inside it, and the battle code it calls where a difference turns on it (the semi-invulnerable lists of `pbSuccessCheck`, the thaw after a hit, the burn halving). Not compared: the moves' flags, targets and critical-hit ratio, which [Flags, Targets and Critical-Hit Ratios](#flags-targets-and-critical-hit-ratios) compares and the package sets from `@pkmn/dex`; the step of the damage formula a doubling applies at, but Gust's, Twister's and the Minimize trampling moves', compared below; Camouflage's types by battle environment (`083:2646`), which Showdown, playing every battle on one link-battle terrain, does not have (its terrain types match); and two things the package already plays as Showdown does: the ability lists of Simple Beam, Worry Seed, Role Play, Entrainment, Skill Swap and Gastro Acid (063–068), replaced by `@pkmn/dex`'s flags ([Official Gen 7 Data → Added Abilities](../explanation/official-gen7-data.md#added-abilities), step 8), and Comatose on Snore, Wake-Up Slap and Hex. The other classes match.

Compared on 2026-12-12 too, the same way: the classes `PokeBattle_Move_080` to `PokeBattle_Move_0FF`, the 125 of them that official Gen 1–7 moves play in the package, for its 211 moves on them; 0AF, 0CE and 0F7, Copycat's, Sky Drop's and Fling's, play none, as Z lacks those moves ([Missing from Z](#missing-from-z)). The lists of the moves Me First, Sleep Talk, Assist and Encore leave out were compared, through each move's function code, with `@pkmn/dex`'s `failmefirst`, `nosleeptalk` (and the charging moves), `noassist` and `failencore`; Natural Gift's table of berries with `@pkmn/dex`'s `naturalGift`, which it matches for every berry from Gen 3 on. Not compared: the battle environments of Secret Power and Nature Power, as Camouflage's above (their terrains are compared, and Nature Power's match); the step of the damage formula of Big Root's ×1.3; and what the package already plays: Magnitude's ×2 against Dig, at Showdown's step, the final damage multiplier (095, [Official Gen 7 Data → Z's Own Effects](../explanation/official-gen7-data.md#zs-own-effects), item 27), Metronome's draw (0B6, [Package Design → The Random Pools](../explanation/package-design.md#the-random-pools)), Comatose on Sleep Talk and Ash-Greninja's Water Shuriken ([Official Gen 7 Data → Added Abilities](../explanation/official-gen7-data.md#added-abilities)). The other classes match.

Compared on 2026-12-12 too, the same way: the classes from `PokeBattle_Move_100` up that official Gen 1–7 moves play in the package, 66 of them for its 74 moves on them: Essentials' 100 to 158 but those Z's moves leave unplayed (126 to 134, 137 to 139, 13B, 13E, 13F, 141, 145 to 14A, 14E, 152 and 157, the moves Z lacks or holds on another code), and Z's own 15A, 1B9, 302, 902, 903, 905, 927 and CF14; the package's own E00, E01 and E02, Double Iron Bash's, Spirit Shackle's and Pollen Puff's, are checked by `z check abilities`. With them, the battle code they set up and the end of the round deals with: the weathers', terrains' and hazards' durations and damage, Future Sight's hit, Nightmare's and Curse's damage, King's Shield's, Spiky Shield's and Baneful Bunker's hit on contact, and Gravity's accuracy. The same pass found that 0DD and 0DE, the draining moves, round their heal as 14F does, which the comparison of 080 to 0FF had passed. Not compared: Pay Day's money, which Showdown does not have; the Pledges' sea of fire, swamp and rainbow, which Z never forms; Persistent's longer Gravity, Trick Room and Wonder Room, Persistent not being a Gen 7 ability; Sky Drop's part in Gravity, Smack Down and Follow Me, as Z lacks the move; the step of the damage formula of Flying Press's and Big Root's multipliers; and Terrain Extender, which Z has no item for, so its terrains last 5 rounds as Showdown's do without it. The other classes match.

Found on 2026-12-12 while Aurora Veil was played, after the passes above: Reflect's and Light Screen's weakening, which sits in the damage formula (`082:1435`) rather than in their classes 0A2 and 0A3, and the point at which 10A clears the screens.

Found on 2026-12-13 while the draining moves were played, after the passes above: the Liquid Ooze and Big Root steps of 0DD, 0DE and 14F, left by those passes as Z's, compared on the pinned server; Big Root's step on Leech Seed, Ingrain, Aqua Ring and Strength Sap is still not compared.

Compared on 2026-12-13, on the pinned server, after the passes above: the step of the damage formula each of these multipliers applies at, and its rounding: Gust's and Twister's ×2 (077, 078), Whirlpool's ×2 against Dive (0D0), Mud Sport's and Water Sport's (09D, 09E), and the terrains', Earthquake's and Bulldoze's halving under Grassy Terrain among them (076, 044); with them Minimize's ×2, which sits in the damage formula (`082:1113`). Whirlpool's step matches: Z's doubles the final damage multiplier (`083:6006`), as Showdown's `dive` condition does through `onSourceModifyDamage`. Its place in the chain does not: Z's class `pbModifyDamage` comes after all of Z's own final multipliers (`082:1540`), with only the package's own after it (item 48), while Showdown's handler has no priority and is sorted among the other final multipliers by the speed of the Pokémon holding each (`comparePriority`, `sim/battle.ts:409`). The ×2 step is exact, but the steps after it round from the doubled chain, so with the attacker's Life Orb and the target's ally's Friend Guard the chain, in Z's factors (×1.3, ×0.75), is 7988 with the ×2 last and 7987 with it first. Z as shipped doubles Magnitude against Dig, Gust and Twister against Fly and the Minimize trampling moves in the base power, which the package moves to this final step ([Official Gen 7 Data → Z's Own Effects](../explanation/official-gen7-data.md#zs-own-effects), items 24 and 27); the package chains these, Earthquake's against Dig and the Dive doublings where Showdown's sort puts them, after the steps of a holder faster than the target and before the rest ([Official Gen 7 Data → Z's Own Effects](../explanation/official-gen7-data.md#zs-own-effects), item 48). Electric, Grassy and Psychic Terrain's ×1.5 and Misty Terrain's ×0.5 apply to the base power chain in both (`082:1097`–`082:1111`; the terrains' `onBasePower`, the Gen 7 mod's for the first three), at the same factors, but after Mud Sport and Water Sport in Z and before them in Showdown's (their row below); the power that chain gives is rounded otherwise, under [The Base Power Multiplier](#the-base-power-multiplier). The package plays Showdown's order and rounding ([Official Gen 7 Data → Z's Own Effects](../explanation/official-gen7-data.md#zs-own-effects), item 49). Earthquake's halving and Bulldoze's, at the final damage multiplier in Z (`083:3272`, `083:1839`), and Minimize's ×2, in the base power chain in Z, the package moves to Showdown's step, the base power chain for the halvings and the final damage multiplier for Minimize's, ([Official Gen 7 Data → Z's Own Effects](../explanation/official-gen7-data.md#zs-own-effects), item 24).

Settled on 2026-12-13, from the extracted scripts and the pinned server's code, after the passes above: Spit Up against a substitute, Foul Play under Unaware, Rapid Spin's clearing on a substitute, Pursuit's hit on a Pokémon switching out, and Rage's and Bide's counting of the damage taken. Spit Up against a substitute matches: the substitute takes the hit in both, as neither Z's `ignoresSubstitute?` (`082:361`, sound moves and Infiltrator) nor Showdown's flags (no `bypasssub`) let it past, and Stockpile ends after the move whatever it did, as the package plays it ([Official Gen 7 Data → Z's Own Effects](../explanation/official-gen7-data.md#zs-own-effects), item 40). Foul Play under Unaware matches: both read the target's Attack and its stage (`082:1120`–`1122`; `overrideOffensivePokemon: 'target'`, `sim/battle-actions.ts:1729`). A target with Unaware drops that stage and a user with Unaware keeps it in both: Z tests the target's Unaware alone (`082:1136`), and Showdown runs `ModifyBoost` for the stat with the user as its user (`sim/pokemon.ts:602`), so `unaware`'s `onAnyModifyBoost` clears the Attack stage only for a user facing an Unaware target and returns at once for an Unaware user. A Mold Breaker user keeps the stage in both, and a critical hit drops it only when negative in both (`082:1137`; `ignoreNegativeOffensive`). Rapid Spin, Pursuit, Rage and Bide differ, in their rows below; the package plays Showdown's for all four ([Official Gen 7 Data → Z's Own Effects](../explanation/official-gen7-data.md#zs-own-effects), items 38, 54, 55 and 56). Pursuit's row on Disable was found on 2026-12-14, while Pursuit was played.

Settled on 2026-12-14, from the pinned server's code and on the pinned server: Rapid Spin's clearing on a hit a Disguise takes. It differs, in the row below; the package plays Showdown's (item 38). A landed hit that takes no HP still counts as a hit in Gen 7: the Gen 7 mod's Disguise `onDamage` returns 0 (`data/mods/gen7/abilities.ts:15`), which `spreadDamage` keeps as a number (`sim/battle.ts:2139`, `:2154`, and `Pokemon.damage` gives 0 for it, `sim/pokemon.ts:1618`), so `spreadMoveHit` counts the target among those damaged and runs the move's `onAfterHit` (`sim/battle-actions.ts:1174`, `:1186`). On the pinned server, in `gen7customgame`, a Scrappy Kangaskhan's Rapid Spin on a Mimikyu breaks the Disguise, takes no HP and clears the user's Spikes, Stealth Rock and Leech Seed; on a Snorlax at 1 HP under Endure, whose `onDamage` also leaves 0, it clears the Spikes too.

| Move | Code | Z | Showdown's Gen 7 |
|------|------|---|------------------|
| Dark Void | 003 | Any user (`083:147`) | "cannot be used successfully unless the user's current form … is Darkrai" (`onTry`, `source.species.baseSpecies === 'Darkrai'`) |
| Relic Song | 003 | Meloetta changes form after each target hit (`083:167`, in `pbEffectAfterHit`, which `080:3397` runs per target), so hitting both foes in a double battle leaves it in its form | Once per move (`onAfterMoveSecondarySelf`) |
| Corrosion (Toxic, Poison Gas, Poison Powder, the poisoning moves' added effect) | 005, 006 | A target with no status is poisoned without `pbCanPoison?`, so past Safeguard, Misty Terrain, Immunity, Leaf Guard, Flower Veil, Comatose and the rest (`083:210`, `083:226`, `083:243`, `083:259`) | Corrosion lifts only the Poison and Steel types' immunity (`setStatus`, `source?.hasAbility('corrosion')` before `runStatusImmunity`); every other check still runs |
| Bolt Strike, Blue Flare | 007, 00A | Power up the next Fusion Flare or Fusion Bolt (`083:276`, `083:360`) | No such effect |
| Nuzzle | 007 | Thunder Shock's class: its 100 accuracy in any weather, and misses a target in Fly, Bounce or Sky Drop. Z as shipped has it on 008, Thunder's class: never misses in rain and has 50 accuracy in sun (`083:320`), and hits a target in Fly, Bounce or Sky Drop (`080:2918`, `080:2934`, `080:2944`) | 100 accuracy in any weather; misses a semi-invulnerable target |
| Thunder Fang, Fire Fang, Ice Fang | 009, 00B, 00E | The move's effect chance is rolled, then paralysis, burn or freeze at 1 in 10 and flinching at 1 in 10 (`083:339`, `083:344`, `083:391`, `083:396`, `083:462`, `083:467`). Z as shipped has Thunder Fang at 100, so 10% each, and Fire Fang and Ice Fang at 10, so 1% each. The package, at the chance of 10, plays each as a Gen 7 secondary of 10% ([Official Gen 7 Data → Z's Own Effects](../explanation/official-gen7-data.md#zs-own-effects), item 23) | Two secondaries of 10% each (`secondaries`) |
| Steam Eruption | 00A | Does not thaw a frozen target: the thaw after a hit is for a Fire-type move or Scald (`080:3322`) | `thawsTarget`, as Scald |
| Dragon Rush | 00F | No Minimize effect: 00F has no `tramplesMinimize?`, and `PokeBattle_Move`'s names only Body Slam, Flying Press and Phantom Force (`082:350`); 010's Dragon Rush test (`083:498`) is never reached | Double damage and no accuracy check against a Pokémon that used Minimize |
| Heal Bell, Aromatherapy | 019 | Heal Bell cures an active Soundproof holder; Aromatherapy does not cure an active Sap Sipper ally but raises its Attack, through `pbTypeImmunityByAbility` (`083:736`), and cures an ally behind a substitute | Heal Bell does not cure an active Soundproof holder, the user included (the Gen 7 mod's `onHit`); Aromatherapy skips an active Sap Sipper ally with no boost, and an ally behind a substitute (`onHit`) |
| Minimize | 034 | The moves that trample it (Body Slam, Stomp, Steamroller, Dragon Rush, Heat Crash, Heavy Slam and Flying Press in the package) double the base power chain against a Pokémon that used it (`082:1113`, `082:1114`) | Double the damage: `minimize`'s `onSourceModifyDamage`, the final damage multiplier. The package plays Showdown's ([Official Gen 7 Data → Z's Own Effects](../explanation/official-gen7-data.md#zs-own-effects), item 24), its doubling where its Dig and Fly ones sit in the final chain (the paragraph "Compared on 2026-12-13" above) |
| Shell Smash | 035 | Fails when Attack, Special Attack and Speed are all at +6 (`083:1446`), whatever its drops | Fails only when no stage changes, so it still lowers Defense and Special Defense |
| Belly Drum | 03A | On a Pokémon of 1 maximum HP, takes 1 HP, as `pbReduceHP` takes at least 1 (`083:1584`, `080:860`), so Shedinja faints; a Contrary user fails at Attack −6 and succeeds at +6, as Z asks whether Attack can be raised (`083:1585`) | Fails at 1 maximum HP (`target.maxhp === 1`) and at Attack +6 (`target.boosts.atk >= 6`), whatever the ability, before the `boost` Contrary inverts |
| V-create | 03D | The user's ally loses 1/16 of its maximum HP (`083:1663`) | Lowers the user's Speed, Defense and Special Defense only |
| Bulldoze | 044 | Under Grassy Terrain halves the final damage multiplier, against any target (`083:1839`) | Halves the base power, only against a grounded target that is not semi-invulnerable (the Gen 7 mod's `grassyterrain`, `onBasePower`). The package plays Showdown's ([Official Gen 7 Data → Z's Own Effects](../explanation/official-gen7-data.md#zs-own-effects), item 24) |
| Defog | 049 | Also clears Reflect, Light Screen, Mist and Safeguard on the user's side, and any terrain (`083:1955`) | On the user's side only Spikes, Toxic Spikes, Stealth Rock and Sticky Web; no terrain (the Gen 7 mod's `onHit`) |
| Psych Up | 055 | Copies the stat stages only (`083:2316`) | Also Focus Energy (`volatilesToCopy`) |
| Mimic | 05C | Fails on Metronome; copies Transform (`083:2466`) | Fails on Chatter, Mimic, Sketch, Struggle and Transform (`failmimic`); copies Metronome |
| Conversion | 05E | The type of the first move, Conversion left out, whose type the user lacks (`083:2565`, `083:2568`) | The type of the move in the first slot, Conversion itself included; fails when the user already has it (`moveSlots[0]`) |
| Conversion, Conversion 2, Camouflage, Soak, Reflect Type | 05E–062 | Fail on a Pokémon with Multitype (`083:2557`, `083:2594`, `083:2641`, `083:2699`, `083:2728`), so a Silvally's type changes | Fail on Arceus and Silvally by species, whatever the ability (`setType`, `species.num === 493 \|\| … 773`) |
| Camouflage | 060 | Fails when the user has the type among its types (`083:2672`) | Fails only when the user is that type alone (`getTypes().join() === newType`) |
| Reflect Type | 062 | Fails when the two have the same types; drops the target's third type (`083:2732`, `083:2744`) | Fails only on a typeless target; copies the added type (`source.addedType = target.addedType`) |
| Transform | 069 | Copies the stat stages but not Focus Energy, and drops the target's third type (`083:3014`, `083:3023`) | From Gen 6 also Focus Energy; copies the added type (`transformInto`) |
| Sheer Cold | 070 | 30 plus the level difference for any user, and hits an Ice-type (`083:3127`) | 20 for a user that is not Ice-type; an Ice-type target is immune (`move.ohko === 'Ice'`, from Gen 7) |
| Fissure, Guillotine, Horn Drill, Sheer Cold and No Guard | 070 | The class's own `pbAccuracyCheck` (`083:3118`) never calls `PokeBattle_Move`'s, whose No Guard sure hit (`082:607`) is so never reached, and the package's accuracy hook wraps only that one: the move rolls its accuracy against a No Guard user or target | No Guard's `onAnyAccuracy` answers `true` after the one-hit KO's accuracy is set, so the move always hits a target at or below the user's level |
| Earthquake | 076 | Against a target in Dig under Grassy Terrain, ×0.5: the halving replaces the doubling (`083:3268`, `083:3272`, `ret=(damagemult/2.0)`) | ×2: the terrain halves it only against a grounded target that is not semi-invulnerable (the Gen 7 mod's `grassyterrain`) |
| Gust, Twister | 077, 078 | Against a target in Fly or Bounce, ×2 to the power before every base power multiplier (`083:3291`, `083:3311`), so Technician reads the doubled power, 80, and never boosts it (`082:802`) | Against Fly, ×2 to the damage (`fly`'s `onSourceModifyDamage`, the final damage multiplier); against Bounce, ×2 in the base power chain (`bounce`'s `onSourceBasePower`); Technician, at priority 19 (the Gen 7 mod's), reads the power before either, 40, and boosts both. At level 50, with equal Attack and Defense, the top roll and no other multiplier, Gust deals 37 to a target in Fly in Z and 38 in Showdown's. The package plays Showdown's ([Official Gen 7 Data → Z's Own Effects](../explanation/official-gen7-data.md#zs-own-effects), item 24) |
| Fusion Bolt, Fusion Flare | 079, 07A | ×2 when the other, or Blue Flare or Bolt Strike, hit earlier in the round, whatever moved in between; the mark lasts the round (`083:3330`, `083:3363`, cleared at `084:4397`) | ×2 when the last successful move this turn was the other (`lastSuccessfulMoveThisTurn`) |
| Venoshock, Smelling Salts, Wake-Up Slap, Hex | 07B, 07C, 07D, 07F | Not doubled against a substitute (`083:3395`, `083:3425`, `083:3448`, `083:3488`) | Doubled whatever the substitute |
| Round | 083 | ×2 for each earlier Round on the user's side this round that dealt damage (`083:3553`, `083:3561`), and moves up only the user's partner (`083:3563`) | Moves up every active Pokémon that chose Round, foes included, and the one moved up deals ×2, whether the first dealt damage or not (`onTry`, `prioritizeAction`; `basePowerCallback`, `move.sourceEffect === 'round'`) |
| Payback | 084 | ×2 against a target that chose no move this round, so one that switched in (`083:3585`) | Not against a target that switched in this turn (`target.newlySwitched`) |
| Weather Ball | 087 | ×2 under Strong Winds too, staying Normal-type (`083:3632`, `pbWeather!=0`) | ×2 only under sun, rain, sand and hail and their primal forms (`onModifyMove`) |
| Pursuit | 088 | Pursues only a Pokémon its trainer switches out, in the attack phase's switching (`084:3221`); one that U-turn, Volt Switch, Parting Shot, the Eject Button, Emergency Exit or Wimp Out switches out (`080:3753`; the package's `ZAbilities.wimp_out_switch`) is not pursued, nor one Baton Pass switches out (`080:3780`) | Pursues any switch but a drag and Baton Pass's: `runPursuitActivation` runs for a switch a move, item or ability makes (`sim/battle.ts:2955`) and for a chosen one in `switchIn` (`sim/battle-actions.ts:98`), and returns at once for a Baton Pass user, which Baton Pass marks `skipPursuit` (`data/moves.ts:1110`, `sim/battle-actions.ts:63`); the Gen 7 and Gen 8 mods leave Baton Pass as it is |
| Pursuit | 088 | Doubled and sure to hit only for the first Pursuit used at a switch in a round: `@switching` is set back to false after it (`084:3229`), so a second Pokémon's Pursuit at the same switch, or any Pursuit at a later switch that round, has power 40 and rolls its accuracy (`083:3662`, `083:3669`) | Each ×2 and sure to hit while its target is being called back (`basePowerCallback`, `onModifyMove`, `target.beingCalledBack`) |
| Pursuit | 088 | Not used at the switch by an asleep or frozen user (`084:3223`), which uses it later in the round on the Pokémon sent in, so one that wakes or thaws hits that Pokémon, at power 40 | Used at the switch whatever the user's status (`onFoeBeforeSwitchOut`, `data/moves.ts:14403`); sleep and freeze stop it in the move's own checks, so one that wakes or thaws hits the Pokémon switching out, at ×2 |
| Pursuit | 088 | The Pokémon switching out keeps a Destiny Bond from the round before: the attack phase takes it off only a Pokémon that chose neither a move nor a switch (`084:3146`), so Pursuit knocking it out knocks out the user too (`080:3275`) | Takes Destiny Bond off the Pokémon switching out before the hit (`onFoeBeforeSwitchOut`, `removeVolatile('destinybond')`, `data/moves.ts:14435`) |
| Pursuit | 088 | Knocking out the Pokémon switching out does not stop the switch: the chosen Pokémon is sent in at once (`084:3235`, `pbRecallAndReplace`) | Cancels the switch (`sim/battle-actions.ts:109`, from Gen 5): the place stays empty until the end of the round, when its trainer sends in a Pokémon |
| Pursuit | 088 | Used at the switch past its user's Disable: `pbTryUseMove` skips its Disable test while `@switching` is on (`080:3031`–`3032`) | Stopped by Disable at the switch as anywhere (`disable`'s `onBeforeMove`, `data/moves.ts:3704`); the Gen 7 and Gen 8 mods leave Disable as it is |
| Crush Grip, Wring Out | 08C | 120 × the target's HP / its maximum HP, rounded down (`083:3719`) | Rounded half down, through 4096ths (`basePowerCallback`) |
| Gyro Ball | 08D | 25 × the target's Speed / the user's, rounded down (`083:3731`) | The same plus 1 (`Math.floor(25 * … ) + 1`), still at most 150 |
| Hidden Power | 090 | Power 70 (`083:3792`, `USENEWBATTLEMECHANICS`, true at `000_Settings.rb:102`); physical when the user's Attack plus its Attack stage is above its Special Attack plus its Special Attack stage (`083:3786`); its type one of 17, Fairy included, at ⌊n × 16 / 63⌋ (`083:3804`, `083:3814`; Fairy is no pseudo-type in Z's `PBS/types.txt`) | Power 60, always special; one of 16 types, no Fairy, at ⌊n × 15 / 63⌋, the IV bits in the same order (`getHiddenPower`) |
| Fury Cutter | 091 | 320 on the fourth hit in a row and after, the count stopping at 4 (`083:3832`, `080:3188`) | At most 160 (`clampIntRange(…, 1, 160)`) |
| Rage | 093 | Starts only when the hit takes HP: `attacker.effects[PBEffects::Rage]=true if ret>0` (`083:3862`), and a hit on a substitute returns 0 (`082:1565`) | Starts on a hit on a substitute too: `self: {volatileStatus: 'rage'}` is applied by `selfDrops`, which skips only a target the move did not hit (`sim/battle-actions.ts:1382`), a substitute's target being `null` (`:1125`) |
| Rage | 093 | Raises the holder's Attack when its substitute takes the hit: the test reads `calcdamage>0`, set before the substitute takes the damage, and does not test the substitute (`080:3320`, `080:3328`) | Not then: the `rage` condition's `onHit` (`data/moves.ts:14573`) runs through the `Hit` event, which skips a substitute's `null` target (`runMoveEffects`, `sim/battle-actions.ts:1255`) |
| Rage | 093 | Raised only by a foe's hit (`080:3328`, `pbIsOpposing?`) | By any other Pokémon's damaging move, an ally's included (`onHit`, `target !== source && move.category !== 'Status'`) |
| Rage | 093 | Stays on while its holder chooses Rage, through a miss and through a round it cannot move in (asleep, flinching, fully paralyzed), and comes off at the start of a round its holder chose another move, before anything moves (`084:3150`) | Comes off whenever its holder tries to move, before sleep, flinching and paralysis are checked (`onBeforeMovePriority: 100`, `data/moves.ts:14578`), and is put back only by a Rage that hits; until then a holder that chose another move keeps it |
| Present | 094 | Power 90, 140 or 200, 4, 3 and 1 times in 10 (`083:3888`) | 40, 80 or 120 at the same odds (`onModifyMove`) |
| Magnitude | 095 | Against a target in Dig under Grassy Terrain ×1: the terrain halves it against any target, after the doubling (`083:3940`, `083:3943`) | ×2: the terrain halves it only against a grounded target that is not semi-invulnerable (the Gen 7 mod's `grassyterrain`) |
| Natural Gift | 096 | Fails while a foe has Unnerve (`083:3963`); the berry goes only after the move dealt damage, in a test that reads `turneffects[PBEffects::TotalDamage]>0>0` (`083:4041`), which compares `true` or `false` with 0, a method Ruby does not define for them | No Unnerve test, the item ignored only through Klutz, Embargo or Magic Room (`ignoringItem`); the berry goes before the hit, whatever follows (`onPrepareHit`) |
| Electro Ball | 099 | 60 when the user is slower (`083:4090`) | 40 when the ratio is below 1 (`[40, 60, 80, 120, 150]`) |
| Heat Crash, Heavy Slam | 09B | No Minimize effect, as Dragon Rush's under 00F (`082:350`) | Double damage and no accuracy check against a Pokémon that used Minimize (flag `minimize`) |
| Helping Hand | 09C | Fails on a partner that chose no move, so one that switched in this round (`083:4144`), and on one already helped this round (`083:4146`) | Works on a partner that switched in this turn (`onTryHit`, `target.newlySwitched`); on one already helped, multiplies its ×1.5 by 1.5 again (`onRestart`) |
| Mud Sport, Water Sport | 09D, 09E | ×0.33 in the base power chain as a decimal, `(damagemult*0.33).round` (`082:1089`, `082:1094`, `082:1078`, `082:1083`), after Charge and before the terrains | ×1352/4096 (`chainModify([1352, 4096])`), at priority 1, after Charge (9) and the terrains (6). Alone both give 1352; after Charge the chain is 2703 in Z and 2704 in Showdown's, so Thunder Punch (75) under Mud Sport after Charge has power 49 in Z and 50 in Showdown's; with Magnet (`082:995`; priority 15 in Showdown's) and Electric Terrain, the sport's place alone gives 2433 in Z's order and 2434 in Showdown's. The package plays Showdown's ([Official Gen 7 Data → Z's Own Effects](../explanation/official-gen7-data.md#zs-own-effects), item 49) |
| Reflect, Light Screen | 0A2, 0A3 | A hit is weakened ×0.66, 2703/4096, in a double battle, first among the final multipliers (`082:1438`–`082:1452`); a confused Pokémon's hit on itself too | ×2732/4096 when `activePerHalf > 1`, else ×0.5 (`onAnyModifyDamage`); confusion damage runs no `ModifyDamage` |
| Secret Power | 0A4 | Under Misty Terrain lowers Special Attack only when it cannot (`083:4376`, `if !opponent.pbCanReduceStatStage?`), else plays the battle environment's effect; under Electric or Grassy Terrain the environment's effect when the status cannot land (`083:4366`, `083:4371`); under Psychic Terrain the environment's (`083:4381`) | Under a terrain only the terrain's: paralysis, sleep, −1 Special Attack or −1 Speed, at 30 (`onModifyMove`) |
| Lock-On, Mind Reader | 0A6 | Work again while the user's lock is on (`083:4475`); the lock is the target's, ends when it switches out and passes on with the user's Baton Pass (`080:365`, `080:367`) | Fail then (`onTryHit`, `source.volatiles['lockon']`); the lock is the user's, stays when the target switches out and does not pass on (`noCopy`) |
| Foresight, Odor Sleuth, Miracle Eye | 0A7, 0A8 | Fail only under Crafty Shield (`083:4498`, `083:4519`), so work on a target already identified, Foresight on one under Miracle Eye and back | Fail on a target already identified, Foresight on one under Miracle Eye and Miracle Eye on one under Foresight (`volatileStatus`; `onTryHit`) |
| Protect, Detect, Quick Guard, Wide Guard, Endure | 0AA, 0AB, 0AC, 0E8 | Each success in a row doubles the odds against the next Protect, Detect or Endure, 1/2, 1/4… (`083:4576`, `083:4622`, `083:4673`, `083:6683`; Quick Guard and Wide Guard roll none themselves, `083:4614`, `083:4665`, as in Showdown); Quick Guard's and Endure's lists of the moves that share the odds leave out Baneful Bunker (`083:4594`, `083:6656`), so after Baneful Bunker either starts the count again at 1 | Triples them, 1/3, 1/9… up to 1/729 (`stall`, `counter *= 3`), one count for all of them |
| Feint, Shadow Force, Phantom Force | 0AD, 0CD, 14D | After the hit, lift protection for the target alone and Crafty Shield from its side (`083:4694`, `083:5879`, `083:9515`) | Remove Quick Guard, Wide Guard and Crafty Shield from the target's side, its ally's cover with them, and reset the target's Protect odds (`breaksProtect`, `sim/battle-actions.ts`) |
| Sleep Talk | 0B4 | Calls Belch (`083:4910`), and draws only among the moves the user could choose (`083:4947`, `pbCanChooseMove?`: none kept out by Torment, Taunt, Imprison, a Choice item or Assault Vest, among others) | Never calls Belch (`nosleeptalk`); draws among every move but those flagged `nosleeptalk` and the charging moves, with no test of whether the user could choose it (`onHit`) |
| Assist | 0B5 | Never calls Razor Wind, Solar Beam, Solar Blade, Freeze Shock, Ice Burn, Sky Attack, Skull Bash or Metal Burst, and calls Baneful Bunker (`083:4968`, `083:5004`) | Calls those eight and never Baneful Bunker (`noassist`) |
| Disable | 0B9 | 5 rounds whether or not the target has moved yet (`083:5199`, counted down at `084:3929`) | 5, less one when the target has yet to move this turn (`onStart`) |
| Taunt | 0BA | 4 rounds (`083:5236`, `084:3899`) | 3, plus one when the target has already moved this turn (`onStart`) |
| Encore | 0BC | 4 rounds (`083:5312`, `084:3916`); takes hold of Assist, Me First, Metronome, Nature Power and Sleep Talk (`083:5280`) | 3, plus one when the target has already moved this turn; fails on those five (`failencore`) |
| Heal Block, Embargo | 0BB, 0F8 | Go through a substitute: neither class tests one (`083:5248`, `083:7317`) | Stopped by a substitute, having no `bypasssub` flag |
| Twineedle | 0BE | With Corrosion, poisons a target with no status without `pbCanPoison?`, as under 005 and 006 (`083:5356`) | Corrosion lifts only the Poison and Steel types' immunity |
| Triple Kick | 0BF | Rolls accuracy for each hit under Skill Link: the test reads `!attacker.hasWorkingAbility(:SKILLLINK) \|\| !attacker.hasWorkingItem(:LOADEDDICE)` (`083:5385`), true but for a holder of both | Skill Link drops the roll for each hit (`skilllink`, `delete move.multiaccuracy`) |
| The two-to-five-hit moves | 0C0 | 2, 3, 4 or 5 hits, 2, 2, 1 and 1 times in 6 (`083:5407`) | 35%, 35%, 15% and 15% (`sim/battle-actions.ts`, from Gen 5) |
| Solar Beam, Solar Blade | 0C4 | Halved under Strong Winds too, any weather but sun halving them (`083:5529`) | Halved only under rain, heavy rain, sand and hail (`onBasePower`) |
| Bide | 0D4 | A hit that takes no HP still makes its attacker the one Bide strikes: `pbOnDamageLost` records the attacker whatever the damage (`082:1722`–`1724`), so a hit on the user's substitute or on its Disguise does (`082:1565`, `082:1571`) | Only damage to the HP records its source: a substitute's hit never calls `damage`, and Disguise's `onDamage` returns 0, which stops the event before Bide's `onDamage` (`onDamagePriority: -101`, `data/moves.ts:1287`) |
| Wish | 0D7 | Half the user's maximum HP, rounded up (`083:6215`) | Rounded down (`source.maxhp / 2`, truncated by `heal`) |
| Synthesis, Moonlight, Morning Sun | 0D8 | A quarter under Strong Winds, as under any weather but sun (`083:6241`); 2/3, 1/4 and 1/2 of the maximum HP rounded down (`083:6240`) | A half under Delta Stream; ×2732/4096, ×0.25 and ×0.5 rounded half down (`modify(pokemon.maxhp, factor)`) |
| Absorb, Mega Drain, Giga Drain, Leech Life, Horn Leech, Drain Punch, Parabolic Charge, Dream Eater | 0DD, 0DE | Heal half the HP the hit took, rounded down: `hplost/2` is integer division, so the `.round` changes nothing (`083:6376`, `083:6406`) | Rounded half up (`Math.round(targetDamage * drain[0] / drain[1])`, `sim/battle.ts:2188`) |
| The draining moves into Liquid Ooze, the user with Magic Guard | 0DD, 0DE, 14F | The user loses the amount (`pbReduceHP`, `083:6378`, `083:6408`, `083:9595`) and the ooze message shows | Liquid Ooze deals the amount as the ability's damage (`onSourceTryHeal`, `this.damage`), which Magic Guard stops (`onDamage`, `effect.effectType !== 'Move'`); the heal is still cancelled, as the handler returns 0. On the pinned server a Magic Guard Clefable's Giga Drain into a Liquid Ooze Tentacruel loses and heals nothing |
| The draining moves knocking out a Liquid Ooze holder | 0DD, 0DE, 14F | The user is healed: `hasWorkingAbility` is false at 0 HP (`080:662`), so the test of Liquid Ooze fails (`083:6377`, `083:6407`, `083:9594`) | The user is hurt: `spreadDamage` drains before the holder faints (`sim/battle.ts:2189`), and the holder, at 0 HP but still active, keeps its `onSourceTryHeal`. On the pinned server a Clefable's Giga Drain that knocks out a 3-HP Liquid Ooze Tentacruel costs the Clefable 2 HP |
| The draining moves with Big Root | 0DD, 0DE, 14F | The heal ×1.3, rounded down (`(hpgain*1.3).floor`, `083:6381`, `083:6411`, `083:9598`) | ×5324/4096, rounded half down (`onTryHeal`, `chainModify([5324, 4096])`, applied by `modify`): a heal of 3 becomes 4, Z's 3, and one of 6 becomes 8, Z's 7. On the pinned server a Big Root Clefable's Giga Drain heals 4 from 6 HP taken, 8 from 12 and 6 from 10 |
| Heal Pulse | 0DF | With Mega Launcher, 3/4 of the maximum HP rounded down (`083:6443`, integer division before `.round`) | Rounded half down (`modify(target.baseMaxhp, 0.75)`) |
| Destiny Bond | 0E7 | Works when used again while the last is still on (`083:6642`) | Fails then (`onPrepareHit`, `removeVolatile('destinybond')`) |
| Knock Off | 0F0 | ×1.5 against a target with no item too: the test is only that the item is not one it cannot lose (`083:6897`), and `pbIsUnlosableItem` answers false for no item (`084:489`) | ×1.5 only when the target holds an item it can lose (`onBasePower`) |
| Bestow | 0F3 | Fails on a substitute (`083:7006`) | Goes through it (`bypasssub`) |
| Bug Bite, Pluck | 0F4 | The berry does nothing for a user with Klutz or under Embargo (`083:7048`) | The user eats it "even if the user's item is being ignored" (`singleEvent('Eat')`) |
| Incinerate | 0F5 | Burns the berry or gem past Sticky Hold (`083:7082`) | Sticky Hold keeps it (`takeItem`) |
| Recycle | 0F6 | Works while the user holds an item, replacing it (`083:7101`, `083:7108`) | Fails then (`pokemon.item`) |
| Brave Bird, Wood Hammer, Double-Edge, Volt Tackle, Flare Blitz | 0FB, 0FD, 0FE | Recoil of 1/3 of the damage, rounded (`083:7391`, `083:7440`, `083:7472`), so 117 for a hit of 350 | 33/100, rounded (`recoil`; `sim/battle-actions.ts`), so 116 |
| Grass Pledge, Fire Pledge, Water Pledge | 106, 107, 108 | Never combine: when the partner has chosen another Pledge, the user shows the waiting message and deals nothing, and the line meant to mark the partner compares instead of setting, `attacker.pbPartner.effects[PBEffects::FirstPledge]==@function` (`083:7767`, `083:7867`, `083:7967`); `FirstPledge` is set to nothing but 0 anywhere (`080:425`, `084:3334`), so the partner's Pledge, moved up, hits alone at 80 with its own type, and no sea of fire, swamp or rainbow forms. Were they to combine, ×2, so 160, with no STAB forced (`083:7706`, `083:7806`, `083:7906`) | The partner's Pledge combines: 150 power with STAB forced, Fire-type with Grass, Water-type with Fire, Grass-type with Water, setting a sea of fire or a swamp on the foes' side or a rainbow on the user's, for 4 turns (`basePowerCallback`; `onModifyMove`; the conditions' `duration: 4`) |
| Brick Break, Psychic Fangs | 10A | Clears Reflect and Light Screen on the foes' side in `pbEffect`, after the hit (`083:8014`–`083:8031`), so a miss, a type immunity or a stopped hit clears nothing; Light Screen's text says "Reflejo subió la Defensa…" (`083:8027`) | Clears Reflect, Light Screen and Aurora Veil on the target's side in `onTryHit`, after the invulnerability step and Protect and before the type immunity and accuracy steps (`hitStepTryHitEvent`) |
| Rapid Spin | 110 | Raises the user's Speed by 1 after a hit (`083:8191`) | No boost: the Gen 7 mod drops it (`secondary: undefined`), and the Gen 7 text names none; `@pkmn/dex` 0.10.11 keeps Gen 8's boost in its data |
| Rapid Spin | 110 | Clears nothing when its hit takes only a substitute's HP: `pbEffectAfterHit` runs only when the round's total damage is above 0 (`083:8189`), and a hit on a substitute adds none (`082:1565`, `080:3205`) | Frees the user from Leech Seed and binding and clears Spikes, Toxic Spikes, Stealth Rock and Sticky Web on a substitute's hit too (`onAfterSubDamage`, `data/moves.ts:14724`) |
| Rapid Spin | 110 | Clears nothing on a hit a Disguise takes: the Disguise sets the hit's damage to 0 (`082:1568`–`1571`), so the round's total damage stays 0 and `pbEffectAfterHit` returns (`083:8189`) | Clears on that hit too: the Disguise's `onDamage` returns 0, which still counts as a hit, so `onAfterHit` runs (`sim/battle-actions.ts:1174`, `:1186`) |
| Future Sight, Doom Desire | 111 | Fails when its user has fainted by the time it lands: a party member at 0 HP gets no stand-in (`084:3546`, `084:3553`) | Still hits, its source the user whether fainted or not (`futuremove`'s `onEnd`); cancelled when the target has fainted or is its own user |
| Spit Up | 113 | Lowers what Stockpile raised and ends it only after it dealt damage (`083:8318`); a miss or a failure clears only the count (`080:3183`), so the Defense and Special Defense stay raised | Ends Stockpile, lowering what it raised, whatever the outcome (`onAfterMove`, `removeVolatile('stockpile')`) |
| Swallow | 114 | 1/4 of the maximum HP for one stockpile, rounded down (`083:8362`); at full HP with neither stat raised by Stockpile, fails and keeps the stockpile (`083:8368`–`8370`) | Rounded half down (`modify(pokemon.maxhp, 0.25)`), so 76 rather than 75 for a maximum of 303; a failed heal still ends Stockpile (the Gen 7 mod's `onHit`) |
| Sucker Punch | 116 | Fails against a target that chose Me First, a status move (`083:8428`), so the Me First exception at `083:8429` never applies; hits a target that must recharge, which keeps its last round's choice, its attack (`084:934`) | Me First counts as an attack (`onTry`, `move.id !== 'mefirst'`); fails against a target that must recharge (`onTry`, `target.volatiles['mustrecharge']`) |
| Rage Powder | 117 | Draws every foe's single-target move, as Follow Me (`080:2549`–`2554`, no powder test) | Does not draw a foe immune to powder: a Grass type, Overcoat or Safety Goggles (`onFoeRedirectTarget`, `runStatusImmunity('powder')`) |
| Gravity | 118 | −2 to the target's evasion stage (`082:619`), clamped at −6 with the target's own and set to 0 under Foresight, Miracle Eye, Chip Away or an Unaware user (`082:620`–`626`), so then no effect | ×6840/4096 on the accuracy whatever the stages (`onModifyAccuracy`) |
| Telekinesis | 11A | Works on any target not under Ingrain, Smack Down or Telekinesis (`083:8532`) | Fails on Diglett, Dugtrio, Sandygast, Palossand and Mega Gengar (the condition's `onStart`) |
| Smack Down, Thousand Arrows | 11C | ×2 against a target in Fly or Bounce (`083:8564`–`8569`); grounds every target it damages but one behind a substitute or under Roost (`083:8576`–`8578`), so Magnet Rise and Telekinesis then fail on it (`083:8507`, `083:8532`) | No ×2; grounds only a Flying type, a Levitate holder, or one under Magnet Rise, Telekinesis, Fly or Bounce, not one holding an Iron Ball or under Ingrain or Gravity (`smackdown`'s `onStart`) |
| Thousand Arrows | 11C | Against a Flying type, Flying's part counts ×1 and the other type still counts (`082:545`–`549`): ×0.5 on a Grass/Flying target, ×2 on Rock/Flying | Neutral on an ungrounded Flying type whatever its other type (`onEffectiveness`) |
| After You, Quash | 11D, 11E | Work in a single battle (`083:8604`, `083:8629`); several quashed Pokémon move in Speed order (`084:3306`–`3311`) | Fail in a single battle (`activePerHalf === 1`); quashed Pokémon move in the order they were quashed (the Gen 7 mod's `onHit`) |
| Last Resort | 125 | Counts only the user's other moves (`083:8774`), so works when called through Assist or Metronome by a user that has used all its own | Fails unless the user knows Last Resort (`onTry`, `hasLastResort`) |
| Diamond Storm | 136 | 01D's added effect, +1 Defense at 50, rolled for each target hit (`083:8841`, `083:881`–`884`) | +2 Defense at 50, rolled once per move (`self`, `def: 2`) |
| Venom Drench | 140 | Lowers Attack, Special Attack and Speed of both foes, poisoned or not: `next if !i.status==PBStatuses::POISON` reads `(!i.status)==POISON`, always false (`083:9113`) | Only a target that is poisoned or badly poisoned (`onHit`) |
| Trick-or-Treat, Forest's Curse | 142, 143 | Fail on a Multitype holder (`083:9180`, `083:9210`) | No ability or species test (`addType`) |
| Forest's Curse | 143 | Fails on a target under Leech Seed (`083:9205`) | No such test (`onHit`) |
| Flying Press | 144 | Usable under Gravity: the class has no `unusableInGravity?` (`083:9229`; `082:230`, `080:2990`) | Not usable under Gravity (flag `gravity`); the package plays Gen 7's, reading `gravity` from `official.json` ([Official Gen 7 Data → Z's Own Effects](../explanation/official-gen7-data.md#zs-own-effects), item 57) |
| Flying Press | 144 | Flying's effectiveness is a damage multiplier, ×mult/8 (`083:9230`–`9235`), so Expert Belt, Tinted Lens, Filter, Solid Rock and the effectiveness message read Fighting's alone | Flying's effectiveness is part of the move's (`onEffectiveness`, `typeMod + getEffectiveness('Flying', type)`) |
| King's Shield, Spiky Shield, Baneful Bunker | 14B, 14C, 903 | Each success in a row doubles the odds against the next, 1/2, 1/4… (`083:9428`, `083:9475`, `083:10345`), sharing the count with each other and 0AA, 0AB, 0AC and 0E8 | Triple them, one count for all (`stallingMove`, `stall`) |
| King's Shield | 14B | A contact move it stops lowers the attacker's Attack by 1 (`080:2830`) | By 2 (the Gen 7 mod's `kingsshield`, `boost({atk: -2})`) |
| Spiky Shield | 14C | Takes 1/8 of the attacker's maximum HP through a Magic Guard too, through `pbReduceHP` (`080:2842`) | Magic Guard prevents it (`this.damage`; `magicguard`'s `onDamage`) |
| Phantom Force | 14D | Double damage and no miss against a Pokémon that used Minimize (`083:9522`, `083:9523`, `tramplesMinimize?`) | No Minimize effect from Gen 7 (no `minimize` flag) |
| Draining Kiss, Oblivion Wing | 14F | 3/4 of the HP the hit took, rounded down: `hplost*3/4` is integer division, so the `.round` changes nothing (`083:9593`) | Rounded half up (`Math.round`, `sim/battle.ts:2188`) |
| Fell Stinger | 150 | +2 Attack on a knockout (`083:9620`) | +3 (`onAfterMoveSecondarySelf`) |
| Parting Shot | 151 | Switches the user out even when neither stat drops, Soundproof included (`083:9640`, `083:9642`, `083:9645`, `083:9652`) | No switch when neither stage changes (`onHit`, `delete move.selfSwitch`); Soundproof makes it fail |
| Grassy Terrain | 155 | Heals 1/16 at the end of the round any Pokémon not airborne, one in Dig or Dive included (`084:3688`) | Only a grounded Pokémon that is not semi-invulnerable (`onResidual`) |
| Misty Terrain | 156 | Does not stop confusion: `pbCanConfuse?` has no terrain test (`081:531`) | Stops confusion on a grounded Pokémon that is not semi-invulnerable (`onTryAddVolatile`) |
| Misty Terrain | 156 | Halves a Dragon-type move against a semi-invulnerable target that is not airborne too, as Twister against a Pokémon in Bounce that is not Flying-type: the test is `isAirborne?` alone (`082:1106`) | Not against a semi-invulnerable target (`mistyterrain`'s `onBasePower`, `defender.isSemiInvulnerable()`). The package plays Showdown's ([Official Gen 7 Data → Z's Own Effects](../explanation/official-gen7-data.md#zs-own-effects), item 24) |
| Psychic Terrain | 905 | Stops a priority move against any grounded target, an ally included (`080:2787`) | Not against an ally or a semi-invulnerable target (`onTryHit`, `target.isAlly(source)`) |
| Strength Sap | 902 | Heals with the target's Attack at −6 (`083:10289`) | Fails then (`onHit`, `target.boosts.atk === -6`) |
| Strength Sap, Tearful Look, Toxic Thread | 902, CF14, 1B9 | Lower the target's stats with the target as its own attacker (`083:10291`, `083:9914`, `083:9918`, `083:10726`, `083:10744`), so `pbCanReduceStatStage?`'s self-drop path skips the substitute, Mist, Clear Body, White Smoke, Hyper Cutter and Flower Veil (`081:793`, `081:805`), and Defiant and Competitive never trigger | The user is the source: those stop the drop, a substitute stops these status moves, and Defiant and Competitive trigger |
| Toxic Thread | 1B9 | −2 Speed (`083:10726`, `083:10744`) | −1 (`boosts: {spe: -1}`) |
| Toxic Thread | 1B9 | With Corrosion, poisons a target with no status without `pbCanPoison?`, as under 005 and 006 (`083:10728`, `083:10747`) | Corrosion lifts only the Poison and Steel types' immunity |
| Aurora Veil | 927 | Sets Reflect and Light Screen, each only when it is not up (`083:10526`, `083:10528`), for 5 turns: the Light Clay test that follows reads the 5 just set, so never gives 8 (`083:10527`, `083:10529`); an active one keeps its fewer turns left, Brick Break and Defog remove them as screens, and the move never fails for being up already | Its own side condition, 5 turns or 8 with Light Clay, apart from Reflect and Light Screen; fails outside hail, as Z's does (`083:10521`), and while Aurora Veil is up (`auroraveil`). The damage reduction and its exceptions match Z's screens |
| Spirit Shackle | E01 | The package's class, at the effect chance of 100: traps the target as an added effect ([Official Gen 7 Data → Z's Own Effects](../explanation/official-gen7-data.md#zs-own-effects), item 23). Z as shipped has it on 000 at chance 0: plain damage (`083:111`) | Traps the target while the user stays in (`secondary` at 100, the `trapped` volatile) |
| Pollen Puff | E02 | The package's class: on an ally, heals half its maximum HP, rounded down, instead of damage, and fails under Heal Block ([Official Gen 7 Data → Z's Own Effects](../explanation/official-gen7-data.md#zs-own-effects), item 23). Z as shipped has it on 000: damages an ally as any target (`083:111`) | On an ally, heals half its maximum HP, rounded down, instead of damage, and fails under Heal Block (the Gen 7 mod's `onHit`, `Math.floor(target.baseMaxhp * 0.5)`; `onTryMove`, `source.volatiles['healblock']`) |

### Flags, Targets and Critical-Hit Ratios

Compared on 2026-12-12, for the 624 Gen 1–7 moves Z holds: each move's flags, contact (`a`) under [Contact](#contact), and its target, in `PBS/moves.txt`, against `@pkmn/dex`'s Gen 7 move at the version the cross-check reads: its `flags`, `critRatio`, `willCrit` and `target`. `Data/moves.dat`, read with `PBMoveData`'s record layout (`064_PBMove.rb:41`), matches `PBS/moves.txt`'s function code, target and flags for every move. The package sets an official move's function code, power, type, category, accuracy, PP, effect chance and priority (`z_official.rb`'s `apply_move`), and its target from `@pkmn/dex`'s `target`, or its `nonGhostTarget` where it has one, with `target` then the target a Ghost-type user's use takes (`target` and `ghost_target` in `official.json`, read by `apply_move` and `pbTarget`; [Official Gen 7 Data → Z's Own Effects](../explanation/official-gen7-data.md#zs-own-effects), item 44); a move whose `target` is none keeps Z's own. It sets or clears its flags (`apply_flags`): `a` from `contact` and `g` from `defrost`; `b`, `c`, `d`, `e`, `i`, `j`, `k`, `l`, `m` and `n` from `move_flags`' `protect`, `reflectable`, `snatch`, `mirror`, `bite`, `punch`, `sound`, `powder`, `pulse` and `bullet`; `h` from `high_critical_moves`; and `f` from `kings_rock_moves`; and Struggle's class, whose flags Z sets to 0, takes its contact, protect and King's Rock flags ([Official Gen 7 Data → Z's Own Effects](../explanation/official-gen7-data.md#zs-own-effects), items 22, 41, 42 and 43). The tables below, their "In Z" columns included, describe Z as shipped. Line numbers as under [Effect Classes](#effect-classes), with `064:n` and `085:n` in `064_PBMove.rb` and `085_PokeBattle_AI.rb`.

| Z flag | Z's test (`082_PokeBattle_Move.rb`) | Read by | Gen 7 |
|--------|-------------------------------------|---------|-------|
| `a` | `isContactMove?` (`082:234`) | Tough Claws (`082:889`), Fluffy (`082:1476`), the contact abilities and items on a hit (`080:1522`), King's Shield, Spiky Shield and Baneful Bunker (`080:2829`, `:2840`, `:2854`); in the package, Fluffy, Tough Claws, Pickpocket and the abilities it plays on a contact hit too, all through `isContactMove?` | `contact` |
| `b` | `canProtectAgainst?` (`082:238`) | Protect, Detect, Quick Guard, Mat Block, King's Shield, Spiky Shield, Baneful Bunker (`080:2762`–`2849`) | `protect` |
| `c` | `canMagicCoat?` (`082:242`) | Magic Coat and Magic Bounce (`080:2583`) | `reflectable` |
| `d` | `canSnatch?` (`082:246`) | Snatch, on a move with no target (`080:2451`) and one with a target (`080:2565`) | `snatch` |
| `e` | `canMirrorMove?` (`082:250`), which nothing calls | Mirror Move, from the move data (`083:4710`) | `mirror` |
| `f` | `canKingsRock?` (`082:254`) | King's Rock and Razor Fang (`080:3286`) | No flag: Gen 7's King's Rock and Razor Fang add a 10% flinch to every move whose `category` is not Status, unless one of its `secondaries` already flinches (`data/items.ts`, `kingsrock` and `razorfang`, which the Gen 7 and Gen 8 mods do not change) |
| `g` | `canThawUser?` (`082:258`) | The AI alone in Z as shipped (`085:2762`, `:2767`); in the package, freeze too, and the package sets it from `defrost` | `defrost` |
| `h` | `hasHighCriticalRate?` (`082:262`) | One critical-hit stage more (`082:706`) | `critRatio` 2 |
| `i` | `isBitingMove?` (`082:266`) | Strong Jaw (`082:842`) | `bite` |
| `j` | `isPunchingMove?` (`082:270`) | Iron Fist (`082:810`) | `punch` |
| `k` | `isSoundBased?` (`082:274`) | The substitute (`082:363`), Soundproof (`080:2626`), Parting Shot (`083:9639`) | `sound` |
| `l` | `isPowderMove?` (`082:278`) | Grass types, Overcoat and Safety Goggles (`080:2862`) | `powder` |
| `m` | `isPulseMove?` (`082:282`) | Mega Launcher (`082:845`) | `pulse` |
| `n` | `isBombMove?` (`082:286`) | Bulletproof (`082:489`) | `bullet` |

Liquid Voice already reads `@pkmn/dex`'s `sound` and not `k` ([Official Gen 7 Data → Z's Own Effects](../explanation/official-gen7-data.md#zs-own-effects)). The AI's reads of the flags are left out of the table but for `g`, which nothing else reads. Z's own items and abilities that read these flags (`ARMAZONDEFAUCES`, `CANONDEMANO`, `PENETRANTE`, `VOZVALQUIRIA`, Punk Rock) are not compared.

These differ, but for `a` and `f`, below. `j` matches for every move.

| Move | Z name | Z flag | Gen 7 | In Z |
|------|--------|--------|-------|------|
| Memento | `MEMENTO` | `b` not set | `protect` set | Protect and the other protections (`080:2762`–`2849`) do not stop it |
| Bestow | `BESTOW` | `b` set | `protect` not set | Protect and the other protections (`080:2762`–`2849`) stop it |
| Block | `BLOCK` | `b` set | `protect` not set | Protect and the other protections (`080:2762`–`2849`) stop it |
| Mean Look | `MEANLOOK` | `b` set | `protect` not set | Protect and the other protections (`080:2762`–`2849`) stop it |
| Roar | `ROAR` | `b` set | `protect` not set | Protect and the other protections (`080:2762`–`2849`) stop it |
| Whirlwind | `WHIRLWIND` | `b` set | `protect` not set | Protect and the other protections (`080:2762`–`2849`) stop it |
| Trick-or-Treat | `TRICKORTREAT` | `c` not set | `reflectable` set | Magic Coat and Magic Bounce (`080:2583`) do not reflect it |
| Confide | `CONFIDE` | `c` not set | `reflectable` set | Magic Coat and Magic Bounce (`080:2583`) do not reflect it |
| Aqua Ring | `AQUARING` | `d` not set | `snatch` set | Snatch (`080:2451`) does not take it |
| Misty Terrain | `MISTYTERRAIN` | `d` set | `snatch` not set | Snatch (`080:2451`) takes it |
| Trick-or-Treat | `TRICKORTREAT` | `d` set | `snatch` not set | Snatch (`080:2565`) takes it |
| Chatter | `CHATTERI` | `e` not set | `mirror` set | Mirror Move (`083:4710`) fails on it |
| Feather Dance | `FEATHERDANCE` | `e` not set | `mirror` set | Mirror Move (`083:4710`) fails on it |
| Feint | `FEINT` | `e` not set | `mirror` set | Mirror Move (`083:4710`) fails on it |
| Belch | `BELCH` | `e` set | `mirror` not set | Mirror Move (`083:4710`) copies it |
| Trick-or-Treat | `TRICKORTREAT` | `e` not set | `mirror` set | Mirror Move (`083:4710`) fails on it |
| Venom Drench | `VENOMDRENCH` | `e` not set | `mirror` set | Mirror Move (`083:4710`) fails on it |
| Eerie Impulse | `EERIEIMPULSE` | `e` not set | `mirror` set | Mirror Move (`083:4710`) fails on it |
| Noble Roar | `NOBLEROAR` | `e` not set | `mirror` set | Mirror Move (`083:4710`) fails on it |
| Strength Sap | `STRENGTHSAP` | `e` not set | `mirror` set | Mirror Move (`083:4710`) fails on it |
| Steam Eruption | `STEAMERUPTION` | `g` not set | `defrost` set | In Z as shipped, nothing: only the AI reads it (`085:2762`, `:2767`); the package sets it and plays the thaw |
| Burn Up | `BURNUP` | `g` not set | `defrost` set | In Z as shipped, nothing: only the AI reads it (`085:2762`, `:2767`); the package sets it and plays the thaw |
| Bug Bite | `BUGBITE` | `i` set | `bite` not set | Strong Jaw (`082:842`) raises its power ×1.5 |
| Heal Order | `HEALORDER` | `i` set | `bite` not set | Nothing official: a status move, which Strong Jaw's power test (`082:842`) never reaches |
| Roost | `ROOST` | `i` set | `bite` not set | Nothing official: a status move, which Strong Jaw's power test (`082:842`) never reaches |
| Ingrain | `INGRAIN` | `i` set | `bite` not set | Nothing official: a status move, which Strong Jaw's power test (`082:842`) never reaches |
| Synthesis | `SYNTHESIS` | `i` set | `bite` not set | Nothing official: a status move, which Strong Jaw's power test (`082:842`) never reaches |
| Milk Drink | `MILKDRINK` | `i` set | `bite` not set | Nothing official: a status move, which Strong Jaw's power test (`082:842`) never reaches |
| Moonlight | `MOONLIGHT` | `i` set | `bite` not set | Nothing official: a status move, which Strong Jaw's power test (`082:842`) never reaches |
| Morning Sun | `MORNINGSUN` | `i` set | `bite` not set | Nothing official: a status move, which Strong Jaw's power test (`082:842`) never reaches |
| Recover | `RECOVER` | `i` set | `bite` not set | Nothing official: a status move, which Strong Jaw's power test (`082:842`) never reaches |
| Slack Off | `SLACKOFF` | `i` set | `bite` not set | Nothing official: a status move, which Strong Jaw's power test (`082:842`) never reaches |
| Soft-Boiled | `SOFTBOILED` | `i` set | `bite` not set | Nothing official: a status move, which Strong Jaw's power test (`082:842`) never reaches |
| Swallow | `SWALLOW` | `i` set | `bite` not set | Nothing official: a status move, which Strong Jaw's power test (`082:842`) never reaches |
| Wish | `WISH` | `i` set | `bite` not set | Nothing official: a status move, which Strong Jaw's power test (`082:842`) never reaches |
| Heal Pulse | `HEALPULSE` | `i` set | `bite` not set | Nothing official: a status move, which Strong Jaw's power test (`082:842`) never reaches |
| Healing Wish | `HEALINGWISH` | `i` set | `bite` not set | Nothing official: a status move, which Strong Jaw's power test (`082:842`) never reaches |
| Lunar Dance | `LUNARDANCE` | `i` set | `bite` not set | Nothing official: a status move, which Strong Jaw's power test (`082:842`) never reaches |
| Rest | `REST` | `i` set | `bite` not set | Nothing official: a status move, which Strong Jaw's power test (`082:842`) never reaches |
| Shore Up | `SHOREUP` | `i` set | `bite` not set | Nothing official: a status move, which Strong Jaw's power test (`082:842`) never reaches |
| Aromatherapy | `AROMATHERAPY` | `k` set | `sound` not set | Nothing: a move with no target (`080:3684`) reaches neither Soundproof's test (`080:2626`) nor the substitute (`082:363`) |
| Heal Bell | `HEALBELL` | `k` not set | `sound` set | Nothing: a move with no target (`080:3684`) reaches neither Soundproof's test (`080:2626`) nor the substitute (`082:363`) |
| Rage Powder | `RAGEPOWDER` | `l` not set | `powder` set | Nothing: a move with no target (`080:3684`) never reaches the powder test (`080:2862`) |
| Magnet Rise | `MAGNETRISE` | `l` set | `powder` not set | Nothing: a move with no target (`080:3684`) never reaches the powder test (`080:2862`) |
| Cotton Spore | `COTTONSPORE` | `l` not set | `powder` set | Grass types, Overcoat and Safety Goggles (`080:2862`) do not stop it |
| Leech Seed | `LEECHSEED` | `l` set | `powder` not set | Overcoat and Safety Goggles stop it (`080:2862`); a Grass type is immune either way |
| Splash | `SPLASH` | `l` set | `powder` not set | Nothing: a move with no target (`080:3684`) never reaches the powder test (`080:2862`) |
| Telekinesis | `TELEKINESIS` | `l` set | `powder` not set | Grass types, Overcoat and Safety Goggles stop it (`080:2862`) |
| Heal Pulse | `HEALPULSE` | `m` not set | `pulse` set | Nothing: its class tests Mega Launcher itself (`083:6443`) |
| Flash Cannon | `FLASHCANNON` | `m` set | `pulse` not set | Mega Launcher (`082:845`) raises its power ×1.5 |
| Origin Pulse | `ORIGINPULSE` | `m` not set | `pulse` set | Mega Launcher (`082:845`) does not raise its power |
| Barrage | `BARRAGE` | `n` not set | `bullet` set | Bulletproof (`082:489`) does not stop it |
| Pollen Puff | `BOLADEPOLEN` | `n` not set | `bullet` set | Bulletproof (`082:489`) does not stop it |
| Twineedle | `TWINEEDLE` | `h` set | `critRatio` 1 | One critical-hit stage more (`082:706`) |
| Drill Peck | `DRILLPECK` | `h` set | `critRatio` 1 | One critical-hit stage more (`082:706`) |
| Spirit Shackle | `SPIRITSHACKLE` | `h` set | `critRatio` 1 | One critical-hit stage more (`082:706`) |

**King's Rock and Razor Fang (`f`)** differ on 115 moves. Z rolls them, after any damage (`080:3281`), on 17 moves that Gen 7's do not: Dark Pulse (`DARKPULSE`), Dragon Rush (`DRAGONRUSH`), Twister (`TWISTER`), Thunder Fang (`THUNDERFANG`), Rolling Kick (`ROLLINGKICK`), Fire Fang (`FIREFANG`), Sky Attack (`SKYATTACK`), Air Slash (`AIRSLASH`), Ice Fang (`ICEFANG`), Snore (`SNORE`), Zen Headbutt (`ZENHEADBUTT`), Iron Head (`IRONHEAD`), Waterfall (`WATERFALL`), Zing Zap (`ELECTROPUNZADA`), Parting Shot (`PARTINGSHOT`), Noble Roar (`NOBLEROAR`), Double Iron Bash (`DOUBLEIRONBASH`). Of these, Parting Shot and Noble Roar are status moves and deal no damage, so nothing rolls; Double Iron Bash plays the package's class E00, whose `canKingsRock?` is false (`z_official.rb`'s `define_moves`); the other 14 roll King's Rock on top of their own flinch. Z does not roll them on 98 damaging moves on which Gen 7's do: Bug Buzz (`BUGBUZZ`), Struggle Bug (`STRUGGLEBUG`), Twineedle (`TWINEEDLE`), Leech Life (`LEECHLIFE`), Crunch (`CRUNCH`), Pursuit (`PURSUIT`), Thief (`THIEF`), Knock Off (`KNOCKOFF`), Dragon Tail (`DRAGONTAIL`), Thunder (`THUNDER`), Zap Cannon (`ZAPCANNON`), Thunderbolt (`THUNDERBOLT`), Spark (`SPARK`), Thunder Shock (`THUNDERSHOCK`), Focus Punch (`FOCUSPUNCH`), Focus Blast (`FOCUSBLAST`), Superpower (`SUPERPOWER`), Dynamic Punch (`DYNAMICPUNCH`), Circle Throw (`CIRCLETHROW`), Rock Smash (`ROCKSMASH`), Counter (`COUNTER`), Final Gambit (`FINALGAMBIT`), Fire Blast (`FIREBLAST`), Heat Wave (`HEATWAVE`), Inferno (`INFERNO`), Sacred Fire (`SACREDFIRE`), Flamethrower (`FLAMETHROWER`), Blaze Kick (`BLAZEKICK`), Flame Wheel (`FLAMEWHEEL`), Ember (`EMBER`), Incinerate (`INCINERATE`), Chatter (`CHATTERI`), Shadow Ball (`SHADOWBALL`), Lick (`LICK`), Energy Ball (`ENERGYBALL`), Giga Drain (`GIGADRAIN`), Horn Leech (`HORNLEECH`), Leaf Tornado (`LEAFTORNADO`), Mega Drain (`MEGADRAIN`), Absorb (`ABSORB`), Mud-Slap (`MUDSLAP`), Fissure (`FISSURE`), Blizzard (`BLIZZARD`), Ice Beam (`ICEBEAM`), Aurora Beam (`AURORABEAM`), Glaciate (`GLACIATE`), Icy Wind (`ICYWIND`), Powder Snow (`POWDERSNOW`), Sheer Cold (`SHEERCOLD`), Hyper Voice (`HYPERVOICE`), Body Slam (`BODYSLAM`), Tri Attack (`TRIATTACK`), Crush Claw (`CRUSHCLAW`), Relic Song (`RELICSONG`), Dizzy Punch (`DIZZYPUNCH`), Facade (`FACADE`), Secret Power (`SECRETPOWER`), Covet (`COVET`), Smelling Salts (`SMELLINGSALT`), Feint (`FEINT`), Constrict (`CONSTRICT`), Guillotine (`GUILLOTINE`), Horn Drill (`HORNDRILL`), Natural Gift (`NATURALGIFT`), Present (`PRESENT`), Super Fang (`SUPERFANG`), Sludge Wave (`SLUDGEWAVE`), Sludge Bomb (`SLUDGEBOMB`), Sludge (`SLUDGE`), Poison Fang (`POISONFANG`), Acid (`ACID`), Acid Spray (`ACIDSPRAY`), Smog (`SMOG`), Poison Sting (`POISONSTING`), Dream Eater (`DREAMEATER`), Future Sight (`FUTURESIGHT`), Psychic (`PSYCHIC`), Luster Purge (`LUSTERPURGE`), Mist Ball (`MISTBALL`), Psybeam (`PSYBEAM`), Confusion (`CONFUSION`), Mirror Coat (`MIRRORCOAT`), Ancient Power (`ANCIENTPOWER`), Rock Tomb (`ROCKTOMB`), Doom Desire (`DOOMDESIRE`), Iron Tail (`IRONTAIL`), Metal Claw (`METALCLAW`), Metal Burst (`METALBURST`), Water Spout (`WATERSPOUT`), Bubble Beam (`BUBBLEBEAM`), Octazooka (`OCTAZOOKA`), Bubble (`BUBBLE`), Belch (`BELCH`), Boomburst (`BOOMBURST`), Freeze-Dry (`FREEZEDRY`), Parabolic Charge (`PARABOLICCHARGE`), Pollen Puff (`BOLADEPOLEN`), Psychic Fangs (`PSICOCOLMILLO`).

**Critical-hit ratios** differ only by `h`, in the table above: the 20 moves with Gen 7's `critRatio` 2 all carry `h`, and none has a higher one. Storm Throw and Frost Breath, Gen 7's two moves with `willCrit`, play 0A0, whose class always lands a critical hit (`083:4278`), and no other official move plays a class that does.

**Targets.** Z's target is a `PBTargets` value (`077_PBTargets.rb`); `pbFindUser` turns it into the battlers the move hits (`080:2390`). Each Showdown target was paired with the value Z's code plays the same way:

| Showdown target | Z | Moves | What Z's code does with it |
|-----------------|---|-------|----------------------------|
| `normal`, `any` | `SingleNonUser` (00) | 423, 23 | The chosen battler, or a random foe when none is chosen (`080:2396`) |
| `adjacentFoe` | `SingleOpposing` (400) | 1 | As `SingleNonUser` (`080:2409`) |
| `randomNormal` | `RandomOpposing` (02) | 4 | A random foe (`080:2424`) |
| `allAdjacentFoes` | `AllOpposing` (04) | 35 | Both foes (`080:2426`, `:3701`) |
| `allAdjacent` | `AllNonUsers` (08) | 15 | Every other battler (`080:2429`) |
| `adjacentAlly` | `Partner` (100) | 1 | The ally (`080:2440`) |
| `adjacentAllyOrSelf` | `UserOrPartner` (200) | 1 | The user or the ally (`080:2433`) |
| `self`, `scripted`, `allySide`, `allyTeam`, `foeSide`, `all` | any of `NoTarget` (01), `User` (10), `UserSide` (20), `BothSides` (40), `OpposingSide` (80) | 114 | No target: `pbFindUser`'s last branch (`080:2443`) calls the move's own `pbAddTarget`, empty (`082:1696`) but for Counter, Mirror Coat, Metal Burst and Bide, which pick their foe (`083:3147`, `:3174`, `:3201`, `:6121`), and the move runs with no target (`080:3684`); its class plays its effect. What a move with no target skips, Pressure and Magic Bounce, is under [Ability Effects](#ability-effects) |

Within that last row Z's values do not follow Showdown's split: Z gives `User` (10) to 78 of the 80 `self` moves; `UserSide` (20) to Sunny Day, Hail, Haze, Perish Song, Gravity, Magic Room, Trick Room, Wonder Room, Sandstorm, Rain Dance, Water Sport and Aurora Veil; `BothSides` (40) to Quick Guard, Tailwind, Mist, Lucky Chant, Safeguard, Light Screen, Reflect, Wide Guard, Aromatherapy, Heal Bell and Mud Sport; `OpposingSide` (80) to Spikes, Toxic Spikes, Stealth Rock and Sticky Web; and `NoTarget` (01) to Counter, Mirror Coat, Metal Burst, Metronome, Sleep Talk, Psychic Terrain, Misty Terrain, Electric Terrain and Grassy Terrain. Only the AI tells them apart (`085:1766`, `:1768`, `:3899`). These play differently from Gen 7's, all in a double battle alone:

- **Cotton Spore (`COTTONSPORE`), Razor Wind (`RAZORWIND`), Venom Drench (`VENOMDRENCH`) and Thousand Arrows (`MILFLECHAS`)** are `SingleNonUser` (00) in Z, so they hit the one foe chosen, and Wide Guard (`080:2798`) does not stop Razor Wind or Thousand Arrows; Gen 7's are `allAdjacentFoes` and hit both foes.
- **Curse**, used by a Ghost type, hits the foe opposite the user (`080:2475`, `OppositeOpposing`); Gen 7's hits the foe chosen (`normal`, the Gen 7 mod), or a random one when none is (the Gen 8 mod's `onModifyMove`). Used by any other type, it has no target, as Gen 7's `self`.
- **Nature Power** is `NoTarget` (01), so the move it calls gets no target (`083:4887`) and a single-target one hits a random foe; Gen 7's is `normal`, and the move it calls hits the foe chosen.

Struggle is `SingleNonUser` (00) where Gen 7's is `randomNormal`, but Z never gives it a target (`084:1116`), so it hits a random foe as Gen 7's does.

**Substitute, Gravity and Heal Block.** Compared on 2026-12-13, for the same 624 moves on the function codes `official.json` gives them: whether each goes past a substitute, is unusable under Gravity and is stopped by Heal Block in Z, against `@pkmn/dex`'s Gen 7 `bypasssub`, `gravity` and `heal`, which Z has no flag for, as the pinned server's `substitute`, `gravity` and `healblock` conditions read them. Showdown's substitute stops a move at a target other than its user unless the move has `bypasssub` or its user's Infiltrator sets `infiltrates` (`onTryPrimaryHit`): a damaging move hits the substitute, and a status move fails. Z decides it in code. A damaging move's damage goes to the substitute unless `ignoresSubstitute?` is true (`082:1551`): for a sound move (`k`) or an Infiltrator user (`082:361`). A status move is stopped only where its class tests the substitute itself, or calls `pbCanSleep?`, `pbCanPoison?`, `pbCanBurn?`, `pbCanParalyze?`, `pbCanFreeze?`, `pbCanConfuse?` or `pbCanReduceStatStage?`, which test it through the same `ignoresSubstitute?` (`081:14`, `:123`, `:248`, `:339`, `:426`, `:537`, `:806`). Of the 410 damaging moves, the 11 with `bypasssub` are the 11 Z flags `k` (Bug Buzz, Snarl, Chatter, Hyper Voice, Uproar, Relic Song, Round, Echoed Voice, Snore, Boomburst, Disarming Voice), so they match. Of the 104 status moves with a target, 36 have `bypasssub`. The 110 with no target never reach the substitute in either game, but by a test of their own, as Aromatherapy's under [Effect Classes](#effect-classes). Gravity stops, at use, a move whose class answers `unusableInGravity?` (`080:2990`), and Heal Block one whose class answers `isHealingMove?` (`080:3000`). Neither is tested at the choice: Z's `pbCanChooseMove?` (`084:962`) tests neither, so a Pokémon under Gravity or Heal Block can choose such a move and loses its turn to Z's message. Showdown's `onDisableMove` also takes the move out of the choice, so a Pokémon left with no other move uses Struggle. Of the moves Z holds, the 8 flagged `gravity` (Magnet Rise, High Jump Kick, Jump Kick, Fly, Bounce, Splash, Telekinesis, Flying Press) and the 27 flagged `heal` are the ones Gravity and Heal Block stop in Z, but for Flying Press, which Z's class 144 leaves usable, and Aqua Ring and Ingrain, in the rows below, which Heal Block stops too. [Effect Classes](#effect-classes) already holds the differences of Heal Block, Embargo and Bestow at a substitute, of Strength Sap, Tearful Look and Toxic Thread, whose stat drop goes past one, and of Flying Press under Gravity, each of which the package already plays as Gen 7's, its classes patched in its own code ([Official Gen 7 Data → Z's Own Effects](../explanation/official-gen7-data.md#zs-own-effects), items 31, 38 and 39), Flying Press's Gravity read from the `gravity` flag (item 57). The package also takes the moves flagged `gravity` and `heal` out of the choice under Gravity and Heal Block and stops them at their use by the same lists (item 57). These differ too:

| Move | Code | Z | Gen 7 |
|------|------|---|-------|
| Telekinesis | 11A | Goes past a substitute: the class tests none (`083:8531`) | No `bypasssub`: a substitute stops it; the package plays Gen 7's, reading `bypasssub` from `official.json` (item 31) |
| Quash | 11E | Goes past a substitute: the class tests none (`083:8629`, `083:8638`) | No `bypasssub`: a substitute stops it; the package plays Gen 7's, reading `bypasssub` from `official.json` (item 31) |
| Aqua Ring, Ingrain | 0DA, 0DB | Heal Block stops their use, their classes answering `isHealingMove?` (`083:6293`, `083:6317`), while the heal each sets up goes on under Heal Block at the end of the round (`084:3701`, `084:3712`, through `pbRecoverHP`, which does not test it) | No `heal`: usable under Heal Block, while the heal each sets up at the end of the turn, through `this.heal`, is stopped by Heal Block's `onTryHeal`; the package plays Gen 7's, reading `heal` from `official.json` (item 57) |

The other moves match.

### Contact

Compared on 2026-12-12, for the same 624 moves: `a` in `PBS/moves.txt` against `@pkmn/dex`'s Gen 7 `flags.contact`, as the package's build reads it (`contact_moves`, 204 moves), and each move's `isContactMove?` as its class answers it in a battle built in game. Every move's class reads `a` from its move data but Struggle's: Z's `PokeBattle_Struggle`, and its 002 under it, set the flags to 0 rather than read them (`083:81`), so the Struggle a Pokémon with no PP left uses, which the battle builds from its move data as a 002 (`084:365`), makes no contact, though its data carries `a`. These differ:

| Move | Z name | Z | Gen 7 | In Z |
|------|--------|---|-------|------|
| Razor Wind | `RAZORWIND` | `a` set | `contact` not set | A contact move: Tough Claws raises its power, Fluffy halves its damage, and Rough Skin, Iron Barbs, the Rocky Helmet, Static and the other contact effects react to it |
| Spirit Shackle | `SPIRITSHACKLE` | `a` set | `contact` not set | A contact move, as Razor Wind |
| Final Gambit | `FINALGAMBIT` | `a` set | `contact` not set | A contact move, as Razor Wind |
| Struggle | `STRUGGLE` | `a` set, but its class's flags are 0 | `contact` set | Not a contact move: none of those effects reacts to it |

The package plays `@pkmn/dex`'s flag for each ([Official Gen 7 Data → Z's Own Effects](../explanation/official-gen7-data.md#zs-own-effects), item 22).

## Held Items

Official Gen 1–7 held items whose battle effect is not Gen 7's in the game as shipped, read on 2026-12-16 in the scripts' tests of a battler's item (`080` to `084`), against `@pkmn/dex` 0.10.11's Gen 7 text and the item handlers of the Showdown server commit `pkmn/showdown/Dockerfile` pins. The package gives each its Gen 7 effect ([Official Gen 7 Data → Z's Own Effects](../explanation/official-gen7-data.md#zs-own-effects), item 60); the items whose multiplier only rounds differently are under [The Base Power Multiplier](#the-base-power-multiplier) and [The Final Damage Multiplier](#the-final-damage-multiplier).

| Item | Z | Gen 7 |
|------|---|-------|
| Shell Bell (Cascabel Concha) | Heals 1/5 of the damage dealt (`080:1895`) | 1/8 |
| Float Stone (Piedra Pómez) | Halves weight (`080:182`) and raises Speed ×1.25 (`080:832`) | Halves weight |
| Iron Ball (Bola Férrea) | Halves Speed, grounds, and raises Defense ×1.25 against physical moves (`082:1325`); a Ground move counts a Flying-type holder's other type | Halves Speed and grounds; a Ground move is neutral on a Flying-type holder, unless Roost has taken its Flying type or Ingrain, Smack Down or Gravity grounds it too (`onEffectiveness`) |
| Light Ball (Bolaluminosa) | Attack and Special Attack ×1.75 for Pikachu and ×1.5 for Raichu (`082:1224`, `082:1229`) | ×2 for Pikachu alone |
| Lagging Tail (Cola Plúmbea) | Its holder moves last (`084:1190`), and Attack ×2 with physical moves for Cubone, Marowak and Z's Marolier (`082:1214`) | Its holder moves last |
| Thick Club (Hueso Grueso) | No battle effect | Attack ×2 for Cubone and Marowak |
| Focus Band (Cinta Focus) | Its 1 in 10 chance is rolled only when the hit would take all of its holder's maximum HP, so at full HP alone (`082:1582`, `082:1591`) | 1 in 10 at any HP |
| Metal Powder (Polvo Metálico) | Ditto's Defense and Special Defense ×1.5 (`082:1353`) | Defense ×2 |
| Deep Sea Scale (Escama Marina) | Clamperl's Defense ×2, against physical moves (`082:1349`) | Special Defense ×2 |
| Soul Dew (Rocío Bondad) | Latias' and Latios' Special Attack and Special Defense ×1.5 (`082:1242`, `082:1358`) | Power ×1.2 for their Psychic and Dragon moves |
| Bright Powder, Lax Incense (Polvo Brillo, Incienso Suave) | The foe's accuracy divided by 1.1 (`082:676`, `082:679`) | The foe's accuracy ×0.9 |
| The Gems | ×1.3 for the hit that uses the Gem up (`082:958`) | ×1.3 for every hit of that move |
| Figy, Wiki, Mago, Aguav and Iapapa Berry (Baya Higog, Wiki, Ango, Guaya, Pabaya) | Heal 1/8 of maximum HP at half or less (`080:2062`, `080:2267`) | 1/2 of maximum HP at a quarter or less, at half or less with Gluttony |
| Those five, the Oran and Sitrus Berries (Baya Aranja, Zidra) and Berry Juice (Zumo de Baya) | Eaten at the end of the round (`pbBerryCureCheck` with `hpcure` true, `084:3693`), under Heal Block too | Eaten as soon as the HP is low enough, and kept under Heal Block |
| The berries that weaken a super effective hit, and the Chilan Berry (Baya Chilan) | Eaten by a holder behind a substitute, or facing Unnerve | Kept in both cases |
| Enigma, Jaboca and Rowap Berry (Baya Enigma, Jaboca, Magua) | Eaten by a holder facing Unnerve | Kept |
| Air Balloon (Globo Helio) | Stays when the hit is taken by its holder's substitute (`080:1801`) | Pops |
| Assault Vest (Chaleco Asalto) | Me First cannot be chosen (`084:985`) | Me First can be chosen, the one status move that can |

The Deep Sea Tooth is Gen 7's. Left as Z has them, with or without the package:

- **Big Root** rounds Aqua Ring's, Ingrain's and Leech Seed's heal down after ×1.3 (`084:3704`, `084:3715`, `084:3734`) where Showdown's chains 5324/4096, and the accuracy items' decimals (Wide Lens, Zoom Lens, Micle Berry) round apart from its numerators: at most 1 HP or one point of accuracy.
- **Shell Bell** heals target by target, with a message each time, where Showdown's heals once after the move; the HP healed is the same, unless its holder is hurt between two targets while almost at full HP.
- **Micle Berry** is eaten right after a hit, where Showdown's is eaten as the round ends.
- **Focus Band** does not act on the damage a confused holder does to itself, where Showdown's does.
- **Bug Bite** heals its user with a stolen Sitrus Berry under Heal Block, where Showdown's heals nothing.
- **Red Card** stays when the attacker has no Pokémon to switch to; **Weakness Policy** when both its stats are at +6, and **Absorb Bulb**, **Cell Battery** and the **Liechi, Ganlon, Salac, Petaya and Apicot Berries** when theirs is; a **Gem** when a Pledge move waits for its partner, and when the move is one of fixed damage, such as Seismic Toss or Super Fang; and **Metronome** keeps its count after a move that failed.
- **The trainers' estimate of accuracy** divides by 1.1 for Bright Powder and Lax Incense (`085:3836`).

### Items Used in Battle

The bag's healing items and X items, read the same day in their handlers, on the map and in battle (`116_PItem_ItemEffects.rb`), against the Ultra Sun and Ultra Moon descriptions of PokeAPI's `item_flavor_text` at commit `bc92d3b`. The package gives each its Gen 7 effect, for the player and for the trainers that use one ([Official Gen 7 Data → Z's Own Effects](../explanation/official-gen7-data.md#zs-own-effects), item 61).

| Item | Z | Gen 7 |
|------|---|-------|
| Super Potion (Superpoción) | 50 HP | 60 HP |
| Hyper Potion (Hiperpoción) | 150 HP, 200 from a trainer (`084_PokeBattle_Battle.rb`, `pbEnemyUseItem`) | 120 HP |
| Fresh Water (Agua Fresca) | 50 HP | 30 HP |
| Soda Pop (Refresco) | 100 HP | 50 HP |
| Lemonade (Limonada) | 150 HP | 70 HP |
| Energy Powder (Polvoenergía) | 50 HP | 60 HP |
| Energy Root (Raíz Energía) | 200 HP | 120 HP |
| Sweet Heart (Corazón Dulce) | 150 HP on the map (`116:846`), 20 in battle (`116:1728`) | 20 HP |
| Rage Candy Bar (Caramelo Furia) | 20 HP (`116:842`, `116:1720`) | Cures every status |
| Lumiose Galette (Crepe Luminalia) | Nothing: it has no handler, though its text says it cures | Cures every status |
| X Attack and the other X items for a stat or accuracy | One stage | Two stages ("sharply") |
| Dire Hit (Directo) | One critical-hit stage (`116:2437`) | Two |
| Guard Spec. (Protección Especial) | Sets Mist and then raises `NameError`, on `attacker` (`116:2476`) | Mist for five turns |
| Red and Yellow Flute (Flauta Roja, Amarilla) | Cannot be used: the bag opens them as items for the Pokémon in battle, and their handlers are for one of the party (`116:2111`, `116:2122`) | Cure infatuation and confusion |

The X items of two, three and six stages (`XATTACK2` and the like) and Dire Hit 2 and 3, the Wonder Launcher's in Gen 5 and in no Gen 7 game, and Z's own Vendaje keep Z's effect; the Launcher's Reset Urge, Ability Urge, Item Urge and Item Drop have no handler in Z and do nothing. The Potion, Max Potion, Moomoo Milk, Full Restore, the single-status medicines, the Revives and the PP items already heal as Gen 7's.

## The Base Power Multiplier

Compared on 2026-12-13, against Showdown's `sim/battle.ts` and `sim/battle-actions.ts`. Z chains its base power multipliers in 4096ths, each step rounded half up (`082:761`–`082:1114`), as Showdown's `chainModify` chains the `BasePower` event's, and then applies the chained multiplier to the base power rounded half up, `basedmg=(basedmg*damagemult*1.0/0x1000).round` (`082:1116`). Showdown's `runEvent` applies it through `modify`, `tr((tr(value * modifier) + 2048 - 1) / 4096)`, rounded half down (`sim/battle.ts:939`), and `getDamage` deals no damage when that power is 0 (`if (!basePower) return 0`, `sim/battle-actions.ts:1710`), while Z's goes on with power 0 into the formula, which adds 2 (`082:1366`). So wherever the power times the multiplier ends in exactly a half, Z's is 1 higher: Spark (65) under Electric Terrain (×6144/4096) has 98 in Z and 97 in Showdown's, as Psybeam (65) under Psychic Terrain. Every base power multiplier goes through it: the terrains, Mud Sport and Water Sport, Charge, Helping Hand, Me First, Minimize's trampling moves, the type-boosting items and the abilities' (Technician and the rest). The package plays Showdown's ([Official Gen 7 Data → Z's Own Effects](../explanation/official-gen7-data.md#zs-own-effects), item 49). The factors Z chains are not all Showdown's numerators, below.

Compared on 2026-12-13 too, on the pinned server: each decimal step of Z's chain from Iron Fist to Tabla de Esquí (`082:811`–`082:1062`) against the Gen 7 handler's `chainModify` numerator (the base data's `onBasePower`, which the Gen 7 and Gen 8 mods inherit, and the `gem` condition's for the Gems). Z multiplies by its decimal, `damagemult=(damagemult*f).round`, where `chainModify` chains `((previous * numerator) + 2048) >> 12`; the handlers' numerators are not all Z's factor times 4096 truncated, as Life Orb's is under [The Final Damage Multiplier](#the-final-damage-multiplier): Showdown's ×1.3 at the base power is 5325, rounded, where Life Orb's is 5324. The rows below differ, wherever the chain before the step lets the rounding show. A lone ×1.2 or ×1.3 step from 4096 gives the same in both; the difference shows after another step, and for a ×1.2 step only where the chain before it is above 2048. Steps already played as Showdown's elsewhere are left out: Technician, Analytic, Rivalry, Sheer Force, Tough Claws, Normalize and the auras (their rows under [Ability Effects](#ability-effects)). Strong Jaw's and Mega Launcher's ×1.5 and Dry Skin's ×1.25 are whole in 4096ths and chain alike. Punk Rock (×1.3, `:861`) is a Gen 8 ability and Punching Glove (×1.15, `:807`) a Gen 9 item, with no Gen 7 handler, as Z's own Camorrista, Armazón de Fauces, Cañón de Mano, Espada Valiente, Tabla de Esquí and Canasto; and on shared lines Z's own Coleóptero, Piel Tétrica and Piel Herbácea (the -ate line), Tela Silvana (the type-boosting items') and Tabla Neutra (the plates').

| Step | Z | Showdown's Gen 7 |
|------|---|------------------|
| Iron Fist, Reckless | ×1.2 (`:811`, `:849`), 4915.2/4096 | `chainModify([4915, 4096])`. Alone both give 4915 |
| Sand Force | ×1.3 (`:879`), 5324.8/4096 | `chainModify([5325, 4096])`. After a Supermin. Evolutivo, Z's own ×1.5, the chain is 7987 in Z and 7988 in Showdown's |
| Aerilate, Pixilate, Refrigerate, Galvanize | ×1.2 (`:902`), with Z's own -ate abilities on the same line | `chainModify([4915, 4096])`. Alone both give 4915 |
| The Gems | ×1.3 (`:976`) | The `gem` condition's `chainModify([5325, 4096])`. After Strong Jaw the chain is 7987 in Z and 7988 in Showdown's |
| The type-boosting items (Silk Scarf, Charcoal and the rest) | ×1.2 (`:1001`) | `chainModify([4915, 4096])`. After Iron Fist and the target's Heatproof, Fire Punch's chain is 2950 in Z and 2949 in Showdown's |
| The plates | ×1.25 (`:1021`), 5120/4096 | `chainModify([4915, 4096])`, ×1.2 rather than Z's ×1.25. Alone the chain is 5120 in Z and 4915 in Showdown's |
| Rock, Rose, Sea, Wave and Odd Incense | ×1.2 (`:1024`–`:1036`) | `chainModify([4915, 4096])`. Alone both give 4915 |
| Muscle Band, Wise Glasses | ×1.1 (`:1039`, `:1042`), 4505.6/4096 | `chainModify([4505, 4096])`. Alone the chain is 4506 in Z and 4505 in Showdown's |
| Lustrous Orb, Adamant Orb, Griseous Orb | ×1.2 (`:1047`–`:1057`) | `chainModify([4915, 4096])`. Alone both give 4915 |

## The Attack and Defense Multipliers

Compared on 2026-12-13, against Showdown's `sim/battle.ts`, `sim/battle-actions.ts` and `sim/pokemon.ts`. Z takes the attacker's Attack or Special Attack with its stage, rounded down (`082:1138`), and chains its Attack multipliers in 4096ths, each step rounded half up (`082:1143`–`082:1253`), as Showdown's `chainModify` chains the `ModifyAtk` and `ModifySpA` events', and then applies the chained multiplier to the stat rounded half up, `atk=(atk*atkmult*1.0/0x1000).round` (`082:1254`); the Defense or Special Defense the same way (`082:1286`–`082:1363`, `defense=(defense*defmult*1.0/0x1000).round` at `082:1364`). Showdown's `getDamage` takes the stat with its stage, rounded down (`calculateStat`, `sim/pokemon.ts:581`), and `runEvent` applies the chained modifier through `modify`, rounded half down (`sim/battle.ts:939`). So wherever the stat times the multiplier ends in exactly a half, Z's is 1 higher: a Guts holder's Attack of 81 is 122 in Z and 121 in Showdown's, so a power-50 move at level 50 against Defense 81, top roll, deals 35 in Z and 34. Every stat multiplier goes through it: the abilities' (Overgrow, Blaze, Torrent, Swarm, Guts, Plus, Minus, Defeatist, Huge Power, Pure Power, Solar Power, Flash Fire, Slow Start, Flower Gift and Marvel Scale) and the items' (Choice Band, Choice Specs, Light Ball, Deep Sea Tooth, Deep Sea Scale, Metal Powder, Assault Vest, Eviolite and the rest). Hustle, which both apply to the stat straight away rather than chain, is in its row under [Ability Effects](#ability-effects); a sandstorm's ×1.5 to a Rock-type's Special Defense is applied straight away in both too, rounded half up in Z (`082:1278`) and half down in Showdown's (`sandstorm`'s `onModifySpD`, `this.modify(spd, 1.5)`). The package plays Showdown's ([Official Gen 7 Data → Z's Own Effects](../explanation/official-gen7-data.md#zs-own-effects), item 50).

## The Damage Modifiers

Not abilities, found in the same comparison on 2026-12-13, against Showdown's Gen 7 `modifyDamage` (`sim/battle-actions.ts`): the steps between the base damage and the final multiplier. Z rounds each half up: the spread ×0.75 (`082:1369`), the weather's ×1.5 and ×0.5 (`082:1375`–`082:1383`), the critical hit's ×1.5 (`082:1388`), STAB's ×1.5 (`082:1400`), the type's resistance, `damage*typemod/8.0` (`082:1406`), and the burn's ×0.5 (`082:1420`). Showdown's applies the spread, the weather, STAB and the burn through `modify`, rounded half down (`sim/battle-actions.ts:1795`, `:1804`, `:1850`, `:1876`), truncates the critical hit (`tr(baseDamage * 1.5)`, `sim/battle-actions.ts:1809`) and halves once per resistance, truncating each time (`tr(baseDamage / 2)`, `sim/battle-actions.ts:1868`). So a damage of 51 under the weather's boost, a critical hit or STAB is 77 in Z and 76 in Showdown's; resisted, burned or under the weather's halving 26 and 25; resisted twice 13 and 12; and 50 spread over two targets 38 and 37. The random roll (`082:1393`, Showdown's `randomizer`), Adaptability's ×2 and the super-effective doublings are exact in both. The package plays Showdown's ([Official Gen 7 Data → Z's Own Effects](../explanation/official-gen7-data.md#zs-own-effects), item 53).

## The Final Damage Multiplier

Compared on 2026-12-13, against Showdown's `sim/battle.ts` and `sim/battle-actions.ts`. Z chains its final damage multipliers in 4096ths, each step rounded half up (`082:1434`–`082:1540`), as Showdown's `chainModify` rounds the `ModifyDamage` event's, but with its own decimal factors, `finaldamagemult=(finaldamagemult*f).round`, where `chainModify` takes a numerator over 4096, truncating a decimal to one (`trunc(numerator * 4096 / denominator)`), and chains `((previous * numerator) + 2048) >> 12` (rows below); and then applies the chained multiplier to the damage rounded half up, `damage=(damage*finaldamagemult*1.0/0x1000).round` (`082:1541`). Showdown's Gen 7 `modifyDamage` applies it through `finalModify`, `tr((tr(value * modifier) + 2048 - 1) / 4096)`, rounded half down, and then gives at least 1 (`if (this.battle.gen !== 5 && !baseDamage) return 1`). So wherever the damage times the multiplier ends in exactly a half, Z's is 1 higher: 377 under a single-battle Reflect (×2048/4096) is 189 in Z and 188 in Showdown's, and 512 under a double-battle one (×2732/4096) 342 and 341; and a damage of 1 under a chained ×1024/4096 is 0 in Z and 1 in Showdown's. Every final multiplier goes through it: the screens, Life Orb, Expert Belt, the resist berries, Multiscale, Filter, Solid Rock, Friend Guard, Tinted Lens, Sniper, Parental Bond's second hit and the rest of the chain. The package plays Showdown's ([Official Gen 7 Data → Z's Own Effects](../explanation/official-gen7-data.md#zs-own-effects), item 48).

Compared on 2026-12-13 too, on the pinned server: each of Z's final-step factors against the Gen 7 handler's `chainModify` numerator. Where Z's decimal times 4096 is a whole number the two chain alike: Tinted Lens's ×2 (`chainModify(2)`, 8192), Sniper's ×1.5 (6144), Neuroforce's ×1.25 (`[5120, 4096]`), Multiscale's ×0.5, Fluffy's ×2 and ×0.5, Solid Rock's, Filter's and Friend Guard's ×0.75 (3072), and the resist berries' ×0.5 (`chainModify(0.5)`). The rows below differ. Parental Bond's ×0.5 (`:1454`) has no `chainModify` handler to compare: Showdown's Gen 7 applies its ×0.25 through `modify` before the `ModifyDamage` chain (its row under [Ability Effects](#ability-effects)). Z's own Máscara Cruel (×1.30) and Anillo de Sangre (×1.40) have no Gen 7 handler. Metronome's count, which Z raises on each use of the same move as the last (`080:3526`), was not compared with Showdown's `numConsecutive`, which also needs the last move to have worked.

| Item | Z | Showdown's Gen 7 |
|------|---|------------------|
| Expert Belt | ×1.2 (`:1498`), 4915.2/4096 | `chainModify([4915, 4096])`. Alone both give 4915; after Sniper on a critical hit and the target's Filter, a super-effective hit's chain is 5530 in Z and 5529 in Showdown's |
| Life Orb | ×1.3 (`:1509`), 5324.8/4096 | `chainModify([5324, 4096])`. Alone the chain is 5325 in Z and 5324 in Showdown's |
| Metronome | `1+0.2*n`, the count `n` capped at 5 (`:1493`): 4915.2, 5734.4, 6553.6, 7372.8 and 8192 over 4096 for counts 1 to 5 | `dmgMod[numConsecutive]`, `[4096, 4915, 5734, 6553, 7372, 8192]`, the count capped at 5. Alone the chain is 6554 in Z and 6553 in Showdown's at count 3, and 7373 and 7372 at count 4; the other counts agree |

## Where the Sources Disagree

PokeAPI's tables at the pinned commit and `@pkmn/dex` give different Gen 7 values for these; this page, about the game as shipped, takes neither as the official one. Series 2's package plays `@pkmn/dex`'s, but for Greninja, Zygarde (10) and Rockruff, whose extra ability is Showdown's special slot ([Official Gen 7 Data](../explanation/official-gen7-data.md)).

| Move or species-form | Field | PokeAPI | `@pkmn/dex` | Z |
|----------------------|-------|---------|-------------|---|
| Recover | pp | 5 | 10 | 5 |
| Soft-Boiled | pp | 5 | 10 | 5 |
| Rest | pp | 5 | 10 | 10 |
| Milk Drink | pp | 5 | 10 | 10 |
| Luster Purge | power | 95 | 70 | 95 |
| Slack Off | pp | 5 | 10 | 5 |
| Roost | pp | 5 | 10 | 5 |
| Shore Up | pp | 5 | 10 | 5 |
| Koffing | abilities | Levitate, Stench | Levitate | compared above |
| Weezing | abilities | Levitate, Stench | Levitate | compared above |
| Darmanitan (zen) | abilities | Sheer Force, Zen Mode | Zen Mode | not compared |
| Greninja | abilities | Torrent, Protean | Torrent, Protean, Battle Bond | compared above |
| Pumpkaboo (small) | abilities | Pickup, Frisk, Insomnia | Pickup, Frisk | compared above |
| Pumpkaboo (large) | abilities | Pickup, Frisk, Insomnia | Pickup, Frisk | compared above |
| Gourgeist (small) | abilities | Pickup, Frisk, Insomnia | Pickup, Frisk | compared above |
| Gourgeist (large) | abilities | Pickup, Frisk, Insomnia | Pickup, Frisk | compared above |
| Zygarde (10) | abilities | Aura Break | Aura Break, Power Construct | compared above |
| Rockruff | abilities | Keen Eye, Vital Spirit, Steadfast | Keen Eye, Vital Spirit, Steadfast, Own Tempo | compared above |
| Tapu Koko | abilities | Electric Surge, Telepathy | Electric Surge | compared above |
| Tapu Lele | abilities | Psychic Surge, Telepathy | Psychic Surge | compared above |
| Tapu Bulu | abilities | Grassy Surge, Telepathy | Grassy Surge | compared above |
| Tapu Fini | abilities | Misty Surge, Telepathy | Misty Surge | compared above |

## Not Checked

- The battle code of moves beyond the function-code checks above and the classes of the official moves' codes ([Effect Classes](#effect-classes)), and of abilities beyond the tests in `082_PokeBattle_Move.rb`, `080_PokeBattle_Battler.rb`, `081_PokeBattle_BattlerEffects.rb`, `084_PokeBattle_Battle.rb` and those classes.
- In the ability tests compared, the order the multipliers of one step are chained in (Z's fixed order against Showdown's handler priorities, and its holder's Speed where they tie), which can change the chained multiplier by its rounding, as under [Effect Classes](#effect-classes) for the doublings against Dive and Dig, which the package places as Showdown's sort does.
- The `@pkmn/dex` flags Z has no flag for but `bypasssub`, `gravity` and `heal` ([Flags, Targets and Critical-Hit Ratios](#flags-targets-and-critical-hit-ratios)), such as `charge` and `nonsky`; and species' other data (growth rate, EV yield, catch rate, egg groups, gender ratio).
- Official forms past Gen 7, and Z's forms of later species.
