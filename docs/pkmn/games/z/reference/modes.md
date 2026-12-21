# Challenge Modes

Pokémon Z v2.19's own modes: the difficulty and nuzlocke modes chosen at a new game, the monotype challenge, and its inverse battles. Its randomizer is in [Randomizer](randomizer.md). How series 2 uses these facts is in [Series 2 Rules](../../../series/2/reference/rules.md); this doc only gives the facts.

Checked on 2026-12-11 on `es-v2.19`, in sessions `20261211-134819` (a new game from the title with seed 4242, save folder `zitems`: Normal, "Nuzlocke con ayuda" and the random mode chosen, then five whiteouts), `20261211-140203` and `20261211-141249` (both booted from the snapshot `zfacts-postgame`). Evidence is labelled as in [Items and Shops](items.md): **Game data** (the game's tables, scripts cited as `NNN_Name.rb:line` from `game/extracted/es-v2.19/scripts/`, and event commands read in the running game) and **Observed** (seen in the game with the driver; "by eval" where the game's own code was run through `z eval`).

## When They Are Chosen

| Item | Value | How verified |
|------|-------|--------------|
| Order | After the player is named, in map 1 (Intro): the difficulty menu (event 4, on S323 "MenuModos"), then the nuzlocke menu (event 5, on S319 "MenuNuzlocke"), then map 168. The random mode is offered later, on the carriage ([Randomizer](randomizer.md#unlocking-and-choosing-it)), and the monotype challenge in Pueblo Lienzo (below) | Observed: the two menus and the carriage's offer in `20261211-134819`. Game data: the monotype NPC |
| Changing them later | The difficulty prompt says it cannot be changed once chosen; only map 1 event 4 sets S666, S698 or `$PokemonSystem.difficulty`; the Options screen's difficulty entry is commented out (`143_PScreen_Options.rb:555`) | Observed: the prompt "¿Eliges el Modo Normal? No podrás cambiar la dificultad una vez elegido." Game data: the setters |

## Difficulty

| Item | Value | How verified |
|------|-------|--------------|
| The menu | Three cards: "MODO NORMAL: Juega con la dificultad predeterminada", "MODO HEROICO: Dificultad elevada para jugadores que buscan un reto", "MODO FACIL". The cursor is V104 "CursorModo" (1, 2, 3); each choice asks for confirmation, and "No" returns to the menu | Observed: screenshot of the menu; V104 read 1, 2 and 3 as the cursor moved; Heroico and Fácil were opened and declined, Normal accepted |
| Normal | `$PokemonSystem.difficulty` 0, S109 "NORMAL ELEGIDO". Trainer Pokémon keep their own IVs and get min(85, level × 3/2) EVs per stat | Observed: difficulty 0 and S109 on after accepting. Observed by eval: a Lv 14 `LIDER1` Pokémon had IVs 10 and EVs 21 in every stat; a Lv 66 `LIDER7` one IVs 20 and EVs 85 |
| Heroico | `$PokemonSystem.difficulty` 1 and S666 "MODO RADICAL". Trainer Pokémon get IVs 31 and min(85, level × 5/2) EVs (`113_PTrainer_NPCTrainers.rb:72`); the player's healing and revive items do nothing in battle (`116_PItem_ItemEffects.rb:1681` and on); the battle style is forced to Set on load (`141_PScreen_Load.rb:621`) and the Options screen drops it (`143_PScreen_Options.rb:490`). The warning says so, with the EV formula and a cap of 510 | Observed: the warning's four messages. Observed by eval with S666 on: the same Lv 14 Pokémon had IVs 31 and EVs 35, the Lv 66 one IVs 31 and EVs 85; a Poción used in battle said "¡Los objetos curativos no tienen efecto en el Modo Heroico!" and left 1 HP |
| Fácil | `$PokemonSystem.difficulty` 2 and S698 "MODO FACIL": trainer Pokémon get IVs 0 and EVs 0 | Observed: the warning "los Pokémon de los oponentes siempre tendrán todos los EVs e IVs en 0". Observed by eval with S698 on: IVs and EVs 0 |
| Anything else | Besides the above, only two events read S666: the carriage (map 66 event 5) sets the battle style to Set with it on and Shift with it off, and the credits (map 504 event 4) give a Heroico nuzlocke diploma instead of the plain one. Nothing else reads S666, S698 or `difficulty`, so wild Pokémon, levels and AI are the same in every mode | Game data: every script and event command searched |

## Nuzlocke

| Item | Value | How verified |
|------|-------|--------------|
| The menu | "SIN NUZLOCKE: Juega sin normas adicionales", "NUZLOCKE: Los Pokémon debilitados 'mueren' permanentemente", "NUZLOCKE CON AYUDA: 2 'resurrecciones' tras cada gimnasio". The cursor is V103 "CursorNuz2". Nuzlocke sets `$PokemonGlobal.nuzlocke` and S320 "NUZMAESTRO"; Nuzlocke con ayuda sets `$PokemonGlobal.nuzlocke` and S322 "NUZASISTIDO". S321 "NUZNORMAL" is read but never set | Observed: screenshot of the menu; "Nuzlocke con ayuda" left the flag true and S322 on, S320 and S321 off. Game data: the S321 search |
| Permadeath | With the flag on, `heal` and `pbHealAll` leave a fainted Pokémon at 0 HP (`188_Nuzlocke.rb`), and Revivir and Revivir Máximo do nothing out of battle (`116_PItem_ItemEffects.rb:1015`, `1028`) | Observed by eval: a fainted Sobble stayed at 0 HP after `heal` and `pbHealAll`; Revivir said "No tendrá ningún efecto." |
| Holes in it | Hierba Revivir out of battle has no nuzlocke check (`116_PItem_ItemEffects.rb:1083`), nor do the in-battle Revivir, Revivir Máximo and Hierba Revivir (`1944`, `1967`, `2029`; they check only Heroico). Cenizas Sagradas revive by design ([Items and Shops](items.md#cenizas-sagradas)). The Battle Tower (map 415 event 15) sets the flag off and does not set it back on. Other events set it on again: the "Nuzlocke con ayuda" (S322) whiteout handlers in the Pokémon Center events (after healing the first party member, while the counter is below 6) and the events that wrap a fight or scene in off and on under S320–S322, such as Ruta 20 (map 292 event 32), Batalla de Kalos Este (map 316 event 44) and the leader rematches (map 418 event 19, only while S800 is off). So after the tower permadeath stays off until the next whiteout or the next such event. Series 2's package keeps the tower and the rematches shut ([Package Design → The Battle Tower and the Rematches](../explanation/package-design.md#the-battle-tower-and-the-rematches)). Its lobby (map 405 event 24) also deletes from the bag, up to 99 of each, `POTION`, `SUPERPOTION`, `HYPERPOTION`, `MAXPOTION`, `FULLRESTORE`, `FULLHEAL`, `MOOMOOMILK`, `ENERGYPOWDER`, `ENERGYROOT`, `SITRUSBERRY`, `REVIVE`, `MAXREVIVE` and `REVIVALHERB` | Observed by eval: Hierba Revivir revived the fainted Sobble to 57 HP with the flag on. Game data: the in-battle handlers and the tower |
| Capture limits | None: no script or event limits catches per map or applies a duplicates clause, though the script's header lists them | Game data: `188_Nuzlocke.rb` and the ball code searched |
| Whiteouts | A whiteout sets S1 "Starting over" and sends the player to the last Pokémon Center or home; a parallel event there on S1 runs once and erases itself (52 events, such as map 10 event 16). Nuzlocke (S320): the first whiteout ends the challenge, "Has perdido el reto Nuzlocke … recuerda que has fracasado", and turns the flag and S320 off. Nuzlocke con ayuda (S322): each whiteout adds 1 to V104 and fully heals the first party Pokémon, even fainted; when V104 reaches 6 the challenge ends the same way. V104 is the difficulty cursor, left at 1 by Normal, 2 by Heroico and 3 by Fácil, and nothing resets it | Observed: Normal and Nuzlocke con ayuda, party of two fainted by eval and `Kernel.pbStartOver` run each time: whiteouts 1–4 raised V104 to 2, 3, 4, 5 and healed only the first Pokémon; the fifth raised it to 6, showed the loss messages, turned the flag and S322 off and healed the whole party. A whiteout that returns to the map the player is already on does not run the event again, since it stays erased until the map reloads. Game data: the S320 branch, and the V104 writes |
| The nuzlocke's end | At the credits (map 504 event 4, on S800) a nuzlocke still running ends ("El Reto Nuzlocke ha terminado."), the flag goes off and a diploma is given | Game data |
| "2 resurrecciones tras cada gimnasio" | With S322 on, 12 events give two Cenizas Sagradas each ([Items and Shops](items.md#cenizas-sagradas)) | Game data |

## Monotype

| Item | Value | How verified |
|------|-------|--------------|
| How it is chosen | Optional: the "Activador del Reto Monotype" in Pueblo Lienzo (map 3, and map 504, event 33; map 503 event 4) asks twice, then for a type; series 2's package closes all three ([Package Design → The Monotype Challenge](../explanation/package-design.md#the-monotype-challenge)). Unless the first party Pokémon already fits, it removes it and offers three Lv 5 starters of that type (`229_Monotype.rb`) | Game data |
| Types | 13: Bicho, Normal, Veneno, Volador, Agua, Planta, Fuego, Eléctrico, Psíquico, Tierra, Lucha, Siniestro, Hada; no Hielo, Roca, Fantasma, Acero or Dragón | Observed by eval: `get_type_options` |
| What it enforces | Only catching: a ball thrown at a wild Pokémon that has not the type, and whose evolutions have not it, is deflected (`084_PokeBattle_Battle.rb:76`). Gifts, trades, eggs and evolution are not checked (`BLOQUEAR_EVOLUCIONES_A_OTROS_TIPOS` is false) | Observed by eval: with Fuego set, none of a Garchomp, Metagross, Gyarados, Alakazam, Scizor and Tyranitar passed. Game data: the ball code |
| Ending it | It is stored in `$PokemonGlobal.monotype_type`, and nothing ever clears it, though the NPC says it ends when the adventure is beaten | Game data |

## Inverse Battles

| Item | Value | How verified |
|------|-------|--------------|
| The rule | `PBTypes.getEffectiveness` turns immune and not-very-effective matchups into super effective and super effective into not very effective while a battle is inverse (`248_Combate_Inverso.rb:427`) | Observed by eval: Agua on Fuego 4 → 1, Normal on Fantasma 0 → 4, Fuego on Agua 1 → 4 |
| Which battles | Only Hibis: gym 7 (`LIDER7`, Torre Oscura, map 266 event 28, both pages) and his rematch (`LIDER7R`, Gran Hotel Luminalia, map 418 event 19). He warns of it first | Game data: every battle call in every event, single and multi-line |

## Not Checked

- **Heroico and Fácil played:** neither was accepted; their effects rest on the warnings and on the code run by eval.
- **Nuzlocke (S320) whiteout** and the con-ayuda counter starting at 2 or 3 were not played.
- **A whiteout from a real battle loss;** the five were `Kernel.pbStartOver` by eval.
- **The monotype NPC** was not talked to, and a deflected ball not seen.
- **Hibis's inverse fight** was not played.
