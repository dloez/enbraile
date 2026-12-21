# Level Caps

Pokémon Z v2.19's own level cap, the ways a Pokémon gains experience or levels around it, which is series 2's default since 2026-12-17, and each gym leader's highest level, which an admin can choose instead. How the package replaces Z's cap is in [Package Design → The Level Caps](../explanation/package-design.md#the-level-caps); the caps players read are in [Series 2 Rules → Level Cap](../../../series/2/reference/rules.md#level-cap). This doc only gives the facts.

Checked on 2026-12-11 on `es-v2.19`, in sessions `20261211-232629`, `20261211-232848` and `20261211-233025`, each a package save past the carriage with no badges (save folder `wq-lvcap`). Two kinds of evidence are used:

- **Read from scripts:** `game/extracted/es-v2.19/scripts/`, cited as `NNN_Name.rb:line`.
- **Game data:** the game's own tables, read in the running game through `z eval`: `Data/trainers.dat` by `load_data`, the constants, and the item handlers.

## Z's Own Cap

| Item | Value | How verified |
|------|-------|--------------|
| Caps | `LEVELGYM0` to `LEVELGYM12`: 17 with no badges, then 27, 36, 42, 50, 56, 70, 75, 80, 85, 94, 100 and 100 (`000_Settings.rb:377`–`389`) | Game data: the 13 constants read in game |
| Which cap holds | The highest `LEVELGYMn` whose switch `SWITCHGYMn` is on (S88, S97, S150, S211, S326, S502–S506 for gyms 1–10, `000_Settings.rb:363`–`374`); `SWITCHGYM11` and `SWITCHGYM12` are both S744, so gyms 11 and 12 turn on together and the cap goes from 94 to 100 at once. S88 to S506 are set in the event that gives their gym's badge; S744 only by Alca's scene on map 450 (event 1), after both late badges, so gym 12 is fought at 94 and 94 still holds for a while after its badge | Read from scripts; game data: every event that sets one of the switches or a badge, read from `Data/MapNNN.rxdata` on 2026-12-17 |
| The cap before each gym | 17, 27, 36, 42, 50, 56, 70, 75, 80, 85, 94 and 94 for gyms 1 to 12 | The two rows above; `z check level-caps` reads it in game |
| Battle experience | Soft: only a Pokémon above the cap gets 1 point per battle (`level > cap`); one at or below it gets the full gain, with nothing clipping it at the cap, so a gain at the cap can carry it several levels past (`202_RepExp.rb:725`–`746`, whose strict test replaces the `>=` of `084_PokeBattle_Battle.rb:2327`–`2343`) | Read from scripts |
| A capture's experience | `pbGainExpOneR` (`202_RepExp.rb:335`), half the base experience, has no cap at all (`:451`) | Read from scripts |
| Rare Candy | Refused ("No tendrá ningún efecto.") only at Lv 100 (`116_PItem_ItemEffects.rb:1490`). With more than one in the bag it opens a number chooser (`:1482`–`1488`), from 1 to the count, whose cancel gives its default, 1, so it never gives 0 (`052_Messages.rb:722`–`741`); it is a digit editor (`Window_InputNumberPokemon`, `050_SpriteWindow.rb:3992`), whose `LEFT` and `RIGHT` move between digits and whose digits dial past the count, refused with a buzz. The package replaces it ([Package Design → The Level Cap](../explanation/package-design.md#the-level-caps)). `pbChangeLevel` then stops the new level at the cap (`115_PItem_Items.rb:282`–`296`): at the cap it says "El nivel de NAME no ha subido." and still spends the candies, and above the cap it lowers the Pokémon to the cap ("¡NAME ha sido bajado al nivel N!") | Read from scripts; with two candies in the bag, the handler run by eval on a Rattata was left waiting on the chooser; on 2026-12-18, run from an event with three candies, the chooser showed 1 to 3 with a cancel of 1, and B raised the Pokémon one level, the handler answering used and taking no other candy, so the bag spends one |
| Day Care | One point per step for each Pokémon left there, up to Lv 100, with no cap; series 2's package shuts it ([Package Design → The Day Care](../explanation/package-design.md#the-day-care)) (`108_PField_DayCare.rb:412`–`428`). Its deposit events are on maps 24 (Pueblo Acrílico), 48 (Guardería Pokémon) and 56 (Ruta 5) | Read from scripts; game data: the event scripts in `Data/Map024.rxdata`, `Map048.rxdata` and `Map056.rxdata` |
| The pause menu | "Nivel Máx.: N" is the cap that holds by the switches above, drawn as the menu opens (`206_Menu_Mejorado.rb:1525`–`1541`): 17 with no badges | Read from scripts; on 2026-12-16 the text drawn in game on a save without the package's mark |
| Other readers of the caps | The randomizer's `BADGES_MAX_LEVELS` (`247_RandomMain.rb:345`–`359`), a hash built from the constants when the script loads | Read from scripts |
| Trainers | Not capped: a trainer's team loads at its levels in `Data/trainers.dat`. Gym 12's Arrayan loaded at Lv 88–90 with no badges | Game data: `pbLoadTrainer` of `LIDER12` |

## Each Leader's Highest Level

The gym leaders are the trainer types `LIDER1` to `LIDER12`, one per gym in badge order; their rematches are other types, `LIDER1R` to `LIDER12R`, every one at Lv 98–100. Gym 3's leader, F3, has three teams (party IDs 1–3), all topping at 34. Read in game from `Data/trainers.dat`, the highest level among every team of each type, and the same in `PBS/trainers.txt`.

| Gym | Type | Leader | Levels | Highest |
|-----|------|--------|--------|---------|
| 1 | `LIDER1` | Canola | 14, 14, 15 | 15 |
| 2 | `LIDER2` | Hisopo | 23, 23, 24 | 24 |
| 3 | `LIDER3` | F3 | 33, 33, 34 (teams 1 and 2); 33, 33, 33, 34 (team 3) | 34 |
| 4 | `LIDER4` | Zafra | 39, 40, 39, 41 | 41 |
| 5 | `LIDER5` | Loto | 45, 45, 45, 46 | 46 |
| 6 | `LIDER6` | Belladona | 52, 52, 53, 53, 54 | 54 |
| 7 | `LIDER7` | Hibis | 66, 66, 66, 66, 67 | 67 |
| 8 | `LIDER8` | Anturia | 70, 71, 71, 71, 72 | 72 |
| 9 | `LIDER9` | Rupico | 77, 77, 77, 77, 78 | 78 |
| 10 | `LIDER10` | Cendera | 80, 80, 81, 81, 81, 82 | 82 |
| 11 | `LIDER11` | Siempreviva | 88, 88, 88, 89, 89, 90 | 90 |
| 12 | `LIDER12` | Arrayan | 88, 88, 89, 89, 89, 90 | 90 |

Every leader's highest level is below Z's own cap for the same badge count, by 1 to 10 levels.
