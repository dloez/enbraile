# Series 2 — Discovery

Opened on 2026-12-07 for the group's next series, graduating the backlog idea "pkmn: the next series' rules" (owner, 2026-12-06), and updated on 2026-12-10 with the group's meeting of that day. It gathers the meeting's decisions, the owner's answers to what the meeting left open (asked one by one the same day), series 1's live quiz and Wrapped, and the group's earlier notes. Only [Decided](#decided) is settled, from the meeting and the owner's answers the same day; what is left is in [tasks](tasks.md).

## Goal

Series 2's rulebook and competition format, written into `docs/pkmn/series/2/` as series 1's are in [Series 1 Rules](../../pkmn/series/1/reference/rules.md) and [Competition Format](../../pkmn/series/1/explanation/competition-format.md), and the game package and site support it needs.

## The Meeting of 2026-12-10

The group met on 2026-12-10 and answered the questions open then. The owner's minutes, verbatim, are the source for [Decided](#decided); where an answer was hedged or unclear, the owner settled it the same day.

> **1. Qué juego y qué generaciones**
> - ¿Añil otra vez con un nuevo paquete Randomlocke, u otro juego? **Pokémon Z**
> - ¿Qué generaciones se permiten? **Gen 1–7**
>
> **2. Qué pasa con los Pokémon debilitados**
> - ¿Hay alguna forma de revivir un Pokémon debilitado? **No, se queda muerto**
> - ¿Hay penalización por debilitar Pokémon? **Sí**
> - ¿La mecánica son vidas? **Sí**
> - ¿Cuántas vidas, y para qué tramo? **30**: contador de muertes en lugar de vidas, incremental
> - ¿Qué pasa cuando alguien llega a 0 vidas? puede q no sean vidas, puntuacion por tramos a revisar
>
> **3. Legendarios y Pokémon fuertes**
> - ¿Legendarios? **Todos permitidos**
> - ¿Singulares? **Todos permitidos**
> - ¿Pseudolegendarios? **Todos permitidos**
> - ¿"Más de 600" incluye también otros Pokémon con estadísticas base totales por encima de 600? **Sí**
> - limite de pokemon tochos (>550)? _(añadida en la reunión)_ **2**: para el locke y para los combates (no cuenta la mega evolucionada) solo el base
>
> **4. Cómo se cambian las naturalezas**
> - ¿Se permite cambiar la naturaleza de un Pokémon? **Sí**
> - ¿Cómo se cambian las naturalezas? **Solo mentas encontradas, ninguna comprada**
>
> **5. Probabilidad shiny y la Poción Brillante**
> - ¿Qué probabilidad shiny en salvajes? **Cerca de 1 de 300 (×1,7)**: claude decide con maximo 6 por pc
> - ¿La Poción Brillante? **Quitada de la tienda y de los objetos**
> - democratizar los shinys? _(añadida en la reunión)_ **probabilidad dinamica en funcion del resto de shinies que hayan salido**
>
> **6. Cómo se permite la Megaevolución**
> - ¿Se permite la Megaevolución? **Sí**
> - Megapiedras: ¿solo las encontradas, o también se pueden comprar? **Solo encontradas**: tienda al final, solo puedes comprar una
>
> **7. Qué da ganar un gimnasio**
> - ¿Ganar cada gimnasio debería dar una recompensa? **Sí**
> - ¿Cuál es la recompensa? **Cada jugador elige**: elige entre: huevo sin duplicado de la ultima pool (asgurando quitar mierdones), mega piedra random sin duplicada de tu pool (cuando se desbloqueen las megas), miniseta Y menta elegida,
>
> **8. Combates entre nosotros**
> - ¿Qué formato? **Dobles**
> - ¿Cómo es el formato? **4 de 6 (VGC)**
> - ¿Hoja de equipo abierta o cerrada? **Hoja abierta**
> - ¿Este formato se aplica a la liga, a la copa, o a ambas? **Ambas**: de momento para la liga, vamos evaluando,
> - cuanto nos pegamos? _(añadida en la reunión)_ un combate contra cada jugador a decidir en q gimnasios
>
> **9. Qué se ve del PC de un rival**
> - ¿Los PCs de los demás deberían ser públicos? **Sí**
> - ¿Qué se ve? **Todo (como ahora)**
> - ¿Cuánto del PC se ve? **El PC entero**
> - ¿Conocemos al rival antes de montar el equipo? **Sí**
>
> **10. Más diversión, menos competición**
> - ¿Deberíamos bajar el nivel de competición? **Sí**
> - ¿Añadimos cartas? **No**
>
> **Notas**
> - Una guía de dónde están los objetos, accesible para todos desde el principio.
> - Una forma de saber en qué rutas aún no has capturado.
> - Sistema de premio de locke y penalizar mueltos tramos (Cada gym o cada x gyms) con puntaje en base a la performance (pokemon muertos, combates realizados, etc)
> - Todas las reglas son revisables
> - todos los pokemons q salgan son usables, nada de mas de 600 BST
> - captura duplicada, es pillar al siguiente
> - no se permite calcular ni practicar matchups
> - durante el locke se permite calculadora o lo q cada uno quiera
> - la ia se puede usar para preguntar cosas, pero no crear sistemas para optimizar equipos

## Decided

Each item cites where it comes from: "meeting" is the group's meeting of 2026-12-10 and its section, "owner" the owner's answers, "Claude" a choice the owner left to Claude.

### The Game

- **Series 2 is played on Pokémon Z, not on Añil.** _(meeting, 2026-12-10, §1)_ The repo once drove Pokémon Z for the harness and dropped it for Añil on 2026-10-02, deleting its build and files ([Game Setup](../../pkmn/games/anil/explanation/game-setup.md)). What the latest release's files say is in [Pokémon Z Findings](pokemon-z-findings.md).
- **Gen 1–7 Pokémon are allowed.** _(meeting, 2026-12-10, §1; the poll leaned the same way, 3 for Gen 1–7 against 2 for Gen 1–9)_
- **Alolan forms are in; Z-Moves are out.** _(owner, 2026-12-10)_
- **The latest Pokémon Z release, in Spanish:** v2.19 on 2026-12-10 ([Pokémon Z Findings](pokemon-z-findings.md)). _(owner, 2026-12-10)_
- **"The Pokémon League" in series 2's rules is Pokémon Z's finale, not its Elite Four:** the battles against the "Reyes Eternos" at El Arma Definitiva, at the end of the story. Z's Elite Four comes right after gym 6 and is plain story, its deaths counting like any other ([Pokémon Z Findings](pokemon-z-findings.md)). Every rule below that names the Pokémon League (its deaths and retries, the one Mega Stone bought before it, the tournament PC freezing when it is beaten, nothing improving a PC after it) means the finale. _(owner, 2026-12-10)_ Checked in game, the finale is 8 fights in two blocks, and the League is all of them through to the credits ([Series 2 Rules → The Pokémon League](../../pkmn/series/2/reference/rules.md#el-arma-definitiva)). _(owner, 2026-12-11; called El Arma Definitiva in the rules since 2026-12-15)_
- **Series 1's Pokémon League rules apply to the finale:** it may be retried at will; a Pokémon that dies in it stays dead for later tries (and counts toward the death counter) but comes back for the tournament; the best try counts, now in the run's half of the points. _(owner, 2026-12-10)_
- **A Randomlocke again:** random wild, trainer, gift and starter Pokémon, items, TMs, abilities and learnsets, each new game randomized on its own, as in series 1. _(owner, 2026-12-10)_

### The Package

- **Our own package for Pokémon Z, changing the game more than series 1's mod changed Añil.** _(owner, 2026-12-10)_
- **The package enforces the shop rules itself:** marts sell no mints and no Mega Stones, and only the shop before the Pokémon League offers one Mega Stone, once. _(owner, 2026-12-10)_
- **Crafting recipes and Battle Tower prizes that break a rule are removed** (shiny potions, IV and EV items, Pokémon outside the rules, mints, Mega Stones); the rest stays as Z has it. _(owner, 2026-12-10)_
- **The Pokédex and the move relearner show each run's randomized abilities and moves,** as Añil's Pokédex showed its randomized abilities; where Pokémon Z shows its own instead, the package fixes it. _(owner, 2026-12-11)_
- **Series 1 stays as it is; the site supports series that work differently,** each by its own rules and game. _(owner, 2026-12-10)_
- **The game autosaves, locally,** so players have less reason to restart; the saves are sent to the site for the snapshots, and the site keeps backups of them. _(owner, 2026-12-10)_
- **Series 2 is the first played automatically: the game and the site talk to each other.** The package and the site should validate every rule they can, and grant rewards as they are earned (an egg given when the player earns it, not a stock of eggs at the start as in series 1). _(owner, 2026-12-10)_ Preparing this comes first once the questions are answered.

- **The random draw leaves out every ability whose Showdown code works only on its own species, and gives every other official ability, Z's blacklist set aside:** out are Forecast, Multitype, Flower Gift, Zen Mode, Stance Change, Shields Down, Schooling, Disguise, Battle Bond and RKS System (Power Construct is out of the pool already); back in are Plus, Minus, Harvest, Honey Gather and Contrary, abilities with a meaning in the game, Z's crashes in Contrary and Harvest fixed; Wonder Guard stays out of the draw, since on a species with normal HP and few weaknesses, a trainer's Pokémon included, it can wall a run, but Shedinja keeps it as its own ability, its 1 HP balancing it; Z's own Forma Ilusoria stays out as the pools hold to official abilities. Zen Mode's form is not built. _(owner, 2026-12-14; replaces the same day's "every ability allowed")_
### Configuration

- **Every rule is configurable,** and the game picks up the current configuration by itself (for example by pulling it at start). Numbers such as the death limit are the current setting, not fixed in the game. _(owner, 2026-12-10)_
- **The rules become a data structure on the site, and the site shows them from it:** each setting drawn as what it is ("Mega Evolution" with a check, a number for the death limit, a list for the round gyms) rather than a sentence such as "Mega Evolution is allowed". The same structure is what admins edit and what the game pulls. _(owner, 2026-12-10)_ The rulebook stays the written source of what each setting means ([`pkmn/CLAUDE.md`](../../../pkmn/CLAUDE.md) → Series Rules).

### The Package's Build

Scoped with the owner on 2026-12-11; each item is the owner's answer unless marked Claude. The work is in [Tasks](tasks.md).

**Official data**
- **The package restores official Gen 7 values** for every species, form, move and ability in play: types, base stats, abilities and move data (type, category, power, accuracy, PP, effect), from the same pinned PokeAPI commit as the comparison, and from `@pkmn/dex` where the two disagree (owner, 2026-12-11) ([Changes to Official Data](../../pkmn/games/z/reference/official-data.md)). So the 600 and 550 lines, the story and Showdown read the same numbers. Z's own status effects on official moves (Hemorragia) go with it. _Why:_ the rules allow only official Gen 1–7 Pokémon, moves and abilities, and the league plays official Gen 7 on Showdown.

**Mode and difficulty**
- **Normal difficulty, forced at new game, with no menu.** Heroico's no-healing-items-in-battle contradicts the rules, and the locke is hard enough.
- **Z's own Nuzlocke mode stays off; the package enforces series 2's Nuzlocke itself, by blocking, as Añil's mod did:** a fainted Pokémon is never revived or healed back (no revive items in the item pool or shops, no in-battle revives), a second catch on a map is refused unless the gift, shiny or duplicate clause frees it, nicknames are forced, the battle style is Set. A blackout costs points and the run goes on; only a total wipe puts the player out ([Series 2 Rules → Nuzlocke](../../pkmn/series/2/reference/rules.md#nuzlocke)).
- **A hard level cap per gym:** at the cap a Pokémon gains no experience and no Rare Candy raises its level (since 2026-12-15 one evolves it if it can evolve). Each gym's default is the game's own cap (since 2026-12-17; until then its leader's highest level in Z's data); every value is a setting. Trainers above the cap keep their levels.

**Randomizer**
- **Z's own randomizer, patched, rather than a new one** (Claude's proposal, accepted): its per-save random abilities and level-up moves per species, random TMs and item balls, and random starters stay ([Randomizer](../../pkmn/games/z/reference/randomizer.md)).
- **Forced on, progressive, at new game:** no carriage menu and no `amadeus.dat` unlock.
- **Fixed per save, as in Añil:** a seed drawn at new game is kept in the save; each map's wild table is drawn the first time the player meets a wild Pokémon there and then kept; a trainer's team is drawn from the seed, the trainer and the badge count, and a gift from the seed and the gift, so reloads and rematches never re-roll (a rematch after a new badge does, owner, 2026-12-16). Wild tables kept in the save also let the site show each player's encounters.
- **Only what the rules allow:** official Gen 1–7 species and forms (Alolan in, none of Z's own), nothing above 600 and no family whose last evolution is above 600, judged on official base stats; story trainers may exceed 600. Trainers holding a Mega Stone become an official Gen 1–7 Mega species. The random abilities and moves draw only from official Gen 1–7 ones.
- **The windows follow Z's own schedule, cut at 600:** the window opens where Z's creator opens it even if later gyms then add nothing. Up to 1 badge 0–420; 2 badges 0–460; 3, 360–500; 4, 380–520; 5, 400–560; 6, 420–600; from 7, 440–600. Each step is a setting.
- **(Superseded 2026-12-15, [Gym Rewards](#gym-rewards).) An Egg+ draws from the slice its gym newly unlocked; where a gym unlocks nothing (gyms 7–12), the reward is a normal egg** from the whole current window. Both exclude species the player owns and anything outside the rules.
- **Item balls never give Poción Brillante, vitamins or IV and EV items;** found mints stay. Z's randomizer already never swaps or gives Mega Stones; the placed stones have their own roll ([Mega Evolution](#mega-evolution)).
- **The Advanced Pokédex shows the run's abilities and moves** ([The Package](#the-package)).

**Shinies**
- **Gifts and the starter share the wild odds,** rise included, and a shiny among them resets the odds like any shiny ([Series 2 Rules → Shinies](../../pkmn/series/2/reference/rules.md#shinies)).

**Gym rewards**
- **The player picks the reward in the game,** from a menu right after the gym leader falls, among those the settings offer; it is granted at once, works offline, and reaches the site as an event.
- **The Mega Stone reward starts on,** offered from gym 7 when the player owns a living species without its stone.

**Getting the game**
- **Each player's build carries their own key, built by the site** into the zip the player downloads. The same per-player build can carry per-player extras, such as the series 1 Wrapped winner's cat as the Pokémon that follows them.
- **The game updates itself:** at start, when online, it fetches and installs a newer package and restarts; the site refuses uploads from versions below a minimum an admin sets. Offline players get updates when they next connect.

**Reaching the site**
- **The game autosaves right after every event** (a capture, death, shiny, gym, reward, egg, wild battle, trainer beaten, blackout), so a reload never goes back past one. After each autosave one upload makes the site complete: the events since the last confirmed upload and the game's own JSON of party, PC, bag, badges and counters, signed with the player's key. The site stores the events, replaces the player's state and answers with the last event it holds; the game drops what was confirmed and resends the rest next time. The site never parses Z's saves; the save file itself is uploaded only at milestones, as a backup. _(owner and Claude's proposal, 2026-12-11)_
- **Offline play works:** uploads wait in an outbox file beside the save and go in order at the next connection; the series page shows each player's last sync.
- **The upload client is Windows' own `curl.exe`,** launched in the background so the game never freezes, falling back to WinINet through `Win32API` where it is missing. _(Claude, 2026-12-11: Ruby 1.8.7 has no socket or TLS library, and `curl.exe` ships with Windows 10 and 11)_ The fallback became WinHTTP in a background `cscript.exe` ([Package Design → Decisions](../../pkmn/games/z/explanation/package-design.md#decisions), 2026-12-14).
- **The settings come back with every upload's answer** as a version; on a newer one the game fetches the settings, signed by the site, keeps them beside the save and applies them at the next safe moment, after an autosave and never mid-battle, with a short notice. Offline it plays on the last copy. The windows apply only to maps and trainers met afterwards; the seed never changes.

**The site's share**
- **In this idea:** the rules as settings (admins edit them, the game pulls them, the series page shows them), receiving uploads, each player's live PC and death counter, per-player builds, the run's points from the events, the item map and the not-caught map, series 2's Showdown format beside series 1's presets, the calc limits on rivals, and the social feed.
- **The feed is general, not a series':** one live list on the pkmn site's home page of catches, deaths, shinies, gyms, Mega Stones obtained, blackouts and total wipes from every series that reports, each entry naming its series, filterable by player and series, with emoji reactions (owner, 2026-12-12: comments dropped). It appears on the home page only once series 2 starts (owner, 2026-12-12). Captures are grouped when the feed is built, never by upload batch: one player's captures in one series, each within 45 minutes of the one before and with no other event of theirs between, form one group, drawn as the newest catch with an "Also caught" list, at the newest capture's time, its reactions kept on the group (owner, 2026-12-12; the window may be tuned). Series 2 is its first source. A feed "Mega" is a Mega Stone obtained, not a Mega Evolution in battle. _(owner, 2026-12-11; the pkmn site's home rather than the root site's is Claude's reading)_
- **Out of this idea:** posting the feed to Discord through the Enbraile bot, later on the same events; several series running at once ([Backlog](../backlog.md)).

### Series 1's Rules

- **Every series 1 rule carries over unless the meeting changed it.** What the meeting's minutes do not mention stays as series 1 has it ([Series 1 Rules](../../pkmn/series/1/reference/rules.md)). Some were likely missed, so each is re-evaluated, and the owner says per rule whether the group is asked or the owner decides. _(owner, 2026-12-10)_
- **The group accepted the answers of 2026-12-10 and the carried-over rules.** _(owner, 2026-12-10)_
- **Re-evaluated with the owner, 2026-12-10;** the clashes found are settled in the sections above (legendary and shiny encounters, the postgame, League deaths, the Showdown format, the site's calcs, the tournament). **Carried unchanged** from [Series 1 Rules → The Group's Rules](../../pkmn/series/1/reference/rules.md#the-groups-rules) and its Nuzlocke: one capture per map with the first-Pokémon, gift and duplicates clauses; mandatory nicknames; Set battle style; marts selling no healing items, battle items or vitamins, and none bought on the visit that starts the challenge; the Pokévial; at most one of each competitive item bought; no breeding; no changing EVs or IVs; guides allowed; no glitches; a pair may agree to change their match's rules; pairings announced on Fridays, no deadline, no gym cap; the tournament's bracket and triangular; any move of a Pokémon's learnset in the tournament. Abilities and moves stay as easy to change as in series 1 (polls `abilities` and `moves`, 6–0 each).

### Fainted Pokémon

- **A fainted Pokémon stays dead; nothing revives it.** _(meeting, 2026-12-10, §2)_
- **Fainting Pokémon is penalized.** _(meeting, 2026-12-10, §2)_
- **A death counter, counting up:** each fainted Pokémon adds one, with a limit of 30 for now. _(owner, 2026-12-10)_
- **Reaching the limit weighs heavily on the points but never stops the run:** how much is the points formula's to say ([Points](#points)); the player always keeps playing the locke. _(owner, 2026-12-10)_
- **The locke is scored gym by gym.** Pokémon Z has more than 8 gyms (the owner's word, unchecked); each gym closes a stretch. _(owner, 2026-12-10)_ A 13th stretch after gym 12 closes at a milestone that is not a gym, El Arma Definitiva, and scores like a gym's ([Series 2 Rules → The Run's Points](../../pkmn/series/2/reference/rules.md#the-runs-points)). _(owner, 2026-12-11)_
- **A total wipe puts the player out, as in series 1, but recoverably:** the save is never lost, and an admin fixes the case as they decide. _(owner, 2026-12-10)_ The tools for it are [Admin Tools](#admin-tools); the earlier "no special code is written for it" is replaced. _(owner, 2026-12-14; since 2026-12-15 a wipe no longer puts the player out, [Competition Format → Decisions](../../pkmn/series/2/explanation/competition-format.md#decisions))_

### Admin Tools

Scoped with the owner on 2026-12-14.

- **Q: What is an admin's role on a player's game? A: the one who gets a stuck player playing again, from reading the game to pushing its settings to changing its state.** _(owner, 2026-12-14)_ **Why:** the save stays on the player's machine, and today only a hand edit of it can change anything.
- **Q: Which actions reach a player's game? A: reviving a fainted Pokémon, giving an item and giving a Pokémon.** A revive is an admin settling a case, not an exception to "nothing revives a fainted Pokémon" in play. _(owner, 2026-12-14)_
- **Q: What may an admin give? A: whatever they decide: any item and any Pokémon, held to none of the rules a random one is.** _(owner, 2026-12-15)_ **Why:** they are the admin.
- **Q: How does an action reach a running game? A: as the settings do.** The admin queues it on the site; the next upload's answer says an action waits; the game fetches it signed by the site, applies it at the next safe moment (after an autosave, on an idle map, never mid-battle) with a notice, and reports it back as an event, so it applies once; an offline player gets it at the next connection. _(owner, 2026-12-14)_
- **Q: What does a player with a total wipe see? A: a message instead of the crash, standing on the map with no battles while the game keeps syncing.** No wild encounter or trainer battle starts until a living Pokémon is back; the wipe is reported as an event, shown in the feed and flagged to admins. _(owner, 2026-12-14)_ **Why:** the next battle otherwise stops the game on an error, and the admin's revive or gift has to reach a running game.
- **Q: Is the death count the game's or the site's? A: the site's, counted from death events alone.** The counter the game keeps is never read for points or the series page; an admin corrects the count on the site by marking a death event as not counting, and nothing goes to the game. _(owner, 2026-12-14)_ **Why:** the game runs on the player's machine; the site's own record is the one an admin can correct.
- **Q: How much does the site guard against a modified game? A: no more than below: the players are trusted.** _(owner, 2026-12-14)_ **Why:** the group plays in good faith, as the rulebook already trusts players not to close the game mid-battle.
- **Q: Does the site know which settings a game runs? A: yes: every upload carries the settings version the game applies, kept per player.** _(owner, 2026-12-14)_
- **Q: What of a game that uploads on older settings than its last answer named (pushing without pulling)? A: the upload is accepted and the player is flagged to admins,** with the version they run and the current one. _(owner, 2026-12-14)_ **Why:** refusing would stall an honest player whose fetch failed.
- **Q: Where do admins read all this? A: an admin page for a player's game:** their state from the sync, last sync, settings version, and the wipe and old-settings flags, beside the actions. _(owner, 2026-12-14)_
- **Q: What do the other players see? A: every admin change to a player in the feed** (a revive, a gift, a death marked as not counting), for transparency. _(owner, 2026-12-14)_
- **Q: What happens on the site when a player starts over with a new save? A: nothing is overwritten by itself; the player resets their own progress on the site first, with a button that makes them confirm they understand, and the new save then sends its data from zero.** _(owner, 2026-12-16)_ It replaces an admin doing the reset, settled earlier the same day. Built: [The pkmn Site → Games](../../pkmn/site/explanation/site.md#games), "Starting over".

### Points

- **The run (PvE: the locke and the Pokémon League) and the battles among the players (PvP: the league rounds and the tournament) weigh about 50/50.** A player who finishes the locke without losing a Pokémon but comes last in PvP can tie with one who did the opposite. _(owner, 2026-12-10)_
- **The series' winner is the points leader** after the tournament, by a formula that rewards playing the locke well and the battles (the league and the tournament) 50/50; the tournament is part of the points, not a separate title. _(owner, 2026-12-10)_
- **Beating story trainers earns run points:** a little for each trainer beaten (each counts once, so it cannot be farmed), and a larger bonus for each mini-boss on a configurable list (rivals, the Azoth alchemists, AZ and the like). How much fights weigh is Claude's to set by simulation, below deaths, so a death-free run still beats a full clear with many deaths. _(owner, 2026-12-11)_
- **Each blackout in the story costs run points,** on top of the deaths it counts; the Pokémon League (Z's finale) is exempt, its retries paying only their deaths. The cost is set by simulation. _(owner, 2026-12-11)_
- **The formula is set by simulation,** not by hand: how the points are given is whatever the simulations show balances the two halves. Series 1's figures are not enough on their own, since series 1's players did not play the locke at full stretch, having nothing to gain from it. _(owner, 2026-12-10)_ Set on 2026-12-11: [Series 2 Rules → Points](../../pkmn/series/2/reference/rules.md#points), from [Points Simulation](points-simulation.md).

### Legendaries and Strong Pokémon

- **Legendaries, mythicals and pseudo-legendaries are allowed,** within the base stat total limits below. _(meeting, 2026-12-10, §3)_ This goes further than the poll, whose 5 votes were for one legendary per team.
- **Only base stats matter, never whether a Pokémon is legendary:** a legendary met on a route is that map's catch like any other, and series 1's legendary clause goes. _(owner, 2026-12-10)_
- **Nothing above 600 base stat total, anywhere:** every Pokémon that can be caught (601 and above never appear) is usable, and no team, PvE or PvP, holds one above 600. 600 itself is allowed, so the pseudo-legendaries are in. _(meeting, 2026-12-10, §3 and notes; the owner's reading of "nada de más de 600 BST", 2026-12-10)_ So the legendaries and mythicals in play are those at 600 or below.
- **At most 2 Pokémon between 550 and 600 base stat total (both included) in any team,** in the run (PvE) and in battles among the players (PvP). Owning more is fine. _(meeting, 2026-12-10, §3; the owner, 2026-12-10; from 570 since 2026-12-15, owner, [Competition Format → Decisions](../../pkmn/series/2/explanation/competition-format.md#decisions))_
- **A Pokémon counts by its current form; Mega Evolutions never count.** One that evolves to 550 or more starts counting. _(meeting, 2026-12-10, §3; owner, 2026-12-10)_
- **A Pokémon whose last evolution is above 600 never appears to be caught** (wild, gift, starter or egg), so nothing caught can evolve past 600. _(owner, 2026-12-10)_
- **Trainers in the story are not held to these limits.** _(owner, 2026-12-10)_
- **A fixed legendary encounter in the story stays a free extra catch if it works as Añil's does,** where the legendary is replaced by a random boosted Pokémon of the window that can be caught once beaten. Our package decides how Z's are handled. _(owner, 2026-12-10)_
- **Only Gen 1–7, as series 1 held Gen 1–5:** every random Pokémon is a Gen 1–7 species in an official Gen 1–7 form (Alolan forms in); every random move and ability is an official Gen 1–7 one; no evolving into Gen 8 or later; none of the game's own species, forms, moves or abilities. _(owner, 2026-12-10)_

### Natures

- **Natures may be changed, only with mints found, never bought.** _(meeting, 2026-12-10, §4)_ A mint chosen as a gym reward is also allowed ([Gym Rewards](#gym-rewards)).

### Shinies

- **The base wild shiny rate is double Añil's,** about 1 in 250 against series 1's about 1 in 500. _(owner, 2026-12-10; replaces the meeting's "cerca de 1 de 300 (×1,7)", §5)_ Lowered by the owner on 2026-12-11 to 164 in 65,536 (1 in 400), rising by 55 a gym up to 328, so 5% of players reach the cap at Pokémon Z's denser pace; the figures are in [Competition Format → Decisions](../../pkmn/series/2/explanation/competition-format.md#decisions) (Claude, 2026-12-11).
- **The odds rise with each gym a player beats without getting a shiny, and fall back to the base when they get one,** up to double the base rate. It is a series setting that can be switched off. _(owner, 2026-12-10; the meeting's "probabilidad dinámica", §5, which spoke of the others' shinies, is held this way, by each player's own drought)_
- **At most 6 shinies per player.** _(owner, 2026-12-06; restated by the meeting, 2026-12-10, §5)_
- **The rule that a player with a living shiny always has one in the party goes.** _(owner, 2026-12-06)_
- **A shiny still never uses up the map's encounter,** under the cap of 6; fainted shinies still count toward it, and the game does not let a shiny be released. _(owner, 2026-12-10)_
- **The odds' effect is calculated before the series, and changeable from the site during it:** if the calculation shows too many shinies, the odds are revisited; if play shows more or fewer than expected, an admin changes them on the site. _(owner, 2026-12-10)_
- **The Shiny Potion ("Poción Brillante") is taken out of the shops and the items.** _(meeting, 2026-12-10, §5)_ Pokémon Z has it, as items, nest drops and a crafting recipe, and a floor tile in Torre Oscura gives its effect for free, again and again until later in the tower; the package removes all of them ([Shinies](../../pkmn/games/z/reference/shinies.md#forcing-a-shiny-s457), checked in game).

### Mega Evolution

- **Mega Evolution is allowed.** _(meeting, 2026-12-10, §6)_
- **Mega Stones come only from finds and gym rewards, plus one stone of the player's choice bought once they reach the Pokémon League (Z's finale).** _(meeting, 2026-12-10, §6: "tienda al final, solo puedes comprar una"; when, the owner, 2026-12-10)_
- **Megas unlock when Pokémon Z gives the Mega Ring;** if that is very late, it is revisited once the game is checked. _(owner, 2026-12-10)_
- **One Mega Evolution per battle,** in the story and on Showdown alike; a team may carry several stones. _(owner, 2026-12-10)_
- **Trainers Mega Evolve** as Pokémon Z has them. _(owner, 2026-12-10)_
- **The Mega Stones Pokémon Z places in the world are rolled:** each new game replaces every placed stone with a random stone from a pool built from the Pokémon in play, not from when each stone was published: every official Mega Stone, of any generation, that Z has as an item and whose Pokémon is a Gen 1–7 species that can be caught under the rules; the game's own invented Megas are left out. No stone twice in one game, so players find different stones. The prison's gift stone stays as Z has it, since it belongs to the lent Pokémon, outside the locke. Shops still sell none. _(owner, 2026-12-11)_ Z places 45 stones, 3 of them by the starter ([Mega Evolution](../../pkmn/games/z/reference/mega-evolution.md#where-each-stone-comes-from)); the pool is 79 stones for 75 species, counted against PokeAPI at commit `bc92d3b`. Simulated over series 1's final PC sizes (40 to 90), a player owns about 8 to 17 species that can Mega Evolve and finds stones for about 5 to 10 of them.
- **Z's Mega Ring comes after gym 6, in a prison section that takes the party away and lends a Lv 5 Pokémon** ([Mega Evolution](../../pkmn/games/z/reference/mega-evolution.md#the-mega-ring), given in the prison section, checked in game; that it comes after gym 6 is still as read from files); **that section is outside the locke:** the lent Pokémon's faints never add to the death counter. _(owner, 2026-12-10)_

### Gym Rewards

Superseded on 2026-12-15: there is no Egg+; every egg draws from base stat total 0 up to the current window's highest, and each reward is a bundle with its own range of gyms ([Competition Format → Decisions](../../pkmn/series/2/explanation/competition-format.md#decisions)). The bullets below are the 2026-12-10 record.

- **Beating each gym gives a reward, and each player chooses which,** among three, the list complete for now: an Egg+, a Mega Stone (once Megas unlock), or a Mini Seta and a mint of the player's choice. _(meeting, 2026-12-10, §7; complete, the owner, 2026-12-10)_ The game and the site grant it ([The Package](#the-package)).
- **An Egg+ hatches from the base-stat-total range that gym newly unlocks:** the randomizer's windows grow with badges, as Añil's did, and an Egg+ draws only from the slice the newest window added (if the window went from 1–60 to 1–70, from 60–70), with no species the player owns and nothing outside the rules (nothing above 600, no family whose last evolution is above 600). Its species is drawn when the reward is chosen, so hatching it later cannot change it; it hatches after its steps whenever the player wants. Leaving the old, weaker part of the window out is what keeps "mierdones" out. _(owner, 2026-12-10)_ The randomizer judges a species by its own base stat total, not its last evolution, as Añil's does ([Randomizer](../../pkmn/games/anil/reference/randomizer.md), "A form set at creation").
- **Any other egg is a normal egg:** it hatches from the whole current window, with no species the player owns and nothing outside the rules. The only normal eggs are Pokémon Z's own gift eggs; league-round wins and the Pokémon League give no eggs, unlike series 1. _(owner, 2026-12-10)_ Z's files hold no scripted gift egg, so for now every egg is an Egg+ ([Pokémon Z Findings](pokemon-z-findings.md)).
- **The Mega Stone reward is a random stone, one the player lacks, for a species they own alive;** with none, that option is not offered. _(owner, 2026-12-10)_
- **Which rewards a gym offers is a setting in the series' configuration** ([Configuration](#configuration)), so the Mega Stone reward can be kept or dropped without changing the game. It stays (owner, 2026-12-15), though with the placed stones rolled, finds alone give nearly every player several usable Megas. Whether the player picks the reward in the game, on the site or both is for the package's scoping. _(owner, 2026-12-11)_
- **The Mini Seta is an ability change,** as in series 1, where an NPC changes a Pokémon's ability for one Tiny Mushroom. _(owner, 2026-12-10)_ Z has it: two NPCs change a party member's ability for one Tiny Mushroom, the hidden ability included ([Items and Shops → Ability Change](../../pkmn/games/z/reference/items.md#ability-change-mini-seta), checked in game).

- **A Mega Stone taken as a gym reward posts twice in the feed, in the gym's rewards and as its own Mega post,** as the package sends it. _(owner, 2026-12-14)_
### Battles Among the Players

- **The league and the tournament are doubles, four of six (VGC), open sheet.** _(meeting, 2026-12-10, §8; doubles in the tournament locked, the owner, 2026-12-10)_ How many are brought may change later.
- **No bans in the tournament for now;** likely revisited. _(owner, 2026-12-10)_
- **A match's six stay the same through its Bo3;** each game the player chooses which four to bring. _(owner, 2026-12-10)_
- **In the tournament, one six for the whole tournament,** locked when the tournament starts and used against every opponent; four chosen each game. _(owner, 2026-12-10)_
- **A player's tournament PC freezes when they beat the Pokémon League;** one who has not beaten it when the tournament starts plays from their PC as it stands then. _(owner, 2026-12-10)_
- **A hard level cap per gym, configurable and set once Z's gyms are known, and every PvP game at Level 50,** as in series 1. _(owner, 2026-12-10)_
- **Games are played on the group's Showdown in a Gen 7 doubles format (provisional until Pokémon Z is checked):** Gen 7 has Mega Evolution and Alolan forms built in and no Terastal, which Gen 9 lacks or adds; the group's Showdown adds a series 2 format (on "[Gen 7] Doubles Custom Game") that bans Z-Crystals and holds the rules above, beside series 1's Gen 9 presets ([The Private Showdown](../../pkmn/showdown/explanation/showdown.md), "The league preset"). It holds only if the game gives nothing from after Gen 7 (moves, abilities, items) and none of its own species or moves. _(Claude, 2026-12-10, the owner leaving the choice to "whatever fits the rules"; Terastal Clause is then moot)_
- **Pokémon League deaths count toward the death counter, and those Pokémon still come back for the tournament,** as in series 1. _(owner, 2026-12-10; since 2026-12-15 only those that died in one of its 8 fights)_
- **The site's damage calc and matchups grid cannot be pointed at a rival's team or PC in series 2;** they stay for a player's own teams and the story. This holds "no calcular ni practicar matchups" while "durante el locke se permite calculadora". _(owner, 2026-12-10; since 2026-12-16 a damage calculator is allowed only while playing the locke)_
- **Each player battles every other once: 5 rounds among 6 players.** _(meeting, 2026-12-10, §8)_
- **6 players, and a player who joins mid-league plays from the next round drawn,** with no catch-up matches, as in series 1. _(owner, 2026-12-10)_
- **The rounds are spread evenly over Pokémon Z's gyms, none before a gym where players can have a decent team,** with some evolutions in, ideally the starters evolved. _(owner, 2026-12-10)_ **Rounds after gyms 4, 6, 8, 10 and 12** (a configurable list): Z's starters evolve at Lv 18 and 45, so their final form is in reach from gym 4, and badges 11 and 12 are given by separate events (Olivier's in Villa Pokémon and the Costa Sanguina scene), not together ([Pokémon Z Findings](pokemon-z-findings.md); corrected on 2026-12-11 from the game data, one of the two badges seen given in game, [Story and Fights](../../pkmn/games/z/reference/story.md)). _(owner, 2026-12-10)_
- **Each match is a Bo3.** _(owner, 2026-12-10)_
- **The PC freezes when the round's gym is beaten; knowing the rival, each player picks six from the living Pokémon in it (at most 2 of 550–600) and brings four each game.** _(owner, 2026-12-10; since 2026-12-16 from before the gym's reward, [Competition Format → Decisions](../../pkmn/series/2/explanation/competition-format.md#decisions))_
- **Series 1's clauses (Species, Sleep, OHKO, Evasion Moves), no Item Clause.** _(owner, 2026-12-10)_ Its Terastal Clause is moot in a Gen 7 format.
- **Points and ties follow the points formula** ([Points](#points)), which replaces series 1's point per win and its Pokémon League points. _(Claude, 2026-12-10, from the owner's 50/50 points)_
- **The tournament is seeded by points at the end of the league,** as series 1 seeded it by league points. _(Claude, 2026-12-10, carrying series 1's seeding into the points formula)_

### After the Pokémon League

- **Nothing can improve a PC once the Pokémon League is beaten:** no captures, and nothing else that grows the PC. A player may still enter the game. This replaces series 1's postgame (its item hunt, legendary sidequest and quitting to save a Pokémon). _(owner, 2026-12-10; since 2026-12-15 the eggs its fights give still hatch, and the player then submits the tournament's PC)_
- **What enforces it is the series' end: once the series is marked finished, the site ingests nothing more from the game.** The game does not refuse captures, gifts, eggs or trades after the credits, and the site does not flag them from the events. _(owner, 2026-12-14; since 2026-12-15 the game refuses captures)_

### Rivals' PCs

- **Every player's whole PC is public, everything in it, as on the site today, and each player knows their rival before building their team.** _(meeting, 2026-12-10, §9)_ This overrides the poll's lean towards a limited view (3 limited, 2 all, 1 none) and follows the earlier note that watching rivals' PCs is crucial.
- **No PC is ever hidden, live ones included,** whatever the round or tournament: the site shows every PC at any time, in every series ([The pkmn Site → Decisions](../../pkmn/site/explanation/site.md#decisions), "Every PC shows at any time"). _(owner, 2026-12-16; replaces the live PC following the saves rule, owner, 2026-12-14)_

### Series Gates and the Rulebook

Scoped with the owner on 2026-12-15. They replace the waiting page's old owed-save step, removed that day ([The pkmn Site → Decisions](../../pkmn/site/explanation/site.md#decisions)).

- **Q: What is a series gate? A: a step a player passes before acting in one series, turned on or off by an admin while the series is a draft; gates combine freely and more may come later.** _(owner, 2026-12-15)_ Two to start: the rules exam and, in a manual series, the mid-series save. Admins pass every gate; a hidden test series has them like any other. When both apply, the exam comes first, then the save. _(owner, 2026-12-15)_
- **Q: What does the mid-series save gate ask? A: a player added to a running manual series either uploads a save or says they start from the beginning of the game.** _(owner, 2026-12-15)_ The fresh start is recorded on their place in the series with its date and shown to admins; the player then reaches the series with no snapshot. They cannot undo it; an admin can reset it. _(owner, 2026-12-15)_
- **Q: What is the exam? A: multiple-choice questions focused on teaching the most important rules, each linked to the rule section it teaches.** _(owner, 2026-12-15)_
  - The questions are kept on the site, on the series' admin page; every question and answer is written in every language the site supports, and admins can add more. A base set is pregenerated for series 2 from its rulebook. _(owner, 2026-12-15)_
  - To pass, every question must be answered right; after a try each wrong answer shows why and its rule section, and the player retries freely, questions and answers shuffled. _(owner, 2026-12-15)_
  - Until a player passes, the series shows them nothing but the exam, with each question's rule section shown inline: no rules page, download, upload, team from its snapshots, league action or quiz, held by the API. _(owner, 2026-12-15)_
  - A pass is kept for that series; editing the questions or the rules clears nothing. An admin can reset one player's pass or everyone's. _(owner, 2026-12-15)_ Their game goes on sending meanwhile. _(owner, 2026-12-16)_
- **Q: Where does the rulebook players read come from? A: the repository's `rules.md`, the one source as `pkmn/CLAUDE.md` says, with a Spanish `rules.es.md` beside it.** _(owner, 2026-12-15)_ Each deploy bundles every series' rulebook into the site; the series' admin page shows when the bundled rulebook differs from the series' and loads it at an admin's press, with repository links turned into site links, so an admin chooses when players see a change. _(owner, 2026-12-15)_ No shell or cluster command is ever a step (root `CLAUDE.md`, "Platform-agnostic").
- **Q: How is the rulebook read? A: what a player can and cannot do comes first and is easy to tell apart from the context (why, examples, game detail), which follows it or folds open under it; this comes before everything else in this part.** _(owner, 2026-12-15)_ An in-page search box on the rules page filters as one types, lists the matching sections with the match marked and jumps to them, ignoring accents. _(owner, 2026-12-15)_
- **Q: How much does the rulebook cover? A: everything the package does, as explicitly as possible, with an example wherever Gen 7 or the package acts differently from what a player expects (pure Gen 7 shown with Eviolite).** Claude drafts it in English and Spanish; the owner reads it and proposes corrections afterwards. _(owner, 2026-12-15)_ Since 2026-12-16 not the battles' Gen 7 effects one by one: the rulebook says that battles follow Gen 7, with an example or two, and states only what does not. **Why:** a player can look up a move in a source such as WikiDex, in its seventh-generation form. _(owner, 2026-12-16)_

### Spirit and Fair Play

- **Less competition, more fun.** _(meeting, 2026-12-10, §10)_
- **No cards.** _(meeting, 2026-12-10, §10)_
- **All rules can be revised.** _(meeting, 2026-12-10, notes)_
- **A duplicate catch means catching the next one** ("captura duplicada, es pillar al siguiente"): a dupe does not use up the map's encounter, as series 1's duplicates clause has it ([Series 1 Rules → Nuzlocke](../../pkmn/series/1/reference/rules.md#nuzlocke)). _(meeting, 2026-12-10, notes; since 2026-12-15 a duplicate that is caught does use up the map, owner, [Competition Format → Decisions](../../pkmn/series/2/explanation/competition-format.md#decisions))_
- **No reloading to undo what happened, and the game enforces it:** each death and capture is sent to the site as it happens, so a reload cannot erase it. Series 1's no-glitches rule stays. _(owner, 2026-12-10)_
- **No calculating or practising matchups** for battles among the players. _(meeting, 2026-12-10, notes)_
- **During the run, a damage calculator or any other aid is allowed.** _(meeting, 2026-12-10, notes; a damage calculator barred by the owner on 2026-12-15 and allowed again by the group on 2026-12-16, but never for the league or the tournament, [Competition Format → Decisions](../../pkmn/series/2/explanation/competition-format.md#decisions))_
- **AI may be asked questions, but not used to build systems that optimise teams.** _(meeting, 2026-12-10, notes)_

### Wanted Tools

- **A guide to where the items are, open to everyone from the start, as a page on the pkmn site** inspired by the [Añil Item Atlas](https://claude.ai/artifact/CPXJZAcijQzn9JnJ8qxXz8), which series 1 opened only in the postgame ([Series 1 Rules → The Postgame](../../pkmn/series/1/reference/rules.md#the-postgame)). With random items it shows where items lie, not what they hold. _(meeting, 2026-12-10, notes; the form, the owner, 2026-12-10)_
- **Where a player has not caught yet, on the site only,** fed by what the game reports, likely on that same map. _(meeting, 2026-12-10, notes; the form, the owner, 2026-12-10)_

## Ideas Noted

The owner's ideas for series 2, noted as they come; none is decided or scoped.

- **The series' home page as a social hub:** a feed, like a social network, of what is happening to the players (catches, deaths, shinies, gyms, battles, from what the game reports live), which the others can interact with. _(owner, 2026-12-10)_

## Series 1's Quiz and Wrapped

### The Next-Series Polls

Series 1's live quiz ended with 15 polls on the next series ([The pkmn Site → Series](../../pkmn/site/explanation/site.md#series), "Wrapped and the live quiz"). The counts below were read on 2026-12-07 from series 1's live quiz session (`series/1/quiz` through the site's MCP; stored in `quiz_vote`); 6 players voted on each. The wording is the site's English (`pkmn/site/src/pages/quiz.tsx`). Counts only: who voted what is not recorded here.

| Poll | Question | Options and votes | Meeting |
|------|----------|-------------------|---------|
| `generations` | Add more generations? | Keep Gen 1–5: 1 · Add Gen 6–7 (Gen 1–7): 3 · Add Gen 6–9 (Gen 1–9): 2 | Gen 1–7 |
| `abilities` | Changing a Pokémon's ability should be… | As easy as now: 6 · Harder (it costs more): 0 · Not allowed: 0 | not discussed |
| `natures` | Changing a Pokémon's nature should be… | As easy as now: 2 · Harder (it costs more): 2 · Not allowed: 2 | found mints only |
| `moves` | Changing a Pokémon's moves should be… | As easy as now: 6 · Harder (it costs more): 0 · Not allowed: 0 | not discussed |
| `legendaries` | Legendaries and mythicals… | Catch but never use, as now: 1 · One allowed per team: 5 · All allowed: 0 | all up to 600, at most 2 of 550–600 |
| `shinies` | Should shinies appear more often? | Keep the normal odds: 1 · A bit more often: 5 · A lot more often: 0 | double Añil's, rising per gym without one |
| `fainted` | When a Pokémon faints… | It stays dead, as now: 3 · There's some way to revive it: 0 · Lives: a set number of Pokémon may fall, each faint uses one: 3 | stays dead, penalized |
| `gymRewards` | Should beating a gym give a reward? | No, as now: 0 · Yes, a reward for each gym: 6 | yes, chosen |
| `terastal` | Should Terastal be allowed? | No, banned as now: 5 · Yes: 1 | none: Gen 7 format |
| `mega` | Should Mega Evolution be allowed? | No, off as now: 0 · Yes: 6 | yes |
| `league` | The league should be… | Fine as it was: 6 · Shorter: 0 | not discussed |
| `tournament` | The tournament should be… | Fine as it was: 6 · Shorter: 0 | not discussed |
| `format` | Battle format | Singles, 1v1, as now: 1 · Doubles, 2v2: 5 | doubles |
| `sheets` | League and tournament games should be played with… | Closed sheets: teams hidden until the battle: 1 · Open sheets: both teams shown: 5 | open |
| `rivalPc` | Before a match, how much of your rival's PC should you see? | All of it: 2 · Limited (e.g. species only): 3 · None: 1 | all of it |

The polls the meeting did not discuss were settled with the owner ([Series 1's Rules](#series-1s-rules)).

### Wrapped

Series 1's Wrapped, read on 2026-12-07 from `series/1/wrapped`, as sizing evidence:

- 6 trainers.
- About 215 hours of play in all (774,174 s); the most by one trainer about 54 h, the least about 17 h.
- 1,303 trainer battles won, 10 lost, 9 blackouts.
- 160 Pokémon fallen in all; per trainer 13, 18, 21, 31, 34 and 43.

## The Group's Earlier Notes

The owner's notes from discussing series 1 with the group, 2026-12-07, verbatim. The meeting answered most of them.

- legendaries / more than 600 should be controlled
- there should not be an object that grants a shiny or this object should be autoapplied to not give chances of forcing captures on known routes
- natures should be harder to swap. ideally we would just allow random obtained mints, but do not allow to buy them
- there should be a lives counter mechanics that if surpassed should have a big penalization, not a direct lose
- undecided if we want a mechanism to revive fainted pokemons
- we really enjoyed how the pokemon league worked
- being able to watch rivals pcs is crucial, it allows players to share their screen and talk about what they have found in the locke without hurting themselves in a closed league

## Related Work

Work series 2 calls for, and the pkmn/site ideas kept here unscoped:

- [pkmn/site: read saves of games other than Añil](../backlog.md#pkmnsite-read-saves-of-games-other-than-añil): **needed**, since series 2 is played on Pokémon Z (Essentials v16 saves, [Save Format](../../pkmn/games/z/reference/saves.md), checked in game); snapshots, sheets and the team builder all read saves, while series 1 keeps reading Añil's.
- **Idea, enforce a series' rules in team building** (moved from the backlog, 2026-12-19): A series' rules are Markdown the site only shows ([The pkmn Site → Series](../../pkmn/site/explanation/site.md#series)). Later, team building could hold teams to them (e.g. one legendary per team). For series 2: the limit of 2 strong Pokémon and the ban above 600, held by the team builder as the game holds them.
- [pkmn/site: several series run at once](../../pkmn/site/explanation/site.md#decisions), built 2026-12-19: if series 2 starts before series 1 is finished on the site.
- **Idea, show only what a series' rules allow of others' PCs** (moved from the backlog, 2026-12-19): A series' rules may limit what a player sees of others' boxes (the league's box sheet), and the site could show only that. Left out of site v2. _(owner, 2026-10-22)_ On 2026-12-16 the owner decided the opposite for now: every PC is visible at any time across the whole site ([The pkmn Site → Snapshots](../../pkmn/site/explanation/site.md#snapshots)), so this idea stands only if the owner reopens it. For series 2: **not needed** for series 2, whose PCs are wholly public.

## References

- `CLAUDE.md`, `pkmn/CLAUDE.md`, `docs/general/how-to/write-documentation.md`, `docs/work-in-progress/backlog.md`.
- The owner's minutes of the meeting of 2026-12-10 (quoted above).
- `docs/pkmn/series/1/reference/rules.md`, `docs/pkmn/series/1/explanation/competition-format.md`.
- `docs/pkmn/games/anil/explanation/game-setup.md` (Pokémon Z dropped for Añil), `docs/pkmn/games/anil/reference/nuzlocke.md`, `docs/pkmn/games/anil/reference/shinies.md`, `docs/pkmn/games/anil/explanation/randomlocke-design.md`.
- `docs/pkmn/site/explanation/site.md` (Series, Snapshots, League), `docs/pkmn/site/explanation/team-builder.md`, `docs/pkmn/site/explanation/save-export.md`.
- `pkmn/site/src/pages/quiz.tsx` (the polls' wording).
- The site's MCP, 2026-12-07: `series/1/quiz` (the poll counts) and `series/1/wrapped` (the figures above).
