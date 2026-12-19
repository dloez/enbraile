# Series 2 — Tasks

Series 2's work after its questions were settled and the group accepted them on 2026-12-10, updated as it is worked on. **Done:** the rulebook, its points and its settings ([Series 2 Rules](../../pkmn/series/2/reference/rules.md)); the game facts behind them checked in game ([Story and Fights](../../pkmn/games/z/reference/story.md), [Shinies](../../pkmn/games/z/reference/shinies.md), [Species and Forms](../../pkmn/games/z/reference/species.md), [Mega Evolution](../../pkmn/games/z/reference/mega-evolution.md), [Items and Shops](../../pkmn/games/z/reference/items.md), [Challenge Modes](../../pkmn/games/z/reference/modes.md), [Randomizer](../../pkmn/games/z/reference/randomizer.md), [Saves](../../pkmn/games/z/reference/saves.md)), with how Z changes official species, moves and learnsets ([Changes to Official Data](../../pkmn/games/z/reference/official-data.md), [Changes to Official Learnsets](../../pkmn/games/z/reference/official-learnsets.md)); the package scoped ([Discovery → The Package's Build](discovery.md#the-packages-build)) and the rules held as settings on the site, which the package ships as its default settings file ([The pkmn Site → Series](../../pkmn/site/explanation/site.md#series), "Settings"); and the package itself, as far as Package Design's "Built so far" goes: the new game set up for series 2 with no mode menu, official Gen 7 species and move data, the fixed draw and random pools, the Nuzlocke, captures, nicknames, the strong-Pokémon limit, level caps, autosave, shops, gym rewards and shinies ([Package Design](../../pkmn/games/z/explanation/package-design.md)). The site builds each player's game with their own key at download, and an admin can revoke a key ([The pkmn Site](../../pkmn/site/explanation/site.md)), and it receives the uploads the game signs and sends after each autosave ([The pkmn Site → Games](../../pkmn/site/explanation/site.md#games), "The sync"; [Package Design → The Sync](../../pkmn/games/z/explanation/package-design.md#the-sync)). The series page shows each synced player's live PC, deaths counted from the stored events, and last sync ([The pkmn Site](../../pkmn/site/explanation/site.md)). The synced state carries each Pokémon's learnset, its TM moves, rolled in game before each save, its abilities and its bag's battle items. Every snapshot, submitted PC and live PC shows to everyone who may see the series, in every series. The team builder offers a Pokémon Z game's Mega Stones, their Showdown ids from the official data. Compare keeps its calc and matchups off every team of a series with settings, the reader's own included. An admin page shows each player's game and flags uploads made on old settings. A player who loses every Pokémon stays on the map, fights nothing, and is flagged for an admin; a story scene that comes to a fight then sends them to the Pokémon Center and plays again once a Pokémon lives. Contrary and Harvest play as Showdown's Gen 7 does, without Z's crashes. A running game fetches the site's signed settings when the sync's answer offers a newer version, and applies them at the next quiet moment ([Package Design → The Site's Settings](../../pkmn/games/z/explanation/package-design.md#the-sites-settings)). For battle effects, Z's ability tests in its move, battler, effects and round code and its move classes 000 to 0FF are compared with Showdown's Gen 7 ([Changes to Official Data → Ability Effects](../../pkmn/games/z/reference/official-data.md#ability-effects), [Effect Classes](../../pkmn/games/z/reference/official-data.md#effect-classes)), and the package plays Gen 7's for the abilities and the critical-hit chance [Package Design → Z's Own Effects](../../pkmn/games/z/explanation/package-design.md#zs-own-effects) lists. The random abilities draw every official ability but the ten Showdown ties to their species and Wonder Guard, which Shedinja alone keeps. Wonder Guard stops a delayed Future Sight or Doom Desire that is not super effective, as Showdown's does. An admin revives a player's fallen Pokémon from the admin page; the game takes it signed at its next sync, applies it once with a notice, and the feed shows it. At start, online, the game installs a newer package the site serves, every file checked against its signed hash, and restarts. The site refuses uploads from a package below the minimum an admin sets, and the game keeps its events and asks the player to restart. The game reports each trainer it beats, named by the game data's key, and the site stores it without a feed post. The game reports entering El Arma Definitiva, each Pokémon League fight won or lost with its block, and the credits, and the site stores them without a feed post. Once a series is finished, the site takes nothing more from the game, which stops sending until its next start. At a gym, Cintia's fight won (the Cámaras de Reflexión checkpoint) and the first entry to El Arma Definitiva the game sends its save and state, and the site keeps them as that milestone's snapshot, the first one sent kept. The site scores each player's run from the game's events with the settings' weights and shows it on the series page; the mini-boss list names each fight by its trainer type. A page open from the start shows where items lie on each map, read from the base game's data. The game sends the maps it has used by id, and the items page marks each player's used and unused maps to those who may see their state. Series 2's league plays on the group's Showdown in its own Gen 7 doubles format, chosen per series, beside series 1's presets. Series 2's league takes its round gyms, battle level and strong-Pokémon limit from the series' settings. A draft saved with a game the package plays holds series 2's settings as version 1 from that save, its rounds marked, with no button to press ([The pkmn Site → Series](../../pkmn/site/explanation/site.md#series), "Settings"). The rules page states what the game enforces from the settings, apart from the rules the players keep ([The pkmn Site → Series](../../pkmn/site/explanation/site.md#series), "The rules page"). El Arma Definitiva scores fight by fight, each fight's points a setting, and every death from its first entry to the credits costs a point, at most 8. Each of its fights gives a reward once, a setting, an egg by default, right after the fight is first won. After the credits the game refuses captures, a setting, and sends its state and a total wipe but nothing that scores, so the series map follows what the player finishes there, as it does once a submit has ended the run ([Package Design → The Sync](../../pkmn/games/z/explanation/package-design.md#the-sync)); the player submits the tournament's PC from the pause menu, which revives those that died in El Arma Definitiva's 8 fights and lands at Epílogo, again until the tournament starts. A round's team is built from the PC its gym's snapshot holds, kept before the gym's reward is chosen, and nothing replaces it. An admin loads a series' rulebook from the repository, bundled in the site by the series' number, on its admin page. Every series' rules are read on its rules page alone, linked from the series page. The rules page is searched from a box at its top. A series may be gated behind a rules exam, chosen on its draft, whose questions an admin keeps on its page; until they pass, its players see nothing of it but the exam. A manual series may ask a player added after it started for their save, or to say they start from the beginning, before they enter; an admin sees which and when, and can reset it. An admin gives a player any item or Pokémon the game holds from the player's game page; it arrives as a revive does and the feed shows it. Series 2's league scores each player's run, battles and total with the settings' weights, seeds the tournament by the total and shares the win on a tie. Its tournament teams come from the PC submitted at Epílogo and hold to the strong limit. The tournament is played with six, four brought and no bans, the two numbers settings. Its league shows each player's best try of El Arma Definitiva's eight fights from the game's events, with no tries to log and no eggs. No random move is a one-hit KO one, a Rare Candy evolves a Pokémon at the level cap, the Day Care is closed, and the pause menu shows series 2's level cap. The rulebook and its page say that battles follow Gen 7, and the official items work as in Gen 7 too ([Package Design → Z's Own Effects](../../pkmn/games/z/explanation/package-design.md#zs-own-effects), items 60 and 61). Series 2's base exam questions are in the repository, and an admin adds them to its exam with one press ([The pkmn Site → Series](../../pkmn/site/explanation/site.md#series), "The base set"). A Pokémon above the highest base stat total, which only an admin gives, stays in the PC: the game takes it out of the party whatever put it there, and the site locks no team and starts no tournament with one ([Package Design → Above the Line](../../pkmn/games/z/explanation/package-design.md#above-the-line)). The tournament does not start until every entrant has submitted their PC, each submit shows in the feed, and an admin sees which revives and gifts are not in a player's submitted PC yet. A player who cannot beat El Arma Definitiva may submit the tournament's PC from their first entry to it, which ends their run in the game and on the site; a submit that fails leaves the run open ([Package Design → The Tournament's PC](../../pkmn/games/z/explanation/package-design.md#the-tournaments-pc)). A game closed in a battle, or after it and before its autosave, shows in the feed, the second with how the battle had ended, and an admin sees the team's HP on the player's game page. One capture counts per place name, as the sign on screen shows it, so maps that share a name share one, and the site marks them all used ([Package Design → One Capture per Map](../../pkmn/games/z/explanation/package-design.md#one-capture-per-map)). The game's options end with an "En Braile" section that shows the settings in force and the shiny odds as they stand, read only ([Package Design → The "En Braile" Section](../../pkmn/games/z/explanation/package-design.md#the-en-braile-section)). The Battle Tower and the leaders' rematches stay shut for the whole game, so no Battle Points can be earned ([Package Design → The Battle Tower and the Rematches](../../pkmn/games/z/explanation/package-design.md#the-battle-tower-and-the-rematches)). `z rounds` runs the checks on several copies of the game at once, each start on its own, splits a single start's round between copies, and lets several rounds share the copies ([Runtime Design → Rounds Side by Side](../../pkmn/games/z/explanation/runtime-design.md#rounds-side-by-side)). The story's three Mega Stones of Pokémon Z's own each give a random official stone the player lacks ([Package Design → The Placed Mega Stones](../../pkmn/games/z/explanation/package-design.md#the-placed-mega-stones)). The Shedinja a Nincada's evolution adds is a capture of its own, shiny when its Nincada is and counted once, with Wonder Guard. A dead Pokémon is only moved between the party and the PC and has its item taken; the game refuses everything else on it ([Package Design → The Nuzlocke](../../pkmn/games/z/explanation/package-design.md#the-nuzlocke), item 11). The wild Auretosk after El Arma Definitiva's fight 8 is outside the locke, as Alca's fight in Petrocueva. Everything the game-beaten switch opens stays shut past the credits ([Package Design → The Postgame](../../pkmn/games/z/explanation/package-design.md#the-postgame)). In a wild battle the player cannot run from, Teleport, Roar, Whirlwind, Circle Throw and Dragon Tail end nothing ([Package Design → Escapes the Battle Bars](../../pkmn/games/z/explanation/package-design.md#escapes-the-battle-bars)). A cave's escape point is cleared on the way out to an outdoor map, and El Arma Definitiva's lift maze is reset from its door ([Package Design → The Escape Point](../../pkmn/games/z/explanation/package-design.md#the-escape-point)). A nest's draw is kept beside the save as its first fight starts, and a trainer's team loads without Pokémon Z's form messages, keeping its moves. The form sales take only money in hand and never change an egg, a fossil reviver that gives nothing keeps the fossil, and a bag item a double battle refuses for the second Pokémon goes back to the bag. The home page is always the feed, which reads every reporting series, hidden test series included, for every allowed player. The challenge starts at Olivier's Poké Balls after Crisanto's first fight; a ball got earlier is allowed and cannot be thrown. **Left, in this order:** the site and package fixes moved here from the backlog on 2026-12-19 (owner), then the version back to 1, and last the package played through the whole game (moved below the version by the owner, 2026-12-18). Opening series 2 on production is not queued: the owner will say when (2026-12-15). The play-through waits for the owner to deploy the site and the package, and the version's return to 1 for series 2 to be about to start. A dead Pokémon's field moves are refused since 2026-12-18, at the owner's word once no softlock was found, checked by `z check nuzlocke` and in game ([Package Design → The Nuzlocke](../../pkmn/games/z/explanation/package-design.md#the-nuzlocke)). The points simulation was run again on the rules as they stand on 2026-12-18, every weight left as it was ([Points Simulation](points-simulation.md)). What is settled and the evidence behind it are in [Discovery](discovery.md); the meeting's own words are in [Discovery → The Meeting of 2026-12-10](discovery.md#the-meeting-of-2026-12-10).

## Count nothing in Saco's nightmare fight

Decided 2026-12-19 ([Series 2 Competition Format → Decisions](../../pkmn/series/2/explanation/competition-format.md#decisions)): Saco's fight in Hostal Batik (map 261 event 19, `HOMBREDELSACO` Saco) is outside the locke. Z aborts it after 3 rounds (S453, `084_PokeBattle_Battle.rb:2941`, decision 0) unless Saco's team falls first. No faint in it is a death and losing it is no blackout, as `ALCA1`'s cut-off fight.

**Do:**
- [ ] Add it to `ZSync::OUTSIDE_LOCKE` (or key it by map and event) so `ZNuzlocke.uncounted` covers it, heal the party but the dead as the battle ends as `ALCA1`'s does, and send no `blackout`.
- [ ] Write it into the rulebook (`rules.md` and `rules.es.md`) and Package Design's item 9.

**Acceptance:**
- Claude-run: `z check`; in game, the fight played to the 3-round end and to a full loss, each with a faint, counts no death and no blackout.
- Human-run: none.
- Reuse: `ZSync::OUTSIDE_LOCKE` and `ZNuzlocke.heal_uncounted`.
- Neighbors: the points left for Saco (`z_points_left.rb`, S454).
- Forbidden: none.

**Touches:** `pkmn/games/z/src/z/package/ruby/`, `docs/pkmn/games/z/explanation/package-design.md`, `docs/pkmn/series/2/reference/`


## Say on the rule card that the challenge starts at Olivier's Poké Balls

Series 2's rulebook now starts the challenge, deaths and captures alike, when Olivier gives the first Poké Balls after Crisanto's first fight, with a ball got earlier allowed but not throwable (`docs/pkmn/series/2/reference/rules.md`, Nuzlocke, landed with "Start the challenge at Olivier's Poké Balls, and let early balls be", 2026-12-19). The site's rule card still says the challenge starts with the first Poké Ball and counts encounters from it (`pkmn/site/src/rules/text.ts:65`, `:72`, Spanish at `:441`, `:448`). Make both languages say what the rulebook says, and drive the rules page through `verify-site`.

**Touches:** `pkmn/site/src/rules/text.ts`

## Start the base exam's first-encounter question from the challenge, not from having Poké Balls

Found by the gardener, 2026-12-19. The base exam's `first-encounter` question opens "You already have Poké Balls." / "Ya tienes Poké Balls." (`pkmn/site/api/_lib/base-exam.ts:45`, `:46`) and makes "The map is used up" the right answer. Since "Start the challenge at Olivier's Poké Balls, and let early balls be" landed, a ball bought at Pueblo Vinilo's mart or found before Olivier's scene starts nothing, and before the start nothing uses a map (`docs/pkmn/series/2/reference/rules.md:108`, `:122`), so a player holding early balls who flees uses no map and the question's right answer is wrong for them. Make the premise say the challenge has started, in both languages, keeping the question's key and section so the base set's "already there" test still finds it ([The pkmn Site → Series](../../pkmn/site/explanation/site.md#series), "The base set").

**Do:**
- [ ] Reword the question's premise in `base-exam.ts`, both languages; nothing else changes.

**Acceptance:**
- Claude-run: `npm run gate` from `pkmn/site/`; through `verify-site`, on a draft of series 2 with the rulebook loaded, Add them lists the question with the new premise in both languages.
- Human-run: none.
- Reuse: the question as it stands.
- Neighbors: a series that added the base set before the change keeps its stored copy; an admin edits it there by hand.
- Forbidden: a new key for the question.

**Touches:** `pkmn/site/api/_lib/base-exam.ts`

## Say what Añil's challenge start really was where series 2's start is compared with it

Found by the gardener, 2026-12-19. "Start the challenge at Olivier's Poké Balls, and let early balls be" (da3ec7d2) says series 2's start at Olivier's event is "as Añil's challenge started at its own story event whatever balls were bought before it" (`docs/pkmn/series/2/explanation/competition-format.md:136`) and "as Añil's challenge started at its own story event" (`docs/pkmn/games/z/explanation/package-design.md:583`). Añil's checked reference says the opposite: its challenge starts at the first Poké Ball added to the bag, "A Poké Ball bought at a mart starts it the same way, so the challenge starts at whichever comes first" (`docs/pkmn/games/anil/reference/nuzlocke.md:9`), as `competition-format.md:89` and `randomlocke-design.md:138` also say. Correct both sentences to the fact, or drop the comparison; the decision and its date stay as they are.

**Do:**
- [ ] Fix the comparison in both docs; `grep -rn "own story event" docs/` finds nothing else that says it.

**Acceptance:**
- Claude-run: the two sentences read against `docs/pkmn/games/anil/reference/nuzlocke.md:9`.
- Human-run: none.
- Forbidden: changing what the decision settled or its date.

**Touches:** `docs/pkmn/series/2/explanation/competition-format.md`, `docs/pkmn/games/z/explanation/package-design.md`

## Bring How to Verify the Site in line with the feed as the home page

Found by the gardener, 2026-12-19. "Make the feed the home page, with every series for every player" (27499b14) made `/` always the feed (`pkmn/site/src/pages/home.tsx`) and let every allowed player read a hidden series' posts and react to them (`seriesInFeed` in `pkmn/site/api/_lib/series-data.ts:64`, used for the reaction route too, `pkmn/site/api/_lib/feed.ts:193`). [How to Verify the Site](../../pkmn/site/how-to/verify-the-site.md) still expects the old behaviour: line 96, after Leaf is let in, "a reload shows Series 1 without its Download"; line 97, "`/` goes straight to Series 1 with the header"; and line 99, which that commit edited to say Blue's feed "shows its capture too", still says in the same step that, as `blue`, series 4 is absent from "the feed and its series switch (`?series=4` included)" and that "a reaction to its capture answers 'No such post'". Rewrite those expectations to what the site now does, running each step as rewritten.

**Do:**
- [ ] Rewrite lines 96, 97 and 99's stale expectations; check line 98's "`/` goes straight to the site" against the feed while at it.

**Acceptance:**
- Claude-run: each rewritten step run through `verify-site` on a reset stack, reading what it says.
- Human-run: none.
- Neighbors: [The pkmn Site → Feed](../../pkmn/site/explanation/site.md#feed), "Which series", which already says what the steps should.
- Forbidden: none.

**Touches:** `docs/pkmn/site/how-to/verify-the-site.md`

## Keep a hidden series' feed post from linking to a page its reader cannot open

Found by the gardener, 2026-12-19. Since 27499b14 every allowed player reads a hidden test series' posts in the feed ([The pkmn Site → Feed](../../pkmn/site/explanation/site.md#feed), "Which series"), but each post's player name links to `/players/<player>/series/<n>` (`pkmn/site/src/feed/post.tsx:802`), which for a reader who is neither an admin nor one of that series' players answers 404 and reads "No such series", since a hidden series' other pages stay hidden (`site.md:181`). The feed's reply no longer says which series is hidden (`hidden` dropped from `FeedSeries`, `pkmn/site/api/_lib/feed.ts:25`), so the page cannot tell.

**Do:**
- [ ] Send with each post's series whether the reader may open it, and draw the name as the author decides for one they cannot; say so in Feed.

**Acceptance:**
- Claude-run: `npm run gate`; through `verify-site`, from a reset, as `blue` a post of the seeded Hidden test (series 4) leads to no "No such series", while as `red` and `admin` it opens the journey as before.
- Human-run: none.
- Reuse: `seesSeries` in `api/_lib/series-data.ts`.
- Forbidden: hiding the post itself, which the owner's decision of 2026-12-19 shows.

**Touches:** `pkmn/site/api/_lib/feed.ts`, `pkmn/site/shared/feed.ts`, `pkmn/site/src/feed/post.tsx`, `docs/pkmn/site/explanation/site.md`
**Needs the author:**
- For a reader who may not open the hidden series, should the player's name link to their profile (`/players/<player>`, open to every allowed player) or be plain text? (Recommended: the profile, which every reader opens and which leaves the series out.)

## Guard a game zip's release further on upload

Found in the bug hunt of 2026-12-18, read: a zip rebuilt at the same package version with other files never reaches current players (`z_update.rb:222` needs a higher version) while new downloads get it; nothing compares a new zip's base build with the held one (`knownBuild` takes `es-v4.14` on the Z card); a release lowered with no minimum set leaves players on mixed versions with no warning; a `+dirty` zip is taken with no warning.

**Do:**
- [ ] Refuse the same version with another file list, and a build change, while a series on the game runs; warn on a lowered release and a dirty one.

**Acceptance:**
- Claude-run: each case on a local stack through `verify-site`, both languages.
- Human-run: none.

**Touches:** `pkmn/site/api/_lib/games.ts`, `pkmn/site/src/pages/admin-games.tsx`, `docs/pkmn/site/explanation/site.md`

## Check league and tournament teams against the PC they come from

Found in the bug hunt of 2026-12-18, read: the team routes check only that a member's `source` is among the team's sources (`shared/team.ts:260`, `api/_lib/teams.ts:847`, `:875`), never its index, species, moves or item against that PC, so a crafted request can store any species (the Showdown text drops it). Also: `movedOnto` drops a locked tournament team's item on a resubmit without reopening the team; the admin game page keys Pokémon by personal ID (`admin-game.tsx:325`) and `revivedSince` filters by it, so an ID collision hides a second fallen Pokémon.

**Do:**
- [ ] Refuse a member that does not match its PC; reopen a locked team whose item a resubmit moves; key the admin list by something unique.

**Acceptance:**
- Claude-run: crafted requests refused on a local stack; a resubmit that moves an item reopens the team.
- Human-run: none.

**Touches:** `pkmn/site/shared/team.ts`, `pkmn/site/api/_lib/teams.ts`, `pkmn/site/src/pages/admin-game.tsx`

## Tidy the series map and the feed for series 2's closed fights

Found in the bug hunt of 2026-12-18: the map art still draws the sprites of events the package shuts (Melia on 258); seven story scenes show five or more pins for one scene (the five Siempreviva events on 408 share S735); the battle mark posts a public "Game closed" feed entry for fights that count nothing (Crisanto's first, ALCA1, the prison, and since 2026-12-18 the wild Auretosk after El Arma Definitiva's fight 8, map 502 event 4, `ZSync::OUTSIDE_LOCKE_WILD`).

**Do:**
- [ ] Leave shut events out of the art, one pin per scene, no feed entry for uncounted fights.

**Acceptance:**
- Claude-run: seen on a local stack through `verify-site`.
- Human-run: none.

**Touches:** `pkmn/site/api/_lib/map-art.ts`, `pkmn/site/api/_lib/map-objects.ts`, `pkmn/games/z/src/z/package/ruby/`, `docs/pkmn/games/z/explanation/package-design.md`, `docs/pkmn/site/explanation/site.md`

## Keep the header's search and flag from covering its links

Seen on 2026-12-15 while fixing `/admin/games`: around 1024 px wide the header's search overlaps the "Equipos" link, and at 360–390 px the language flag overlaps "Admin" (`src/components/site-nav.tsx`). Fix both at every width in both languages, through `verify-site`, with the design system's tokens.

**Touches:** `pkmn/site/src/components/site-nav.tsx`, `docs/pkmn/site/reference/design-system.md`

## Several series run at once

The owner wants more than one series running at a time (2026-10-27). A partial unique index, `series_one_running_idx` in `api/_lib/schema.ts`, lets one run, and the site leans on that: the header's PC section opens their PC in it (`src/components/site-nav.tsx`), the team builder takes the sources a player may start from and a new team's pool from it (`api/_lib/teams.ts`), the admin overview shows one running banner (`src/pages/admin.tsx`), and starting a series needs the running one finished (`startChecklist` in `shared/series.ts`, `otherRunning` in `api/_lib/series-data.ts`). How each place behaves is decided ([The pkmn Site → Decisions](../../pkmn/site/explanation/site.md#decisions), "With several series running at once", 2026-12-19).

**Do:**
- [ ] Drop the index with its migration.
- [ ] The header's PC tab: a menu of the running series the player plays, newest first; straight to the PC with one.
- [ ] A new team's pool from the player's most recently uploaded snapshot, whichever series it is in.
- [ ] The admin overview: one running banner per series, newest first.
- [ ] Starting a series: drop the "other series running" check; the rest of the checklist stays.

**Acceptance:**
- Claude-run: `npm run gate`; through `verify-site`, start a second series beside the seeded Series 1, add Leaf to both mid-way, and see Leaf land on the feed; read the PC tab, New team and the admin overview with both running.
- Human-run: none.
- Reuse: the series list's banners (`src/pages/series-list.tsx`).
- Neighbors: the league ([The pkmn Site → League](../../pkmn/site/explanation/site.md#league)), which draws its rounds per series.
- Forbidden: none.

**Touches:** `pkmn/site/api/`, `pkmn/site/shared/series.ts`, `pkmn/site/src/`, `pkmn/site/drizzle/`, `pkmn/site/scripts/seed.ts`, `docs/pkmn/site/`

## Pass the Showdown key variable to the verify reset's compose down

Found by series 2's work queue (2026-12-14). [How to Verify the Site](../../pkmn/site/how-to/verify-the-site.md)'s Reset step runs `docker compose down -v` (line 63) without `SHOWDOWN_LOGIN_PUBLIC_KEY`, while the next line's `up` sets `SHOWDOWN_LOGIN_PUBLIC_KEY=x`. `compose.yaml:37` reads it as `${SHOWDOWN_LOGIN_PUBLIC_KEY:?…}`, which Compose refuses to leave unset for any command, so the reset fails before it removes the volumes.

**Do:**
- [ ] Give the Reset step's `down -v` the same `SHOWDOWN_LOGIN_PUBLIC_KEY=x` its `up` has, and the same in any other doc that runs `docker compose down` in `pkmn/site/`.

**Acceptance:**
- Claude-run: the Reset step as written runs on a fresh stack.
- Human-run: none.
- Reuse: the `up` line's prefix.
- Neighbors: [How to Run and Deploy the Site](../../pkmn/site/how-to/run-and-deploy-the-site.md)'s local stack.
- Forbidden: none.

**Touches:** `docs/pkmn/site/how-to/`

## Say on the admin form that a finished series' settings still change

The admin series form tells an admin of a finished series "Only the rules can still change." (`pkmn/site/src/pages/admin-series.tsx:73`, Spanish "Solo las reglas pueden cambiar aún." at `:135`). But the Settings section's Save settings works in any state: `SettingsEditor` is not gated on the state, and `PUT /api/admin/series/<id>/settings` (`api/_lib/settings.ts`) has no state check. That is what The pkmn Site → Series describes. Make both strings name the settings with the rules, and drive it through `verify-site`.

**Touches:** `pkmn/site/src/pages/admin-series.tsx`

## Drop `followSeries` from the stored default of a series' Showdown format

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

## Set the package version back to 1 before the real series 2 starts

The owner's reminder of 2026-12-16: the version counts up while the package is built and tested, and the real series 2 starts at v1. A game updates only to a package newer than its own, and the site refuses uploads below the minimum an admin sets, so a test game left on a higher version would not take v1 by itself.

**Do:**
- [x] (2026-12-17, at the owner's word, from 52; kept at 1 through the rename of the cup to the tournament the same day, at the owner's word, since nobody plays series 2 yet; a package change once someone does raises it again; noted by the gardener, 2026-12-18: the package changes of 2026-12-18 raised it again, to 34 at this writing, so it is set to 1 once more when the owner says so) When the owner says series 2 is about to start, and after the last package change, set `VERSION` to 1 in `pkmn/games/z/src/z/package/sources.py`, and the version the docs name ([How to Install the Game](../../pkmn/games/z/how-to/install-the-game.md)).
- [ ] Build that release, and check in the code and on the site that no minimum version above 1 is set for series 2 and that the players start from a fresh download, not a test game.
- [ ] Before the v1 zip is uploaded, see that no other unfinished series on the Pokémon Z game that takes uploads holds a package minimum above 1, the Sync test series (99) included. Replace zip refuses a zip below any such minimum (`minimumsAbove` in `pkmn/site/api/_lib/games.ts`; [The pkmn Site → Decisions](../../pkmn/site/explanation/site.md#decisions); [How to Install the Game](../../pkmn/games/z/how-to/install-the-game.md), step 3). Where one does, the owner lowers that minimum or finishes that series first, as the refusal's own message says.

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; the window's title reads "Pokémon Z Randomlocke v1".
- Human-run: the owner uploads the v1 zip and a fresh download syncs.
- Reuse: `z release`.
- Neighbors: the Sync test series, whose games stay on the higher version.
- Forbidden: the version lowered before the owner says so; a package change after it without raising it again.

**Touches:** `pkmn/games/z/src/z/package/sources.py`, `docs/pkmn/games/z/how-to/install-the-game.md`
**After:** Play series 2's package through the whole game
**Needs the author:**
- Is series 2 about to start, with no package change left to make?

## Play series 2's package through the whole game

Each package rule has its own `z check`, run mostly on a new game or a snapshot near the start; nothing has driven one save through the whole story with every hook installed together, where the package's wraps of Pokémon Z's own code meet maps, events and fights no check has reached (owner, 2026-12-11: test the modifications thoroughly before the series, as Añil had a check for each feature, [Randomlocke Design → How the Checks Run](../../pkmn/games/anil/explanation/randomlocke-design.md#how-the-checks-run)).

The owner settled on 2026-12-15 that the run targets the hidden Sync test series on production (number 99, [The pkmn Site → Series](../../pkmn/site/explanation/site.md#series), "Hidden test series"), set up exactly as series 2 will be: its rulebook loaded, its settings, its gates and its milestones, and that it waits until that series is finished being set up.

What that set-up meets in the code (noted by the gardener, 2026-12-16):
- **The rulebook:** the admin form offers "Load the rulebook" only to the series whose number the repository has one for (`rulebookOf`, `pkmn/site/src/series/rulebook.ts`), so series 99 is offered none. With the site as built it takes series 2's from "Copy rules from", once a series 2 on that site has loaded it, or pasted into the form by hand, again after each change to the rulebook.
- **The milestones:** the site finds a gym by the name "Gym N", the checkpoint by "Cámaras de Reflexión", El Arma Definitiva by its League mark and Epílogo as the milestone right after it (`isGym` in `shared/series.ts`, `milestoneOfEvent` in `api/_lib/sync.ts`, `epilogueOf`). Named or placed otherwise, that milestone gets no snapshot and, for a round's gym, the player gets no league round team.
- **The gates:** an exam is turned on only while the series is a draft and needs a question to start. The repository's base set is offered to series 2 alone, by its number (`baseExamOf`, `pkmn/site/api/_lib/base-exam.ts`), so on series 99 an admin writes at least one by hand; and with it on, the series answers its player nothing, the game's download included, until they pass (`holdGates`, `pkmn/site/api/_lib/access.ts`). The mid-series save is for manual series alone.

**Do:**
- [ ] Drive one new game with the harness from the title to the credits on the installed package, through every gym, the prison, El Arma Definitiva's dungeon and the Pokémon League ([Story and Fights](../../pkmn/games/z/reference/story.md)), running the whole `z check` at each gym and milestone and after a save and reload at each, always on a copy of the save with `z_player.json` out of the working copy, so that no death or blackout a check makes up reaches the series; record each session in Runtime Reference → Package.
- [ ] On the way, meet every kind of thing the package changes at least once in play, not by eval: a wild catch and a refused second one, a gift, an egg hatched, a death and a blackout, a mart, a crafting bench, a nest, a placed Mega Stone, a gym reward, a level cap reached, an evolution blocked and one allowed, a TM taught, the Advanced Pokédex, a battle closed mid-fight and continued, each owner's human-run step the earlier entries left (a Beast Boost Ultra Beast raising a stat after a knockout, Knock Off's whole description in the summary, no wing or power item in a mart, "Una megapiedra" in the reward menu, a capped Pokémon gaining no experience) seen on the real screens with a screenshot kept, a sync online and one after playing offline.
- [ ] Meet in play what the entries of 2026-12-15 and 2026-12-16 saw only with a badge, a fight or the credits set by eval or stood in ([Package Design](../../pkmn/games/z/explanation/package-design.md) → Gym Rewards, El Arma Definitiva's Rewards, The Tournament's PC): a gym won and its egg, from 0 to the window's highest, hatched and evolved by play; the round's team built on the site from the gym's PC, with nothing of the reward in it; a death in one of El Arma Definitiva's fights and one between tries; each fight's egg right after its first win; a Poké Ball refused after the credits; and the tournament's PC submitted with the first of those two alive again and the second still dead.
- [ ] Meet in play what that day's later entries saw only through a check, a pass's own eval or a stood-in screen, or not at all (Package Design → The Random Pools, The Level Caps, The Battle Mark, Admin Actions): a Rare Candy evolving a Pokémon at the cap on the evolution scene, once let through and once stopped; the pause menu's "Nivel Máx." before and after a gym; the trainers Donato, Ginia and the Heraldo del Oro fought with none of the four one-hit KO moves, and Rotom's guillotine on map 331 found closed; the game closed in the middle of a trainer's battle, and the admin's flag for it; and a revive and a gift queued on the admin page during the run and past the credits.
- [ ] Meet in play what the entries of 2026-12-18 saw only from a snapshot with marks, switches or parties set by eval, or through a check (Package Design → The Placed Mega Stones, The Nuzlocke, Escapes the Battle Bars, The Escape Point, The Postgame, The Sync, The Forms Sold, Fossils and Digs, Bag Items the Battle Does Not Use): one of the story's three Z stones giving an official stone; a Nincada evolving into a Shedinja that reaches the site as a capture; a Pokémon that died in play refused a Rare Candy, a TM, a new name and release in the real menus while it is moved and its item taken; a nest fight where the foe's or the player's Roar or Teleport fails; an Escape Rope after walking out of a cave by its own exit; El Arma Definitiva's lift maze entered from its door; the wild Auretosk fought after fight 8 with no death or blackout counted; after the credits, a mission finished moving the series map's marks with no points, and the postgame shut; a form sale refused for want of money; and a game closed in a nest's first fight and reopened after a badge, fighting the same draw.
- [ ] Meet in play what the owner settled on the evening of 2026-12-18 (noted by the gardener, 2026-12-18; [Competition Format → Decisions](../../pkmn/series/2/explanation/competition-format.md#decisions), [Package Design → Decisions](../../pkmn/games/z/explanation/package-design.md#decisions)): a dead Pokémon's Surf or Strength refused in the party menu, and the water and the boulders still passed without it ([Package Design → The Nuzlocke](../../pkmn/games/z/explanation/package-design.md#the-nuzlocke)); and, once their backlog entries have landed ("keep a form change from fainting a Pokémon through its lower max HP", "let map 504's Oran Berry villager count map 3's gift", both [Work in Progress → Backlog](../backlog.md), taken by a `/work-queue backlog` run, not this queue's), a Lycanroc changed from Nocturna at low HP left at 1 HP and alive, and after the credits map 504's Oran Berry villager giving nothing once map 3's has given.
- [ ] Meet in play what the entry of 2026-12-19 saw only from a snapshot with the place and V55 set by eval (noted by the gardener, 2026-12-19; [Package Design → One Capture per Map](../../pkmn/games/z/explanation/package-design.md#one-capture-per-map), item 2): Poké Balls bought at Pueblo Vinilo's mart before Crisanto's first fight starting nothing, one thrown at a wild Pokémon refused with the early message and the ball kept, and Olivier's scene after the fight starting the challenge with "¡Tu desafío ha comenzado!".
- [ ] Open the "En Braile" section of the settings before and after a gym and after a shiny, and see its window, cap and odds move.
- [ ] Read the game's and the bridge's logs of the whole run for any error or message box; fix what the package caused, with a `z check` for each fix, and queue what it did not.
- [ ] List in Package Design what the run could not reach, by the behaviour it belongs to, as its "Not seen" notes do (it has no Not Yet Checked section), and say so in the rulebook's "Mostly not yet seen in game" paragraph.

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; the whole `z check` passing at the credits and after a reload there; no error in the run's logs.
- Human-run: the owner plays the first two gyms on a downloaded build and meets no error.
- Reuse: the harness's driving and snapshots ([How to Run the Harness](../../pkmn/games/z/how-to/run-the-harness.md)); every `z check` the package has.
- Neighbors: Añil's `anil check` groups.
- Forbidden: a check passed by eval where the entry says in play; a test file or test runner (the repository has none: a change is checked by running it).

**Touches:** `pkmn/games/z/`, `docs/pkmn/games/z/`, `docs/pkmn/series/2/reference/rules.md`
**Needs the author:**
- The run plays on the hidden Sync test series on production, so it waits for the owner to deploy the site, upload the game zip `z release` builds from that commit, and set that series up as series 2 will be. Is it ready?
