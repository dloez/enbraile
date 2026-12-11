# Pokémon Z — First Findings

Read on 2026-12-10 from the files of the latest Spanish release, downloaded from its author's page and never run. **Read from files, not seen in game:** each fact is what the data and scripts say; where it is inferred (story order from levels and map numbers, some gym types from teams), it says so. These become reference docs under `docs/pkmn/games/z/reference/` as [the tasks](tasks.md) check them in game.

## The Build

- **Pokémon Z v2.19, Spanish, by Eric Lostie.** Official page: `https://lostiefangames.blogspot.com/p/pokemon-z.html`, whose download button points to MEGA (`POKEMON Z V2.19.zip`, 826,876,564 bytes, sha256 starting `c0724f52`, files dated up to 2026-10-20).
- **Pokémon Essentials v16 (Spanish edition) on an mkxp-z build of November 2020** (Ruby 1.8.7, SDL 2.0.12), data unencrypted, PBS text files shipped. Añil is Essentials v21, so little of Añil's mod and tooling carries over as code.
- **Saves:** `%USERPROFILE%\Saved Games\Pokemon Z\`, `Game.rxdata` or `Game_N.rxdata`, with `Game_autosave.rxdata` and `Game.rxdata.bak`. Checked in game on 2026-12-11: [Save Format](../../pkmn/games/z/reference/saves.md); the 15 Marshal dumps hold, but **nothing calls `pbAutoSave` ("the game already has it" was misleading)**, and `.bak` is written only on a crash. Saves and in-game play under the harness are in [Pokémon Z Runtime](../../pkmn/games/z/reference/runtime.md).
- **The game exports to Showdown** (`237_Export_to_Showdown.rb`) and ships English name maps (`Data/*_en.txt`).

## Species and Forms

Checked in game on 2026-12-11: [Species and Forms](../../pkmn/games/z/reference/species.md). The 1,018 entries hold as read. The per-generation counts differ from the game's own table at Gen 4 and 5, which puts species 494 in Gen 4 (108 and 155, not 107 and 156); its Gen 9 range holds 113, Missingno included, and which of them are official or the game's own (the 95, 18 and 25 above) has no basis in the game's data. Alolan forms exist only for ten final stages, none for their pre-evolutions, and a player gets them from two paid transformers, or a wild Exeggutor on Isla Montesanto; "Dark Lugia" and "Ice Gengar" are there as Lugia form 1 and Gengar form 3.

## Changes to Official Data

Checked in game on 2026-12-11 against Gen 7 data from PokeAPI at a pinned commit: [Changes to Official Data](../../pkmn/games/z/reference/official-data.md) and [Changes to Official Learnsets](../../pkmn/games/z/reference/official-learnsets.md). Not found in the files read before: Z changes the types, stats, abilities, evolutions or learnsets of most official Gen 1–7 species (Pikachu Eléctrico/Veneno among them), and lacks 52 official Gen 1–7 moves, 29 abilities and 27 forms.

## Gyms, League and Story

- **12 gyms** ("Regentes"), types read from dialogue for 1–4, 6 and 10, inferred for the rest: 1 Fighting (Lv 14–15), 2 Ghost (23–24), 3 Electric (33–34), 4 Fairy (39–41), 5 Water/Flying (45–46, a **double battle**), 6 Poison (52–54), 7 Psychic (66–67, an **inverse battle**, with a Mega), 8 Fire (70–72), 9 Rock (77–78), 10 Ice (80–82), 11 and 12 Dark and Bug (88–90), in either order. **Gyms 11 and 12's badges are given together** by a later event, so the badge count jumps from 10 to 12 (wrong: they are given by separate events, Olivier's in Villa Pokémon and the Costa Sanguina scene, which gave one badge when observed, [Story and Fights](../../pkmn/games/z/reference/story.md)).
- **The Elite Four (4 members, Lv 57–58) comes right after gym 6, mid-story;** the player becomes champion in a cutscene with no champion battle (in game a dream fight against Cintia stands in for it, [Story and Fights](../../pkmn/games/z/reference/story.md)). Traced through the events (2026-12-10): beating Belladona, gym 6 in Bastión Pokémon (map 173), sets switch 360 "Sexta medalla"; that switch opens a scene in Pueblo Vánitas (map 141, event 54) where she gives the Llave Luminalia ("tus pasos te llevan a Luminalia, la ciudad del rey"); in Palacio Luminalia the Talismán Malvo, picked up in the palace (map 192), lights the door (map 190, events 94 and 92, switch 412) into the Cámaras de Reflexión (maps 207–209), where the four battles are; the league scene with AZ (map 248) then sets the prison's story variable (173) and sends the player to Prisión del Olvido (map 227), where the Mega item is earned, before gym 7 at Torre Oscura (map 266). The player has 6 badges throughout, so the cap is 70 against the Elite Four's 57–58. The story goes on: AZ fights, gyms 7–12, and a finale against the "Reyes Eternos" (Lv 94–100) and two Lv 100 trainers at El Arma Definitiva.
- **The two leagues' teams** (`PBS/trainers.txt`, battles in `events.tsv`): the Elite Four in Cámaras de Reflexión (map 209) are Tileo, Drácena, Narciso and Malva, **4 Pokémon each at Lv 57–58**, no items. The finale at El Arma Definitiva (map 488) is Tornasola, Aure and Primula, **6 each at Lv 97–100 with 2 Full Restores each**, then Malvo (3 at Lv 94–95); Alca's last teams are 6 at Lv 100 with 2 Full Restores. Against the caps: at 6 badges the cap is 70, so the Elite Four's foes sit about 12 levels under it; the finale's foes sit at or above the 94 cap (100 after the Alca event). For comparison, Añil's Elite Four and Champion are 6-Pokémon teams at Lv 68–75, at the 8th-badge cap of 75 ([Series 1 Rules → The Pokémon League](../../pkmn/series/1/reference/rules.md#the-pokémon-league)). Whether Z heals between Elite Four battles or blocks the bag there is not read.
- **Starters:** before the game the player picks a region (Kalos default, or Kanto to Paldea) and gets its trio at Lv 5. **Every starter evolves at Lv 18 and 45.**
- **Level cap, always on:** 17 at no badges, then 27, 36, 42, 50, 56, 70, 75, 80, 85 and 94 after badges 1–10; 100 after a late story event. It is **soft:** a Pokémon exactly at the cap still takes one battle's EXP, so a starter at 17 can reach 18 before gym 1; Rare Candies stop at the cap. A starter's final form comes after gym 4 at the earliest. (Checked on 2026-12-11 against the scripts and game data, with the leaders' levels: [Level Caps](../../pkmn/games/z/reference/level-caps.md). Gyms 11 and 12 share one switch, S744, so the cap goes from 94 to 100 at once. Looser than read: only a Pokémon above the cap gets 1 point a battle, while one at the cap takes a battle's full EXP; and a Rare Candy at the cap is spent with no level.)

## Mega Evolution

Checked in game on 2026-12-11: [Mega Evolution](../../pkmn/games/z/reference/mega-evolution.md). The Mega Ring is given in the prison section, which the AZ fights lead to (traced in game data; that the Elite Four comes before them and gym 7 after the prison is still as read); a Mega Evolution was played with it. "118 Mega Stones" was wrong: 114 items give a Mega form, and 5 more in the pocket give none. "About 45 lie as items" holds as 45 item-ball pages, 3 of them one stone by the starter; 17 more are gifts or rewards. The shops are the Estación de Servicio, Ruta 15 and the Orfebrería in Ciudad Fluxus. Switch 34 turns Megas off, seen in battle. No Z-Moves or Z-Crystals.

## Items and Shops

Checked in game on 2026-12-11: [Items and Shops](../../pkmn/games/z/reference/items.md). The mints hold as read: 21 at 30,000, in the Herbolario of Ciudad Romantis and in Hospicio Acrílico (once Madame Caléndula moves there), two item balls, a two-mint trade in Ciudad Grisalla and Alpha nest draws. The ability change holds (both NPCs, one Mini Seta, any party member, hidden ability included), but the event also needs money of at least 1 (it says 10,000) and Dendro needs S257. The competitive items hold; Briof's postgame stock shows on S800 even without his quest, and adds Coraza Asalto. **The "points system" gives nothing (wrong):** its V234 is never read; the prizes are the Battle Points exchange, paid by the Battle Tower and leader rematches.

- **No scripted gift egg.** A Day Care and an Incubator exist.

## Shinies

Checked in game on 2026-12-11: [Shinies](../../pkmn/games/z/reference/shinies.md). The base chance is 100 in 65,536 as read; no event gives a Shiny Charm or a Poké Radar; the Torre Oscura "sign" is a floor tile that turns on the Poción Brillante's switch, and it works again until Torre Oscura P2 sets S462.

## Its Own Modes

Checked in game on 2026-12-11: [Challenge Modes](../../pkmn/games/z/reference/modes.md) and [Randomizer](../../pkmn/games/z/reference/randomizer.md). Difficulty and nuzlocke hold as read. **The whiteout limits are decoded:** Nuzlocke ends at the first whiteout; Nuzlocke con ayuda revives the first party Pokémon on each whiteout until a counter that starts at the difficulty cursor reaches 6, and gives two Cenizas Sagradas per gym. Permadeath has holes (Hierba Revivir, in-battle revives); there is no first-encounter limit. The randomizer is unlocked per installation by a file the credits write, not per save; "random or wild-only" holds (semi-random also randomizes gifts), the caps run 420 to 800 with minimums from 3 badges, and trainers are drawn again on every load. Monotype limits catching only; inverse battles are Hibis's two fights.

## Not Settled

The exact mkxp-z and Essentials point releases; gym types for 5 and 7–12 from dialogue; the story order past gym 7 beyond levels and map numbers; whether the custom forms stand in for missing Gen 9 species; the bundled FAQ and the official guide, unread.

## Where the Data Is

Kept in the session's scratchpad, which a reboot may clear: `/tmp/claude-1000/s/815504982281/scratchpad/pkmnz/` (`dl/` the zip, `game/` the extracted game, `extracted/` the game's Ruby scripts, every event command in `events.tsv`, `marts.txt`, `mega_events.txt`, `pokemon.json`; `scripts/` the readers, run with `uv run --with rubymarshal python3 -I`). If it is gone, download again from the official page above.
