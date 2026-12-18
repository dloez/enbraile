# Backlog

Laid out as the `/scope` skill's work-in-progress layout says. An entry's heading starts with its category or project (e.g. `pkmn/site: …`).

## Questions

### pkmn/site: should a hidden test series' player see its feed on `/`?

As built on 2026-12-15, a hidden series never makes `/` show the feed, so while no visible series reports events its own player is sent to the running series and sees the test series' events only on its own page. The alternative shows the feed on `/` to a hidden series' players.

### pkmn/site: confirm "Ninguno" on the game card

The layout fix of 2026-12-15 shortened "No se encontró ninguno" to "Ninguno" on `/admin/games`, for a game with no item icons or items on maps. Keep, or reword? (The same question's labels were answered on 2026-12-15: "Versión del juego" and "Versión del paquete" in the Package release box.)

### dj/bot: should disconnecting the bot by hand end the session?

When someone disconnects the bot from the call in Discord, the bot joins the same channel again within about 5 s and resumes, as it does after a network drop, since the two look alike from the voice connection ([The DJ Bot → How It Runs](../dj/bot/explanation/bot.md#how-it-runs)). A member who kicks it probably wants it gone. Telling the cases apart needs the bot's own voice state update with no channel, which a kick sends and a network drop does not. Open: stop the session on a kick, or keep rejoining. Raised by the connection-handling loop, 2026-11-08.

### pkmn/games/z: may buying a Poké Ball before Crisanto's first fight start the challenge early?

Found on 2026-12-18 by the bug hunt, read not played. Pueblo Vinilo's mart, reached from Ruta 1 before Crisanto's first fight, sells Poké Balls; buying one starts the challenge (the first ball stored), so that fight can then kill the lone starter. Since package 4 no random draw gives a ball before the start, but a purchase still does, by the player's own choice. A player who never gets a ball plays with no deaths but cannot catch. Recommended: the mart sells no Poké Ball until the challenge has started, so the first are Olivier's as the rules say.

### pkmn/games/z: is Saco's fight in Hostal Batik lost on the count a blackout?

Found on 2026-12-18 by the bug hunt, read not played. Saco's nightmare fight (map 261 event 19) is not can-lose and ends after 3 rounds (S453, `pbDecisionOnTime`); losing on the count is a real whiteout, with deaths and a blackout counted, for an optional side quest. Recommended: keep it as Pokémon Z has it, as any lost fight, and say so in the rules.

## Tasks

### pkmn/games/z: swap the story's three Z Mega Stones for random official ones

The owner's decision of 2026-12-18 ([Competition Format → Decisions](../pkmn/series/2/explanation/competition-format.md#decisions)): Delphoxita Z (map 356 event 30), Chesnaughtita Z (431/2) and Greninjita Z (444/7) each become a random official Mega Stone the player lacks, drawn as the placed stones are, fixed per save.

**Do:**
- [ ] Swap each gift at the event, drawn from the save's seed, never one the player holds or a Pokémon Z own stone.
- [ ] Write it into series 2's rules (Mega Evolution) and Mega Evolution's reference.

**Acceptance:**
- Claude-run: each of the three events played gives an official stone, the same after a reload; `hasMegaForm?` is false for every Z Mega; a `z check` covers the three.
- Human-run: none.

**Touches:** `pkmn/games/z/src/z/package/ruby/`, `pkmn/games/z/src/z/harness/check.py`, `docs/pkmn/series/2/reference/rules.md`, `docs/pkmn/games/z/reference/mega-evolution.md`

### pkmn/games/z: count the Shedinja as an extra capture, its shiny and its Wonder Guard

The owner's decision of 2026-12-18 ([Competition Format → Decisions](../pkmn/series/2/explanation/competition-format.md#decisions)): the Shedinja a Nincada's evolution adds stays, shows in the feed as an extra capture (no map used), a shiny one counts like any shiny got (cap and odds; plain at the cap), and it always has Wonder Guard.

**Do:**
- [ ] Send the capture event the site shows as an extra capture, without using the map.
- [ ] Count its shiny, or make it plain at the cap; set Wonder Guard whatever the Nincada had.
- [ ] Write it into series 2's rules.

**Acceptance:**
- Claude-run: a Nincada evolved in game gives a Shedinja whose event reaches a local site's feed as an extra capture; a shiny one at 5 shinies counts as the 6th, at 6 comes out plain; its ability is Wonder Guard after an admin-gifted Nincada with another; a `z check` covers it.
- Human-run: none.

**Touches:** `pkmn/games/z/src/z/package/ruby/z_evolution.rb`, `pkmn/games/z/src/z/package/ruby/z_shinies.rb`, `pkmn/games/z/src/z/package/ruby/z_sync.rb`, `pkmn/site/` (if the feed needs an extra-capture kind), `docs/pkmn/series/2/reference/rules.md`

### pkmn/games/z: refuse everything but moving and taking its item on a dead Pokémon

The owner's decision of 2026-12-18 ([Competition Format → Decisions](../pkmn/series/2/explanation/competition-format.md#decisions)): a dead Pokémon can only be moved between the party and the PC and have its held item taken. Refused: Rare Candies, evolution stones, mints, vitamins and other IV or EV items, PP items, berries, form items, TMs, HMs, tutors, the move relearner and deleter, giving it an item, renaming it, any evolution, and releasing it. The rule that a released dead Pokémon leaves the lost families goes.

**Do:**
- [ ] Refuse each in the bag, party, PC and move screens with a message.
- [ ] Rewrite series 2's rules (Nuzlocke, lost families).

**Acceptance:**
- Claude-run: each refused on a dead Pokémon in the real screens; moving and taking its item still work; a `z check` covers every item handler and screen.
- Human-run: none.

**Touches:** `pkmn/games/z/src/z/package/ruby/z_nuzlocke.rb`, `pkmn/games/z/src/z/harness/check.py`, `docs/pkmn/series/2/reference/rules.md`, `docs/pkmn/series/2/reference/rules.es.md` if a Player Rule changes

### pkmn/games/z: put the wild battle after El Arma's fight 8 outside the locke

The owner's decision of 2026-12-18 ([Competition Format → Decisions](../pkmn/series/2/explanation/competition-format.md#decisions)): the wild Lv 100 "Auretosk" battle on map 502 (event 4) counts no death and no blackout, as Alca's fight in Petrocueva.

**Do:**
- [ ] Mark the battle as Petrocueva's is, deaths and blackout uncounted, the party healed after if Petrocueva's is.
- [ ] Write it into series 2's rules (El Arma Definitiva).

**Acceptance:**
- Claude-run: the battle lost and won after fight 8, nothing counted on a local site, the credits roll; a `z check` covers it.
- Human-run: none.

**Touches:** `pkmn/games/z/src/z/package/ruby/z_nuzlocke.rb`, `pkmn/games/z/src/z/harness/check.py`, `docs/pkmn/series/2/reference/rules.md`

### pkmn/games/z: shut what the game-beaten switch opens and keep syncing state after the credits

The owner's decision of 2026-12-18 ([Competition Format → Decisions](../pkmn/series/2/explanation/competition-format.md#decisions)): after the credits a player may finish what was open before them, but nothing S800 opens (new zones, events, legendaries). The state keeps syncing after the credits so the series map's done marks follow, with no points scored, a total wipe after the credits is sent, and the eggs the game gives by itself are still given. Today the package shuts 11 known S800 events (`ZPackage::SHUT_EVENTS`) and sends nothing but revives, gifts and team changes after the credits (`ZSync::AFTER_CREDITS`).

**Do:**
- [ ] Audit every page, warp and common event on S800 (and anything only the postgame reaches) from the map data and shut what it opens.
- [ ] Send the state and the `wipe` event after the credits; the site scores nothing after them.
- [ ] Rewrite the rules' after-the-credits lines (rule 47 keeps "no new eggs" for what the player gets, with the automatic eggs allowed).

**Acceptance:**
- Claude-run: from a post-credits save, every S800 page found is shut and a pre-credits mission can still be done; a local site's map marks it done and the run's points do not change; a wipe after the credits reaches the site; a `z check` covers the shut list against the map data.
- Human-run: none.

**Touches:** `pkmn/games/z/src/z/package/ruby/z_package.rb`, `pkmn/games/z/src/z/package/ruby/z_sync.rb`, `pkmn/site/api/_lib/sync.ts`, `pkmn/site/shared/z-closed.ts`, `docs/pkmn/series/2/reference/rules.md`, `docs/pkmn/series/2/reference/rules.es.md`

### pkmn/games/z: make every escape move fail in fights the player cannot run from

The owner's decision of 2026-12-18 ([Competition Format → Decisions](../pkmn/series/2/explanation/competition-format.md#decisions)): in nests, nest-shaped fights and story bosses, every move or ability that would end the fight by fleeing or driving a Pokémon away fails, the foe's included (Roar, Whirlwind, Dragon Tail, Circle Throw, Teleport and the like), as Wimp Out's decision of 2026-12-12.

**Do:**
- [ ] Make them fail where the player's own escape is refused (`cantescape`), on both sides.
- [ ] Write it into series 2's rules (nests, bosses).

**Acceptance:**
- Claude-run: in nest 28/8 the player's Roar and the foe's Teleport fail; outside such fights they work; a `z check` covers each move class.
- Human-run: none.

**Touches:** `pkmn/games/z/src/z/package/ruby/z_battle_calls.rb` (or the nests' and bosses' files), `pkmn/games/z/src/z/harness/check.py`, `docs/pkmn/series/2/reference/rules.md`

### pkmn/games/z: close the stale escape point's ways back into Kalos Este and El Arma's lift maze

Found on 2026-12-18 by the bug hunt, read not played. Caves 28, 46, 200, 416 and 449 are left without `pbCaveExit`, so an escape point can outlive them; Dig (no badge check) or an Escape Rope (from Pickup, `098:1070`) could then take a player out of Batalla de Kalos Este (314), and re-entering through 338/29 while V216 < 2 redraws the soldiers under new names the site pays again (`trainerKey` is type/name/party), up to 0.35 a loop. The same stale point is the only way into the dead-end state of El Arma's lift maze (476, S791 on), which no loss reaches (played on package 16).

**Do:**
- [ ] Clear the escape point where Pokémon Z leaves it stale, or key drawn soldiers by map and event in `pkmn/site/shared/run-points.ts`.
- [ ] Reset S789–S791 to off when 476 is entered from 475 (475/4); safe, since that door never sees S791 on.

**Acceptance:**
- Claude-run: Dig and an Escape Rope on 314 and 476 played with a stale point find nothing to exploit; a `z check` covers both.
- Human-run: none.

**Touches:** `pkmn/games/z/src/z/package/ruby/`, `pkmn/site/shared/run-points.ts`, `pkmn/games/z/src/z/harness/check.py`

### pkmn/games/z: keep a nest's draw when the game closes in the middle of its first fight

Found on 2026-12-18 by the bug hunt, read not played. A nest's draw is saved only after its first fight, so closing the game mid-fight (which the battle mark flags), winning a badge and coming back draws it again at the new badge count.

**Do:**
- [ ] Save the draw when the fight starts, or draw it from the badge count when first met.

**Acceptance:**
- Claude-run: close mid-fight, win a badge, return: the same Pokémon; `nests` covers it.
- Human-run: none.

**Touches:** `pkmn/games/z/src/z/package/ruby/z_nests.rb`, `pkmn/games/z/src/z/harness/check.py`

### pkmn/games/z: play the total wipe's open edges

Read, not played, in the bug hunt of 2026-12-18: a wiped player can still enter the prison (160/41 → 220), where Cintia's held scene is covered only by an in-memory check; the order of a held autorun boss's restart event and `ZBosses.clean_up` (S215 against S855) after it sends the player out; a held scripted trainer whose sight line must be crossed shows the wipe text at every crossing; unbeaten submits from maps 428, 495, 497 and 502 use a bare transfer to the guard.

**Do:**
- [ ] Play each from a wiped or late save; fix what misbehaves.

**Acceptance:**
- Claude-run: each played, with the result in package-design's total-wipe section.
- Human-run: none.

**Touches:** `pkmn/games/z/src/z/package/ruby/z_nuzlocke.rb`, `pkmn/games/z/src/z/package/ruby/z_submit.rb`, `docs/pkmn/games/z/explanation/package-design.md`

### pkmn/games/z: fix Pokémon Z's own small item and form bugs a series 2 player can meet

Found in the bug hunt of 2026-12-18, Pokémon Z's own: a Poké Doll or Poké Toy chosen by the second battler in a double is used up with no effect (`084:1852–1856`, played once); the Rare Candy's chooser on cancel may give 0 and call `pbDeleteItem(item, -1)` (unchecked); the form sale (common events 53 and 55) takes 20,000 with no money check and tests `pokemonParty[0]` but changes `party[0]`, so an egg first gets the form; a fossil is taken with the PC full (290/63 deletes before reviving, 307/8 sets S584 and V211 whatever `pbAddPokemon` returns; weak, the PC holds 1,080).

**Do:**
- [ ] Confirm each in game and fix those that hold through the package.

**Acceptance:**
- Claude-run: each played before and after; a `z check` where one fits.
- Human-run: none.

**Touches:** `pkmn/games/z/src/z/package/ruby/`, `pkmn/games/z/src/z/harness/check.py`

### pkmn/games/z: confirm the story's remaining loose ends

Read, not played, in the bug hunt of 2026-12-18: strips 127/44 and 233/43 turn back a player with exactly one able Pokémon, which matters only if no capture place or egg is left before them; the scripted trainers that share a key in `trainers.txt` (MOSQUETERO Antonio, CARABINERO Fernand, CARABINERA Narumi, PAYASO Gaby, ARLEQUINA Harley and Kaley) were not checked against any `pbTrainerBattle` event, which could pay one trainer for another; a drop in max HP (`122_PokeBattle_Pokemon.rb:873–874`) faints a living Pokémon without a death, with no reachable path found. Also write the blackout audit of 2026-12-18 into the story reference: none of 960 battle calls locks the story after a real loss; Otro Lugar, the scripted trainers, the prison's respawns and El Arma's lift maze were played and are no lock.

**Do:**
- [ ] Check each from the map data or in game.
- [ ] Add the audit's result to Story and Fights.

**Acceptance:**
- Claude-run: each settled in `docs/pkmn/games/z/reference/story.md`.
- Human-run: none.

**Touches:** `docs/pkmn/games/z/reference/story.md`, `pkmn/games/z/src/z/harness/check.py`

### pkmn/games/z: check the map-update hooks and site paths no check breaks

Found in the bug hunt of 2026-12-18: `ZFallen.map_update`, `ZShinies.map_update`, `ZPointsLeft.update`, `ZBosses.clean_up` and `ZSubmit.map_update` are never checked as called by the game's own map update (remove `z_fallen.rb:97`, `z_shinies.rb:191`, `z_points_left.rb:201`, `z_bosses.rb:99` or `z_submit.rb:43` and every check passes); the settings signature on the fetch path and the update's hashes (`z_update.rb:202`, `:240`) were never mutation-tested. Also: a restarted game reads `z_launch.json` if it restarts before the handshake deletes it.

**Do:**
- [ ] Add `check_map_update_reached` to each owning check.
- [ ] Break the signature and hash checks on a local stack and make the site checks fail.

**Acceptance:**
- Claude-run: each mutation fails its check; the real code passes.
- Human-run: none.

**Touches:** `pkmn/games/z/src/z/harness/check.py`

### pkmn/site: guard a game zip's release further on upload

Found in the bug hunt of 2026-12-18, read: a zip rebuilt at the same package version with other files never reaches current players (`z_update.rb:222` needs a higher version) while new downloads get it; nothing compares a new zip's base build with the held one (`knownBuild` takes `es-v4.14` on the Z card); a release lowered with no minimum set leaves players on mixed versions with no warning; a `+dirty` zip is taken with no warning.

**Do:**
- [ ] Refuse the same version with another file list, and a build change, while a series on the game runs; warn on a lowered release and a dirty one.

**Acceptance:**
- Claude-run: each case on a local stack through `verify-site`, both languages.
- Human-run: none.

**Touches:** `pkmn/site/api/_lib/games.ts`, `pkmn/site/src/pages/admin-games.tsx`, `docs/pkmn/site/explanation/site.md`

### pkmn/site: check league and tournament teams against the PC they come from

Found in the bug hunt of 2026-12-18, read: the team routes check only that a member's `source` is among the team's sources (`shared/team.ts:260`, `api/_lib/teams.ts:847`, `:875`), never its index, species, moves or item against that PC, so a crafted request can store any species (the Showdown text drops it). Also: `movedOnto` drops a locked tournament team's item on a resubmit without reopening the team; the admin game page keys Pokémon by personal ID (`admin-game.tsx:325`) and `revivedSince` filters by it, so an ID collision hides a second fallen Pokémon.

**Do:**
- [ ] Refuse a member that does not match its PC; reopen a locked team whose item a resubmit moves; key the admin list by something unique.

**Acceptance:**
- Claude-run: crafted requests refused on a local stack; a resubmit that moves an item reopens the team.
- Human-run: none.

**Touches:** `pkmn/site/shared/team.ts`, `pkmn/site/api/_lib/teams.ts`, `pkmn/site/src/pages/admin-game.tsx`

### pkmn/site: tidy the series map and the feed for series 2's closed fights

Found in the bug hunt of 2026-12-18: the map art still draws the sprites of events the package shuts (Melia on 258); seven story scenes show five or more pins for one scene (the five Siempreviva events on 408 share S735); the battle mark posts a public "Game closed" feed entry for fights that count nothing (Crisanto's first, ALCA1, the prison).

**Do:**
- [ ] Leave shut events out of the art, one pin per scene, no feed entry for uncounted fights.

**Acceptance:**
- Claude-run: seen on a local stack through `verify-site`.
- Human-run: none.

**Touches:** `pkmn/site/api/_lib/map-art.ts`, `pkmn/site/api/_lib/map-objects.ts`, `pkmn/games/z/src/z/package/ruby/`

### pkmn/site: keep the header's search and flag from covering its links

Seen on 2026-12-15 while fixing `/admin/games`: around 1024 px wide the header's search overlaps the "Equipos" link, and at 360–390 px the language flag overlaps "Admin" (`src/components/site-nav.tsx`). Fix both at every width in both languages, through `verify-site`, with the design system's tokens.

**Touches:** `pkmn/site/src/components/site-nav.tsx`, `docs/pkmn/site/reference/design-system.md`

### general: take Kubernetes commands out of the docs

Added 2026-12-15 for the owner's rule in the root `CLAUDE.md` ("Platform-agnostic"): no `kubectl` or `flux` commands in this repository; cluster-side steps live in `dloez`, and anything an operator does to a running app is an admin action of that app. `grep -rn -E "kubectl|flux " docs/` finds them in the how-tos to run home's, pkmn's and dj's APIs on `tom` (`docs/home/site/how-to/run-the-api-on-tom.md`, `docs/home/site/how-to/deploy-the-site.md`, `docs/pkmn/site/how-to/run-the-api-on-tom.md`, `docs/dj/panel/how-to/run-on-tom.md`), the bot's (`docs/home/bot/how-to/run-and-deploy-the-bot.md`), Showdown's deploy (`docs/pkmn/showdown/how-to/deploy-showdown.md`), the site's logs line (`docs/pkmn/site/explanation/site.md`, "Observability"), the cutover record (`docs/general/how-to/cut-home-and-pkmn-over-to-tom.md`) and the tom-migration idea. The pkmn site's item-maps re-read and manual sweep are already becoming admin actions.

**Do:**
- [ ] Replace each command: a step done on the cluster becomes a pointer to the `dloez` doc that owns it; a step that acts on a running app becomes that app's admin action, queued as its own entry where it does not exist yet; a read (logs, rollout status) is named without its command.

**Acceptance:**
- Claude-run: `grep -rn -E "kubectl|flux (get|reconcile)" docs/ CLAUDE.md` prints nothing outside what the question below keeps.
- Human-run: none.
- Reuse: the admin actions each app already has.
- Neighbors: the pkmn site's item-maps and sweep admin actions.
- Forbidden: a cluster command moved into another file of this repository.

**Touches:** `docs/`
**Needs the author:**
- Do the dated records keep their commands as history (the cutover how-to of 2026-12-08 and `docs/work-in-progress/tom-migration/`), or are they rewritten too? Recommended: keep the records as they are, since they say what was run on a date, and clean every doc that tells someone what to do now.

### pkmn/games/z: run the sync checks on a party with a living Pokémon

Found by series 2's work queue (2026-12-15). `z check sync` and `z check admin-revive` kill a Pokémon the check adds. The package snapshots in the data root used for them (`wq-capture-newgame`, `wq-capture-final`, `wq-screens-carriage`) hold an empty party, so that death is a total wipe: the wipe message (`ZNuzlocke.wipe_out`) waits for input on the hidden window, no autosave runs, and the offline events never reach the outbox. Seen on 2026-12-15 with the package both before and after "Ingest nothing from a finished series"; after it, `old-settings` refuses because the map is not idle. Two passes that day worked around it by adding a living Pokémon by eval.

**Do:**
- [ ] Take a package snapshot past the carriage with one living Pokémon in the party, name it in Package Design → How the Checks Run for these checks, and say in the `sync` bullet that the party needs a living Pokémon besides the ones it adds, as `admin-revive`'s already does.

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; `z check sync`, `admin-revive` and `old-settings` passing from the named snapshot.
- Human-run: none.
- Reuse: `z snapshot` ([How to Run the Harness](../pkmn/games/z/how-to/run-the-harness.md)).
- Neighbors: series 2's "Play series 2's package through the whole game".
- Forbidden: none.

**Touches:** `docs/pkmn/games/z/explanation/package-design.md`, `docs/pkmn/games/z/how-to/run-the-harness.md`

### pkmn/site: several series run at once

The owner wants more than one series running at a time (2026-10-27). A partial unique index, `series_one_running_idx` in `api/_lib/schema.ts`, lets one run, and the site leans on that: `/` sends a player to the running series (`src/pages/home.tsx`), the header's PC section opens their PC in it (`src/components/site-nav.tsx`), the team builder takes the sources a player may start from and a new team's pool from it (`api/_lib/teams.ts`), the admin overview shows one running banner (`src/pages/admin.tsx`), and starting a series needs the running one finished (`startChecklist` in `shared/series.ts`, `otherRunning` in `api/_lib/series-data.ts`). A hidden test series is exempt from all of this: it runs beside the running series without counting as it ([The pkmn Site → Series](../pkmn/site/explanation/site.md#series), "Hidden test series").

**Do:**
- [ ] Per the author's answers: drop the index with its migration, and make each place above handle several running series.

**Acceptance:**
- Claude-run: `npm run gate`; through `verify-site`, start a second series beside the seeded Series 1, add Leaf to both mid-way, and see Leaf land straight on the site; read `/`, the PC tab, New team and the admin overview with both running.
- Human-run: none.
- Reuse: the series list's banners (`src/pages/series-list.tsx`).
- Neighbors: the league ([The pkmn Site → League](../pkmn/site/explanation/site.md#league)), which draws its rounds per series.
- Forbidden: none yet.

**Touches:** `pkmn/site/api/`, `pkmn/site/shared/series.ts`, `pkmn/site/src/`, `pkmn/site/drizzle/`, `pkmn/site/scripts/seed.ts`, `docs/pkmn/site/`
**Needs the author:**
- Where `/` sends a player in several running series: the series list, the newest, or the one they last opened?
- Which series the header's PC tab opens.
- Which running series' snapshots and pool the team builder starts a new team from.
- How the admin overview shows several running series.
- Whether starting a series still asks for anything about the ones running.

### pkmn/site: pass the Showdown key variable to the verify reset's compose down

Found by series 2's work queue (2026-12-14). [How to Verify the Site](../pkmn/site/how-to/verify-the-site.md)'s Reset step runs `docker compose down -v` (line 63) without `SHOWDOWN_LOGIN_PUBLIC_KEY`, while the next line's `up` sets `SHOWDOWN_LOGIN_PUBLIC_KEY=x`. `compose.yaml:37` reads it as `${SHOWDOWN_LOGIN_PUBLIC_KEY:?…}`, which Compose refuses to leave unset for any command, so the reset fails before it removes the volumes.

**Do:**
- [ ] Give the Reset step's `down -v` the same `SHOWDOWN_LOGIN_PUBLIC_KEY=x` its `up` has, and the same in any other doc that runs `docker compose down` in `pkmn/site/`.

**Acceptance:**
- Claude-run: the Reset step as written runs on a fresh stack.
- Human-run: none.
- Reuse: the `up` line's prefix.
- Neighbors: [How to Run and Deploy the Site](../pkmn/site/how-to/run-and-deploy-the-site.md)'s local stack.
- Forbidden: none.

**Touches:** `docs/pkmn/site/how-to/`

### general: roll the APIs on tom over without a gap

The owner asked for it on 2026-12-08. `pkmn-api` and `home-api` deploy with `Recreate` (`homelab/apps/tom/pkmn.yaml` and `home.yaml` in `dloez`), so on every new image the old pod stops before the new one opens the SQLite file, and the API is down while the new pod starts. `pkmn-web` already rolls with no gap. Measured on 2026-12-08 at the deploy of `eb4b25f`: `pkmn.enbraile.vip/api/health` failed for about 50 s, about 20 s of `502` while the pods were replaced, then `503` ("no available server") until Pangolin's next health check, 30 s after it had marked the target unhealthy. A rollover with no failed check never marks it unhealthy, so it saves both parts. The volume does not force `Recreate`: `ReadWriteOnce` binds a volume to a node, not a pod, `tom` has one worker, and SQLite in WAL mode with `busy_timeout = 5000` (`api/_lib/db.ts` in both sites) lets two processes on one host share the file. What does force it is that the code and its decisions assume exactly one process ([Hosting](../general/explanation/hosting.md), [The pkmn Site → Decisions](../pkmn/site/explanation/site.md#decisions)).

**Do:**
- [ ] In `dloez`, as a pull request announced to its session: both APIs' Deployments to `RollingUpdate` with `maxSurge: 1` and `maxUnavailable: 0`, and a required pod affinity to the app's own pods on `kubernetes.io/hostname`, so the new pod lands on the node that holds the volume if a second Longhorn node ever joins.
- [ ] Make each start safe beside a running old process:
  - Migrations become expand and contract: a migration must work with the previous release's code (add a column now, drop the old one a release later). Write the rule into `pkmn/site/CLAUDE.md` and `home/site/`'s rules, and into the migration decisions of both sites' docs.
  - pkmn's start recreates the league clock's triggers. Make that one transaction, or skip it when they already match, so no write by the old process misses a clock bump.
  - Check what else each start writes or assumes it has alone.
- [ ] Reword the decisions that rest on one process, each saying what holds during the overlap:
  - the daily sweep timer, which runs once with no lock;
  - the in-memory request limits, split between two pods for a few seconds;
  - home's in-memory sign-in limiter;
  - "opened by that app's one process" in Hosting;
  - the `Recreate` lines in the how-tos.

**Acceptance:**
- Claude-run:
  - `npm run gate` in `pkmn/site/` and `home/site/`.
  - Deploy a new image of each API while a loop calls `/api/health` once a second through `casper`: no failed request, and `kubectl get pods -w` shows the new pod ready before the old one ends.
  - The same with a migration that adds a column, while a write runs every second through the site.
- Human-run: the owner merges the `dloez` pull request.
- Reuse: `pkmn-web`'s `RollingUpdate`.
- Neighbors: the tom migration's clean-up entries, which touch the same manifests.
- Forbidden: more than one replica at rest; a migration that breaks the previous release's code.

**Touches:** `pkmn/site/api/_lib/db.ts`, `pkmn/site/CLAUDE.md`, `home/site/`, `docs/pkmn/site/`, `docs/home/site/`, `docs/general/explanation/hosting.md`

### pkmn/games/z: fix the findings link in the runtime reference

`docs/pkmn/games/z/reference/runtime.md:11` (the Source row) links series 2's findings as `../../../work-in-progress/series-2/pokemon-z-findings.md`, which resolves to `docs/pkmn/work-in-progress/` and does not exist; from `docs/pkmn/games/z/reference/` it needs four `../`. Since `cea3818`. Found by the series 2 gardener pass, 2026-12-11. The findings doc is non-authoritative and goes when series 2's idea dir closes, so the row may instead cite what it needs ([Install the Game](../pkmn/games/z/how-to/install-the-game.md)) rather than link the findings. A second one, found on 2026-12-16: `docs/pkmn/games/z/explanation/runtime-design.md` links How to Install the Game at `#3-build-the-package-release-for-the-site`, whose heading is now "3. Build the game zip (for the site)".

**Do:**
- [ ] Repoint or replace both links so they resolve, and check every relative link and its anchor in `docs/pkmn/games/z/` resolves.

**Acceptance:**
- Claude-run: a relative-link check over `docs/pkmn/games/z/` reports nothing missing.
- Human-run: none.
- Reuse: none.
- Neighbors: the other rows of the same table.
- Forbidden: none.

**Touches:** `docs/pkmn/games/z/reference/runtime.md`, `docs/pkmn/games/z/explanation/runtime-design.md`

### pkmn/games/z: make How to Install the Game name the package version the code has

Found by series 2's gardener pass, 2026-12-18. `VERSION` is 16 (`pkmn/games/z/src/z/package/sources.py:6`), and [How to Install the Game](../pkmn/games/z/how-to/install-the-game.md) says v16 in its verification lines 55 and 56, but still says `es-v2.19-package-v10.zip` at line 47 and `package_version` 10 at line 54. 101371a9 set all four to 10; the bumps since (50a4907b, 06bee503, 7d073066, 6fba3bef and others) moved only lines 55 and 56. The figure is written four times in one doc, so each version bump that misses one leaves the doc contradicting the code.

**Do:**
- [ ] Make lines 47 and 54 agree with `VERSION`. Or name the version once and have the other lines point at it, so a bump edits one line.

**Acceptance:**
- Claude-run: `grep -n -E "package-v[0-9]+|package_version|Randomlocke v[0-9]+|package v[0-9]+" docs/pkmn/games/z/how-to/install-the-game.md` shows no package version other than the one in `sources.py`.
- Human-run: none.
- Reuse: none.
- Neighbors: series 2's "Set the package version back to 1 before the real series 2 starts", which edits the same doc's version.
- Forbidden: a change to `VERSION`.

**Touches:** `docs/pkmn/games/z/how-to/install-the-game.md`

### pkmn/site: say on the admin form that a finished series' settings still change

The admin series form tells an admin of a finished series "Only the rules can still change." (`pkmn/site/src/pages/admin-series.tsx:73`, Spanish "Solo las reglas pueden cambiar aún." at `:135`). But the Settings section's Save settings works in any state: `SettingsEditor` is not gated on the state, and `PUT /api/admin/series/<id>/settings` (`api/_lib/settings.ts`) has no state check. That is what The pkmn Site → Series describes. Make both strings name the settings with the rules, and drive it through `verify-site`.

**Touches:** `pkmn/site/src/pages/admin-series.tsx`

### pkmn/site: hold series 1's rules as settings

Series 2's rules are settings the site holds as data, edited by admins and drawn on the series page ([The pkmn Site → Series](../pkmn/site/explanation/site.md#series), "Settings"); series 1 has none, so its page shows only the written rulebook and its league reads constants in `shared/league.ts`. Convert series 1's rulebook ([Series 1 Rules](../pkmn/series/1/reference/rules.md)) into the same settings (owner, 2026-12-11), to be taken up once the series 2 idea is done.

**Do:**
- [ ] Give series 1 a settings version holding its rulebook's numbers and switches, extending the settings structure where series 1 has a rule series 2 lacks, and show it on series 1's page.
- [ ] Make series 1's league and tournament read their constants from its settings, with no change to any result already recorded.
- [ ] Drive it through `verify-site`.

**Touches:** `pkmn/site/`, `docs/pkmn/site/`, `docs/pkmn/series/1/`

### pkmn/games/z: load a trainer's team without Z's form messages

Found by series 2's work queue (2026-12-16). When a randomised trainer loads, Z sets each drawn Pokémon back to form 0 (`247_RandomMain.rb:1303`). Species whose forms have a move of their own then run `onSetForm` (`123_Pokemon_MultipleForms.rb`), which takes that move away and says so with `Kernel.pbMessage`. The moves are the original Pokémon's, so a move that happens to be a form's is lost: with one seed at 12 badges, loading Olivier says "Furfrou ha olvidado Acua Cola..." and loading Tornasola, in El Arma Definitiva, "Sawsbuck ha olvidado Carantoña...". It is Z's own code, not the package's, and the player would read it as the fight loads. `z check draw` and `random-pools` print each one they meet. The checks that load trainers against the local site (`sync`, `old-settings`, `finale`, `milestones`, `submit`) do not stand the message in, so one could hold them.

**Do:**
- [ ] Load a trainer's team without the message and with the moves its data gives, and stand the message in where those checks load a trainer.

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; `z check draw` and `random-pools` at 12 badges printing no message of the game's.
- Human-run: none.
- Reuse: `ZRandom`'s hook on `form=`; `LOAD_TRAINER_SOURCE` in `check.py`.
- Neighbors: Rotom's guillotine form (Package Design → The Random Pools); the player's own form changes, which keep their message.
- Forbidden: a change to the player's own Pokémon.

**Touches:** `pkmn/games/z/src/z/package/ruby/z_random.rb`, `pkmn/games/z/src/z/harness/check.py`, `docs/pkmn/games/z/`

### pkmn/site: drop `followSeries` from the stored default of a series' Showdown format

Found by series 2's work queue (2026-12-16). `series.showdown`'s SQL default, set by `drizzle/0026_series-showdown.sql`, still holds `followSeries: true`, which `DEFAULT_SHOWDOWN` (`pkmn/site/shared/showdown.ts`) no longer has and `0027_showdown-mega-own.sql` removed from the rows alone. So every `npm run db:generate` proposes rebuilding the whole `series` table, and when a column is added to `series` in the same change the generated copy reads that column from the old table, where it does not exist (trimmed by hand from `0033_rules-exam.sql`).

**Do:**
- [ ] Write the migration that gives the column its current default, read for what rebuilding `series` does to its child rows, its checks and its one-running index, and take the key off any row made since 0027.

**Acceptance:**
- Claude-run: `npm run gate` from `pkmn/site/`; the migration applied to a copy of a seeded file keeps every series, player, milestone, save and snapshot row; `npm run db:generate` then finds nothing to change.
- Human-run: none.
- Reuse: none.
- Neighbors: every table that points at `series`.
- Forbidden: a row lost to a cascade while the table is rebuilt.

**Touches:** `pkmn/site/drizzle/`

## Ideas

### pkmn/site: enforce a series' rules in team building

A series' rules are Markdown the site only shows ([The pkmn Site → Series](../pkmn/site/explanation/site.md#series)). Later, team building could hold teams to them (e.g. one legendary per team).

### pkmn/site: show only what a series' rules allow of others' PCs

A series' rules may limit what a player sees of others' boxes (the league's box sheet), and the site could show only that. Left out of site v2. _(owner, 2026-10-22)_ On 2026-12-16 the owner decided the opposite for now: every PC is visible at any time across the whole site ([The pkmn Site → Snapshots](../pkmn/site/explanation/site.md#snapshots)), so this idea stands only if the owner reopens it.

### dj: count skips against a song in autoplay

Explore seeds autoplay from the songs each listener asked for, weighted by how often ([The DJ Bot → Decisions](../dj/bot/explanation/bot.md#decisions)), and history saves a song when it starts, with no record of a skip. A song its requester, or the call, skipped quickly could weigh less as a seed, or be kept out of picks. Unscoped: what counts as a quick skip, whose skip counts, and whether it applies to Session too. Left out when Explore was built. _(owner, 2026-11-07)_
