# Pokémon Z — First Findings

Read on 2026-12-10 from the files of the latest Spanish release, downloaded from its author's page and never run. **Read from files, not seen in game:** each fact is what the data and scripts say; where it is inferred (story order from levels and map numbers, some gym types from teams), it says so. These become a reference doc under `docs/pkmn/games/` with [tasks → Check Pokémon Z's findings in game](tasks.md#check-pokémon-zs-findings-in-game), checked in game.

## The Build

- **Pokémon Z v2.19, Spanish, by Eric Lostie.** Official page: `https://lostiefangames.blogspot.com/p/pokemon-z.html`, whose download button points to MEGA (`POKEMON Z V2.19.zip`, 826,876,564 bytes, sha256 starting `c0724f52`, files dated up to 2026-10-20).
- **Pokémon Essentials v16 (Spanish edition) on an mkxp-z build of November 2020** (Ruby 1.8.7, SDL 2.0.12), data unencrypted, PBS text files shipped. Añil is Essentials v21, so little of Añil's mod and tooling carries over as code.
- **Saves:** `%USERPROFILE%\Saved Games\Pokemon Z\`, `Game.rxdata` or `Game_N.rxdata`, with `Game_autosave.rxdata` (the game already has `pbAutoSave`) and `Game.rxdata.bak`. Each save is 15 Ruby Marshal dumps in a row (`$Trainer` … `$PokemonStorage`), as v2.19's `pbSave` writes them (corrected by the harness, 2026-12-10; first read as 16). Saves and in-game play under the harness are in [Pokémon Z Runtime](../../pkmn/games/z/reference/runtime.md).
- **The game exports to Showdown** (`237_Export_to_Showdown.rb`) and ships English name maps (`Data/*_en.txt`).

## Species and Forms

- **1,018 entries:** Gen 1 151, Gen 2 100, Gen 3 135, Gen 4 107, Gen 5 156, Gen 6 72, Gen 7 88, Gen 8 96, Gen 9 95 (25 Gen 9 species missing), plus **18 fakemon** (Cefireon, Royaleon and others) and Missingno. The Gen 1–7 limit has to exclude Gen 8–9 and the fakemon.
- **Regional forms:** the Alolan ones (Raichu, Sandslash, Ninetales, Exeggutor, Marowak, Muk, Golem, Raticate, Persian), and Galarian, Hisuian and Paldean ones; and **custom forms** such as a Dark Lugia or an Ice Gengar, which are the game's own and out under the Gen 1–7 limit.

## Gyms, League and Story

- **12 gyms** ("Regentes"), types read from dialogue for 1–4, 6 and 10, inferred for the rest: 1 Fighting (Lv 14–15), 2 Ghost (23–24), 3 Electric (33–34), 4 Fairy (39–41), 5 Water/Flying (45–46, a **double battle**), 6 Poison (52–54), 7 Psychic (66–67, an **inverse battle**, with a Mega), 8 Fire (70–72), 9 Rock (77–78), 10 Ice (80–82), 11 and 12 Dark and Bug (88–90), in either order. **Gyms 11 and 12's badges are given together** by a later event, so the badge count jumps from 10 to 12 (wrong: they are given by separate events, Olivier's in Villa Pokémon and the Costa Sanguina scene, which gave one badge when observed, [Story and Fights](../../pkmn/games/z/reference/story.md)).
- **The Elite Four (4 members, Lv 57–58) comes right after gym 6, mid-story;** the player becomes champion in a cutscene with no champion battle (in game a dream fight against Cintia stands in for it, [Story and Fights](../../pkmn/games/z/reference/story.md)). Traced through the events (2026-12-10): beating Belladona, gym 6 in Bastión Pokémon (map 173), sets switch 360 "Sexta medalla"; that switch opens a scene in Pueblo Vánitas (map 141, event 54) where she gives the Llave Luminalia ("tus pasos te llevan a Luminalia, la ciudad del rey"); in Palacio Luminalia the Talismán Malvo, picked up in the palace (map 192), lights the door (map 190, events 94 and 92, switch 412) into the Cámaras de Reflexión (maps 207–209), where the four battles are; the league scene with AZ (map 248) then sets the prison's story variable (173) and sends the player to Prisión del Olvido (map 227), where the Mega item is earned, before gym 7 at Torre Oscura (map 266). The player has 6 badges throughout, so the cap is 70 against the Elite Four's 57–58. The story goes on: AZ fights, gyms 7–12, and a finale against the "Reyes Eternos" (Lv 94–100) and two Lv 100 trainers at El Arma Definitiva.
- **The two leagues' teams** (`PBS/trainers.txt`, battles in `events.tsv`): the Elite Four in Cámaras de Reflexión (map 209) are Tileo, Drácena, Narciso and Malva, **4 Pokémon each at Lv 57–58**, no items. The finale at El Arma Definitiva (map 488) is Tornasola, Aure and Primula, **6 each at Lv 97–100 with 2 Full Restores each**, then Malvo (3 at Lv 94–95); Alca's last teams are 6 at Lv 100 with 2 Full Restores. Against the caps: at 6 badges the cap is 70, so the Elite Four's foes sit about 12 levels under it; the finale's foes sit at or above the 94 cap (100 after the Alca event). For comparison, Añil's Elite Four and Champion are 6-Pokémon teams at Lv 68–75, at the 8th-badge cap of 75 ([Series 1 Rules → The Pokémon League](../../pkmn/series/1/reference/rules.md#the-pokémon-league)). Whether Z heals between Elite Four battles or blocks the bag there is not read.
- **Starters:** before the game the player picks a region (Kalos default, or Kanto to Paldea) and gets its trio at Lv 5. **Every starter evolves at Lv 18 and 45.**
- **Level cap, always on:** 17 at no badges, then 27, 36, 42, 50, 56, 70, 75, 80, 85 and 94 after badges 1–10; 100 after a late story event. It is **soft:** a Pokémon exactly at the cap still takes one battle's EXP, so a starter at 17 can reach 18 before gym 1; Rare Candies stop at the cap. A starter's final form comes after gym 4 at the earliest.

## Mega Evolution

- **The Mega key item ("Megaevolución", `BRAZALESPIRITUAL`) comes in Prisión del Olvido, right after the Elite Four, before gym 7** (traced, above). There **the whole party is taken away** and the player fights with a gifted Lv 5 Aron, Numel or Buneary and its stone; the party comes back afterwards. A trap for a nuzlocke.
- **118 Mega Stones,** many custom ("…ita Z"); about 45 lie as items; shops sell them at a service station off Ruta 10, on Ruta 15 and in Ciudad Fluxus. Switch 34 turns Megas off.
- **No Z-Moves, Z-Crystals, Dynamax or Tera.**

## Items and Shops

- **Mints:** all 21 at 30,000, sold in Ciudad Romantis (gym 8's city) and, late, in Hospicio Acrílico; a few as items or nest drops.
- **Ability changes:** two NPCs (Academia Novarte, Pueblo Acrílico) change a party member's ability for **one Tiny Mushroom**, any ability of its list, **the hidden one included**. So the Mini Seta works as in series 1.
- **Competitive held items:** Pueblo Acrílico after a late quest (Leftovers, Rocky Helmet, Focus Sash, Eviolite and more; Life Orb, Choice items and Assault Vest after the game is beaten); Luminalia (Eviolite, Red Card, White Herb and more). Also IV "Chapas" (+7 IVs), crafting, a Battle Tower and a points system.
- **No scripted gift egg.** A Day Care and an Incubator exist.

## Shinies

- **Base chance 100 in 65,536, about 1 in 655** (Añil's wild rate was about 1 in 502). No Shiny Charm given, no shiny chaining.
- **The Poción Brillante exists** (forces the next wild Pokémon shiny): item balls in three gyms' cities and elsewhere, nests and crafting. **A likely bug:** a sign in Torre Oscura turns on the same switch, a repeatable free shiny (read from code, not tested).

## Its Own Modes

- **Difficulty:** Normal, Heroico (no healing items in battle, strong foes, Set style) or Fácil.
- **Nuzlocke:** off, Maestro or Asistido; the code enforces permadeath only, with whiteout limits not decoded and **no first-encounter limit found**.
- **A randomizer,** locked until the game is beaten (it needs `Data/amadeus.dat`): random or wild-only, progressive or not, with a base-stat-total cap per badge from 420 to 800; Mega Stones and key items never randomized.
- Monotype and inverse battles exist.

## Not Settled

The exact mkxp-z and Essentials point releases; the nuzlocke whiteout limits; gym types for 5 and 7–12 from dialogue; the story order past gym 7 beyond levels and map numbers; shop prices charged; the Battle Tower's and points system's rewards; whether the custom forms stand in for missing Gen 9 species; the bundled FAQ and the official guide, unread.

## Where the Data Is

Kept in the session's scratchpad, which a reboot may clear: `/tmp/claude-1000/s/815504982281/scratchpad/pkmnz/` (`dl/` the zip, `game/` the extracted game, `extracted/` the game's Ruby scripts, every event command in `events.tsv`, `marts.txt`, `mega_events.txt`, `pokemon.json`; `scripts/` the readers, run with `uv run --with rubymarshal python3 -I`). If it is gone, download again from the official page above.
