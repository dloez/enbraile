# Story and Fights

Facts about Pokémon Z v2.19's story that series 2's points formula depends on. It covers the prison section's party swap, which late named fights the story needs, the Lv 95 fights before the finale, El Arma Definitiva's dungeon and which of its grunts the route forces, and the finale's fights in order with where the player can stop between them. Checked on 2026-12-11 on `es-v2.19`.

Two kinds of evidence are used, and each row names its own:

- **Game data:** read from the game's events (`Data/MapNNN.rxdata`, read with `rubymarshal`), its scripts (`game/extracted/es-v2.19/scripts/`, as `NNN_Name.rb`) or `PBS/trainers.txt`. This includes reads of the same data through `z eval`. Events are cited as map, event, page and command index, for example "map 251 event 1 page 0 cmd 14". Switches (S) and variables (V) carry the names `System.rxdata` gives them.
- **Observed:** behaviour seen in the running game under the harness ([How to Run the Harness](../how-to/run-the-harness.md)). This covers an event page turning active, a scene playing, the player being pushed back or carried to another map, or the party changing. The runs were in sessions `20261211-005406` and `20261211-011258`, with the default clock. Each started from the snapshot `zfacts-party`: the carriage of the `carriage` snapshot plus six Lv 70 Pokémon added by eval. The run then set the story's switches and variables by eval, moved the player by eval and played the events with the driver.
  - **The dungeon** ([El Arma Definitiva's Dungeon](#el-arma-definitivas-dungeon)) was checked in session `20261211-013610` (map 476's switch states again in `20261211-021151`), each booted from `zfacts-yantra-free`, with S799 set by eval and the player moved into each map by eval. Its routes come from a passability search run in the game (**game data at runtime**), which uses the player's own `passable?` and follows the engine's rules: a door fires when stepped on or walked into, a ledge is jumped only when the step onto it is allowed, a push tile (a touch event that forces the player through a move route) carries the player along its route, and void tiles are never stepped on, since no route reaches one once every door ends the walk. A grunt's sight is the five tiles in front of him up to the first wall (`pbEventCanReachPlayer?`), checked after every step, slides included (`021_Game_Player.rb:478–482`). A grunt is **forced** when no search from the map's entrance to the exit the route needs gets there without entering his sight.
  - **Battles were stubbed.** `pbTrainerBattle` and `pbWildBattle` were replaced by eval with a logger. For each call it recorded the map, the event, the trainer, the double and can-lose flags, the party (species, level, HP) and V172, and then reported a win or a loss through the game's own end-of-battle handlers (`Events.onEndBattle`, which calls `Kernel.pbStartOver` on a loss). So the call, its arguments and the party at the call are observed, as is everything the events do afterwards. The battle itself was not played.

## The Prison Section

The party is held in V172 by `pbPartyChanger` (`191_Borrar_Equipo.rb`). Each call either moves `$Trainer.party` into V172 and empties the party, or puts V172's party back.

| Item | Value | How verified |
|------|-------|--------------|
| Party taken | The Carruaje 2 scene sets V172 to 0 and calls `pbPartyChanger`: the party goes into V172 and the player arrives in Prisión del Olvido with no Pokémon | Observed: map 221 event 1 played; afterwards the party was empty and V172 held all 6. Game data: map 221 event 1 page 0 cmds 154–155 |
| Cintia (`CINTIA`, Escena Liga, map 248) | A dream of the league final, after the Elite Four of the Cámaras de Reflexión (maps 207–209, each named "Cámaras de Reflexión" in `MapInfos.rxdata`), fought with the player's own party. `pbPartyChanger` gives the party back, it is healed, the fight runs with can-lose on, and `pbPartyChanger` takes the party again before the player wakes in the cell. A loss does not block: V173 is set to 16 before the fight, so the next page runs either way. Both pages are autoruns (trigger 3): page 1, on V173 at 16, ends in `pbPartyChanger` and the transfer to map 227 (cmd 61), so the party is in V172 when the map is next idle. `CINTIA` is one trainer in `PBS/trainers.txt` (party 0, Spiritomb and Roserade among its five), and this is the only battle against it in the maps, the common events and the scripts, read on 2026-12-15 | Observed: the logged call had can-lose true and the 6 own Pokémon, with V172 at 0; back on map 227 the party was empty again. Game data: map 248 event 2 page 0 cmds 25–28, page 1 cmds 60–61 |
| The prison's Pokémon | The player chooses among Aron, Numel and Buneary ("¿Te gusta Aron?", which sets V174 to 1, 2 or 3), later catches that one at Lv 5, and keeps it: the warehouse stores it in the PC and no event read takes it away. Ferrofaz's third training scene turns it into a Lv 60 Aggron, Camerupt or Lopunny by V174, with 20 in each IV and 80 in each EV. These docs also call it the lent Pokémon | Observed: with S440 on and V174 at 1, the event gave an Aron Lv 5; with V177 at 10, map 249 turned it into Aggron Lv 60. Game data: map 225 events 33–35 and 40, map 249 event 3 page 1, map 254 event 2 page 0, read on 2026-12-15 |
| Ferrofaz (`FERROFAZ`, Escena Entrenamiento 3, map 251) | Fought with the lent Pokémon alone ("un combate Pokémon mental"), can-lose on. V177 is set to 20 before the fight, so a loss changes nothing | Observed: the logged call had can-lose true and the party Aggron Lv 60 only, with the own 6 in V172. Game data: map 251 event 1 page 0 cmds 13–14 |
| What the scenes take for the prison's Pokémon | The party's first one: `$Trainer.party[0]` in Ferrofaz's training and the stone's scene, and the only one the warehouse stores before `pbPartyChanger` puts V172 over the party, so a second Pokémon there is lost. An egg of the incubator (`201_Incubadora.rb:286`) hatches on any step and asks to join the party. No wild grass is reached on foot on maps 222 and 223 before the warehouse: the climbs need S445, set on map 5. How series 2's package keeps them all is in [Package Design → The Prison's Pokémon](../explanation/package-design.md#the-prisons-pokémon) | Observed on 2026-12-17: a hatchling first in the party became the Lv 60 one and the chosen one was lost at the warehouse. Game data: map 249 event 3 page 1, map 252 event 1, map 254 event 2 page 0 cmds 9–11; map 222 event 5 and map 223 event 11; at runtime, a passability search from each map's arrival |
| Party given back | In the Almacén de Pokémon (map 254), accepting stores the lent Pokémon in the PC, calls `pbPartyChanger` and sets V179 to 20 | Observed: the party became the own 6, V172 was 0, Aggron Lv 60 was in box 1 and V179 was 20. Game data: map 254 event 2 page 0 |
| Way to Pinot before the warehouse | Map 222's strip at (36–37, 19) pushes the player back while V179 is under 20. On foot from the arrival from map 223 (78, 31), Pinot and the boatman can be reached only across that strip | Observed: walking onto (36, 19) moved the player back to (36, 20) twice. Game data at runtime: a passability search (`$game_player.passable?`) with V179 at 3. With the strip open it reached Pinot; with the strip closed it did not reach Pinot, the boatman or either cave entrance, while the warehouse door stayed reachable. Map 222 event 13 |
| Pinot (`PINOT`, map 222) | Fought with the player's own party after the warehouse, can-lose off. The win sets V179 to 25 and S446, the only setter of S446. S446 opens the next story step in Laboratorio Flare (map 5 event 13 sets S447, then event 18 sets S448, which reopens fast travel and points to Pueblo Batik) | Observed: the logged call had the own 6 and can-lose false; afterwards V179 was 25 and S446 on. Map 5 events 13 and 16 had no active page with S446 off and page 0 with it on. Game data: map 222 event 14 page 0 cmds 16–17, 33 and 121; map 3 event 42 |

## Mini-Bosses: Story or Optional

"Story" means the win sets a switch or variable that a later required event needs, with no other setter. "Optional" means nothing outside its own side quest reads the switches its win sets. That optional verdict is game data only, since a missing reader cannot be observed. Side missions are named by their `MS…` switch on the mission board (common event 51, "Tablon Misiones").

| Trainer | Verdict | Why | How verified |
|---------|---------|-----|--------------|
| Rey de los Acertijos (`REYACERTIJOS`, Isla Certijo, map 123) | Optional | The fight ends the island's riddles. Its win gives the Peluca Regia and S232, which only the island's own two events read; S226–S232 and V118 are read nowhere else | Game data: map 123 events 3 and 4 page 5; readers of S226–S232 and V118 |
| Espino (`ESPINO`, Ruta 11, map 107) | Optional | A side mission (S389 `MSEspino`) that needs his lost sword. The win adds one to V111 "Habitantes Acrilico", whose only reader is an achievement at 15, and sets S379, read only in Pueblo and Hospicio Acrílico | Game data: map 107 event 29; map 24 event 32 |
| Loto (`LOTOFINAL`, Isla Montesanto, map 315) | Optional | The end of a side mission (S655 `MSLoto`, V196 "Mision Loto"), after a fight with the ghost "de Montesanto" in the same event | Game data: map 315 event 5; readers of S655 and V196 |
| Ginia (`GINIA`, Cueva Desenlace, map 303) | Optional | A side mission (S651 `MSPintora`, V207 "Mision Pintora", started by S561 in Casa de la Pintora) that adds one to V111 | Game data: map 303 event 44; readers of S561, S651 and V207 |
| Angeline (`ANGELINE`, Otro Lugar, map 445) | Story | Her win is the only setter of V241 = 8. That starts the Costa Sanguina scene (map 444 event 7), which gives one badge (`$Trainer.badges[10]`, or `badges[11]` when S732 "Xerneas terminado" is already on), adds one to V233 "LEGENDARIOS COMP" and sets S733. V233 has three setters, one per legendary (Xerneas, Zygarde, Yveltal), and the Puerta Yantra scene needs V233 ≥ 3; that it leads on to Ciudad Yantra is from its dialogue, the routes into Ciudad Yantra were not traced | Observed: map 444 event 7 had no active page at V241 = 7 and started at V241 = 8; with S732 off the scene gave badge index 10 and set V233 to 1 and S733. Map 449 event 5 had no active page at V233 = 2 and page 0 at V233 = 3. Game data: map 445 event 9 page 0 cmds 31–34 and 190 |
| Urano (`URANO`, Balneario Oculto, map 468) | Optional | The end of the spa's riddles. Its win (S778) leads only to the hot-springs scenes of the side mission S657 `MSBalneario`, which end at S784 "Balneario cumplido" and are read nowhere else | Game data: map 468 event 28; readers of S778–S784 and S657 |
| Cornelio (`GRANMONJE`, Torre Maestra, map 424) | Story | An autorun on arrival: the monks Marco and Renia, then Cornelio with no heal between. His win sets V243 to 3 and then 5, the only way V243 reaches 5. V243 ≥ 5 starts the Ciudad Yantra scene that leads to Malvo and the finale | Observed: map 381 event 36 had no active page at V243 = 3 and started at V243 = 5. Game data: map 424 event 5 page 0 cmds 178–249; map 381 event 36 |
| Plumanegra (`PLUMANEGRA`, Criptas de Luminalia, map 187) | Optional (it was marked story) | A side mission (S394 `MSPlumanegra`) that needs an item; the win adds one to V111 and sets S380 "Plumanegra Acrilico", read only in Pueblo and Hospicio Acrílico | Game data: map 187 event 15; readers of S380 |
| Wolfram (`WOLFRAM2`, Hospicio Caduco, map 166) | Listed as story, not checked here; can-lose | S364 is set before the fight and the next page runs on S364, so a loss does not block | Game data: map 166 event 4 page 0 cmds 23–24, page 1 condition |

## The Lv 95 Fights Before the Finale

| Item | Value | How verified |
|------|-------|--------------|
| Malvo (`MALVO1`, Ciudad Yantra, map 381) | Story. Six Pokémon at Lv 94–95, so it has the shape of a mini-boss. After the Ciudad Yantra scene (S751) the player stands next to him. Strips beside the fight turn the player back, but the city can still be left. His win is the only way into the scenes that follow (maps 454–460), which set S758 "Arma Definitiva Culminada". Before S758, Ciudad Yantra's way south to Ruta 25 (map 381 event 35) pushes the player back. After S758 the city is map 461, whose south exit is open | Observed: talking to Malvo logged `MALVO1` with the own party and carried the player to map 454. The scenes ran to map 461 with no other trainer fight and S758 on; there map 461 event 13 was active and reachable. Walking onto map 381's south strip with V243 at 3 pushed the player back. Game data at runtime: with the side strips treated as closed, a passability search from Malvo's spot still reached the city's other exits, but not its south exit. Game data: map 381 events 25, 35–40; map 376 event 15; `PBS/trainers.txt` |
| Élite Azoth grunts (`ELITEAZOTH`, `ELITEAZOTHA`) | Ten trainers with 1–3 Pokémon at Lv 94–95, in El Arma Definitiva's dungeon (maps 470, 472, 473, 475, 476, 477). The dungeon comes before the credits: before S800 its only entrance is Pueblo Cromlech's portal (map 480 event 1, on S799, set by the town's scene), and the hall of the four is entered only from it (map 471 event 55 to map 486). Pueblo Cromlech's other entrance (map 422 event 7) needs S800, the game beaten. The route to the hall forces seven of the ten ([El Arma Definitiva's Dungeon](#el-arma-definitivas-dungeon)) | Game data: the trainer events, the transfer events of maps 470–477, 480, 422 and 486 |

## El Arma Definitiva's Dungeon

From Pueblo Cromlech's portal the player arrives in the hub (map 471, at (43, 52)), whose door north to the hall of the four (map 486) is shut by thorns. Opening them takes three wild boss fights, one on each island of map 474, and each island is reached only through grunt maps.

| Item | Value | How verified |
|------|-------|--------------|
| The thorns | Three thorn events (map 471 events 38, 39 and 45, at (42, 20), (43, 19) and (44, 20)) block the hub's only way north while V256 is under 5. Floette's tiles beside them (events 50 and 51) wake once V255 reaches 3; stepping on one plays a scene that sets V256 to 5 and clears the thorns. From the portal with V256 at 0, the hub's only exits are the doors to maps 472, 475 and 477 and the portal back | Observed: with V256 at 0, walking up from (43, 21) stopped at (43, 20). With V255 at 3, walking onto event 51's tile played "¡Floette canaliza el poder del Arma Definitiva para abrir camino!", V256 became 5, the three thorns lost their graphic, and walking north through (43, 1) carried the player to map 486 (24, 34). Game data at runtime: the search from (43, 52). An earlier search that reached the north exit with V256 at 0 had walked past a door onto void tiles, which the player never reaches |
| The flowers (V255) | Map 474 is three islands, each with one guardian of the Weapon: events 31, 40 and 49, touch tiles that push the player back and start `pbBossFight` (a wild Lv 100 boss) until beaten. A win adds 1 to V255 and sets the guardian's own switch (S795, S796, S797, each with no other setter), which turns the guardian into an empty page, so each counts once. Past its guardian each island has a lift back to the hub (events 3, 4 and 5) | Game data: map 474 events 31, 40 and 49, pages 0 and 1, and the setters of S795–S797. Game data at runtime: the search from each island's arrival reaches its guardian and no other exit, and from past the guardian reaches its lift |
| Which maps the islands need | The island of event 31 is entered only from map 473 (event 3); event 40's only from map 476 (event 20); event 49's only from map 477's pocket at (48, 41) (event 7), which is entered only from map 470 (event 1). Map 473 is entered from the hub's side only by map 472's door (event 4); map 476 only from map 475 (event 4); map 470 only from map 477 (event 6). So every one of maps 470, 472, 473, 475, 476 and 477 lies on the required route | Game data: the transfer events of maps 470–477. Game data at runtime: the search in each map from each arrival |
| Map 472 | Two wall panels (events 10 and 11) set S787 and S788, which take down two light barriers (events 12–19). Past them, the way to map 473's door runs through Sensui's corridor and over a one-way ledge into the room Jorge watches; there is no way back up | Observed: walking south from (27, 26) with S787 and S788 set by eval, Sensui spotted the player at (29, 33) and the stubbed battle was logged. Game data at runtime: with either grunt's sight avoided, the search reaches only the door back to the hub |
| Map 473 | The way from map 472's arrival to the island's door (event 3) passes Batin's sight | Game data at runtime: with his sight avoided, the search reaches only the doors back to map 472 |
| Map 475 | The room with map 476's door (event 4) is reached only through a two-tile gap at (45–46, 12), which Kysumba's sight covers. Adrian patrols six tiles left and right along row 27 of a two-row corridor and sees only along that row; the route can follow row 26 and cross row 27 behind him | Observed: walking up from (45, 15), Kysumba spotted the player at (45, 13) and the stubbed battle was logged. Starting when Adrian turned right at (25, 27), the player walked along row 26 from (24, 26) to (32, 26) and down through (32, 27) to (32, 28) while he walked back left; no battle followed in 300 more ticks. In an earlier try the player stopped on row 27 at (31, 27) and Adrian spotted them on his way back. Game data at runtime: with Kysumba's sight avoided, the search reaches only the door back to the hub |
| Map 476 | A lift maze with three switches that touch tiles and lifts set: S789 on at (57–59, 21) (event 35) and off at (63, 23–26) (event 36) and by the lift at (58, 20) (event 19); S790 on at (52, 37–40) (event 33) and off at (49, 36–40) (event 34) and by the lift at (76, 18) (event 18), which also sets S791; S791 off at (66, 32) (event 45) and by the lifts at (58, 20) and (73, 39). The island's lift (event 20) is reached only with S789 and S790 both on, and every way to that state passes Harvey's sight | Game data: the switch commands of map 476's events. Game data at runtime: a search over positions and the eight states of S789–S791 together, each state's events refreshed (`$game_map.refresh`), from map 475's arrival (21, 43) with all three off, reaches event 20 with S789 and S790 on; with Harvey's sight (72, 24–26) avoided it reaches only the states with S789 and S791 off and only the door back to map 475 |
| Map 477 | The way to map 470's door (event 6) crosses Notsel's loop, a rectangle he walks round (x 10–15, rows 22–24), facing the way he walks; the route crosses on row 23 while he looks along another row. Sash's sight can be kept off | Observed: with Notsel placed by eval at (15, 24) facing left at the start of his leftward leg, the player walked along row 23 from (9, 23) to (18, 23); no battle followed while he went on round his loop. Game data at runtime: with Sash's sight avoided, the search still reaches map 470's door |
| Map 470 | A push-tile maze (events 2–33 force the player along fixed slides). Every way to the door to map 477's pocket (event 1) passes the sight of both Fausto and Antoine | Game data at runtime: with either grunt's sight avoided, counting tiles passed in a slide, the search reaches no exit |

The grunts, then:

| Grunt | Map, place, facing | Forced |
|-------|--------------------|--------|
| Sensui (`ELITEAZOTHA`) | 472, (30, 33), left | Yes |
| Jorge (`ELITEAZOTH`) | 472, (54, 55), down | Yes |
| Batin (`ELITEAZOTH`) | 473, (12, 27), down | Yes |
| Kysumba (`ELITEAZOTH`) | 475, (43, 13), right | Yes |
| Fausto (`ELITEAZOTH`) | 470, (10, 15), up | Yes |
| Antoine (`ELITEAZOTHA`) | 470, (39, 28), down | Yes |
| Harvey (`ELITEAZOTH`) | 476, (72, 23), down | Yes |
| Adrian (`ELITEAZOTHA`) | 475, patrols row 27 from (30, 27) | No, with timing |
| Notsel (`ELITEAZOTHA`) | 477, patrols a loop from (10, 24) | No, with timing |
| Sash (`ELITEAZOTHA`) | 477, (20, 39), down | No |

## The Finale

Eight trainer fights in a fixed order, then a scripted wild Lv 100 Auretosk before the story ends.

| # | Fight | Where | Team (`PBS/trainers.txt`) | Heal before it | How verified |
|---|-------|-------|---------------------------|----------------|--------------|
| 1 | Tornasola (`ALTOMANDOF1`) | El Arma Definitiva, map 488 event 1 | 6, Lv 97–100 | None in the event; the team comes in as it was at the guard | Observed: HP set to 1 before; the call logged HP 1, and the event healed the team after the win |
| 2 | Aure (`ALTOMANDOF2`) | Map 488 event 24 | 6, Lv 97–100 | Healed after fight 1 | Observed: as for 1 |
| 3 | Primula (`ALTOMANDOF3`) | Map 488 event 29 | 6, Lv 97–100 | Healed after fight 2 | Observed: as for 1 |
| 4 | Malvo (`ALTOMANDOF4`) | Map 488 event 33 | 3, Lv 94–95 | Healed after fight 3 | Observed: HP set to 1 before; the call logged HP 1 |
| 5 | "Malvo, del linaje Rojo" (`MALVOFINAL`) | Map 488 event 33, straight after 4 | 6, Lv 97–100 | None: no heal between 4 and 5, nor after 5 | Observed: with HP at 1, both calls logged HP 1 and the team was still at HP 1 afterwards |
| 6 | Alca (`ALCAFINAL1`) | Corazón del Arma, map 490 event 2 | 6, Lv 100 | Yes, in the event, just before | Observed: HP set to 1 before; the call logged full HP |
| 7 | "el Arma Definitiva" (`ALCAFINAL2`) | Corazón del Arma, map 495 event 1 | 4, Lv 100; a double battle, or a single when the player has one able Pokémon | Yes, in the event, just before | Observed: the call logged double true and full HP after HP was set to 1 |
| 8 | Alca (`ALCAFINAL3`) | Pueblo Cromlech, map 497 event 2 | 1, Lv 100 | None. The player picks one able Pokémon (`chose_and_save_pokemon`, `250_Sacar_Equipo.rb`) and fights it alone, while `pbPartyChanger` holds the rest | Observed: with HP set to 1, the call logged the one chosen Pokémon at HP 1 with the other 6 in V172; the party came back afterwards |

The hall's own names: V257 is "Liga Pokemon" and counts through fights 1–5. S798 is "ALTOMANDOFF", and S805, "Liga pasada", is set on arriving in map 492 after fight 5. The guard calls fights 1–5 "los 4 Reyes y Reinas que guardan el camino hasta el corazón del Arma Definitiva".

| Item | Value | How verified |
|------|-------|--------------|
| Entering | The guard in map 486 explains: sequential fights, the team healed between each, and no going back out to recover until the end. Talking to him sets the respawn point to the guard, S798 and V257 to 0 before he asks; answering Sí carries the player into map 488 (event 6's transfer, its only one), No leaves them there. After S805 the event has no active page, and map 486's event 10, a door with an active page only from S805, carries the player into map 488 instead | Observed: after the talk the respawn point (`$PokemonGlobal.pokecenterMapId`) was map 486 (24, 8), V257 0 and S798 on. Game data: map 486 event 6, page 0, commands 0–2 before the choice at 9 and the transfer at 28, page 1 on S805 empty; map 486 event 10, page 0 on S805, read on 2026-12-15 |
| Before fight 1 | Map 486 holds Floette (heal, PC, move relearner) and the way back out into the dungeon | Game data: map 486 events 4 and 5 |
| During fights 1–5 | The player walks between the four rooms of map 488 through doors that only go forward. The exits back to map 486 (events 34–38) have no active page until S805. Saving is offered by the pause menu | Observed: the doors carried the player forward after each win; events 34–39 had no active page while S805 was off; the pause menu opened in map 488 listed "Guardar", and `$game_system.save_disabled` was false. The menu's save option is unconditional (`206_Menu_Mejorado.rb:1387`) |
| A loss in fights 1–5 | The team is healed and the player is sent back to the guard in map 486. Talking to him again resets V257 to 0, so the four start again from Tornasola | Observed: a stubbed loss at fight 4, with the team at HP 1, put the player at map 486 (24, 8) with the team at full HP (`Kernel.pbStartOver` heals, `098_PField_Field.rb`). Re-entering set V257 to 0, and Tornasola, Aure, Primula and Malvo were all back on page 0 |
| After fight 5 | The player is free on map 488, until they act on its event 41 at (54, 5): a scene with AZ (map 427), then map 492, the heart's base, where S805 and S807 are set. AZ heals the team and sets the respawn point when spoken to. A teleport tile leads back to map 486, and from there into the dungeon | Observed, the battles stubbed: left alone after the win, the player stood free on map 488 at (31, 38) for 1,500 ticks (2026-12-16); after the AZ scene S805 was on. Talking to AZ healed the team and set the respawn point to map 492 (19, 36). The teleport tile carried the player to map 486, and its south exit to map 471. Game data: map 488 event 41, page 0, action button, to map 427; map 492 events 1 and 4 |
| Between fights 6, 7 and 8 | After 6 the player is free on map 428, whose only way on is talking to Ferrofaz. Scenes (maps 493–494) lead to fight 7, an autorun. After 7 the player is free on map 495, whose only way on is a strip to the next scene, and then on map 497, whose only way on is Alca. None of these maps has a way back out. Saving is offered | Observed: the pause menu on map 428 listed "Guardar"; the player was free on maps 428, 495 and 497 between the fights. Game data: the transfer events of maps 428, 491 and 493–497 |
| A loss in fights 6–8 | The player is sent to the last respawn point: AZ in map 492 if he was spoken to, else the guard in map 486. Map 492's restart event gives back any party `pbPartyChanger` holds. Map 486's does not: lost there, fight 8 leaves the player with only the chosen Pokémon and the rest in V172. The way up to Alca (map 492 event 8) resets V261 and S814–S818, so the chain starts again from fight 6 | Observed: a stubbed loss at fight 8 put the player at map 492 (19, 36) with the full party back. Walking up to map 490 reset V261 to 0, and Alca's event was back on page 0. With the respawn at the guard, on 2026-12-17, the party of three, V261 and the respawn point set by eval, fight 8 played and lost put the player on map 486 with the chosen Pokémon alone, the three still in V172 and S822 on. Game data: map 492 events 6 and 8 |
| Where the story ends | After fight 8, scenes (maps 498–501) lead to map 502, where the player is free and Primula sets the respawn point. Talking to Aure starts a scripted wild Auretosk Lv 100 (`pbWildBattle`, its result not checked by the event), then sets S800 "JUEGO PASADO". The epilogue (maps 503, 505–507, the last three named "Epílogo", "Epílogo 2" and "Epílogo 3" in `MapInfos.rxdata`) shows the credit pictures `cred1`–`cred6` and enters the Hall of Fame, and the player is left in Pueblo Lienzo (map 504) | Observed: with the wild battle stubbed, S800 was on after the talk, the epilogue ran to map 504, and the Hall of Fame held one entry. Game data: map 502 events 4 and 7, map 505 event 32, map 506 event 12, map 507 event 3. Map 502 event 4 (command 162) is the only command in the maps and common events that sets S800, and map 507 event 3 (command 131) the only one that calls `pbHallOfFameEntry`, read on 2026-12-15 |

## The Gym Each Trainer Belongs To

The first gym after each trainer's area on the story's route, which series 2 uses to stop paying for trainers left behind ([Series 2 Rules → The Run's Points](../../../series/2/reference/rules.md#the-runs-points)). Read on 2026-12-16 from the base game's map events, not played. Each gym's own trainers belong to it. The trainers are counted by type, name and number, so a rival's three starter variants count three times; the full list is in the site's code, `pkmn/site/shared/trainer-stretches.ts`, and the package's copy of it is written from there ([Package Design → The Points Left](../explanation/package-design.md#the-points-left)).

| Gym | Areas with trainers | Trainers |
|-----|---------------------|----------|
| 1 | Pueblo Lienzo, Ruta 2, Cueva Grisalla, Ruta 3 | 23 |
| 2 | Ruta 4, Bosque Ladera, Pueblo Collage, Ruta 5, Santuario de los Reyes | 24 |
| 3 | Chateau Rosillon, Vieja Biblioteca, Ruta 6, Pantano Profano, Cueva Lóbrega, Cueva Refulgente, Madriguera Profunda, Pueblo Profano, Taller Quemado, Academia Novarte, Colina de Tormenta | 35 |
| 4 | Ruta 8 Este, Ruta 8 Oeste, Chateau Lanto, Pueblo Bodegón, Cámara Druídica | 26 |
| 5 | Restaurante Le Chonk, Ruta 10, Ruta 9, Fort Leviatán, Ruta 11, Isla Certijo, Gruta Tierraunida, La Tarasque, Catacumbas Septentrionales | 29 |
| 6 | Ruta 12, Hospicio Caduco, Viejo Vánitas, Casa de Entrenamiento | 39 |
| 7 | Ruta 13, Ciudad Luminalia - Oeste, Ciudad Luminalia - Sur, Palacio Luminalia, Criptas de Luminalia, Cámaras de Reflexión, Prisión del Olvido, Pirineos de Kalos, Hostal Batik, Torre Oscura | 57 |
| 8 | Ruta 14, Fábrica de Pokéball, Isla Montesanto | 23 |
| 9 | Ruta 15, Ruta 16, Gruta Helada, Ruta 17, Ruta 18, Ciudad Fluxus, Antigua Forja Inundada | 40 |
| 10 | Ruta 19, Cueva Desenlace, Pueblo Mosaico, Ruta 20 | 24 |
| 11 and 12 | Estación de Servicio, Batalla de Kalos Este, Ruta 22, Pesadilla del Circo, Carpa, Torre Prisma, Guarida Team Flare, Balneario Oculto | 14 |
| El Arma Definitiva | Ruta 23, Ruta 24, Ruta 25, Torre Maestra, Ciudad Yantra, El Arma Definitiva, Ruta 26 | 40 |

How each boundary was placed:

- **Gates read in the events:** Ciudad Grisalla's north exit opens on S88 (gym 1); Hisopo sends the player to Chateau Rosillon's opera after gym 2; Ruta 8 Este's two gardeners leave on S150 (gym 3); Ruta 12 needs Surf, given in Ciudad Relieve (gym 5); the guards to Ruta 15 leave on S498, set by the scene in Anturia's cauldron hall after gym 8; the old man on the way to Ruta 19 leaves on S559 (gym 9); the Puerta Yantra needs S744, past gyms 11 and 12.
- **By the route alone,** with no gate found: what lies past Pueblo Bodegón (gym 4), Pueblo Vánitas (gym 6) and Pantano Profano's way to Ciudad Romantis (gym 7).
- **Badges 11 and 12** come from two arcs playable in either order (Villa Pokémon, map 356 event 30, and Costa Sanguina, map 444 event 7), so their trainers are kept together.
- **Side quests** go by when they open, the later gym when in doubt: Isla Montesanto and its Loto from the Fábrica de Pokéball (S531), Mariano and Luciano in Pueblo Acrílico from its hidden room (S495).
- **Check:** no trainer's strongest Pokémon is above the highest level of the leader it is tied to.

### The Gyms' Maps

The maps of each gym, the ways in from outside and the trainers fought inside, read on 2026-12-16 from the map events; the `points-left` check reads them again in the running game. The parties of one trainer count apart, as above.

| Gym | Leader | Maps | Entered from | Trainers inside |
|-----|--------|------|--------------|-----------------|
| 1 | Canola | 20, 21 | Ciudad Grisalla (17) | 6: María, Alexandre and Micael, two parties each |
| 2 | Hisopo | 61, 69 | Ciudad Óleo (59) | 4 |
| 3 | F3 | 84, 87, 89 | Ciudad Novarte (80) | 4 |
| 4 | Zafra | 85, 115 | Pueblo Bodegón (113) | 5 |
| 5 | Loto | La Tarasque: 143, 144, 145 | Ciudad Relieve (133) | 5 |
| 6 | Belladona | 146, 173 | Pueblo Vánitas (141) | 9 |
| 7 | Hibis | Torre Oscura: 262–266, and its scene 268 | Ciudad Batik (247), Hostal Batik (261) | 12 |
| 8 | Anturia | 276, 277, and its scene 279 | Ciudad Romantis (233) | 4 |
| 9 | Rúpico | 305 | Orfebrería (304) | none |
| 10 | Cendera | 321, 322, 332 | Ciudad Fractal (310) | 11 |
| 11 | Siempreviva | Pesadilla del Circo: 374, 380, 407, 408 | Circo Sanguino (379) | 1 |
| 12 | Arrayan | Maraña Oscura: 384, 387, 388 | Villa Pokemon (356), Manantial Profundo (437) | none |

- **Gym 5's other building:** Ciudad Relieve's own bastión (map 149) is Clavelina's, who gives no badge; its pirates, Tetra y Elaine, are outside the gym.
- **An assistant at the door** greets the player in gyms 1 to 6, 8 and 10 (the `metre` events 20/10, 61/5, 87/5, 115/2, 143/5, 146/2, 277/5 and 321/67, map/event); gyms 7, 9, 11 and 12 have none.
- **Fights only one of which can be had:** Crisanto's and Melia's three parties go by the starter (V56), and each of gym 1's musketeers is fought once (S84 for Alexandre), with party 0 or 1 by the answer given.
- **Fights left to chance:** gym 6's nine trainers are drawn at random behind its doors (V154, V155), and how many of the last four of gym 10 are fought goes by V210.

## Not Checked

- **Real battles:** every fight above was stubbed. Whether the battle scene honours the double flag, the AI, the items in the teams and the battle's own handling of the party were not run.
- **The prison's other escapes:** whether anything other than walking (a field move, fast travel) reaches Pinot before the warehouse. The passability search covers walking only.
- **The dungeon's fights and switches:** the three guardians' boss fights and the two panels of map 472 were not played; V255, S787 and S788 were set by eval. Map 473's touch tiles, which move another event, were taken not to move the player. Surf and other field moves were not tried as ways round a grunt. Batin, Jorge, Fausto, Antoine and Harvey's forcing rests on the search, not on a walk.
- **The wild Auretosk:** what a loss or a run from it does.
- **Saving:** the pause menu offered "Guardar" in maps 488 and 428, but no save was made there.
- **Pinot's or Cintia's loss path,** and where a loss in the prison sends the player.
- **Wolfram (`WOLFRAM2`):** whether his fight is needed by the story; only its can-lose page was read.
- **The routes into Ciudad Yantra** from the Puerta Yantra scene were not traced; that it leads there is from its dialogue.
- **The late badges' second setter** (Olivier's, map 356 event 30) was not staged; only the Costa Sanguina scene's badge was observed.
- **The optional verdicts** rest on the absence of readers in the game data, which cannot be observed.
