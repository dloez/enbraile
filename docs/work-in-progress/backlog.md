# Backlog

Laid out as the `/scope` skill's work-in-progress layout says. An entry's heading starts with its category or project (e.g. `pkmn/site: …`).

## Questions

### pkmn/games/z: where does a series' game keep its saves when its player plays two series of Pokémon Z?

Found by the series-2 bug hunt on 2026-12-19 (iteration 17), from source, not reproduced: the harness pins the save folder, and the player's real folder is never written. Every Pokémon Z install saves in the same folder: `RTP.getSaveFolder` is `Saved Games\` plus `Game.ini`'s `Title=Pokemon Z` (`050_SpriteWindow.rb:582`, `:598`), and nothing in the package or the player's build changes it (`z_autosave.rb:85`, `ZSync.base` at `z_sync.rb:820`, `ZSettings.stored_file`, `ZCheckup`, `ZUpdate`). Since 7fc82b3c several series can run at once, and a player in two of them on one PC (the hidden Sync test series beside series 2 is the likely case) has two zips with two `z_player.json`s. Both games then load and write the same `Game.rxdata`, the same `Game.z_outbox.json`, `.z_state.json` and milestone files. Nothing in the save says which series it belongs to (the sync's `game` is the draw seed and save count, `z_sync.rb:291`), so the site cannot catch it either. What follows: the second game's Continuar opens the other series' run and uploads it as its own. Its outbox sends the other series' unsent deaths and captures to the wrong series, and they never reach the right one. A new game in the second zip overwrites the first series' run. Each game also overwrites `z_site_settings.json` for the other. A refused signature keeps this safe, but each start goes back to the zip's settings until the next fetch. A vanilla Pokémon Z save in that folder opens in the package's game too.

Open: (a) each zip saves in a folder of its own series, `Saved Games\Pokemon Z\<site host> serie <n>` from `z_player.json` (`Pokemon Z\Randomlocke` without it), set by wrapping `RTP.getSaveFolder` before the title screen, and left alone when the bridge has pinned it; or (b) the folder stays shared, a new game stamps its series in the save, and the sync and its sidecars refuse a save stamped for another series. **Recommended: (a).** Only (a) stops a new game in one zip from overwriting the other series' run. Series 2 has not opened, so no player's save has to move; the package is at v1 since 2026-12-20, so making this change now raises it again. The checkup notice and the install guide would name the new folder.

### pkmn/games/z: should a Pokémon an event gives make the autosave due, as a fossil revival does?

Found by the series-2 bug hunt on 2026-12-20 (iteration 37), played on package v46 from the `hunt-carriage-i7` snapshot, the gift started by eval as an event's script (`pbAddPokemon(:EEVEE,5)` on map 66), the rest played. The draw kept the gift's species: a Diglett both times, as [The Fixed Draw](../pkmn/games/z/explanation/package-design.md#the-fixed-draw) has it. Everything Z rolls when the Pokémon is made changed after the game was closed with no save and continued: personal ID 3686820096, nature 21, IVs 10/25/5/10/6/25 and a held item (163) the first time; 714461082, nature 7, IVs 0/13/13/1/0/25 and nothing held the second. The personal ID also decides the shiny roll ([Shinies](../pkmn/games/z/explanation/package-design.md#shinies), step 1). A species met for the first time also gets its random abilities and level-up moves drawn again. With the gift named and the map idle for 200 ticks, no autosave came due. Nothing in `z_trades.rb` makes one due either, so the 57 characters who trade for a species are the same, and so are Le Prodige and Dandelio, whose offer the seed already fixes. A fossil revival makes the autosave due "so its nature and IVs are not rolled again by a reload either" ([Fossils and Digs](../pkmn/games/z/explanation/package-design.md#fossils-and-digs), step 3). The autosave's own scope is the events the site is told of, and a gift is not one of them ([The Autosave](../pkmn/games/z/explanation/package-design.md#the-autosave)). So for now a reroll is left to the Player Rule "No exploits" ([Series 2 Rules](../pkmn/series/2/reference/rules.md)). A shiny gift is the exception: it is saved at once, so closing the game until a gift comes out shiny keeps it, and nobody else sees the resets.

Open: (a) a Pokémon `pbAddPokemon`, `pbAddToParty` or `pbAddPokemonSilent` stores from an event's script (gifts, the 57 traders, Le Prodige and Dandelio) makes the autosave due (`gift`), as a revival does; or (b) nothing changes, and the rule keeps it. Item balls stay out of either option, the item and a found TM's move included, since Z rolls those at pickup (played the same day: one save gave MT43 and then MT21 from one ball). So do the shops' TM shelves. There are hundreds of them, and each save also sends a sync. **Recommended: (a).** It is one `ZAutosave.event` call where the fossil already has one, it closes the only reroll that a shiny's own autosave rewards, and the rulebook already tells players "a gift is the same on every reload".

## Tasks

### dj/bot: end the session when the bot is disconnected by hand

Decided 2026-12-19 ([The DJ Bot → Decisions](../dj/bot/explanation/bot.md#decisions)): a kick ends the session; a network drop still rejoins and resumes ([How It Runs](../dj/bot/explanation/bot.md#how-it-runs)). A kick sends the bot's own voice state update with no channel; a drop does not. The rejoin lives in the [host's voice hub](../home/bot/explanation/bot.md#voice).

**Do:**
- [ ] On the bot's own voice state update with no channel, stop the hub's rejoin and end the DJ session as leaving does.

**Acceptance:**
- Claude-run: the bot's checks; in a test server, a kick ends the session and the bot stays out.
- Human-run: the owner kicks it in the group's server once.
- Reuse: the session's `end()`.
- Neighbors: the hub's rejoin for other modules.
- Forbidden: a drop that ends the session.

**Touches:** `home/bot/`, `dj/bot/`, `docs/dj/bot/explanation/bot.md`, `docs/home/bot/explanation/bot.md`

### pkmn/games/z: keep an incubator's hatchling when the party and the PC are full

Found by the series-2 bug hunt on 2026-12-20 (iteration 34), in game on package v45: with six in the party, all 1,080 PC slots filled by eval and an egg one step from hatching in Z's incubator, a step hatched it, the name screen named it, "¿Quieres añadir al Pokémon al equipo?" answered Sí said "¡No hay espacio para el Pokémon!", and Z's `takeEgg` (`201_Incubadora.rb:198`) emptied the incubator's slot anyway: the hatchling was gone, after an autosave due for the hatch. Answered No, Z keeps it in the incubator. Left unfixed: no series 2 player fills 36 boxes of 30 in a Nuzlocke with one capture per map.

**Do:**
- [ ] When `takeEgg`'s store found no room, leave the hatchling in its incubator slot, as the No answer does.

**Acceptance:**
- Claude-run: the repro above keeps the hatchling in the incubator; `z check replacing`.
- Reuse: `ZReplacing`'s incubator hooks.
- Forbidden: the base game's own files.

**Touches:** `pkmn/games/z/src/z/package/ruby/z_replacing.rb`, `docs/pkmn/games/z/explanation/package-design.md`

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

### pkmn/site: hold series 1's rules as settings

Series 2's rules are settings the site holds as data, edited by admins and drawn on the series page ([Site Series](../pkmn/site/explanation/series.md#settings), "Settings"); series 1 has none, so its page shows only the written rulebook and its league reads constants in `shared/league.ts`. Convert series 1's rulebook ([Series 1 Rules](../pkmn/series/1/reference/rules.md)) into the same settings (owner, 2026-12-11), to be taken up once the series 2 idea is done.

**Do:**
- [ ] Give series 1 a settings version holding its rulebook's numbers and switches, extending the settings structure where series 1 has a rule series 2 lacks, and show it on series 1's page.
- [ ] Make series 1's league and tournament read their constants from its settings, with no change to any result already recorded.
- [ ] Drive it through `verify-site`.

**Touches:** `pkmn/site/`, `docs/pkmn/site/`, `docs/pkmn/series/1/`

## Ideas

### pkmn: replay a gym leader's fight from the feed

The gym's post would link to a replay of the leader's fight. Read from source on 2026-12-22, nothing tried: the likeliest way is for the package to write a Showdown battle log during the fight, which the site already plays on its replay page ([The Private Showdown → Free Replays](../pkmn/showdown/explanation/showdown.md#free-replays)); the viewer draws what the log says and simulates nothing, so Z's own mechanics would show as they happened. Z's battle recorder (`092_PokeBattle_BattleRecord.rb`) plays only in the game, records no Mega Evolution and names a constant it never defines when an item is used. First step: one leader's fight with only moves, switches, HP and faints, seen in the viewer. Unscoped: where the log is stored and sent, forms with no sprite in the viewer, and whether lost attempts are kept. _(owner, 2026-12-22)_

### dj: count skips against a song in autoplay

Explore seeds autoplay from the songs each listener asked for, weighted by how often ([The DJ Bot → Decisions](../dj/bot/explanation/bot.md#decisions)), and history saves a song when it starts, with no record of a skip. A song its requester, or the call, skipped quickly could weigh less as a seed, or be kept out of picks. Unscoped: what counts as a quick skip, whose skip counts, and whether it applies to Session too. Left out when Explore was built. _(owner, 2026-11-07)_
