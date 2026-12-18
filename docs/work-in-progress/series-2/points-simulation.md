# Series 2 — Points Simulation

First run on 2026-12-10 for the task that set series 2's points formula, now in [Series 2 Rules → Points](../../pkmn/series/2/reference/rules.md#points). Re-run on 2026-12-11 with two decisions the owner made that day:

- **Beating story trainers earns run points.** Each trainer counts once, and a mini-boss on a configurable list earns a larger bonus. The weight was left to Claude: sizable, but below what deaths cost, so a death-free run still beats a full clear with many deaths, and the split stays about 50/50.
- **Each blackout in the story costs run points** on top of the deaths it counts. Lost tries in the Pokémon League (Z's finale) pay only their deaths.

Run again on 2026-12-18 on the rules as they stand, every weight and setting unchanged: 13 stretches, the story trainers the site scores, Pokémon Z's 35 scripted fights, and El Arma Definitiva's 8 fights in two blocks ([Since 2026-12-18](#since-2026-12-18), [Re-run of 2026-12-18](#re-run-of-2026-12-18)). The figures below are the 2026-12-11 ones unless a line says otherwise.

This doc proposes series 2's points formula from a simulation of many series. The owner accepts it or takes it to the group; nothing here is decided until then. The settled requirements it works from are in [Discovery → Points](discovery.md#points), [Fainted Pokémon](discovery.md#fainted-pokémon), [Battles Among the Players](discovery.md#battles-among-the-players) and [Configuration](discovery.md#configuration).

## The Proposal in Short

Points come in two halves.

The run (PvE) is scored gym by gym:

- **Gyms:** each gym beaten gives 10 points, minus 1 point for each Pokémon that died in that gym's stretch, counting at most 4 deaths a stretch.
- **Trainers:** each story trainer beaten gives 0.05 points, once. Each mini-boss on the list ([The Mini-Boss List](#the-mini-boss-list)) gives 1 point more.
- **Blackouts:** each blackout in the story costs 3 points on top of its deaths.
- **The finale:** the Pokémon League (Z's finale) gives 4 points for each combat won in the best try. Each death in it costs 1 point, counting at most 8 over all tries. Its lost tries cost no blackout points.
- **The limit:** the stretch in which the death counter reaches 30 loses 35 points once, and from then on each counted death costs 2 points instead of 1.

The battles among the players (PvP):

- **League:** each league match won gives 10 points and each game won 2 points.
- **Tournament:** 30 to the champion, 20 to the finalist, 10 to each semifinal loser and 0 to the rest.

**The winner is the points leader after the tournament.** The tournament is seeded by points when the league ends: the run's gyms, trainers and blackouts, plus the league.

What the proposal gives:

- **The split:** the run carries 45–62% of the spread of final points, and the battles 38–55%, depending on how carefully the group plays. The split is 0.54, 0.62 and 0.45 in the three simulated populations (series-1-like, mixed, incentivised).
- **The tie test:** the owner's example has a flawless locke that comes last in PvP against a perfect PvP with a poor locke.
  - Against the simulation's own players with 41–45 deaths, the run's gap is 88.5–93.8 points, so the PvP side wins by 6–12.
  - Against a scripted 43 deaths spread evenly, with 2 blackouts, an average clear and finale 3/5, the gap is 110, so the run side wins by 10. The two readings now sit on either side of a tie.
- **The limit:** the 30th death costs 36 points, about three league match wins.
- **Death-free against a full clear:** a death-free run that skips every optional fight beats a full clear from 12 deaths on (+0.7 points), and by +8.7 at 20 deaths and +56.7 at 30.
- **A bad stretch:** 8 extra deaths in one stretch cost 4.5–6.7 points when they stay under the limit, and about 40 when they reach it.
- **`limit_penalty` 35 or 55:** with the trainer and blackout terms, 55 is no longer needed for the tie. It overshoots it (gap 108.5–113.8 for the simulated players) and tips the run's share to 0.56–0.72. **35 is recommended** ([35 or 55](#35-or-55)).
- **On the rules as they stand (2026-12-18):** the split is 0.52, 0.62 and 0.47; the scripted tie test gives the run side +11.1 and the simulated one the PvP side by 4.0–9.2; a death-free run still beats a full clear from 12 deaths on (+0.3), by +8.3 at 20 and +56.3 at 30 ([Re-run of 2026-12-18](#re-run-of-2026-12-18)).

## Series 1's Figures

These were read on 2026-12-10 from the site's MCP (`series/1/league` and `series/1/wrapped`). Players are named A–F by their deaths, fewest first. "League" here is series 1's Elite Four, scored on its best try of 5 combats.

| Player | Deaths (Wrapped) | League matches | Elite Four best try | League table | Tournament |
|--------|------------------|----------------|---------------------|--------------|-----|
| A | 13 | 3–2 | 5/5 | 3rd | champion |
| B | 18 | 3–2 | 1/5 | 5th | out in the triangular (0–2) |
| C | 21 | 4–1 | 5/5 | 2nd | semifinal |
| D | 31 | 0–5 | 5/5 | 4th | finalist, through the triangular |
| E | 34 | 1–4 | 3/5 | 6th | semifinal, after beating the 1st seed |
| F | 43 | 4–1 | 5/5 | 1st | out in the triangular (1–1) |

What the model takes from series 1:

- **Deaths:** 13–43 over 8 gyms and the Elite Four, 160 in all (mean about 27). Over Z's 12 gyms that pace is about 20–65.
- **Trainer battles and blackouts:** 1,303 trainer battles won, 10 lost and 9 blackouts. That is about 217 trainer battles a player, and about 0.056 blackouts per death (9 of 160).
- **Bo3 results:** 17 of the 24 matches (15 league, 9 tournament) were 2–0 sweeps.
- **Upsets:** the 6th seed beat the 1st, and a player who went 0–5 in the league reached the tournament final. Match results carry a lot of luck beyond any fixed skill.
- **No visible link between deaths and PvP:** the player with the most deaths topped the league, and the one with the fewest won the tournament.
- **Caveats:** series 1's players had nothing to gain from a careful locke, and its battles were singles on frozen early teams, not doubles. These figures are an anchor, not the model.

## Pokémon Z's Trainers

Counted on 2026-12-11 by `/tmp/claude-1000/s/815504982281/scratchpad/points-sim/trainers.py` (pasted at the end). It reads Z's `PBS/trainers.txt` and `PBS/trainertypes.txt` and every `pbTrainerBattle` call in the extracted events. **Read from files, not played:** which fights are optional, and the order of the story past gym 7, are not checked in game ([Pokémon Z Findings](pokemon-z-findings.md)).

How the count was made:

- **Each trainer counts once.** A trainer is its type, name and number. The same trainer called from several events or event pages is one fight.
- **A rival fight with three starter variants counts once.** This covers `CRISANTO1`–`5` and `MELIA1`–`5` numbered 1–3. The `*ALIADO*`/`*ALIADA*` types never appear in a `pbTrainerBattle` call, so there is no ally fight to count.
- **Each fight is put in the gym stretch its strongest Pokémon fits:** the first gym whose leader's top level (15, 24, 34, 41, 46, 54, 67, 72, 78, 82, 90, 90) is at or above it. This is an inference from levels, not story order.
- **Left out:**
  - Gym leaders (scored by the gym).
  - The 12 `LIDER*R` Lv 100 rematches.
  - The finale (`ALTOMANDOF1`–`4`, `MALVOFINAL`, `ALCAFINAL1`–`3`).
  - The level-scaled fights at Lv 1 (Casa de Entrenamiento's Evaristo and Lucrecia, and Mario and Luigi in Pueblo Acrílico; 12 calls), which look repeatable.
  - 22 fights above Lv 94, the cap before the finale. These are taken as post-game or the finale's approach: the Élite Azoth grunts at El Arma Definitiva and Malvo in Ciudad Yantra at Lv 95, and Crisanto, Melia, Alca, Rosmarino, Volus and the author's own trainer at Lv 100. Checked on 2026-12-11: Malvo is story and on the mini-boss list, and the ten Élite Azoth grunts are story trainers ([Story and Fights → El Arma Definitiva's Dungeon](../../pkmn/games/z/reference/story.md#el-arma-definitivas-dungeon)).

| Stretch (before gym) | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | Total |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Regular trainers | 23 | 19 | 38 | 23 | 17 | 31 | 37 | 30 | 19 | 15 | 7 | 17 | 276 |
| Mini-bosses | 0 | 3 | 3 | 4 | 3 | 5 | 10 | 2 | 3 | 2 | 6 | 1 | 42 |
| Of which look optional | 0 | 0 | 0 | 0 | 2 | 0 | 0 | 1 | 0 | 1 | 2 | 1 | 7 |

The count reads only `pbTrainerBattle` calls. Pokémon Z's own scripted fights (`customTrainerBattle`, 35 events on 14 maps, all past gym 10) score as story trainers since 2026-12-18 ([Competition Format → Decisions](../../pkmn/series/2/explanation/competition-format.md#decisions)): about 35 more fights, 1.75 points, in the stretch of gyms 11 and 12. The re-run of 2026-12-18 holds them, five of Batalla de Kalos Este's soldiers taken as fought, and leaves the split at 0.52, 0.62 and 0.47; three or seven soldiers leave the mixed population's at 0.62 ([Re-run of 2026-12-18](#re-run-of-2026-12-18)).

Stretches 11 and 12 overlap, since badges 11 and 12 are given by separate events (Olivier's in Villa Pokémon and the Costa Sanguina scene), not together ([Story and Fights](../../pkmn/games/z/reference/story.md), from the game data on 2026-12-11, one of the two seen in game); the split between them is by level only.

The finale's files show these fights:

- **At El Arma Definitiva (map 488): five fights.** Tornasola, Aure and Primula, Malvo (`ALTOMANDOF4`, 3 Pokémon at Lv 95), and "del linaje Rojo" (`MALVOFINAL`).
- **At Corazón del Arma: Alca and "el Arma Definitiva"** (a double battle).
- **At Pueblo Cromlech: one more Alca fight,** with 1 Pokémon.

So the finale may hold 5–7 combats, not the 5 the first run assumed; the model keeps 5 and the sensitivity run tries 4 and 7. Checked in game on 2026-12-11, it holds 8 in two blocks, all of them the Pokémon League ([Story and Fights → The Finale](../../pkmn/games/z/reference/story.md#the-finale)). The re-run of 2026-12-18 models the 8 fights, their two blocks and their points, and leaves the mixed population's share at 0.62 ([Re-run of 2026-12-18](#re-run-of-2026-12-18)).

### The Mini-Boss List

Named one-off story trainers with 3 or more Pokémon near the level cap of their stretch. It is a series setting: the list below is the proposed default.

Optional marks are guesses from the map's name (an island, a hidden spa, a side tower), not from playing. Checked on 2026-12-11 ([Story and Fights](../../pkmn/games/z/reference/story.md)): Angeline and Cornelio are story, Plumanegra is optional, Ferrofaz is fought with the lent Pokémon and is off, Pinot is fought with the player's own party and stays, and Malvo in Ciudad Yantra joins as story; the rulebook holds the list ([Series 2 Rules → Mini-Bosses](../../pkmn/series/2/reference/rules.md#mini-bosses)). The table below is as first read. Two other entries needed a check:

- **The Elite Four** is on the list, unlike the coordinator's note that it is handled elsewhere. Z's Elite Four comes after gym 6 as plain story ([Discovery → The Game](discovery.md#the-game)), and nothing else scores it.
- **Ferrofaz and Pinot** are in or near the prison section, which is outside the locke ([Discovery → Mega Evolution](discovery.md#mega-evolution)). If either is fought with the lent Pokémon, it comes off the list.

| Stretch | Trainer | Type | Pokémon | Top level | Map | Mark |
|---|---|---|---|---|---|---|
| 2 | Núbila | `NUBILA1` | 3 | 19 | Bosque Ladera | story |
| 2 | Crisanto | `CRISANTO2` | 3 | 20 | Pueblo Collage | story |
| 2 | Melia | `MELIA2` | 3 | 22 | Santuario de los Reyes | story |
| 3 | Mirra | `MIRRA1` | 3 | 26 | Vieja Biblioteca | story |
| 3 | Merlot | `MERLOT` | 3 | 29 | Pueblo Profano | story |
| 3 | Wolfram | `WOLFRAM1` | 3 | 33 | Academia Novarte | story |
| 4 | Crisanto | `CRISANTO3` | 4 | 36 | Ruta 8 Oeste | story |
| 4 | Núbila | `NUBILA2` | 4 | 38 | Chateau Lanto | story |
| 4 | Lanto | `LANTO1` | 4 | 39 | Chateau Lanto | story |
| 4 | Mirra | `MIRRA2` | 3 | 41 | Pueblo Bodegón | story |
| 5 | Melia | `MELIA3` | 4 | 42 | Ruta 9 | story |
| 5 | Rey de los Acertijos | `REYACERTIJOS` | 3 | 44 | Isla Certijo | looks optional |
| 5 | Espino | `ESPINO` | 3 | 45 | Ruta 11 | looks optional |
| 6 | Crisanto | `CRISANTO4` | 4 | 48 | Ruta 12 | story |
| 6 | Genos | `GENOS1` | 4 | 51 | Viejo Vánitas | story |
| 6 | Wolfram | `WOLFRAM2` | 4 | 52 | Hospicio Caduco | story |
| 6 | Áster Zephir (AZ) | `AZ1` | 3 | 51 | Palacio Luminalia | story |
| 6 | Ferrofaz | `FERROFAZ` | 4 | 53 | Escena Entrenamiento 3 | story (prison?) |
| 7 | Melia | `MELIA4` | 4 | 55 | Ciudad Luminalia - Sur | story |
| 7 | Plumanegra | `PLUMANEGRA` | 3 | 55 | Criptas de Luminalia | story |
| 7 | Lanto | `LANTO2` | 5 | 57 | Palacio Luminalia | story |
| 7 | Tileo (Elite Four) | `ALTOMANDO1` | 4 | 58 | Cámaras de Reflexión | story |
| 7 | Drácena (Elite Four) | `ALTOMANDO2` | 4 | 58 | Cámaras de Reflexión | story |
| 7 | Narciso (Elite Four) | `ALTOMANDO3` | 4 | 58 | Cámaras de Reflexión | story |
| 7 | Malva (Elite Four) | `ALTOMANDO4` | 4 | 58 | Cámaras de Reflexión | story |
| 7 | Áster and Angeline | `AZ2` | 6 | 60 | Palacio Luminalia | story (double) |
| 7 | Cintia | `CINTIA` | 5 | 60 | Escena Liga | story |
| 7 | Pinot | `PINOT` | 4 | 57 | Prisión del Olvido | story (prison?) |
| 8 | Crisanto | `CRISANTO5` | 5 | 71 | Fábrica de Pokéball | story |
| 8 | Loto | `LOTOFINAL` | 4 | 71 | Isla Montesanto | looks optional |
| 9 | AZ | `AZ3` | 6 | 75 | Ruta 18 | story |
| 9 | Melia | `MELIA5` | 5 | 75 | Ruta 18 | story |
| 9 | Mirra | `MIRRA3` | 3 | 76 | Torre Prisma | story |
| 10 | Olivier | `OLIVIER` | 6 | 80 | Pueblo Mosaico | story |
| 10 | Ginia | `GINIA` | 4 | 79 | Cueva Desenlace | looks optional |
| 11 | Alca | `ALCACADUCA` | 5 | 83 | Batalla de Kalos Este | story |
| 11 | Primula and Tornasola | `PRIMULATORNASOLA` | 6 | 85 | Batalla de Kalos Este | story (double) |
| 11 | Angeline | `ANGELINE` | 5 | 90 | Otro Lugar | looks optional |
| 11 | Heraldo del Oro (Mirra) | `MIRRA4` | 6 | 90 | Torre Prisma | story |
| 11 | Lysson | `LYSSON` | 5 | 90 | Guarida Team Flare | story |
| 11 | Urano | `URANO` | 5 | 85 | Balneario Oculto | looks optional |
| 12 | Cornelio (Gran Monje) | `GRANMONJE` | 3 | 94 | Torre Maestra | looks optional |

Left off the list:

- **Crisanto's and Melia's first fights** (1–2 Pokémon).
- **Malvo's early fight** (`ACTORMALVO`, 2 Pokémon).
- **Named trainers of a generic class,** such as Chef Gordon, the critic Eneldo, the Fractal elites and the clowns.

## The Model

Each simulated series has 6 players. Each player has three traits, drawn at random:

- **Carefulness** `c`, from 0 (reckless) to 1 (careful).
- **PvP skill** `s`, drawn from a standard normal and independent of `c`.
- **Take-up** `o`, the share of optional fights taken on, from 30% to 100%.

Each number below is marked as series 1 data (**S1**), from Pokémon Z's files (**Z**, read from files and not seen in game), or an assumption (**A**). The sections below are the model of 2026-12-11; what the re-run of 2026-12-18 changed is in [Since 2026-12-18](#since-2026-12-18).

### The Run

- **12 gyms (Z).** League rounds come after gyms 4, 6, 8, 10 and 12 (Discovery). The death limit is 30 (Discovery).
- **Story trainers per stretch are the counts above (Z).** Half of each stretch's regular trainers are taken as mandatory and the other half as optional (A; the sensitivity run tries 0.3 and 0.8).
  - A player fights every mandatory trainer and each optional one with probability `o`.
  - They fight every story mini-boss, and each optional one with probability `o × (1 − 0.5c)`: careful players skip risky optional bosses more (A).
- **Expected deaths over the run are `4 + 46 × (1 − c)`:** about 50 for the most reckless player and 4 for the most careful (A, sized on S1's 13–43 over 8 gyms).
- **How those deaths spread over the stretches:**
  - Later gyms weigh a little more: each gym's share rises by 8% a gym (A).
  - Within a stretch, deaths scale with the fights taken on, a mini-boss counting as 4 regular fights (A), against a reference player (`o` = 0.65, `c` = 0.5).
  - Deaths per stretch are negative binomial with dispersion 1.5 (A), so a disastrous stretch happens now and then.
- **Blackouts per stretch are Poisson, with mean 0.056 × that stretch's deaths (S1:** 9 blackouts in 160 deaths). So blackouts come with bad stretches. That gives 1.9, 1.5 and 0.9 blackouts a player in the three populations.
- **The finale has 5 combats (A),** the five fights at El Arma Definitiva ([Pokémon Z's Trainers](#pokémon-zs-trainers)). The formula scores the share of combats won, and the sensitivity run tries 4 and 7.
  - Each combat is won with probability `sigmoid(1.2 + 0.8c + 0.3s − 0.15k)`, where `k` is the combat's index (A).
  - A won combat costs about `0.2 + 1.0 × (1 − c)` deaths (Poisson).
  - A lost combat wipes the try's party of 6 (A). In a lost series 1 Elite Four try stored on the site, all six of the party fell in the combat lost.
- **Finale retries:** a player makes up to `1 + round(3 × (1 − c))` tries and stops at a perfect try. A careful player (`c ≥ 0.5`) does not start another try when a lost one could push them over the limit (A). Finale blackouts are not scored.
- **Losing the challenge is not modelled.** A total wipe is fixed by an admin (Discovery), so every player finishes.

### The Battles Among the Players

- **A player's strength in a phase is `s − τ·c − ρ·min(deaths, 30)/30 + noise(0.6)`.** A phase is each league round, played with the deaths up to its gym, and the tournament, played with the deaths before the finale, since finale deaths come back for the tournament (Discovery).
- **τ = 0.3 is the careful-player trade-off:** careful players field somewhat weaker teams because they play safe Pokémon and builds (A).
- **ρ = 0.5 is the cost of a smaller pool:** dead Pokémon cannot be brought (A).
- **The sign of the trade-off cannot be read from 6 players,** so the sensitivity run tries τ from −0.3 to 0.6 and ρ = 0.
- **A match draws a matchup from N(0, 1.5),** because open sheets and team choice favour one side, and the match's 3 games each go to A with probability `sigmoid(strengthA − strengthB + matchup)` (A). Calibrated, 72% of matches are sweeps (S1: 17 of 24), and the player with the higher skill wins 69% of matches.
- **The league is a round robin of 5 rounds.**
- **The tournament is series 1's bracket** ([Series 1 Rules → Final Tournament](../../pkmn/series/1/reference/rules.md#final-tournament)): seeds 1–6, 2–5 and 3–4, a losers' triangular decided on wins, then game difference, then seed (Pokémon difference is left out), semifinals and a final.
- **Being slower is not scored.** Matches have no deadline (S1, Discovery). The model holds a careful player's slowness only in fewer finale tries, fewer optional mini-bosses and τ.

### The Populations

Each candidate is run under three spreads of carefulness, because how the group will play under the new incentives is unknown:

| Population | Carefulness | Mean deaths | Deaths P10–P90 | Players reaching 30 | Blackouts a player |
|------------|-------------|-------------|----------------|---------------------|--------------------|
| series1-like | 0–0.7 | 46 | 25–71 | 78% | 1.9 |
| mixed | 0–1 | 37 | 12–66 | 56% | 1.5 |
| incentivised | 0.5–1 | 22 | 9–37 | 17% | 0.9 |

Every player fights about 228 regular trainers and 38–39 mini-bosses. Trainer points spread by about 2.5–2.7 points (SD) within a series.

### The Measures

Each candidate × population is run over 20,000 series.

- **Share:** each half's share of the spread of final points within a series, `cov(half, total) / var(total)` after taking off each series' mean. The two shares add up to 1.
- **Winner = PvP-best, winner = PvE-best:** how often the series winner also has the top points in that half. Ties count for every player tied.
- **Replay:** the same six players played again with fresh luck (4,000 pairs of series). The table gives the Spearman correlation of the two final rankings and how often the same player wins.
- **Bad gym:** 4 extra deaths in gym 6 for one player. The table gives the points lost and the change in final place, with the PvP results held fixed.
- **Crossing the limit:** the points lost going from 29 deaths to 30.
- **Scripted tie test:** a flawless locke (0 deaths, no blackout, full clear, finale 5/5) against three poor lockes, measured against the PvP range of 100 (5–0 with every game and the tournament won, against 0–5 with no game won and out of the tournament).
  - **Series 1's worst:** 43 deaths (37 in the gyms, spread evenly, and 6 in a lost finale try), 2 blackouts, average clear, finale 3/5.
  - **At the limit:** 30 deaths (24 + 6), 1 blackout, average clear, finale 3/5.
  - **Chaos:** 78 deaths (6 a stretch + 6), 4 blackouts, mandatory fights only, finale 0/5.
- **Simulated tie test:** the same flawless locke against the mean of the simulated players with 41–45 deaths.

### Since 2026-12-18

The re-run brings the model to [Series 2 Rules → The Run's Points](../../pkmn/series/2/reference/rules.md#the-runs-points) with every weight and setting at its current value. Each change is marked as above, with **R** for the rulebook or the site's code, and each assumption is tried in the re-run's sensitivity table ([Re-run of 2026-12-18](#re-run-of-2026-12-18)).

- **13 stretches (R):** the 12 gyms, then El Arma Definitiva's first entry, each scored like a gym. The deaths over the whole run are still `4 + 46 × (1 − c)`, now spread over 13 stretches with the same 8% rise a stretch. League rounds still follow gyms 4, 6, 8, 10 and 12.
- **The story trainers are those the site scores, by stretch (R):** `TRAINERS_BY_STRETCH` in `pkmn/site/shared/trainer-stretches.ts`, the list [Story and Fights → The Gym Each Trainer Belongs To](../../pkmn/games/z/reference/story.md#the-gym-each-trainer-belongs-to) describes, with the mini-boss list of `pkmn/site/shared/series-settings.ts`. This replaces the 2026-12-11 count by levels, which read an extracted `events.tsv` that no longer exists. `stretches.py` (below) counts them:
  - A rival's three starter parties and each of gym 1's musketeers' two parties are one fight (Z). Every other trainer with several parties is fought once a party (A): Casa de Entrenamiento's Evaristo and Lucrecia, Pueblo Acrílico's Mariano and Luciano, Saco and Volus; the sensitivity run counts each of them once.
  - The six optional mini-bosses are those the rulebook names: Rey de los Acertijos, Espino, Plumanegra, Loto, Ginia and Urano (R).
  - Five of Batalla de Kalos Este's soldiers are fought, of the three to seven the battle lets through (A; the sensitivity run tries 3 and 7). The other 25 scripted fights are regular trainers like the rest.
  - The site keeps the trainers of gyms 11 and 12 together, since either badge can come first. The model splits them about evenly: 19 regular trainers and 4 mini-bosses (Urano, the optional one, among them) before gym 11, and 18 and 3 before gym 12 (A; the sensitivity run puts them all before gym 11).

  | Stretch | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | Total |
  |---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
  | Regular trainers | 16 | 17 | 32 | 20 | 24 | 34 | 44 | 19 | 36 | 22 | 19 | 18 | 34 | 335 |
  | Mini-bosses | 0 | 3 | 3 | 4 | 3 | 3 | 11 | 2 | 2 | 2 | 4 | 3 | 2 | 42 |
  | Of which optional | 0 | 0 | 0 | 0 | 2 | 0 | 1 | 1 | 0 | 1 | 1 | 0 | 0 | 6 |

- **El Arma Definitiva is 8 fights in two blocks (R),** scored 2, 4, 6, 8, 11, 13, 15 and 20 after each fight won (the setting `leagueFights`, 2, 2, 2, 2, 3, 2, 2 and 5 a fight), from the best try of fights 1–5 and, once those are beaten, the best try of fights 6–8. A loss in fights 1–5 goes back to fight 1, and a loss in fights 6–8 to fight 6. Its deaths are counted from the first entry, at most 8, and cost no blackout.
  - Each fight is won with the 2026-12-11 probability, `sigmoid(1.2 + 0.8c + 0.3s − 0.15k)`, `k` now running 0–7 (A; the sensitivity run tries a step of 0 and 0.3).
  - The party is filled again after fight 5 (A; the sensitivity run tries without). A lost fight wipes the party of 6, except fight 8, played with one Pokémon, whose loss costs that one (A; the sensitivity run tries 6).
  - The tries are shared by both blocks: up to `1 + round(3 × (1 − c))` in all, and a careful player still starts none that could cross the threshold (A; the sensitivity run gives everyone at least 3).
  - No death between tries (A; the sensitivity run tries 1 on average for each try after the first). The rulebook counts them, but nothing in the model makes one.
- **The tournament is seeded on the run through gym 12 and the league (A), as on 2026-12-11.** The rulebook seeds it on the points at the end of the league, and the site writes the seeds when an admin opens it, which in a series with settings needs every round played but no PC submitted yet (`openTournament`, `pkmn/site/api/_lib/tournament.ts`; [The pkmn Site](../../pkmn/site/explanation/site.md), "The tournament"), so how much of the 13th stretch and El Arma Definitiva counts depends on how far each player is by then. The sensitivity run seeds it on the whole run, El Arma Definitiva included.
- **The scripted tie test's poor lockes win 5 of the 8 fights (A),** the checkpoint, 11 points, against 12 for the old 3 of 5. It moves no share, only the tie test. Their deaths are spread over 13 stretches. Chaos is 84 deaths: 6 a stretch and 6 in the finale. The re-run also prints series 1's worst with 3 of the 8 fights won (6 points).

## The Candidates

Every candidate shares these parts and differs only in the death cost:

- **Gyms and finale:** 10 points a gym and 20 for the finale's best try (4 a combat).
- **Story terms:** 0.05 a trainer, +1 a mini-boss, −3 a blackout.
- **PvP points:** as above.

For candidates A–D the death cost is multiplied by one scale, solved so that the scripted tie test holds exactly against series 1's worst locke.

- **A, linear:** every death costs the same, 1.88 points. There is no cliff.
- **B, linear with a cliff:** 1.14 a death up to 30, 17.1 points lost once at 30, and 2.28 a death after.
- **C, capped stretches with a cliff:** like B, but each stretch counts at most 4 deaths (the finale at most 8). Its shape is cap 4, penalty 30 deaths' worth and 2× after the limit, chosen by the search below; scaled, that is 0.94 a death, 28.3 at the limit and 1.88 after.
- **D, placements:** each stretch ranks the players by its deaths (5 points for the fewest down to 0, ties shared), and the finale ranks them by its best try (×4).

### The Search for C's Shape

The search covered:

- **Gym caps of 3, 4, 5, 6, 8 or no cap.**
- **Limit penalties of 0–40 deaths' worth.**
- **Costs after the limit of 1×, 2× or 3×.**

For each it solved the scale for the tie test and ranked the result by its worst distance from a 0.50 share over the three populations (4,000 series each). The best shapes sit within 0.06–0.10 of 0.50: caps of 3–6 deaths, most with a sizeable cliff. Shapes with no cap fall out of the top twelve; the cliff matters less for the balance than for the weight the limit should carry. The top twelve, re-run on 2026-12-11 with the story terms:

| Gym cap (deaths) | Limit penalty (deaths) | Cost after limit | Scale | series1-like | mixed | incentivised | Worst distance | At-limit tie gap |
|---|---|---|---|---|---|---|---|---|
| 4 | 40 | 1 | 0.98 | 0.46 | 0.56 | 0.44 | 0.06 | 84.3 |
| 6 | 10 | 1 | 1.53 | 0.46 | 0.57 | 0.43 | 0.07 | 77.1 |
| 5 | 30 | 1 | 1.11 | 0.47 | 0.57 | 0.44 | 0.07 | 82.6 |
| 5 | 20 | 1 | 1.29 | 0.44 | 0.55 | 0.42 | 0.08 | 80.3 |
| 4 | 30 | 1 | 1.11 | 0.43 | 0.54 | 0.42 | 0.08 | 82.6 |
| 4 | 40 | 2 | 0.84 | 0.50 | 0.58 | 0.42 | 0.08 | 75.1 |
| 3 | 40 | 1 | 0.99 | 0.43 | 0.53 | 0.42 | 0.08 | 85.1 |
| 6 | 20 | 1 | 1.29 | 0.48 | 0.58 | 0.44 | 0.08 | 80.3 |
| 6 | 0 | 1 | 1.88 | 0.44 | 0.54 | 0.41 | 0.09 | 72.5 |
| 5 | 40 | 1 | 0.98 | 0.49 | 0.59 | 0.46 | 0.09 | 84.3 |
| 4 | 30 | 2 | 0.94 | 0.49 | 0.57 | 0.40 | 0.10 | 72.5 |
| 5 | 10 | 1 | 1.53 | 0.42 | 0.53 | 0.40 | 0.10 | 77.1 |

C keeps cap 4 and 2× after the limit, though it is not the top row, for two reasons:

- **Doubling the cost after the limit keeps the locke worth playing after the limit,** which "never stops the run" asks for. A 1× shape makes a death past 30 no dearer than one before.
- **A round 30-death cliff is simple to say.**

The proposal rounds it to 1 a death, 35 at the limit and 2 after.

### The Search for the Story Settings

The search held the proposal's death costs and varied `trainer_points`, `boss_bonus`, `blackout_cost` and `limit_penalty`, at 4,000 series a population. It shows the run's share, the scripted tie gap (series 1's worst), and how far a death-free run that skips every optional fight stays ahead of a full clear with 20 deaths and 1 blackout. Selected rows:

| trainer_points | boss_bonus | blackout_cost | limit_penalty | series1-like | mixed | incentivised | Scripted tie gap | Death-free minus full clear at 20 deaths |
|---|---|---|---|---|---|---|---|---|
| 0.05 | 1.0 | 3.0 | 25 | 0.48 | 0.56 | 0.39 | 100 | +8.7 |
| **0.05** | **1.0** | **3.0** | **35** | **0.54** | **0.62** | **0.45** | **110** | **+8.7** |
| 0.05 | 1.0 | 3.0 | 55 | 0.64 | 0.72 | 0.57 | 130 | +8.7 |
| 0.1 | 0.5 | 3.0 | 35 | 0.54 | 0.63 | 0.45 | 111 | +5.0 |
| 0.1 | 1.0 | 2.0 | 35 | 0.53 | 0.61 | 0.44 | 111 | +0.5 |
| 0.1 | 1.0 | 3.0 | 35 | 0.54 | 0.62 | 0.45 | 113 | +1.5 |
| 0.1 | 1.0 | 5.0 | 35 | 0.57 | 0.65 | 0.47 | 117 | +3.5 |
| 0.1 | 2.0 | 3.0 | 35 | 0.54 | 0.62 | 0.45 | 115 | −5.5 |
| 0.2 | 1.0 | 3.0 | 35 | 0.54 | 0.62 | 0.46 | 118 | −13.0 |

What the search shows:

- **The trainer settings barely move the split.** Everyone fights the mandatory trainers, so trainer points spread players by only about 2.5 points.
- **The trainer settings do decide the owner's condition.** From 0.1 a trainer, or 2 a boss, a full clear with 20 deaths catches or passes a death-free run.
- **The blackout cost and the limit penalty move the split most.**

Why the proposed story settings:

- **`trainer_points` 0.05:** the whole story is worth about 58 points (0.05 × 318 fights + 42 bosses). The optional fights are worth about 14, so a death-free run that skips them all still wins from 12 deaths on.
  - An optional regular trainer gives 0.05 points, against 0.04–0.12 points of expected deaths and blackouts (careful to reckless). It is worth it only to a careful player.
- **`boss_bonus` 1:** a mini-boss gives 1.05 points against 0.16–0.50 points of expected risk, so taking one on pays for every profile.
- **`blackout_cost` 3:** a blackout costs about as much as 3 more deaths. That bites, but stays under what the deaths of a wiped party cost (up to the stretch's 4 counted) plus the limit they push toward. At 5 the run's share goes up 3 points everywhere.

## Results

The scripted tie test, the run's gap against the PvP range of 100:

| Candidate | Series 1's worst | At the limit | Chaos |
|---|---|---|---|
| A linear | 100 | 72.5 | 193.2 |
| B cliff | 100 | 67.3 | 207.1 |
| C capped + cliff | 100 | 72.5 | 157.4 |
| D placements | 100 | 97.0 | 127.3 |
| Proposed, before the story terms | 99 | 73 | 143 |
| **Proposed** | **110** | **81** | **169.2** |
| `limit_penalty` 55 | 130 | 101 | 189.2 |

By population:

| Candidate | Population | PvE share | Winner = PvP-best | Winner = PvE-best | Replay Spearman | Replay same winner | Bad gym (pts) | Bad gym (places) | Crossing limit (pts) | Winner reached limit |
|---|---|---|---|---|---|---|---|---|---|---|
| A linear | series1-like | 0.64 | 0.51 | 0.56 | 0.47 | 0.39 | 7.5 | +0.22 | 1.9 | 0.45 |
| A linear | mixed | 0.69 | 0.49 | 0.58 | 0.59 | 0.47 | 7.5 | +0.20 | 1.9 | 0.14 |
| A linear | incentivised | 0.44 | 0.61 | 0.46 | 0.48 | 0.42 | 7.5 | +0.27 | 1.9 | 0.02 |
| B cliff | series1-like | 0.73 | 0.45 | 0.62 | 0.48 | 0.41 | 10.1 | +0.26 | 18.3 | 0.35 |
| B cliff | mixed | 0.76 | 0.48 | 0.56 | 0.61 | 0.49 | 9.0 | +0.21 | 18.3 | 0.09 |
| B cliff | incentivised | 0.46 | 0.67 | 0.41 | 0.45 | 0.40 | 8.6 | +0.30 | 18.3 | 0.01 |
| C capped + cliff | series1-like | 0.49 | 0.53 | 0.56 | 0.45 | 0.39 | 6.8 | +0.24 | 29.2 | 0.38 |
| C capped + cliff | mixed | 0.57 | 0.52 | 0.53 | 0.57 | 0.46 | 6.6 | +0.22 | 29.2 | 0.11 |
| C capped + cliff | incentivised | 0.40 | 0.70 | 0.38 | 0.43 | 0.39 | 8.3 | +0.30 | 29.2 | 0.01 |
| D placements | series1-like | 0.31 | 0.69 | 0.42 | 0.44 | 0.37 | 1.8 | +0.09 | – | 0.63 |
| D placements | mixed | 0.34 | 0.65 | 0.45 | 0.46 | 0.39 | 2.0 | +0.09 | – | 0.34 |
| D placements | incentivised | 0.32 | 0.67 | 0.42 | 0.43 | 0.38 | 2.3 | +0.11 | – | 0.08 |
| Before the story terms | series1-like | 0.51 | 0.51 | 0.60 | 0.47 | 0.40 | 7.7 | +0.27 | 36.0 | 0.35 |
| Before the story terms | mixed | 0.60 | 0.51 | 0.56 | 0.58 | 0.47 | 7.5 | +0.24 | 36.0 | 0.09 |
| Before the story terms | incentivised | 0.43 | 0.70 | 0.40 | 0.43 | 0.40 | 9.6 | +0.34 | 36.0 | 0.01 |
| **Proposed** | series1-like | **0.54** | 0.49 | 0.59 | 0.46 | 0.39 | 7.7 | +0.26 | 36.0 | 0.34 |
| **Proposed** | mixed | **0.62** | 0.49 | 0.55 | 0.58 | 0.48 | 7.5 | +0.24 | 36.0 | 0.08 |
| **Proposed** | incentivised | **0.45** | 0.69 | 0.39 | 0.43 | 0.39 | 9.6 | +0.34 | 36.0 | 0.01 |
| `limit_penalty` 55 | series1-like | 0.64 | 0.43 | 0.66 | 0.45 | 0.40 | 9.8 | +0.29 | 56.0 | 0.27 |
| `limit_penalty` 55 | mixed | 0.72 | 0.46 | 0.59 | 0.60 | 0.50 | 9.5 | +0.26 | 56.0 | 0.04 |
| `limit_penalty` 55 | incentivised | 0.56 | 0.68 | 0.39 | 0.41 | 0.39 | 13.1 | +0.39 | 56.0 | 0.00 |

The PvP points' spread within a series is about 24 points (SD) under every candidate. The run's spread is 22–32 points under the proposal.

What the tables show:

- **A and B let the run outweigh PvP** (up to 69% and 76% of the spread) whenever reckless players are about. Their death cost is uncapped, so a reckless player's 60–70 deaths open a gap no PvP result closes. A's cliff is no cliff: the 30th death costs 1.9 points.
- **D holds the share steady but low** (31–34%). It cannot reach 50% and still pass the tie test, because ranks squeeze the run's spread. It also makes a death's price depend on the others' deaths, the opposite of "less competition", and it has no death limit to weigh.
- **C keeps each half between about 40% and 60% in every population,** and the winner is about as often the best at PvP as the best at the run.
- **C's cap and cliff split a bad stretch's cost.** The cap holds down what a disastrous stretch costs in itself (8 extra deaths cost 4.5–6.7 points under the limit), and the cliff makes the limit count (the same 8 deaths cost about 40 when they reach it). The bad-gym column averages both cases, so it is no smaller than A's.
- **The story terms add 2–3 points to the run's share.** Almost all of that comes from blackouts.
- **Luck is real under every candidate.** Played again with fresh luck, the same six end with a ranking correlation of about 0.43–0.6, and the same winner about 40–50% of the time. That comes from the PvP luck calibrated on series 1, not from the formula.

### The Tie Test on Simulated Players

The scripted tie test spreads a poor locke's deaths evenly, so the stretch cap never binds. The simulation's own players with 41–45 deaths have lumpier deaths and better finales.

| Formula | Population | Flawless PvE minus their mean PvE | Their finale share | Their finale deaths | First place tied | +8 deaths in one stretch, under the limit (pts) | The same, reaching it (pts) |
|---|---|---|---|---|---|---|---|
| Proposed | series1-like | 88.5 | 0.81 | 11.8 | 0.1% | 6.7 | 40.6 |
| Proposed | mixed | 88.5 | 0.81 | 11.7 | 0.0% | 5.7 | 40.3 |
| Proposed | incentivised | 93.8 | 0.65 | 10.6 | 0.1% | 4.5 | 40.2 |
| `limit_penalty` 55 | series1-like | 108.5 | 0.81 | 11.8 | 0.0% | 6.7 | 60.6 |
| `limit_penalty` 55 | mixed | 108.5 | 0.81 | 11.7 | 0.0% | 5.7 | 60.3 |
| `limit_penalty` 55 | incentivised | 113.8 | 0.65 | 10.6 | 0.1% | 4.5 | 60.2 |

Trainer points are fractional, so ties for first place almost vanish: 0.0–0.1% of series, against 1–2% before the story terms.

### 35 or 55

Before the story terms the two readings of "about 50/50" pulled apart:

- **`limit_penalty` 35** balanced the spread but missed the simulated tie by about 20 points.
- **55** made the tie but tipped the run's share to 55–70%.

With the story terms the run's gap grew by about 11 points (a flawless locke is also a full clear with no blackout), and the two readings now agree:

- **35:** the simulated tie misses by 6–12 points (PvP side) and the scripted one by 10 (run side), so the example sits between them. The run carries 45–62% of the spread.
- **55:** both tie tests overshoot on the run side (by 8.5–13.8 simulated and 30 scripted), and the run carries 56–72%, with PvP deciding less than half of the spread in every population.

**Recommendation: 35.** If the owner wants the mixed population nearer 50%, 25–30 brings it to about 0.56–0.59, at the cost of moving the simulated tie 5–10 points further toward the PvP side.

### Incentives Under the Proposed Formula

| Situation | Points |
|---|---|
| One more death before the limit | −1 |
| The death that reaches 30 | −36 |
| One more death after the limit | −2 (until the stretch has 4 counted) |
| 4 or 8 extra deaths in one stretch, 10 deaths so far | −4 either way (the cap) |
| A blackout in the story | −3 on top of its deaths |
| An optional regular trainer beaten | +0.05 (expected risk −0.04 to −0.12, careful to reckless) |
| A mini-boss beaten | +1.05 (expected risk −0.16 to −0.50) |
| One more finale combat won in the best try | +4 |
| A lost finale try (6 deaths), 0–10 deaths so far | −6 (no blackout cost) |
| A lost finale try, 24 deaths so far (it crosses the limit) | −41 |
| A lost finale try, 30 or more deaths so far | −12 |

| Death-free, skipping every optional fight (183.6), against a full clear with… | Points |
|---|---|
| 10 deaths, 1 blackout (184.9) | −1.3 |
| 12 deaths, 1 blackout | +0.7 |
| 15 deaths, 1 blackout | +3.7 |
| 20 deaths, 1 blackout | +8.7 |
| 30 deaths, 2 blackouts | +56.7 |
| 43 deaths, 2 blackouts | +82.7 |

What the incentives mean in play:

- **Retrying the finale is an even gamble early and a bad one near the limit.** A lost try costs about as much as one and a half more combats won would give. That is the trade-off the owner's "best try counts, deaths in it count" asks for.
- **Past the finale's cap (8 counted deaths), further tries cost nothing in points.** They still count toward the limit.
- **The cap leaves a disastrous stretch free after its 4th death, in points only.** Those deaths still count toward the limit and shrink the PvP pool, and its blackouts still cost 3 each, so a stretch that is going badly still pays to save.
- **Mini-bosses always pay to take on.** Optional regular trainers pay only for careful players, so a reckless player gains nothing by grinding them.

### Sensitivity (Proposed Formula, Mixed Population)

| Change | PvE share | Winner = PvP-best | Winner = PvE-best | Replay Spearman |
|---|---|---|---|---|
| Defaults | 0.62 | 0.49 | 0.55 | 0.58 |
| τ = −0.3 (careful players field stronger teams) | 0.61 | 0.53 | 0.57 | 0.61 |
| τ = 0 (no trade-off) | 0.62 | 0.52 | 0.57 | 0.59 |
| τ = 0.6 (careful players field much weaker teams) | 0.63 | 0.47 | 0.54 | 0.56 |
| ρ = 0 (deaths never weaken a team) | 0.63 | 0.45 | 0.54 | 0.57 |
| More PvP luck (matchup SD 2.0) | 0.64 | 0.48 | 0.56 | 0.56 |
| Less PvP luck (matchup SD 1.0) | 0.60 | 0.50 | 0.55 | 0.59 |
| Deaths ×1.5 (Z harder than assumed) | 0.66 | 0.42 | 0.64 | 0.59 |
| Deaths ×0.6 | 0.53 | 0.60 | 0.44 | 0.50 |
| Finale of 4 combats | 0.62 | 0.50 | 0.54 | 0.56 |
| Finale of 7 combats | 0.62 | 0.48 | 0.57 | 0.58 |
| Mandatory share of regular trainers 0.3 | 0.62 | 0.50 | 0.55 | 0.58 |
| Mandatory share of regular trainers 0.8 | 0.62 | 0.49 | 0.55 | 0.57 |
| Careful players skip no optional mini-boss | 0.63 | 0.49 | 0.55 | 0.58 |
| Blackouts ×2 | 0.66 | 0.48 | 0.56 | 0.58 |

What moves the split:

- **The careful-player trade-off, the trainer assumptions and the finale's length move it by at most a point or two.**
- **How deadly Z turns out to be moves it most,** and so does how often players black out.
- **If the group plays carefully and deaths are few, PvP decides more series:** 69% of winners are the PvP-best in the incentivised population.
- **Raising `death_cost` and `over_cost` together restores the balance;** the script re-runs that in seconds.

### Re-run of 2026-12-18

The proposed formula, every weight and setting as [Series 2 Rules → Points](../../pkmn/series/2/reference/rules.md#points) and `pkmn/site/shared/series-settings.ts` hold them, on the model of [Since 2026-12-18](#since-2026-12-18), over 20,000 series a population from the same seed. The 2026-12-11 figures are beside it.

| Population | Run share 2026-12-18 | Run share 2026-12-11 | Winner = PvP-best | Winner = PvE-best | Replay Spearman | Replay same winner | Mean deaths | Reaching 30 |
|---|---|---|---|---|---|---|---|---|
| series1-like | **0.52** | 0.54 | 0.51 | 0.59 | 0.46 | 0.41 | 50.2 | 83% |
| mixed | **0.62** | 0.62 | 0.48 | 0.58 | 0.60 | 0.49 | 40.6 | 60% |
| incentivised | **0.47** | 0.45 | 0.67 | 0.43 | 0.44 | 0.41 | 23.7 | 22% |

Unrounded, the shares are 0.5172, 0.6243 and 0.4680. The run's spread within a series is 22.6–31.8 points (SD), the battles' 24.0–24.3. The mean deaths were 46, 37 and 22 in 2026-12-11's model. The deaths before El Arma Definitiva have the same expected total as before, so the rise is its own: the players with 41–45 deaths in all lose 15.1 there in the series1-like and mixed populations, against 11.7–11.8 when it was 5 fights.

The tie tests, against the PvP range of 100:

| Poor locke | Gap 2026-12-18 | Gap 2026-12-11 | Side |
|---|---|---|---|
| Series 1's worst (scripted: 43 deaths, 2 blackouts, average clear, finale 5 of 8) | 111.1 | 110 (3 of 5) | run, by 11.1 |
| The same, finale 3 of 8 | 116.1 | – | run, by 16.1 |
| At the limit (scripted: 30 deaths, 1 blackout, finale 5 of 8) | 82.1 | 81 | PvP, by 17.9 |
| Chaos (scripted: 84 deaths, 4 blackouts, mandatory fights only, finale 0 of 8) | 177.7 | 169.2 | run, by 77.7 |
| Simulated players with 41–45 deaths: series1-like, mixed, incentivised | 90.8, 90.9, 96.0 | 88.5, 88.5, 93.8 | PvP, by 9.2, 9.1 and 4.0 |

The flawless locke scores 210.8. Each tie test stays on the side it was on: the scripted one on the run side, the simulated one on the PvP side. First place is tied in 0.0–0.1% of series.

Death-free, skipping every optional fight (196.2), against a full clear with:

| Deaths and blackouts of the full clear | 2026-12-18 | 2026-12-11 |
|---|---|---|
| 10, 1 blackout | −1.7 | −1.3 |
| 12, 1 blackout | +0.3 | +0.7 |
| 15, 1 blackout | +3.3 | +3.7 |
| 20, 1 blackout | +8.3 | +8.7 |
| 30, 2 blackouts | +56.3 | +56.7 |
| 43, 2 blackouts | +82.3 | +82.7 |

A full clear is worth 60.9 points of trainers and mini-bosses (335 regular trainers and 42 mini-bosses). Eight extra deaths in one stretch cost 5.0–7.3 points under the threshold and 40.2–40.8 when they reach it. `limit_penalty` 55 gives a run share of 0.61, 0.72 and 0.59.

Sensitivity of the proposed formula, mixed population:

| Change | PvE share | Winner = PvP-best | Winner = PvE-best | Replay Spearman |
|---|---|---|---|---|
| Defaults | 0.62 | 0.48 | 0.58 | 0.60 |
| τ = −0.3 | 0.61 | 0.52 | 0.60 | 0.62 |
| τ = 0 | 0.62 | 0.50 | 0.59 | 0.61 |
| τ = 0.6 | 0.63 | 0.45 | 0.57 | 0.59 |
| ρ = 0 | 0.63 | 0.44 | 0.57 | 0.59 |
| More PvP luck (matchup SD 2.0) | 0.64 | 0.47 | 0.59 | 0.58 |
| Less PvP luck (matchup SD 1.0) | 0.60 | 0.49 | 0.57 | 0.62 |
| Deaths ×1.5 | 0.66 | 0.42 | 0.65 | 0.60 |
| Deaths ×0.6 | 0.54 | 0.56 | 0.49 | 0.56 |
| El Arma Definitiva's fights equally hard (step 0) | 0.63 | 0.48 | 0.57 | 0.59 |
| El Arma Definitiva's fights harder in turn (step 0.3) | 0.62 | 0.47 | 0.57 | 0.61 |
| At least 3 tries of El Arma Definitiva for everyone | 0.63 | 0.47 | 0.59 | 0.60 |
| 1 death between tries on average | 0.62 | 0.48 | 0.58 | 0.59 |
| Fight 8 lost costs a party of 6, not 1 | 0.62 | 0.48 | 0.58 | 0.60 |
| The party not filled again after fight 5 | 0.63 | 0.48 | 0.58 | 0.60 |
| The tournament seeded on the whole run, El Arma Definitiva included | 0.62 | 0.48 | 0.58 | 0.60 |
| Each trainer with several parties fought once | 0.62 | 0.48 | 0.58 | 0.59 |
| 3 of Batalla de Kalos Este's soldiers fought | 0.62 | 0.48 | 0.58 | 0.59 |
| 7 of Batalla de Kalos Este's soldiers fought | 0.62 | 0.47 | 0.58 | 0.60 |
| The trainers of gyms 11 and 12 all before gym 11 | 0.60 | 0.50 | 0.55 | 0.59 |
| The 2026-12-11 counts by level, with the 13th stretch and the 35 scripted fights | 0.63 | 0.48 | 0.57 | 0.59 |
| Mandatory share of regular trainers 0.3 | 0.62 | 0.48 | 0.57 | 0.60 |
| Mandatory share of regular trainers 0.8 | 0.63 | 0.48 | 0.58 | 0.59 |
| Careful players skip no optional mini-boss | 0.63 | 0.48 | 0.57 | 0.60 |
| Blackouts ×2 | 0.65 | 0.47 | 0.58 | 0.59 |

What the re-run shows:

- **The settled weights still give what the owner asked for.** Every population's share stays in the 45–62% band of 2026-12-11, at the two decimals the band was given, and both tie tests stay on their side. The mixed population sits on the band's top edge, 0.6243 unrounded: four of the new sensitivity rows (El Arma Definitiva's fights equally hard, at least 3 tries for everyone, the party not filled again, the 2026-12-11 counts) print 0.63, as the hand trial with 13 stretches did on 2026-12-11, after which [Competition Format → Decisions](../../pkmn/series/2/explanation/competition-format.md#decisions) records the formula standing at 0.46–0.63. The owner read the band on 2026-12-18 as a description of the 2026-12-11 run, not a limit: the test is the run and the battles about 50/50, and the formula stands.
- **The new assumptions move the split by at most 0.02,** the even split of gyms 11 and 12 the most. How deadly Z is and how often players black out still move it most.
- **El Arma Definitiva's new scoring changes little:** the whole is still 20 points, and its deaths are still capped at 8.

## The Proposed Formula and Its Settings

Each is a series setting ([Discovery → Configuration](discovery.md#configuration)); the defaults are the simulated ones.

| Setting | Default | What it does |
|---------|---------|--------------|
| `gym_points` | 10 | Points for beating each gym (constant; it shows progress) |
| `death_limit` | 30 | The death counter's limit |
| `death_cost` | 1 | Points lost per counted death before the limit |
| `over_cost` | 2 | Points lost per counted death after the one that reaches the limit |
| `gym_death_cap` | 4 | Deaths counted per gym stretch (deaths past it still count toward the limit) |
| `limit_penalty` | 35 | Points lost once, in the stretch where the counter reaches the limit |
| `trainer_points` | 0.05 | Points per story trainer beaten, each trainer once (gym leaders, rematches and the finale excluded) |
| `boss_bonus` | 1 | Extra points per mini-boss beaten, on top of `trainer_points` |
| `boss_list` | 42 trainers | The mini-bosses ([The Mini-Boss List](#the-mini-boss-list)) |
| `blackout_cost` | 3 | Points lost per blackout in the story, on top of its deaths; none in the finale |
| `finale_points` | 20 | Points for the finale's best try: 2, 4, 6, 8, 11, 13, 15 and 20 after each of El Arma Definitiva's 8 fights since 2026-12-15 ([Since 2026-12-18](#since-2026-12-18)); split evenly over 5 combats, 4 each, as simulated on 2026-12-11 |
| `finale_death_cap` | 8 | Finale deaths counted, over all tries |
| `league_match_win` | 10 | Points per league match won |
| `league_game_win` | 2 | Points per league game won (losing 1–2 still gives 2) |
| `tournament_points` | 30 / 20 / 10 / 0 | Champion / finalist / semifinal loser / out in the first round and triangular |

The run's points for a player are:

```
sum over gyms beaten:  gym_points − cost(stretch)
                       + trainer_points × (trainers beaten in the stretch)
                       + boss_bonus × (mini-bosses beaten in the stretch)
                       − blackout_cost × (blackouts in the stretch)
+ finale_points × (combats won in best try / combats) − cost(finale)
− limit_penalty, once, if the counter has reached death_limit

cost(stretch) = the stretch's deaths up to its cap,
                each at death_cost up to and including the death that reaches death_limit,
                and at over_cost after it
```

## What the Owner Should Confirm

The game facts below (the mini-boss marks, Ferrofaz and Pinot, the Lv 95 fights, the finale's length) were checked in game on 2026-12-11 and the rulebook follows them ([Story and Fights](../../pkmn/games/z/reference/story.md), [Series 2 Rules → Points](../../pkmn/series/2/reference/rules.md#points)); the list is kept as it stood for the run.

- **`limit_penalty` 35, not 55** ([35 or 55](#35-or-55)), or 25–30 for a split nearer 50/50.
- **The story weights:** 0.05 a trainer, 1 more a mini-boss, 3 a blackout. A death-free run that skips every optional fight beats a full clear from 12 deaths on. If "many deaths" means fewer than 12, lower `trainer_points` or `boss_bonus`.
- **The mini-boss list,** chiefly:
  - the Elite Four on it;
  - Ferrofaz and Pinot near the prison section;
  - the seven "looks optional" marks, read from map names only.
- **The Lv 95 fights before the finale** (the Élite Azoth grunts, Malvo in Ciudad Yantra) were left out as the finale's approach. Both are story (checked 2026-12-11): Malvo is on the mini-boss list, and the ten grunts add at most 0.5 points at 0.05 each. On 2026-12-11 the run gained a 13th stretch after gym 12, closed by the El Arma Definitiva milestone and scored like a gym ([Series 2 Rules → The Run's Points](../../pkmn/series/2/reference/rules.md#the-runs-points)). The 2026-12-11 script re-run with `gyms=13` and a 13th entry of 10 regular trainers, 1 mini-boss (Malvo) and 0 optional mini-bosses gave, for the chosen formula, a run share of 0.55, 0.63 and 0.46 (series 1-like, mixed, incentivised; 0.54, 0.62 and 0.45 with 12), a flawless locke of 209.4 points (197.9), and the same tie test (+10.1 against series 1's worst). The re-run of 2026-12-18 models the 13 stretches, with the grunts and Malvo among the 34 regular trainers and 2 mini-bosses the site scores in the 13th ([Re-run of 2026-12-18](#re-run-of-2026-12-18)).
- **The finale's length:** the files show 5 fights at El Arma Definitiva and 2–3 more with Alca and the Weapon. The 2026-12-11 model used 5, and 7 changed nothing in the split; the re-run of 2026-12-18 models the 8 fights the game holds and gives the same split in the mixed population, 0.62.
- **The tie test's "poor locke"** and **ties in the final points:** ties are now rare (0.1%), and series 1's league tie-breaks (head-to-head, wins among the tied, then a draw) are one option ([Series 1 Rules → The League](../../pkmn/series/1/reference/rules.md#the-league)).
- **"Last in PvP" read as 0 PvP points** (0–5 with no game won, out of the tournament). A player who loses every match 1–2 still has 10 points.
- **How heavy the limit is.** Reaching 30 costs 36 points, more than winning the tournament and about three league match wins.
- **The stretch cap of 4 counted deaths,** which makes a disastrous stretch cost no more in itself than a bad one, unless it reaches the limit.
- **The PvP points:** 10 a match, 2 a game, and the tournament at 30/20/10/0. Last in the triangular and first-round losers who go out score the same.
- **Seeding the tournament on the run's points through gym 12 plus the league,** since the finale usually comes after the last round.
- **The model's assumptions** marked (A) above, chiefly:
  - the death totals (4 careful, 50 reckless over 12 gyms);
  - half the regular trainers mandatory;
  - a mini-boss as risky as 4 trainers;
  - blackouts at series 1's rate per death;
  - the finale's 6-death lost try;
  - PvP luck calibrated on series 1's singles.
- **12 gyms, the trainer counts and the finale's combats,** read from Z's files, not seen in game. All are settings. The re-run of 2026-12-18 models 13 stretches, the trainers the site scores and the 8 fights the game holds ([Since 2026-12-18](#since-2026-12-18)).

## How to Re-run

The scripts live in this doc ([The Scripts](#the-scripts)); no copy is kept anywhere else. The re-run of 2026-12-18 ran them from that session's scratchpad (`/tmp/claude-1000/s/923839647325/scratchpad/points-sim/`), which a reboot may clear. Copy `sim.py` and `stretches.py` from below into a folder and run them from there, with numpy 2.5.5:

```
uv run --with numpy==2.5.5 python3 sim.py                           # calibration, candidates, proposal, alternatives, checks, sensitivity (about 35 s)
uv run --with numpy==2.5.5 python3 sim.py --search --story-search   # also both searches (not timed in the re-run)
python3 -I stretches.py <repository root>                           # trainers and mini-bosses per stretch, from the site's code
```

`sim.py` uses a fixed seed (20261210), so it prints the tables of [Re-run of 2026-12-18](#re-run-of-2026-12-18). Its last line is the acceptance check: the proposed formula's share for each half in the mixed population (`run share 0.62, battles share 0.38`). The two searches and the candidates A–D also run on the new model, but only the 2026-12-11 figures are recorded for them ([The Candidates](#the-candidates)). The tables of 2026-12-11 came from the previous version of `sim.py`, in this doc's git history.

To try other settings, edit these at the top of `sim.py`:

- **`STORY`:** `trainer_points`, `boss_bonus` and `blackout_cost`.
- **`CHOSEN` and `ALTERNATIVE`:** the death costs.
- **`MODEL`:** the counts per stretch, from `stretches.py`, and the assumptions.
- **`PVP`, `GYM_POINTS` and `FINALE_FIGHT_POINTS`.**

The settings map onto the script:

- `death_cost`, `over_cost`, `limit_penalty`, `trainer_points`, `boss_bonus` and `blackout_cost` map one to one; in the site's settings they are `stretchDeath`, `deathAfterThreshold`, `deathThresholdPenalty`, `storyTrainer`, `miniBoss` and `blackout`.
- `gym_cap` is `gym_death_cap` (`stretchDeathsMax`), and `finale_cap` is `finale_death_cap` (`leagueDeathsMax`).
- `GYM_POINTS` is `stretchPoints`, `FINALE_FIGHT_POINTS` is `leagueFights`, and `PVP` is `matchWin`, `gameWin` and the tournament's three.
- `MODEL`'s `death_limit` is `deathThreshold`, and the mini-boss list is the site's `miniBosses`, which `stretches.py` reads.

`trainers.py`, which made the 2026-12-11 count, no longer runs: it reads an `events.tsv` extracted to a scratchpad that is gone. It is kept below for that count.

## The Scripts

### sim.py

```python
import sys
import numpy as np

SEED = 20261210
N = 20000
N_REPLAY = 4000
N_SEARCH = 4000

MODEL = dict(
    players=6,
    gyms=13,
    death_limit=30,
    round_gyms=(4, 6, 8, 10, 12),
    gym_weight_step=0.08,
    deaths_reckless=50.0,
    deaths_careful=4.0,
    deaths_dispersion=1.5,
    regular_trainers=(16, 17, 32, 20, 24, 34, 44, 19, 36, 22, 19, 18, 34),
    bosses=(0, 3, 3, 4, 3, 3, 11, 2, 2, 2, 4, 3, 2),
    optional_bosses=(0, 0, 0, 0, 2, 0, 1, 1, 0, 1, 1, 0, 0),
    mandatory_regular_share=0.5,
    boss_risk=4.0,
    boss_skip_careful=0.5,
    blackouts_per_death=0.056,
    finale_fights=8,
    finale_block=5,
    finale_party=6,
    finale_last_party=1,
    finale_refill=True,
    finale_a=1.2,
    finale_b=0.8,
    finale_s=0.3,
    finale_step=0.15,
    finale_win_deaths_reckless=1.2,
    finale_win_deaths_careful=0.2,
    finale_max_tries_extra=3,
    finale_min_tries=1,
    finale_between_deaths=0.0,
    seed_through=12,
    pvp_kappa=1.0,
    pvp_matchup_sd=1.5,
    pvp_phase_sd=0.6,
    tau=0.3,
    rho=0.5,
)

POPULATIONS = {
    "series1-like": (0.0, 0.7),
    "mixed": (0.0, 1.0),
    "incentivised": (0.5, 1.0),
}

PVP = dict(
    league_match_win=10.0,
    league_game_win=2.0,
    tournament_champion=30.0,
    tournament_finalist=20.0,
    tournament_semifinalist=10.0,
    tournament_out=0.0,
)

GYM_POINTS = 10.0
FINALE_FIGHT_POINTS = (2.0, 2.0, 2.0, 2.0, 3.0, 2.0, 2.0, 5.0)


def finale_points(won):
    table = np.concatenate([[0.0], np.cumsum(FINALE_FIGHT_POINTS)])
    return table[np.asarray(won, int)]

STORY = dict(trainer_points=0.05, boss_bonus=1.0, blackout_cost=3.0)

CANDIDATES = {
    "A linear": dict(kind="linear", death_cost=1.0, **STORY),
    "B cliff": dict(kind="cliff", death_cost=1.0, limit_penalty=15.0, over_cost=2.0, **STORY),
    "C capped gyms + cliff": dict(kind="capped", death_cost=1.0, limit_penalty=30.0, over_cost=2.0, gym_cap=4.0, finale_cap=8.0, **STORY),
    "D placements": dict(kind="ranks", gym_rank_points=1.0, finale_rank_points=4.0, **STORY),
}

CHOSEN = dict(kind="capped", death_cost=1.0, limit_penalty=35.0, over_cost=2.0, gym_cap=4.0, finale_cap=8.0, **STORY)

ALTERNATIVE = dict(CHOSEN, limit_penalty=55.0)

NO_STORY = dict(CHOSEN, trainer_points=0.0, boss_bonus=0.0, blackout_cost=0.0)

POOR_LOCKES = {
    "series 1's worst: 43 deaths (37 in the stretches, 6 in a lost finale try), 2 blackouts, average clear, finale 5/8": (37, 5, 6, "average", 2),
    "at the limit: 30 deaths (24 + 6), 1 blackout, average clear, finale 5/8": (24, 5, 6, "average", 1),
    "chaos: 84 deaths (6 a stretch + 6), 4 blackouts, mandatory fights only, finale 0/8": (78, 0, 6, "none", 4),
    "series 1's worst with finale 3/8": (37, 3, 6, "average", 2),
}


def sigmoid(x):
    return 1.0 / (1.0 + np.exp(-x))


def profiles(rng, n, pop):
    lo, hi = POPULATIONS[pop]
    c = rng.uniform(lo, hi, (n, MODEL["players"]))
    s = rng.normal(0.0, 1.0, (n, MODEL["players"]))
    o = rng.uniform(0.3, 1.0, (n, MODEL["players"]))
    return c, s, o


def fights(o, c):
    R = np.array(MODEL["regular_trainers"], float)
    B = np.array(MODEL["bosses"], float)
    Bo = np.array(MODEL["optional_bosses"], float)
    m = MODEL["mandatory_regular_share"]
    pb = o * (1.0 - MODEL["boss_skip_careful"] * c)
    return R * m + R * (1.0 - m) * o, B - Bo + Bo * pb


def run_locke(rng, c, s, o):
    n, p = c.shape
    g = MODEL["gyms"]
    w = 1.0 + MODEL["gym_weight_step"] * np.arange(g)
    w = w / w.sum()
    total = MODEL["deaths_careful"] + (MODEL["deaths_reckless"] - MODEL["deaths_careful"]) * (1.0 - c)
    R = np.array(MODEL["regular_trainers"])
    B = np.array(MODEL["bosses"])
    Bo = np.array(MODEL["optional_bosses"])
    mand = np.rint(R * MODEL["mandatory_regular_share"]).astype(int)
    reg = mand + rng.binomial(R - mand, o[..., None], (n, p, g))
    pb = o * (1.0 - MODEL["boss_skip_careful"] * c)
    boss = (B - Bo) + rng.binomial(Bo, pb[..., None], (n, p, g))
    ref_reg, ref_boss = fights(0.65, 0.5)
    ref = np.maximum(ref_reg + MODEL["boss_risk"] * ref_boss, 1e-9)
    mu = total[..., None] * w[None, None, :] * (reg + MODEL["boss_risk"] * boss) / ref
    r = MODEL["deaths_dispersion"]
    gd = rng.negative_binomial(r, r / (r + mu))
    bl = rng.poisson(MODEL["blackouts_per_death"] * gd)
    fw, fd = run_finale(rng, c, s, gd.sum(-1))
    return dict(gd=gd, reg=reg, boss=boss, bl=bl, fw=fw, fs=fw / MODEL["finale_fights"], fd=fd)


def run_finale(rng, c, s, d0):
    k = MODEL["finale_fights"]
    b = MODEL["finale_block"]
    party = MODEL["finale_party"]
    lim = MODEL["death_limit"]
    tries = np.maximum(1 + np.rint(MODEL["finale_max_tries_extra"] * (1.0 - c)).astype(int), MODEL["finale_min_tries"])
    lam = MODEL["finale_win_deaths_careful"] + (MODEL["finale_win_deaths_reckless"] - MODEL["finale_win_deaths_careful"]) * (1.0 - c)
    best1 = np.zeros(c.shape, int)
    best2 = np.zeros(c.shape, int)
    fd = np.zeros(c.shape, int)
    active = np.ones(c.shape, bool)
    for t in range(int(tries.max())):
        active &= t < tries
        active &= best2 < k - b
        dnow = d0 + fd
        cautious = (c >= 0.5) & (dnow + party > lim) & (dnow < lim) & (t > 0)
        active &= ~cautious
        if not active.any():
            break
        if t > 0:
            fd += np.where(active, rng.poisson(MODEL["finale_between_deaths"], c.shape), 0)
        cleared = best1 >= b
        w1 = np.zeros(c.shape, int)
        w2 = np.zeros(c.shape, int)
        pd = np.zeros(c.shape, int)
        alive = active.copy()
        for j in range(k):
            if j == b and MODEL["finale_refill"]:
                pd = np.zeros(c.shape, int)
            last = j == k - 1
            size = MODEL["finale_last_party"] if last else party
            cur = np.zeros(c.shape, int) if last else pd
            fighting = alive & ((j >= b) | ~cleared)
            pw = sigmoid(MODEL["finale_a"] + MODEL["finale_b"] * c + MODEL["finale_s"] * s - MODEL["finale_step"] * j)
            win = rng.random(c.shape) < pw
            wd = np.minimum(rng.poisson(lam), np.maximum(size - 1 - cur, 0))
            add = np.where(fighting & win, wd, np.where(fighting & ~win, size - cur, 0))
            fd += add
            if not last:
                pd = pd + add
            if j < b:
                w1 += fighting & win
            else:
                w2 += fighting & win
            alive &= win | ~fighting
        best1 = np.maximum(best1, w1)
        best2 = np.maximum(best2, w2)
    return np.where(best1 >= b, b + best2, best1), fd


def bo3(rng, sa, sb):
    m = rng.normal(0.0, MODEL["pvp_matchup_sd"], sa.shape)
    p = sigmoid(MODEL["pvp_kappa"] * (sa - sb + m))
    g = rng.random(sa.shape + (3,)) < p[..., None]
    a2 = g[..., 0].astype(int) + g[..., 1]
    ga = np.where(a2 == 1, 1 + g[..., 2], a2)
    gb = np.where(a2 == 1, 2 - g[..., 2], 2 - a2)
    return ga, gb


def strength(rng, s, c, deaths):
    return s - MODEL["tau"] * c - MODEL["rho"] * np.minimum(deaths, MODEL["death_limit"]) / MODEL["death_limit"] + rng.normal(0.0, MODEL["pvp_phase_sd"], s.shape)


def schedule(p):
    idx = list(range(p))
    rounds = []
    for _ in range(p - 1):
        rounds.append([(idx[i], idx[p - 1 - i]) for i in range(p // 2)])
        idx = [idx[0]] + [idx[-1]] + idx[1:-1]
    return rounds


def run_league(rng, c, s, gd):
    n, p = c.shape
    cum = np.cumsum(gd, -1)
    wins = np.zeros((n, p))
    games = np.zeros((n, p))
    rows = np.arange(n)
    stats = dict(matches=0, sweeps=0, favourite=0)
    for r, pairs in enumerate(schedule(p)):
        gym = MODEL["round_gyms"][r]
        st = strength(rng, s, c, cum[:, :, gym - 1])
        for a, b in pairs:
            ga, gb = bo3(rng, st[:, a], st[:, b])
            wins[:, a] += ga == 2
            wins[:, b] += gb == 2
            games[:, a] += ga
            games[:, b] += gb
            stats["matches"] += n
            stats["sweeps"] += int(((ga == 2) & (gb == 0)).sum() + ((gb == 2) & (ga == 0)).sum())
            stats["favourite"] += int(((s[:, a] > s[:, b]) == (ga == 2)).sum())
    pts = PVP["league_match_win"] * wins + PVP["league_game_win"] * games
    return pts, wins, games, stats


def run_tournament(rng, c, s, gd, seeding_points):
    n, p = c.shape
    rows = np.arange(n)
    st = strength(rng, s, c, gd.sum(-1))
    order = np.argsort(-(seeding_points + rng.random(seeding_points.shape) * 1e-6), axis=1)
    seed_of = np.empty_like(order)
    seed_of[rows[:, None], order] = np.arange(p)[None, :]

    def play(a, b):
        ga, gb = bo3(rng, st[rows, a], st[rows, b])
        w = np.where(ga == 2, a, b)
        l = np.where(ga == 2, b, a)
        return w, l, ga - gb

    w16, l16, d16 = play(order[:, 0], order[:, 5])
    w25, l25, d25 = play(order[:, 1], order[:, 4])
    w34, l34, d34 = play(order[:, 2], order[:, 3])
    tri = np.stack([l16, l25, l34], 1)
    tw = np.zeros((n, 3))
    tg = np.zeros((n, 3))
    for i, j in ((0, 1), (0, 2), (1, 2)):
        ga, gb = bo3(rng, st[rows, tri[:, i]], st[rows, tri[:, j]])
        tw[:, i] += ga == 2
        tw[:, j] += gb == 2
        tg[:, i] += ga - gb
        tg[:, j] += gb - ga
    key = tw * 1000 + tg * 10 - seed_of[rows[:, None], tri] * 0.01
    tri_w = tri[rows, np.argmax(key, 1)]
    sa_w, sa_l, _ = play(w16, w34)
    sb_w, sb_l, _ = play(tri_w, w25)
    champ, fin, _ = play(sa_w, sb_w)
    tournament = np.full((n, p), PVP["tournament_out"])
    tournament[rows, sa_l] = PVP["tournament_semifinalist"]
    tournament[rows, sb_l] = PVP["tournament_semifinalist"]
    tournament[rows, fin] = PVP["tournament_finalist"]
    tournament[rows, champ] = PVP["tournament_champion"]
    return tournament, seed_of


def pve_points(f, run, scale=1.0, through=None):
    lim = MODEL["death_limit"]
    gd, fs, fd, fw = run["gd"], run["fs"], run["fd"], run["fw"]
    reg, boss, bl = run["reg"], run["boss"], run["bl"]
    if through is not None:
        gd, reg, boss, bl = gd[..., :through], reg[..., :through], boss[..., :through], bl[..., :through]
        fs = np.zeros_like(fs, dtype=float)
        fd = np.zeros_like(fd)
        fw = np.zeros_like(fw)
    ngym = gd.shape[-1]
    base = GYM_POINTS * ngym + finale_points(fw)
    base = base + (f["trainer_points"] * (reg + boss) + f["boss_bonus"] * boss - f["blackout_cost"] * bl).sum(-1)
    if f["kind"] == "ranks":
        return base + rank_points(f, gd, fs, fd) * scale
    D = gd.sum(-1) + fd
    if f["kind"] == "linear":
        return base - scale * f["death_cost"] * D
    if f["kind"] == "cliff":
        cost = f["death_cost"] * np.minimum(D, lim) + f["over_cost"] * np.maximum(D - lim, 0) + f["limit_penalty"] * (D >= lim)
        return base - scale * cost
    seq = np.concatenate([gd, fd[..., None]], -1)
    caps = np.full(seq.shape[-1], f["gym_cap"])
    caps[-1] = f["finale_cap"]
    counted = np.minimum(seq, caps)
    cum_before = np.cumsum(seq, -1) - seq
    below = np.clip(lim - cum_before, 0, None)
    under = np.minimum(counted, below)
    over = counted - under
    cost = (f["death_cost"] * under + f["over_cost"] * over).sum(-1) + f["limit_penalty"] * (D >= lim)
    return base - scale * cost


def rank_points(f, gd, fs, fd):
    def ranks(x):
        r = np.zeros(x.shape)
        for i in range(x.shape[-1]):
            r[..., i] = (x < x[..., i : i + 1]).sum(-1) + 0.5 * ((x == x[..., i : i + 1]).sum(-1) - 1)
        return r

    p = gd.shape[-2]
    per_gym = (p - 1) - ranks(np.moveaxis(gd, -1, 0))
    total = f["gym_rank_points"] * per_gym.sum(0)
    fin_key = fs * 1000 - fd
    total = total + f["finale_rank_points"] * ranks(fin_key)
    return total


def scripted_run(deaths, won, finale_deaths, clear="full", blackouts=0):
    g = MODEL["gyms"]
    gd = np.full((1, 1, g), deaths // g)
    gd[0, 0, : deaths % g] += 1
    o = {"full": 1.0, "average": 0.65, "none": 0.0}[clear]
    reg, boss = fights(o, 0.0 if clear == "average" else 1.0 - o)
    if clear == "none":
        reg, boss = fights(0.0, 1.0)
    bl = np.zeros((1, 1, g))
    bl[0, 0, :blackouts] = 1
    return dict(gd=gd, reg=reg[None, None, :], boss=boss[None, None, :], bl=bl, fw=np.array([[won]]), fs=np.array([[won / MODEL["finale_fights"]]]), fd=np.array([[finale_deaths]]))


def scripted_pve(f, deaths, won, finale_deaths, scale, clear="full", blackouts=0):
    run = scripted_run(deaths, won, finale_deaths, clear, blackouts)
    if f["kind"] == "ranks":
        g = MODEL["gyms"]
        top = (MODEL["players"] - 1) * (f["gym_rank_points"] * g + f["finale_rank_points"])
        story = (f["trainer_points"] * (run["reg"] + run["boss"]) + f["boss_bonus"] * run["boss"] - f["blackout_cost"] * run["bl"]).sum()
        return GYM_POINTS * g + float(finale_points(won)) + story + (top * scale if deaths == 0 else 0.0)
    return float(pve_points(f, run, scale)[0, 0])


def poor_pve(f, poor, scale):
    deaths, won, finale_deaths, clear, blackouts = poor
    return scripted_pve(f, deaths, won, finale_deaths, scale, clear, blackouts)


def pvp_range():
    return 5 * PVP["league_match_win"] + 10 * PVP["league_game_win"] + PVP["tournament_champion"] - PVP["tournament_out"]


def solve_scale(f):
    poor = list(POOR_LOCKES.values())[0]
    target = pvp_range()
    lo, hi = 0.01, 20.0
    for _ in range(80):
        mid = 0.5 * (lo + hi)
        gap = scripted_pve(f, 0, MODEL["finale_fights"], 0, mid) - poor_pve(f, poor, mid)
        if gap < target:
            lo = mid
        else:
            hi = mid
    return 0.5 * (lo + hi)


def within_share(a, b):
    t = a + b
    ad = a - a.mean(1, keepdims=True)
    bd = b - b.mean(1, keepdims=True)
    td = t - t.mean(1, keepdims=True)
    v = (td**2).sum()
    return (ad * td).sum() / v, (bd * td).sum() / v


def leaders(x, tol=1e-9):
    return x >= x.max(1, keepdims=True) - tol


def series(rng_seed, f, scale, pop, n, profiles_in=None):
    rng = np.random.default_rng(rng_seed)
    c, s, o = profiles(rng, n, pop) if profiles_in is None else profiles_in
    run = run_locke(rng, c, s, o)
    league, wins, games, stats = run_league(rng, c, s, run["gd"])
    seeding = pve_points(f, run, scale, through=MODEL["seed_through"]) + league
    tournament, _ = run_tournament(rng, c, s, run["gd"], seeding)
    pve = pve_points(f, run, scale)
    pvp = league + tournament
    return dict(run, c=c, s=s, o=o, pve=pve, pvp=pvp, league=league, tournament=tournament, stats=stats)


def final_rank(tot, rng):
    k = tot + rng.random(tot.shape) * 1e-6
    return np.argsort(np.argsort(-k, 1), 1)


def evaluate(name, f, pop, scale):
    out = {}
    r = series(SEED, f, scale, pop, N)
    pve, pvp = r["pve"], r["pvp"]
    tot = pve + pvp
    sh_pve, sh_pvp = within_share(pve, pvp)
    out["share_pve"] = sh_pve
    out["sd_pve"] = (pve - pve.mean(1, keepdims=True)).std()
    out["sd_pvp"] = (pvp - pvp.mean(1, keepdims=True)).std()
    rows = np.arange(N)
    rng = np.random.default_rng(SEED + 7)
    winner = np.argmax(tot + rng.random(tot.shape) * 1e-6, 1)
    out["win_is_pvp_best"] = leaders(pvp)[rows, winner].mean()
    out["win_is_pve_best"] = leaders(pve)[rows, winner].mean()
    D = r["gd"].sum(-1) + r["fd"]
    out["deaths_mean"] = D.mean()
    out["hit_limit"] = (D >= MODEL["death_limit"]).mean()
    out["winner_hit_limit"] = (D[rows, winner] >= MODEL["death_limit"]).mean()
    out["finale_share"] = r["fs"].mean()
    cc = np.corrcoef(D.ravel(), pve.ravel())[0, 1]
    out["corr_deaths_pve"] = cc
    gd2 = r["gd"].copy()
    gd2[:, 0, 5] += 4
    pve2 = pve_points(f, dict(r, gd=gd2), scale)
    out["bad_gym_points"] = (pve[:, 0] - pve2[:, 0]).mean()
    rk1 = final_rank(tot, rng)
    rk2 = final_rank(pve2 + pvp, rng)
    out["bad_gym_places"] = (rk2[:, 0] - rk1[:, 0]).mean()
    out["cross_limit_points"] = None
    if f["kind"] != "ranks":
        a = scripted_pve(f, 29, MODEL["finale_fights"], 0, scale)
        b = scripted_pve(f, 30, MODEL["finale_fights"], 0, scale)
        out["cross_limit_points"] = a - b
    rp = np.random.default_rng(SEED + 11)
    prof = profiles(rp, N_REPLAY, pop)
    x = series(SEED + 101, f, scale, pop, N_REPLAY, prof)
    y = series(SEED + 202, f, scale, pop, N_REPLAY, prof)
    tx = x["pve"] + x["pvp"]
    ty = y["pve"] + y["pvp"]
    rx = final_rank(tx, rng).astype(float)
    ry = final_rank(ty, rng).astype(float)
    rxd = rx - rx.mean(1, keepdims=True)
    ryd = ry - ry.mean(1, keepdims=True)
    out["replay_spearman"] = ((rxd * ryd).sum(1) / np.sqrt((rxd**2).sum(1) * (ryd**2).sum(1))).mean()
    out["replay_same_winner"] = (np.argmin(rx, 1) == np.argmin(ry, 1)).mean()
    out["stats"] = r["stats"]
    return out


def tie_table(f, scale):
    flawless = scripted_pve(f, 0, MODEL["finale_fights"], 0, scale)
    rows = []
    for label, poor in POOR_LOCKES.items():
        gap = flawless - poor_pve(f, poor, scale)
        rows.append((label, gap, gap - pvp_range()))
    return flawless, rows


def effective(f, scale):
    return {k: (round(v * scale, 2) if isinstance(v, float) and k not in ("gym_cap", "finale_cap", "trainer_points", "boss_bonus", "blackout_cost") else v) for k, v in f.items()}


def fmt(x):
    if x is None:
        return "-"
    return f"{x:.2f}"


def report(name, f, scale):
    print(f"\n## {name}")
    print(f"scale {scale:.3f}; effective settings {effective(f, scale)}")
    flawless, rows = tie_table(f, scale)
    print(f"PvP range (5-0, every game, champion vs 0-5, no game, out) = {pvp_range():.1f}; flawless locke PvE = {flawless:.1f}")
    for label, gap, diff in rows:
        print(f"  tie test, poor locke = {label}: PvE gap {gap:.1f}, gap minus PvP range {diff:+.1f}")
    print("| population | PvE share | PvP share | SD PvE | SD PvP | winner = PvP-best | winner = PvE-best | replay Spearman | replay same winner | +4 deaths in gym 6 (pts) | (places) | crossing limit (pts) | hit limit | winner hit limit |")
    print("|---|---|---|---|---|---|---|---|---|---|---|---|---|---|")
    res = {}
    for pop in POPULATIONS:
        o = evaluate(name, f, pop, scale)
        res[pop] = o
        print(f"| {pop} | {o['share_pve']:.2f} | {1 - o['share_pve']:.2f} | {o['sd_pve']:.1f} | {o['sd_pvp']:.1f} | {o['win_is_pvp_best']:.2f} | {o['win_is_pve_best']:.2f} | {o['replay_spearman']:.2f} | {o['replay_same_winner']:.2f} | {o['bad_gym_points']:.1f} | {o['bad_gym_places']:+.2f} | {fmt(o['cross_limit_points'])} | {o['hit_limit']:.2f} | {o['winner_hit_limit']:.2f} |")
    return res


def calibration():
    print("# Model calibration (chosen formula's seeding; the run and the PvP results do not depend on the formula)")
    print("| population | mean deaths | P10 | P50 | P90 | hit limit | finale best share | league sweeps | league match won by higher skill |")
    print("|---|---|---|---|---|---|---|---|---|")
    for pop in POPULATIONS:
        r = series(SEED, CHOSEN, 1.0, pop, N)
        D = r["gd"].sum(-1) + r["fd"]
        st = r["stats"]
        q = np.percentile(D, [10, 50, 90])
        print(f"| {pop} | {D.mean():.1f} | {q[0]:.0f} | {q[1]:.0f} | {q[2]:.0f} | {(D >= MODEL['death_limit']).mean():.2f} | {r['fs'].mean():.2f} | {st['sweeps'] / st['matches']:.2f} | {st['favourite'] / st['matches']:.2f} |")


def sensitivity():
    print("\n# Sensitivity of the chosen formula (mixed population)")
    print("| change | PvE share | winner = PvP-best | winner = PvE-best | replay Spearman |")
    print("|---|---|---|---|---|")
    keep = dict(MODEL)
    for label, changes in [
        ("defaults", {}),
        ("tau = -0.3 (careful players field stronger teams)", {"tau": -0.3}),
        ("tau = 0 (no trade-off)", {"tau": 0.0}),
        ("tau = 0.6 (careful players field much weaker teams)", {"tau": 0.6}),
        ("rho = 0 (deaths never weaken a team)", {"rho": 0.0}),
        ("more PvP luck (matchup SD 2.0)", {"pvp_matchup_sd": 2.0}),
        ("less PvP luck (matchup SD 1.0)", {"pvp_matchup_sd": 1.0}),
        ("deaths x1.5 (Z harder than assumed)", {"deaths_reckless": 75.0, "deaths_careful": 6.0}),
        ("deaths x0.6", {"deaths_reckless": 30.0, "deaths_careful": 2.4}),
        ("El Arma Definitiva's fights equally hard (step 0)", {"finale_step": 0.0}),
        ("El Arma Definitiva's fights harder in turn (step 0.3)", {"finale_step": 0.3}),
        ("at least 3 tries of El Arma Definitiva for everyone", {"finale_min_tries": 3}),
        ("1 death between tries of El Arma Definitiva on average", {"finale_between_deaths": 1.0}),
        ("fight 8 lost costs a party of 6, not 1", {"finale_last_party": 6}),
        ("the party not filled again after fight 5", {"finale_refill": False}),
        ("the tournament seeded on the whole run, El Arma Definitiva included", {"seed_through": None}),
        ("each trainer with several parties fought once", {"regular_trainers": (16, 17, 32, 20, 24, 30, 43, 19, 32, 22, 19, 18, 33)}),
        ("3 of Batalla de Kalos Este's soldiers fought, not 5", {"regular_trainers": (16, 17, 32, 20, 24, 34, 44, 19, 36, 22, 18, 17, 34)}),
        ("7 of Batalla de Kalos Este's soldiers fought, not 5", {"regular_trainers": (16, 17, 32, 20, 24, 34, 44, 19, 36, 22, 20, 19, 34)}),
        ("the pool of gyms 11 and 12 all in stretch 11", {"regular_trainers": (16, 17, 32, 20, 24, 34, 44, 19, 36, 22, 37, 0, 34), "bosses": (0, 3, 3, 4, 3, 3, 11, 2, 2, 2, 7, 0, 2), "optional_bosses": (0, 0, 0, 0, 2, 0, 1, 1, 0, 1, 1, 0, 0)}),
        ("the 2026-12-11 counts by level, with the 13th stretch and the 35 scripted fights", {"regular_trainers": (23, 19, 38, 23, 17, 31, 37, 30, 19, 15, 25, 34, 10), "bosses": (0, 3, 3, 4, 3, 4, 10, 2, 3, 2, 6, 1, 1), "optional_bosses": (0, 0, 0, 0, 2, 0, 1, 1, 0, 1, 1, 0, 0)}),
        ("mandatory share of regular trainers 0.3", {"mandatory_regular_share": 0.3}),
        ("mandatory share of regular trainers 0.8", {"mandatory_regular_share": 0.8}),
        ("careful players skip no optional mini-boss", {"boss_skip_careful": 0.0}),
        ("blackouts x2", {"blackouts_per_death": 0.112}),
    ]:
        MODEL.clear()
        MODEL.update(keep)
        MODEL.update(changes)
        o = evaluate("chosen", CHOSEN, "mixed", 1.0)
        print(f"| {label} | {o['share_pve']:.2f} | {o['win_is_pvp_best']:.2f} | {o['win_is_pve_best']:.2f} | {o['replay_spearman']:.2f} |")
    MODEL.clear()
    MODEL.update(keep)


def incentives(f):
    print("\n# Incentives under the chosen formula")
    K = MODEL["finale_fights"]
    print(f"finale points after each fight won in the best try = {[float(x) for x in finale_points(np.arange(1, K + 1))]}")
    for d0 in (0, 10, 24, 30, 40):
        a = scripted_pve(f, d0, 5, 0, 1.0)
        b = scripted_pve(f, d0, 5, 6, 1.0)
        print(f"  a lost finale try (6 deaths) after {d0} run deaths costs {a - b:.1f} points")
    for d0 in (0, 20, 29, 35, 50):
        a = scripted_pve(f, d0, K, 0, 1.0)
        b = scripted_pve(f, d0 + 1, K, 0, 1.0)
        print(f"  one more death after {d0} (spread over the stretches) costs {a - b:.1f} points")
    for d0 in (10, 40):
        run = scripted_run(d0, K, 0)
        base = pve_points(f, run)[0, 0]
        for extra in (2, 4, 8):
            g2 = run["gd"].copy()
            g2[0, 0, -1] += extra
            print(f"  {extra} more deaths in the last stretch after {d0} cost {base - pve_points(f, dict(run, gd=g2))[0, 0]:.1f} points")
    print(f"  a blackout in the story costs {f['blackout_cost']:.1f} points on top of its deaths; a lost finale try pays only its deaths")
    flawless_none = scripted_pve(f, 0, K, 0, 1.0, "none")
    for d0 in (10, 12, 15, 20, 30, 43):
        full = scripted_pve(f, d0, K, 0, 1.0, "full", round(MODEL["blackouts_per_death"] * d0))
        print(f"  flawless skipping every optional fight ({flawless_none:.1f}) minus a full clear with {d0} deaths ({full:.1f}) = {flawless_none - full:+.1f}")


def search():
    print("\n# Search over the capped shape (C): scale solved for the tie test, N = %d a population" % N_SEARCH)
    print("| gym cap (deaths) | limit penalty (deaths) | over cost (x) | scale | series1-like | mixed | incentivised | worst distance from 0.50 | at-limit tie gap |")
    print("|---|---|---|---|---|---|---|---|---|")
    rows = []
    for cap in (3, 4, 5, 6, 8, 99):
        for lp in (0, 10, 20, 30, 40):
            for oc in (1, 2, 3):
                f = dict(kind="capped", death_cost=1.0, limit_penalty=float(lp), over_cost=float(oc), gym_cap=float(cap), finale_cap=float(2 * cap), **STORY)
                sc = solve_scale(f)
                shares = []
                for pop in POPULATIONS:
                    r = series(SEED, f, sc, pop, N_SEARCH)
                    shares.append(within_share(r["pve"], r["pvp"])[0])
                worst = max(abs(x - 0.5) for x in shares)
                at_limit = tie_table(f, sc)[1][1][1]
                rows.append((worst, cap, lp, oc, sc, shares, at_limit))
    rows.sort(key=lambda r: r[0])
    for worst, cap, lp, oc, sc, shares, at_limit in rows[:12]:
        print(f"| {cap} | {lp} | {oc} | {sc:.2f} | {shares[0]:.2f} | {shares[1]:.2f} | {shares[2]:.2f} | {worst:.2f} | {at_limit:.1f} |")


def realistic_checks(label, f):
    print(f"\n# The {label} formula on simulated players")
    print("| population | flawless PvE minus mean PvE of players with 41-45 deaths | their finale share | their finale deaths | first place tied | +8 deaths in gym 6, not reaching the limit (pts) | the same, reaching it (pts) | share reaching it |")
    print("|---|---|---|---|---|---|---|---|")
    flawless = scripted_pve(f, 0, MODEL["finale_fights"], 0, 1.0)
    for pop in POPULATIONS:
        r = series(SEED, f, 1.0, pop, N)
        D = r["gd"].sum(-1) + r["fd"]
        m = (D >= 41) & (D <= 45)
        tot = r["pve"] + r["pvp"]
        tied = ((tot == tot.max(1, keepdims=True)).sum(1) > 1).mean()
        g2 = r["gd"].copy()
        g2[:, 0, 5] += 8
        loss = r["pve"][:, 0] - pve_points(f, dict(r, gd=g2))[:, 0]
        cross = (D[:, 0] < MODEL["death_limit"]) & (D[:, 0] + 8 >= MODEL["death_limit"])
        print(f"| {pop} | {flawless - r['pve'][m].mean():.1f} | {r['fs'][m].mean():.2f} | {r['fd'][m].mean():.1f} | {tied:.3f} | {loss[~cross].mean():.1f} | {loss[cross].mean():.1f} | {cross.mean():.2f} |")


def battles_breakeven(f):
    print("\n# Story trainers")
    ref_reg, ref_boss = fights(0.65, 0.5)
    ref = (ref_reg + MODEL["boss_risk"] * ref_boss).sum()
    print(f"  regular trainers {sum(MODEL['regular_trainers'])}, mini-bosses {sum(MODEL['bosses'])} ({sum(MODEL['optional_bosses'])} optional); a full clear gives {f['trainer_points'] * (sum(MODEL['regular_trainers']) + sum(MODEL['bosses'])) + f['boss_bonus'] * sum(MODEL['bosses']):.1f} points")
    for c in (0.2, 0.5, 0.8):
        total = MODEL["deaths_careful"] + (MODEL["deaths_reckless"] - MODEL["deaths_careful"]) * (1.0 - c)
        per = total / ref
        print(f"  carefulness {c}: an optional trainer adds {per:.3f} expected deaths ({per * f['death_cost'] + per * MODEL['blackouts_per_death'] * f['blackout_cost']:.2f} points with blackouts) for {f['trainer_points']:.2f}; a mini-boss adds {per * MODEL['boss_risk']:.2f} ({MODEL['boss_risk'] * per * (f['death_cost'] + MODEL['blackouts_per_death'] * f['blackout_cost']):.2f} points) for {f['trainer_points'] + f['boss_bonus']:.2f}")
    print("| population | trainer points SD within a series | blackouts per player | regular trainers fought | mini-bosses fought |")
    print("|---|---|---|---|---|")
    for pop in POPULATIONS:
        r = series(SEED, f, 1.0, pop, N)
        tp = (f["trainer_points"] * (r["reg"] + r["boss"]) + f["boss_bonus"] * r["boss"]).sum(-1)
        print(f"| {pop} | {(tp - tp.mean(1, keepdims=True)).std():.1f} | {r['bl'].sum(-1).mean():.2f} | {r['reg'].sum(-1).mean():.0f} | {r['boss'].sum(-1).mean():.1f} |")


def story_search():
    print("\n# Search over the story settings (capped shape, death_cost 1, over_cost 2, cap 4, N = %d a population)" % N_SEARCH)
    print("| trainer_points | boss_bonus | blackout_cost | limit_penalty | series1-like | mixed | incentivised | worst distance | scripted tie gap | flawless-none minus full clear at 20 deaths |")
    print("|---|---|---|---|---|---|---|---|---|---|")
    for tp in (0.05, 0.1, 0.2):
        for bb in (0.5, 1.0, 2.0):
            for bc in (2.0, 3.0, 5.0):
                for lp in (25.0, 35.0, 55.0):
                    f = dict(CHOSEN, trainer_points=tp, boss_bonus=bb, blackout_cost=bc, limit_penalty=lp)
                    shares = []
                    for pop in POPULATIONS:
                        r = series(SEED, f, 1.0, pop, N_SEARCH)
                        shares.append(within_share(r["pve"], r["pvp"])[0])
                    gap = tie_table(f, 1.0)[1][0][1]
                    margin = scripted_pve(f, 0, MODEL["finale_fights"], 0, 1.0, "none") - scripted_pve(f, 20, MODEL["finale_fights"], 0, 1.0, "full", 1)
                    worst = max(abs(x - 0.5) for x in shares)
                    print(f"| {tp} | {bb} | {bc} | {lp:.0f} | {shares[0]:.2f} | {shares[1]:.2f} | {shares[2]:.2f} | {worst:.2f} | {gap:.0f} | {margin:+.1f} |")


def main():
    calibration()
    if "--search" in sys.argv:
        search()
    if "--story-search" in sys.argv:
        story_search()
    print("\n# Candidates (death costs scaled so the tie test holds against series 1's worst locke)")
    for name, f in CANDIDATES.items():
        report(name, f, solve_scale(f))
    print("\n# Chosen formula, rounded settings")
    report("before the story terms (trainer_points, boss_bonus, blackout_cost 0)", NO_STORY, 1.0)
    res = report("chosen", CHOSEN, 1.0)
    report("alternative: chosen with limit_penalty 55", ALTERNATIVE, 1.0)
    incentives(CHOSEN)
    realistic_checks("chosen", CHOSEN)
    realistic_checks("alternative", ALTERNATIVE)
    battles_breakeven(CHOSEN)
    sensitivity()
    m = res["mixed"]
    print("\nCHOSEN, unrounded run share: " + ", ".join(f"{pop} {o['share_pve']:.4f}" for pop, o in res.items()))
    print(f"CHOSEN (mixed population): run share {m['share_pve']:.2f}, battles share {1 - m['share_pve']:.2f}")


if __name__ == "__main__":
    main()
```

### stretches.py

```python
import re
import sys

ROOT = sys.argv[1] if len(sys.argv) > 1 else "."
STRETCHES = ROOT + "/pkmn/site/shared/trainer-stretches.ts"
SETTINGS = ROOT + "/pkmn/site/shared/series-settings.ts"

OPTIONAL = {"REYACERTIJOS", "ESPINO", "PLUMANEGRA", "LOTOFINAL", "GINIA", "URANO"}
SOLDIERS = {"CARABINEROEN", "CARABINERAEN"}


def fights(stretch, ttype, parties):
    if re.fullmatch(r"(CRISANTO|MELIA)(\d|FINAL)", ttype):
        return 1
    if stretch == 1 and ttype.startswith("MOSQUETER"):
        return 1
    return max(1, len(parties))


def main():
    src = open(STRETCHES, encoding="utf-8").read().split("AREAS_BY_STRETCH")[0]
    settings = open(SETTINGS, encoding="utf-8").read()
    bosses = set(re.findall(r'"(\w+)"', re.search(r"\n  miniBosses: \[(.*?)\]", settings, re.S).group(1)))
    stretch = None
    rows = {}
    for line in src.splitlines():
        m = re.match(r"\s+(\d+): \[", line)
        if m:
            stretch = int(m.group(1))
            rows[stretch] = [0, 0, 0, 0]
            continue
        m = re.match(r'\s+\["(\w+)", "[^"]*"((?:, \d+)*)\]', line)
        if not m:
            continue
        ttype, parties = m.group(1), re.findall(r"\d+", m.group(2))
        r = rows[stretch]
        if ttype in SOLDIERS:
            r[3] += 1
        elif ttype in bosses:
            r[1] += 1
            r[2] += ttype in OPTIONAL
        else:
            r[0] += fights(stretch, ttype, parties)
    print("stretch: regular, mini-bosses, of which optional, soldier names")
    for s, r in sorted(rows.items()):
        print(s, r)
    print("mini-bosses on the list", len(bosses), "placed", sum(r[1] for r in rows.values()))


if __name__ == "__main__":
    main()
```

### trainers.py

```python
import re
import sys
from collections import defaultdict

ROOT = "/tmp/claude-1000/s/815504982281/scratchpad/pkmnz"
PBS = ROOT + "/game/Pokemon Z v2.19/PBS"
EVENTS = ROOT + "/extracted/events.tsv"

LEADER_MAX = [15, 24, 34, 41, 46, 54, 67, 72, 78, 82, 90, 90]
CAP_BEFORE_FINALE = 94

FINALE = {"ALTOMANDOF1", "ALTOMANDOF2", "ALTOMANDOF3", "ALTOMANDOF4", "MALVOFINAL", "ALCAFINAL1", "ALCAFINAL2", "ALCAFINAL3"}
ELITE_FOUR = {"ALTOMANDO1", "ALTOMANDO2", "ALTOMANDO3", "ALTOMANDO4"}

BOSSES = {
    "NUBILA1": False, "CRISANTO2": False, "MELIA2": False,
    "MIRRA1": False, "MERLOT": False, "WOLFRAM1": False,
    "CRISANTO3": False, "NUBILA2": False, "LANTO1": False, "MIRRA2": False,
    "MELIA3": False, "REYACERTIJOS": True, "ESPINO": True,
    "CRISANTO4": False, "GENOS1": False, "WOLFRAM2": False, "AZ1": False, "FERROFAZ": False,
    "MELIA4": False, "PLUMANEGRA": False, "LANTO2": False, "ALTOMANDO1": False, "ALTOMANDO2": False,
    "ALTOMANDO3": False, "ALTOMANDO4": False, "AZ2": False, "CINTIA": False, "PINOT": False,
    "CRISANTO5": False, "LOTOFINAL": True,
    "AZ3": False, "MELIA5": False, "MIRRA3": False,
    "OLIVIER": False, "GINIA": True,
    "ALCACADUCA": False, "PRIMULATORNASOLA": False, "ANGELINE": True, "MIRRA4": False, "LYSSON": False, "URANO": True,
    "GRANMONJE": True,
}


def read_trainers():
    lines = [l.rstrip("\n") for l in open(PBS + "/trainers.txt", encoding="utf-8-sig")]
    lines = [l for l in lines if l.strip() and not l.startswith("#")]
    out = {}
    i = 0
    while i < len(lines):
        ttype = lines[i].strip()
        nm = lines[i + 1].strip().split(",")
        name = nm[0]
        tid = int(nm[1]) if len(nm) > 1 and nm[1].strip() else 0
        n = int(lines[i + 2].split(",")[0])
        mons = lines[i + 3 : i + 3 + n]
        i += 3 + n
        levels = [int(m.split(",")[1]) for m in mons]
        out[(ttype, name, tid)] = levels
    return out


def read_types():
    t = {}
    for l in open(PBS + "/trainertypes.txt", encoding="utf-8-sig"):
        if l.startswith("#") or not l.strip():
            continue
        f = l.rstrip("\n").split(",")
        t[f[1]] = (int(f[0]), f[2])
    return t


CALL = re.compile(r'pbTrainerBattle\(PBTrainers::(\w+),"([^"]*)",_I\(.*?\),(true|false),(\d+)')


def read_battles():
    found = defaultdict(set)
    for l in open(EVENTS, encoding="utf-8"):
        if "pbTrainerBattle(" not in l:
            continue
        f = l.rstrip("\n").split("\t")
        for m in CALL.finditer(l):
            found[(m.group(1), m.group(2), int(m.group(4)))].add((f[0], m.group(3) == "true"))
    return found


def group_key(ttype, name, tid):
    m = re.fullmatch(r"(CRISANTOALIADO|MELIAALIADA)(\d)", ttype)
    if m:
        return (m.group(1), name, int(m.group(2)) // 3)
    if re.fullmatch(r"(CRISANTO|MELIA)\d", ttype) and tid > 0:
        return (ttype, name, (tid - 1) // 3)
    return (ttype, name, tid)


def stretch(maxlv):
    for g, L in enumerate(LEADER_MAX):
        if maxlv <= L:
            return g + 1
    return 12 if maxlv <= CAP_BEFORE_FINALE else None


def main():
    trainers = read_trainers()
    types = read_types()
    battles = read_battles()
    groups = {}
    missing = []
    for key, where in battles.items():
        if key not in trainers:
            alt = [k for k in trainers if k[0] == key[0] and k[1] == key[1]]
            if not alt:
                missing.append(key)
                continue
            lv = trainers[alt[0]]
        else:
            lv = trainers[key]
        gk = group_key(*key)
        g = groups.setdefault(gk, dict(levels=lv, maps=set(), double=False, keys=[]))
        g["maps"] |= {w[0] for w in where}
        g["double"] |= any(w[1] for w in where)
        g["keys"].append(key)
        if max(lv) > max(g["levels"]):
            g["levels"] = lv
    rows = []
    excluded = defaultdict(int)
    for gk, g in groups.items():
        ttype = gk[0]
        mx = max(g["levels"])
        if re.fullmatch(r"LIDER\d+", ttype):
            excluded["gym leaders"] += 1
            continue
        if re.fullmatch(r"LIDER\d+R", ttype):
            excluded["LIDER*R rematches"] += 1
            continue
        if ttype in FINALE:
            excluded["finale"] += 1
            continue
        if mx <= 1:
            excluded["level-scaled (Casa de Entrenamiento, Mario and Luigi)"] += 1
            continue
        st = stretch(mx)
        if st is None:
            excluded["above the cap of 94 (post-game or finale)"] += 1
            continue
        rows.append((st, types.get(ttype, (999, ""))[0], ttype, gk[1], gk[2], len(g["levels"]), mx, sorted(g["maps"])[0], g["double"]))
    rows.sort()
    mode = sys.argv[1] if len(sys.argv) > 1 else "summary"
    if mode == "all":
        for r in rows:
            print("\t".join(str(x) for x in r))
        return
    per = defaultdict(int)
    boss = defaultdict(int)
    opt = defaultdict(int)
    for r in rows:
        if r[2] in BOSSES:
            boss[r[0]] += 1
            opt[r[0]] += BOSSES[r[2]]
            if mode == "bosses":
                print(f"| {r[0]} | {r[3]} | `{r[2]}` | {r[5]} | {r[6]} | {r[7].split(':', 1)[1]} | {'looks optional' if BOSSES[r[2]] else 'story'} |")
        else:
            per[r[0]] += 1
    print("excluded", dict(excluded), "missing from trainers.txt", missing)
    print("regular trainers per stretch", [per[g] for g in range(1, 13)], "total", sum(per.values()))
    print("mini-bosses per stretch", [boss[g] for g in range(1, 13)], "total", sum(boss.values()))
    print("of which optional", [opt[g] for g in range(1, 13)], "total", sum(opt.values()))


if __name__ == "__main__":
    main()
```
