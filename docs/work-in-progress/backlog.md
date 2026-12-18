# Backlog

Laid out as the `/scope` skill's work-in-progress layout says. An entry's heading starts with its category or project (e.g. `pkmn/site: …`).

## Questions

### pkmn/site: should a hidden test series' player see its feed on `/`?

As built on 2026-12-15, a hidden series never makes `/` show the feed, so while no visible series reports events its own player is sent to the running series and sees the test series' events only on its own page. The alternative shows the feed on `/` to a hidden series' players.

### pkmn/site: confirm "Ninguno" on the game card

The layout fix of 2026-12-15 shortened "No se encontró ninguno" to "Ninguno" on `/admin/games`, for a game with no item icons or items on maps. Keep, or reword? (The same question's labels were answered on 2026-12-15: "Versión del juego" and "Versión del paquete" in the Package release box.)

### dj/bot: should disconnecting the bot by hand end the session?

When someone disconnects the bot from the call in Discord, the bot joins the same channel again within about 5 s and resumes, as it does after a network drop, since the two look alike from the voice connection ([The DJ Bot → How It Runs](../dj/bot/explanation/bot.md#how-it-runs)). A member who kicks it probably wants it gone. Telling the cases apart needs the bot's own voice state update with no channel, which a kick sends and a network drop does not. Open: stop the session on a kick, or keep rejoining. Raised by the connection-handling loop, 2026-11-08.

### pkmn/games/z: may the story's own Z Mega Stones stay in series 2?

Found on 2026-12-18 by the bug hunt. Series 2's rules say both "None of Pokémon Z's own species, forms, moves or abilities" and "A stone that a character gives or that the story rewards is Pokémon Z's own choice, not rolled" ([Series 2 Rules](../pkmn/series/2/reference/rules.md)). The story gives three of Z's own Mega Stones: Delphoxita Z (map 356 event 30), Chesnaughtita Z (431/2) and Greninjita Z (444/7). On package v3, `hasMegaForm?` is true for a Delphox, Chesnaught or Greninja holding one, so a player can Mega Evolve into one of Z's own Megas. The site's `ZSync.megas` sends only the 79 official stones, so neither the site nor Showdown would know about these Megas. Recommended: treat a Z Mega as one of Z's own forms "however got", as the forms decision of 2026-12-17 does, and swap each of these three gifts for a random official stone the player lacks, drawn like the placed stones.

### pkmn/games/z: what is the Shedinja a Nincada's evolution adds, under series 2's rules?

Found on 2026-12-18 by the bug hunt. When a Nincada evolves with a Poké Ball in the Bag and room in the party, Pokémon Z adds a Shedinja as a copy of it, spending one Poké Ball; since package 11 it has a personal ID and moves of its own and goes to the name screen ([Package Design → Evolutions](../pkmn/games/z/explanation/package-design.md#evolutions)). The rules do not say the rest, so it is left as Z makes it: (1) it is no capture and no gift: no map is used and the feed shows nothing; (2) a Shiny Nincada's Shedinja is shiny but not counted, so it neither puts the odds back nor counts toward the cap of 6, and a player at the cap holds a seventh; (3) read in the code, not played: a dead Nincada, which a Rare Candy still evolves, gives a dead Shedinja that no death event names; (4) read, not played: a Nincada an admin gave with a chosen ability passes that ability to it instead of Wonder Guard. Recommended: Shedinja counts as a gift, using no map and shown in the feed as one; a shiny one counts like any shiny got, and at the cap comes out plain; a dead Nincada gives none; and it always has Wonder Guard. Read on 2026-12-18, not played: a Nincada that fell in one of El Arma Definitiva's fights and is evolved by a Rare Candy gives a Shedinja carrying the same finale mark (`createEvolved` copies it), so the submit would revive it as an extra Pokémon for the tournament; a dead Nincada giving none settles that too.

### pkmn/games/z: is the wild "Auretosk" battle after El Arma's fight 8 part of the finale?

Found on 2026-12-18 by the bug hunt, played on package 11 with HP set by eval. After fight 8, map 502 event 4 starts a scripted wild Lv 100 "Auretosk" (randomized; a Yanmega in that game), then turns on S800 and rolls the credits whatever the battle's result. Today, deaths in that battle count as league deaths in the points, but they carry no finale mark, so the submit never revives them: the owner's decision of 2026-12-15 brings back only those fallen in the 8 fights, and the rules never mention this battle. A loss there killed the whole party and the credits still ran; after them the game shows "un admin revisará tu caso", but the `wipe` event is refused after the credits, so no admin is told. The map is also unused, so a Lv 100 capture is possible there. Recommended: treat the battle as part of El Arma Definitiva, so its deaths are revived at the submit like the 8 fights'. Not checked: whether fleeing works, and whether anything heals the party before it.

### pkmn/games/z: may the game still give eggs after the credits?

Found on 2026-12-18 by the bug hunt, read in the code. After the credits, a shiny hatch's bonus egg and a lost family's egg are still given automatically, against the Player Rule "no new eggs" after the credits. Separately, a total wipe after the credits shows "un admin revisará tu caso", but its `wipe` event is refused (`AFTER_CREDITS` does not list it), so no admin is told. Recommended: give neither egg after the credits, and either send the `wipe` event after the credits or show no admin message then.

### pkmn/games/z: does a nest or story boss ended by an escape count as beaten?

Found on 2026-12-18 by the bug hunt, played on package 13 and 14 with a Lv 100 party, the moves and the item set by eval. Z's boss fight (`pbBossFight`, `218_Boss.rb`) refuses the player's Huir ("¡No conseguiste escapar!") but answers a win for every end that is not a loss (`decision != 2 && decision != 5`), so an escape gives what a win gives. On Bosque Ladera's nest (map 28 event 8) the player's Roar, and the drawn Swampert's own Teleport, each ended the fight with the nest's items given and the nest marked done (self switch A, V70 + 1). On the story's Blastoise (316/44), the Cola Skitty ended the fight and the story went on as after a win (V216 from 2 to 6). Roar, Whirlwind, Dragon Tail and Circle Throw ignore the bar on escape and need only the user's level to be at least the boss's (`083_PokeBattle_MoveEffects.rb`, classes `0EB` and `0EC`); the foe's own Teleport, and its Roar or Dragon Tail against a Pokémon of its level or lower, get through because `pbCanRun?` bars only the player's side (`084_PokeBattle_Battle.rb:1942`). Against the level caps, the player's Roar works on the Furfrou before gym 1 (Lv 11, cap 17), the Blastoise (Lv 84, cap 94), and El Arma's three Lv 100 guardians on map 474 once a Pokémon is Lv 100; the Poké Doll and Poké Toy are kept out of random items by Z, and since package 14 the Cola Skitty too ([Package Design → The Random Pools](../pkmn/games/z/explanation/package-design.md#the-random-pools)). The package already keeps a wild Wimp Out holder in such fights so as not to hand the fight over (decision of 2026-12-12). Recommended: no; in a fight that bars escape, every move or ability that would end it by fleeing or by driving a Pokémon away fails ("¡Pero falló!"), as Wimp Out already does, so the fight ends only by a knockout on either side.

### pkmn/games/z: what may a player still do to a dead Pokémon?

Found on 2026-12-18 by the bug hunt, played on package 14 from a save with two fallen Pokémon, their levels, a living Pokémon and five Rare Candies set by eval. The rules say a fainted Pokémon is dead, that nothing revives it and that it stays where it was ([Series 2 Rules → Nuzlocke](../pkmn/series/2/reference/rules.md#nuzlocke)). They do not say whether it can still be changed in other ways. Through the bag, a Rare Candy raised a dead Kabuto from Lv 39 to 40, and it evolved into Kabutops on the evolution scene. Another raised a dead Gabite from Lv 47 to 48, and it evolved into Garchomp. Z's Rare Candy has no HP test (`116_PItem_ItemEffects.rb:1494`). Both stayed dead at 0 HP, also after a save and a reload. The synced state still listed them among the fallen, under their new species and their own personal IDs. The death count stayed at 2, and the families held as lost were the same before and after the evolution. Played again with two living Pokémon of 570 to 600 in the party: the dead Gabite evolved, as the third, into Garchomp. It went to the PC with the strong limit's message, still dead and still listed among the fallen, and the PC did not open. Read in the code, not played: the evolution stones (`116_PItem_ItemEffects.rb:755`) and the mints (`:490`) have no HP test either, and the mints' `calcStats` keeps the dead at 0 HP. Battle experience, Exp. Share and Z's "Repartir Exp" skip a dead Pokémon (`202_RepExp.rb`, `hp<=0`). The DNA Splicers, Gracidea, Reveal Glass and Prison Bottle refuse it. Not checked: a TM, a tutor, the move relearner, a rename, a held item, a Mega Stone and a Mini Seta. The PC may release it; trades refuse it. None of this brings it back or makes it count again. The only Pokémon to come back are those fallen in El Arma Definitiva's fights, revived in the tournament's PC with whatever was done to them while dead, and an admin's revive. A dead Nincada's Shedinja is the Shedinja question above. Recommended: allow it all, and write it into the Player Rules as "A dead Pokémon can still be levelled, evolved, taught, renamed and given items. None of it brings it back."

## Tasks

### pkmn/games/z: keep a fight held at a total wipe from using up a touch event that sets its state first

Found on 2026-12-18 by the bug hunt and played on package 15. Start from a save with five badges and the challenge started, set every Pokémon's HP to 0, and walk onto Wolfram's event (map 166, event 4). The log says "battle held back", S364 turns on, the scene runs on, and WOLFRAM2's mini-boss fight (1.05 points) is gone without ever being fought. The page turns on its state before the fight and fights inside a conditional branch on a touch trigger. The total-wipe hold covers only fights called from a script (`ZNuzlocke.event_list`, package 6) and autorun scenes (`leave_scene`, package 7), so this shape falls through. Read in the map data, not played: Crisanto's first fight (3/28), Melia's first (14/26) and Marcel y Marcela (192/11–13) have the same shape. Cintia (248/2) and Ferrofaz (251/1) are autoruns and were not checked.

**Do:**
- [ ] While battles are held, keep such a page from starting, or undo what it set before its fight, so the fight is still there after a revive.
- [ ] Extend the `nuzlocke` check's held-events case to this shape, read from the map data.

**Acceptance:**
- Claude-run: the same walk on a wiped save leaves S364 off and Wolfram still there; after a revive, the real fight starts.
- Human-run: none.

**Touches:** `pkmn/games/z/src/z/package/ruby/z_nuzlocke.rb`, `pkmn/games/z/src/z/harness/check.py`, `docs/pkmn/games/z/explanation/package-design.md`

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
