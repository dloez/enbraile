# Series 2 — Tasks

Series 2's work after its questions were settled and the group accepted them on 2026-12-10, updated as it is worked on. **Done:** the rulebook, its points and its settings ([Series 2 Rules](../../pkmn/series/2/reference/rules.md)); the game facts behind them checked in game ([Story and Fights](../../pkmn/games/z/reference/story.md), [Shinies](../../pkmn/games/z/reference/shinies.md), [Species and Forms](../../pkmn/games/z/reference/species.md), [Mega Evolution](../../pkmn/games/z/reference/mega-evolution.md), [Items and Shops](../../pkmn/games/z/reference/items.md), [Challenge Modes](../../pkmn/games/z/reference/modes.md), [Randomizer](../../pkmn/games/z/reference/randomizer.md), [Saves](../../pkmn/games/z/reference/saves.md)), with how Z changes official species, moves and learnsets ([Changes to Official Data](../../pkmn/games/z/reference/official-data.md), [Changes to Official Learnsets](../../pkmn/games/z/reference/official-learnsets.md)); the package scoped ([Discovery → The Package's Build](discovery.md#the-packages-build)) and the rules held as settings on the site, which the package ships as its default settings file ([The pkmn Site → Series](../../pkmn/site/explanation/site.md#series), "Settings"); and the package itself, as far as Package Design's "Built so far" goes: the new game set up for series 2 with no mode menu, official Gen 7 species and move data, the fixed draw and random pools, the Nuzlocke, captures, nicknames, the strong-Pokémon limit, level caps, autosave, shops, gym rewards and shinies ([Package Design](../../pkmn/games/z/explanation/package-design.md)). The site builds each player's game with their own key at download, and an admin can revoke a key ([The pkmn Site](../../pkmn/site/explanation/site.md)), and it receives the uploads the game signs and sends after each autosave ([The pkmn Site → Games](../../pkmn/site/explanation/site.md#games), "The sync"; [Package Design → The Sync](../../pkmn/games/z/explanation/package-design.md#the-sync)). The series page shows each synced player's live PC, deaths counted from the stored events, and last sync ([The pkmn Site](../../pkmn/site/explanation/site.md)). The synced state carries each Pokémon's learnset, its TM moves, rolled in game before each save, its abilities and its bag's battle items. The live PC is hidden wherever the saves rule hides the player's latest snapshot. The team builder offers a Pokémon Z game's Mega Stones, their Showdown ids from the official data. A series setting keeps Compare's calc and matchups off a rival's team or PC. An admin page shows each player's game and flags uploads made on old settings. A player who loses every Pokémon stays on the map, fights nothing, and is flagged for an admin. Contrary and Harvest play as Showdown's Gen 7 does, without Z's crashes. A running game fetches the site's signed settings when the sync's answer offers a newer version, and applies them at the next quiet moment ([Package Design → The Site's Settings](../../pkmn/games/z/explanation/package-design.md#the-sites-settings)). For battle effects, Z's ability tests in its move, battler, effects and round code and its move classes 000 to 0FF are compared with Showdown's Gen 7 ([Changes to Official Data → Ability Effects](../../pkmn/games/z/reference/official-data.md#ability-effects), [Effect Classes](../../pkmn/games/z/reference/official-data.md#effect-classes)), and the package plays Gen 7's for the abilities and the critical-hit chance [Package Design → Z's Own Effects](../../pkmn/games/z/explanation/package-design.md#zs-own-effects) lists. The random abilities draw every official ability but the ten Showdown ties to their species and Wonder Guard, which Shedinja alone keeps. Wonder Guard stops a delayed Future Sight or Doom Desire that is not super effective, as Showdown's does. An admin revives a player's fallen Pokémon from the admin page; the game takes it signed at its next sync, applies it once with a notice, and the feed shows it. At start, online, the game installs a newer package the site serves, every file checked against its signed hash, and restarts. The site refuses uploads from a package below the minimum an admin sets, and the game keeps its events and asks the player to restart. The game reports each trainer it beats, named by the game data's key, and the site stores it without a feed post. The game reports entering El Arma Definitiva, each Pokémon League fight won or lost with its block, and the credits, and the site stores them without a feed post. Once a series is finished, the site takes nothing more from the game, which stops sending until its next start. At a gym, El Arma Definitiva and the credits the game sends its save and state, and the site keeps them as that milestone's snapshot, the first one sent kept. The site scores each player's run from the game's events with the settings' weights and shows it on the series page; the mini-boss list names each fight by its trainer type. A page open from the start shows where items lie on each map, read from the base game's data. The game sends the maps it has used by id, and the items page marks each player's used and unused maps to those who may see their state. Series 2's league plays on the group's Showdown in its own Gen 7 doubles format, chosen per series, beside series 1's presets. Series 2's league takes its round gyms, battle level and strong-Pokémon limit from the series' settings. **Left, in this order:** the install how-to, Package Design and the rulebook brought up to date with the landed sync work; the site's share (the admin's gifts, once the author says what a gift may be, the battles' points and the cup, once the author sets the tie-break); then the package played through the whole game; and last, series 2 opened on the production site. Waiting on the author: what an admin may give, the final points' tie-break, three readings the run's points and milestone saves took, whether the Mega Stone stays a gym reward, and series 2's start date and players. What is settled and the evidence behind it are in [Discovery](discovery.md); the meeting's own words are in [Discovery → The Meeting of 2026-12-10](discovery.md#the-meeting-of-2026-12-10).

## Bring the install how-to, Package Design and the rulebook up to date with the landed sync work

Added by the gardener on 2026-12-15. The package update, the milestone saves and the run's points landed side by side, and some lines around them still read as before:
- `docs/pkmn/games/z/how-to/install-the-game.md:52` says `z_stamp.json` names `package_version` 1, while `VERSION` is 2 (`src/z/package/sources.py:6`, raised in `4f5bd4f`) and the next line's window title already reads v2. Line 54 says `z release` prints "40 game files and z_release.json" and the zip lists 41 entries. On 2026-12-15 `uv run z release --out <scratch>` at `349d7e7` printed "package v2, 41 game files and z_release.json", and the zip held 42 entries: `z_update.rb` joined the preloads in `d448c19`, after `5601a28` set 40. Line 51's `overlay: 0 written, 48 unchanged` predates `z_update.rb` too and was not re-measured.
- `docs/pkmn/games/z/explanation/package-design.md:3`: "Built so far" lists neither the milestone saves (The Sync, item 3), the refusal below the package minimum nor the stop once the series is finished, and its last sentence still says "The other report to the site, the milestone saves, comes in a later slice".
- `docs/pkmn/series/2/reference/rules.md:13` says the game's "saves are sent to the site as the player's snapshots, which the site also keeps as backups". Since `99c29dd` the game sends its state after each autosave and its save file only at a gym, El Arma Definitiva and the credits, which the site keeps as that milestone's snapshot. The bucket holds no other save ([The pkmn Site → Games](../../pkmn/site/explanation/site.md#games), "Milestones"). That is what the owner settled on 2026-12-11: "the save file itself is uploaded only at milestones, as a backup" ([Discovery → The Package's Build](discovery.md#the-packages-build), "Reaching the site"). The rulebook line predates that settlement.
- `rules.md:157` now names the mini-boss list by trainer type (`b04e7e0`). Its dated decision is only in The pkmn Site's Decisions ("The run's points read the mini-boss list as trainer types", `site.md:696`), not in `competition-format.md` (`pkmn/CLAUDE.md` → Series Rules). The list keeps the simulation's 42 fights, one type a fight, so the rule's weight is unchanged.
- `rules.md:5`, "Mostly not yet seen in game", leaves out what `z check series-finished` and `z check milestones` saw in the running game: nothing sent once the site answers that the series is finished, and the save and state kept at a gym, El Arma Definitiva and the credits ([Package Design → How the Checks Run](../../pkmn/games/z/explanation/package-design.md#how-the-checks-run)).

**Do:**
- [ ] Fix `install-the-game.md`'s Verification: `package_version` 2, and the release's counts and the overlay's as `uv run z release` and a second `uv run z install --harness` print them at the current commit.
- [ ] Add the milestone saves, the refusal below the package minimum and the stop at a finished series to Package Design's "Built so far", and drop its "later slice" sentence.
- [ ] Rewrite `rules.md:13` to say what reaches the site: the events and state after each autosave, and the save file at each milestone, which the site keeps as that milestone's snapshot and as the backup. Record it in `competition-format.md`'s Decisions with the owner's date of 2026-12-11 and a link to Discovery's "Reaching the site". Do not decide which save a milestone keeps when two arrive; "Settle the readings the run's points and milestone saves took" asks that.
- [ ] Add to `competition-format.md`'s Decisions that the mini-boss list is held as the game data's trainer types, one a fight, as the simulation's 42 fights were. This is forced by evidence: a `trainer` event's name cannot tell fights apart (`site.md:696`).
- [ ] Add what `series-finished` and `milestones` saw to the rulebook's "Mostly not yet seen in game".

**Acceptance:**
- Claude-run: `grep -n 'package_version' docs/pkmn/games/z/how-to/install-the-game.md` reads 2; the counts match what the two commands print; `grep -n 'later slice' docs/pkmn/games/z/explanation/package-design.md` finds nothing; `rules.md:13` read back against `api/_lib/sync.ts` (the milestone route) and `ruby/z_sync.rb` (`ZSync.keep_milestone`).
- Human-run: none.
- Reuse: the wording of [The pkmn Site → Games](../../pkmn/site/explanation/site.md#games), "Milestones", and Package Design → The Sync, item 3.
- Neighbors: "Bring Package Design and the rulebook's status up to date with the admin revive" (`a0bb1aa`).
- Forbidden: a rule added or changed beyond what Discovery and the landed code already hold; a figure no command printed; a choice between a milestone's first and latest save.

**Touches:** `docs/pkmn/games/z/how-to/install-the-game.md`, `docs/pkmn/games/z/explanation/package-design.md`, `docs/pkmn/series/2/reference/rules.md`, `docs/pkmn/series/2/explanation/competition-format.md`

## Settle what an admin may give a player

Added by the gardener on 2026-12-14. [Discovery → Admin Tools](discovery.md#admin-tools) settles that an admin may give an item or a Pokémon, that the gift reaches the game as a revive does, and that the feed shows it. It does not say what the admin chooses for a Pokémon they give, or what rules a gift is held to. "Give a player an item or a Pokémon from the admin page" builds "a Pokémon built on the admin page" and forbids only a gift that skips the strong-Pokémon limit or the nickname rule. The rulebook holds every random Pokémon, gifts included, to official Gen 1–7 species, the badge window and the 600 line (`rules.md:10`, `:20`, `:21`), and bans some items from every source ([Series 2 Rules → Shops, Crafting and Items](../../pkmn/series/2/reference/rules.md#shops-crafting-and-items)). An admin's gift is not a random one, though.

**Do:**
- [ ] Ask the author the questions below, one at a time, and record each answer in Discovery → Admin Tools. The rulebook line and its dated decision come with "Give a player an item or a Pokémon from the admin page".

**Acceptance:**
- Claude-run: none.
- Human-run: the author answers each question.
- Reuse: [Discovery → Admin Tools](discovery.md#admin-tools).
- Neighbors: none.
- Forbidden: an answer assumed rather than given.

**Touches:** `docs/work-in-progress/series-2/discovery.md`
**Needs the author:**
- What does an admin choose for a Pokémon they give? One option: only its species, form and level, with the rest made by the game as for any gift (nature, IVs, its ability from the save's random list, its level-up moves, a shiny roll at the gift odds and under the cap). The other: also its nature, ability, moves and shininess. Recommended: species, form and level, so a gift settles a case without being a Pokémon no run could hold. The alternative lets an admin give back a lost Pokémon exactly.
- Beyond the strong-Pokémon limit and the nickname, is a given Pokémon held to the rules a random one is: official Gen 1–7 only, nothing above 600 and no family whose last evolution is above 600, the badge window, no species the player owns? Recommended: Gen 1–7 and the 600 line always, with the window and owned species left to the admin.
- May an admin give any item the game holds, or only one the rules let a player have (no revive item, no Poción Brillante, no IV or EV item)? Recommended: only what the rules allow.

## Give a player an item or a Pokémon from the admin page

The other two admin actions, through the revive's path: an item to the bag, a Pokémon to the party or, if full, the PC, each with a notice, reported back once and shown in the feed ([Discovery → Admin Tools](discovery.md#admin-tools)).

The gardener noted on 2026-12-14 that the landed revive takes one kind only. Its table holds `kind` checked against `('revive')` and a `personal_id` and `pokemon` that are `NOT NULL` (`drizzle/0012_admin-actions.sql`, `gameAction` in `api/_lib/schema.ts`). `GAME_ACTION_KINDS`, `gameActionInput` and `syncAction` in `shared/sync.ts` allow `revive` alone. The sync ties an event to its action only for a `revive` (`api/_lib/sync.ts`). The game skips any action that is not a `revive` with an integer `personalId` (`ZActions.fetched`, `z_actions.rb:80`). So a gift widens each of those, with a migration that rebuilds `game_action` and `series_event` for their kind checks. The rulebook line needs its dated decision in `competition-format.md` (`pkmn/CLAUDE.md` → Series Rules), as the revive's had.

**Do:**
- [ ] Queue a gift of an item, or of a Pokémon built on the admin page, and deliver and apply it as a revive is.
- [ ] Show each gift in the feed as an admin change; record in the rulebook that an admin may give items and Pokémon.
- [ ] Add `z check` cases for an item and for a Pokémon into a full party.

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; `npm run gate` from `pkmn/site/`; the `z check` cases; the actions driven through `verify-site`.
- Human-run: an admin gives a player an item and a Pokémon; the player's game shows both with their notices; the feed shows both.
- Reuse: the revive's queue, delivery and report.
- Neighbors: the revive ([Package Design → Admin Actions](../../pkmn/games/z/explanation/package-design.md#admin-actions), [The pkmn Site → Games](../../pkmn/site/explanation/site.md#games), "Admin actions"; `z_actions.rb`, `api/_lib/admin-game.ts`, `src/pages/admin-game.tsx`).
- Forbidden: a gift that skips the strong-Pokémon limit or the nickname rule without the package's own checks.

**Touches:** `pkmn/games/z/src/z/package/ruby/`, `pkmn/games/z/src/z/harness/check.py`, `docs/pkmn/games/z/`, `pkmn/site/api/_lib/`, `pkmn/site/shared/`, `pkmn/site/src/pages/admin-game.tsx`, `pkmn/site/src/feed/`, `pkmn/site/drizzle/`, `pkmn/site/scripts/seed.ts`, `docs/pkmn/site/`, `docs/pkmn/series/2/reference/rules.md`, `docs/pkmn/series/2/explanation/competition-format.md`, `docs/pkmn/index.md`
**After:** Settle what an admin may give a player

## Settle the final points' tie-break

Added by the gardener on 2026-12-14. The rulebook leaves "Ties in the final points" open: "rare (about 0.1% of simulated series); no tie-break is set" ([Series 2 Rules → Open](../../pkmn/series/2/reference/rules.md#open), `rules.md:183`). Series 2's Competition Format says otherwise: "Points and ties come from the formula" (`competition-format.md:46`). "Score series 2's battles and run its cup on the site" seeds the cup by the total and crowns the points leader, so its code has to order equal totals somehow. Series 1's tie-break (the league match between the tied players, then wins among them, then a random draw, [Series 1 Rules](../../pkmn/series/1/reference/rules.md), "Ties") is not carried into series 2's rulebook.

**Do:**
- [ ] Ask the author. Write the answer into the rulebook's Points and take it out of its Open, with its dated decision in `competition-format.md`, whose line 46 is reconciled with it.

**Acceptance:**
- Claude-run: `grep -n -i 'tie' docs/pkmn/series/2/reference/rules.md` shows the rule under Points and nothing under Open.
- Human-run: the author answers.
- Reuse: series 1's "Ties" rule as the model.
- Neighbors: [Series 1 Rules](../../pkmn/series/1/reference/rules.md).
- Forbidden: a tie-break chosen without the author.

**Touches:** `docs/pkmn/series/2/reference/rules.md`, `docs/pkmn/series/2/explanation/competition-format.md`
**Needs the author:**
- What breaks a tie in series 2's final points, and in seeding the cup by points at the end of the league? Series 1's rule (their match, then wins among the tied, then a random draw), the run's points first, the battles' points first, or something else? Recommended: series 1's rule, which the group already plays by.

## Settle the readings the run's points and milestone saves took

Added by the gardener on 2026-12-15. Two landed entries met cases the rulebook does not settle. Each took a reading and recorded it as Claude's (The pkmn Site → Decisions, `site.md:682` and `:696`). Three of those readings change what a rule means, not only how it is built:
- **Deaths after El Arma Definitiva outside a League fight.** The rulebook takes "1 point off per death in" the Pokémon League, at most 8 (`rules.md:145`). It lets the player "leave, catch and train" between tries (`rules.md:110`), and closes the 13th stretch at El Arma Definitiva (`rules.md:133`). `runPointsOf` (`shared/run-points.ts`) counts a death after the first `arma` as a League death only when the next event that is not a death is a `league` fight. Any other death there costs no points and counts only toward the death limit.
- **Deaths after the credits.** `runPointsOf` stops at the first `credits` event, so a later death counts toward nothing, the death limit included. The rulebook says "Every death counts (package)" (`rules.md:28`) and that there is no postgame (`rules.md:115`).
- **A second save at a milestone the site already holds.** The entry asked to "keep only those and the latest". The site keeps the first save sent for a milestone and ignores later ones (`site.md:682`; the milestone route in `api/_lib/sync.ts` answers `kept: false`). That matters at El Arma Definitiva, which a player re-enters after each lost try: its snapshot is the PC at the first entry.

Not asked, as build choices that leave the rule as written: a `deathLimit` of 0 meaning no limit (the rulebook's limit is 30), and a blackout in a League fight never counting as one (`rules.md:145`: "A lost try costs only its deaths, never a blackout").

**Do:**
- [ ] Ask the author the questions below, one at a time. Write each answer into the rulebook's The Run's Points or Nuzlocke, with its dated decision in `competition-format.md`, and rewrite `site.md:682` and `:696` to match. Where an answer differs from what landed, queue the change to `shared/run-points.ts` or the milestone route as its own entry rather than making it here.

**Acceptance:**
- Claude-run: `grep -n -i 'credits\|after el arma\|first save\|latest' docs/pkmn/series/2/reference/rules.md` shows each answer; `site.md:682` and `:696` no longer call these readings Claude's.
- Human-run: the author answers each question.
- Reuse: [Series 2 Rules → The Run's Points](../../pkmn/series/2/reference/rules.md#the-runs-points).
- Neighbors: "Settle the final points' tie-break".
- Forbidden: an answer assumed rather than given; code changed in this entry.

**Touches:** `docs/pkmn/series/2/reference/rules.md`, `docs/pkmn/series/2/explanation/competition-format.md`, `docs/pkmn/site/explanation/site.md`
**After:** Bring the install how-to, Package Design and the rulebook up to date with the landed sync work
**Needs the author:**
- A Pokémon that dies after El Arma Definitiva but outside a League fight, while training between tries or back in the dungeon: does it cost a point? As built, it costs nothing and counts toward the death limit alone. The alternative is to charge it as a League death, within the 8. Recommended: as built. The rule says deaths "in" the League, and training between tries is allowed.
- Does a death after the credits count toward the death limit? As built, nothing after the credits is scored. Recommended: as built. There is no postgame, and the series ends with the cup.
- When a player enters El Arma Definitiva again after a lost try, which save and PC does the site keep as that milestone's snapshot: the first entry's, as built, or the latest? Recommended: the first. A snapshot then never moves once kept, as a round's gym's must not. The alternative reads "keep only those and the latest" literally.

## Score series 2's battles and run its cup on the site

The rulebook gives 10 points per league match won and 2 per game won, 30, 20 and 10 to the cup's champion, finalist and semifinal losers, seeds the cup by points at the end of the league, crowns the points leader after the cup, and plays the cup with one six locked at its start from the PC frozen at Hall of Fame, four brought, no bans ([Series 2 Rules → The Cup](../../pkmn/series/2/reference/rules.md#the-cup), [The Battles' Points](../../pkmn/series/2/reference/rules.md#the-battles-points)); the settings hold those weights (`matchWin`, `gameWin`, `cupChampion`, `cupFinalist`, `cupSemifinal`). The site's league and cup are series 1's (`shared/league.ts`: `POINTS_PER_WIN` 1, `CUP_TEAM_SIZE` 8, `CUP_BROUGHT` 6, bans), no entry reads those weights or adds the two halves, and Discovery → The Package's Build ("The site's share") does not list them.

The game's credits snapshot lands at the milestone after the `league` mark (Hall of Fame), while the cup builds its teams from the milestone marked `tournament` (`tournamentSheets`, `pkmn/site/api/_lib/cup.ts`), so series 2's cup has to read Hall of Fame's snapshot (noted by the queue, 2026-12-15). The strong limit from the settings holds round teams only: `lockNeeds` in `shared/league.ts` returns the full size for a cup team, and the lock route checks `strongPerTeam` only for a round team ([Team Builder](../../pkmn/site/explanation/team-builder.md), `POST /api/teams/<id>/lock`). The rulebook holds the cup's six to it too (`rules.md:121`) (noted by the gardener, 2026-12-15).

**Do:**
- [ ] Add the cup's six and four to the settings structure, run `npm run default-settings` and list them in the rulebook's Settings (owner, 2026-12-11).
- [ ] Series 2's battles' points from its matches and cup with the settings' weights, each player's run, battles and total points on the series page, the cup seeded by the total, and series 2's cup as the rulebook has it.

**Acceptance:**
- Claude-run: `npm run gate` from `pkmn/site/`; driven through `verify-site` on seeded matches and a cup.
- Human-run: the owner checks a player's total against a hand count.
- Reuse: `standings` and the cup in `shared/league.ts` and `api/_lib/cup.ts`; the run's points.
- Neighbors: series 1's league and cup.
- Forbidden: a weight in code instead of the settings; series 1's points or cup changed.

**Touches:** `pkmn/site/`, `docs/pkmn/site/`, `pkmn/games/z/src/z/package/default_settings.json`, `docs/pkmn/series/2/reference/rules.md`, `docs/pkmn/index.md`
**After:** Settle the final points' tie-break

## Play series 2's package through the whole game

Each package rule has its own `z check`, run mostly on a new game or a snapshot near the start; nothing has driven one save through the whole story with every hook installed together, where the package's wraps of Pokémon Z's own code meet maps, events and fights no check has reached (owner, 2026-12-11: test the modifications thoroughly before the series, as Añil had a check for each feature, [Randomlocke Design → How the Checks Run](../../pkmn/games/anil/explanation/randomlocke-design.md#how-the-checks-run)).

**Do:**
- [ ] Drive one new game with the harness from the title to the credits on the installed package, through every gym, the prison, El Arma Definitiva's dungeon and the Pokémon League ([Story and Fights](../../pkmn/games/z/reference/story.md)), running the whole `z check` at each gym and milestone and after a save and reload at each; record each session in Runtime Reference → Package.
- [ ] On the way, meet every kind of thing the package changes at least once in play, not by eval: a wild catch and a refused second one, a gift, an egg hatched, a death and a blackout, a mart, a crafting bench, a nest, a placed Mega Stone, a gym reward, a level cap reached, an evolution blocked and one allowed, a TM taught, the Advanced Pokédex, a battle closed mid-fight and continued, each owner's human-run step the earlier entries left (a Beast Boost Ultra Beast raising a stat after a knockout, Knock Off's whole description in the summary, no wing or power item in a mart, "Una megapiedra" in the reward menu, a capped Pokémon gaining no experience) seen on the real screens with a screenshot kept, a sync online and one after playing offline.
- [ ] Read the game's and the bridge's logs of the whole run for any error or message box; fix what the package caused, with a `z check` for each fix, and queue what it did not.
- [ ] List in Package Design → Not Yet Checked what the run could not reach, and say so in the rulebook's "Mostly not yet seen in game" paragraph.

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; the whole `z check` passing at the credits and after a reload there; no error in the run's logs.
- Human-run: the owner plays the first two gyms on a downloaded build and meets no error.
- Reuse: the harness's driving and snapshots ([How to Run the Harness](../../pkmn/games/z/how-to/run-the-harness.md)); every `z check` the package has.
- Neighbors: Añil's `anil check` groups.
- Forbidden: a check passed by eval where the entry says in play; a test file or test runner (the repository has none: a change is checked by running it).

**Touches:** `pkmn/games/z/`, `docs/pkmn/games/z/`, `docs/pkmn/series/2/reference/rules.md`
**After:** Score series 2's battles and run its cup on the site; Give a player an item or a Pokémon from the admin page

## Settle whether the Mega Stone stays a gym reward

Added by the gardener on 2026-12-14. The rulebook leaves open "Whether the Mega Stone stays a gym reward, now that the placed stones are rolled" ([Series 2 Rules → Open](../../pkmn/series/2/reference/rules.md#open), `rules.md:185`), as does Competition Format (`competition-format.md:44`: "whether the Mega Stone reward stays is left open"). [Discovery → Gym Rewards](discovery.md#gym-rewards) gives the reason: "with the placed stones rolled, finds alone give nearly every player several usable Megas". It is a setting (`gymRewards`, which holds `megaStone` in `default_settings.json`), so the answer changes no code. But "Open series 2 on the production site" starts the series with the settings at the rulebook's values, and the rulebook still lists the stone among the current rewards (`rules.md:81`).

**Do:**
- [ ] Ask the author. Write the answer into the rulebook's Gym Rewards and take it out of its Open, with its dated decision in `competition-format.md`. If the stone goes, take `megaStone` out of the default `gymRewards` (`shared/series-settings.ts`) and run `npm run default-settings`.

**Acceptance:**
- Claude-run: the rulebook's Open no longer names the Mega Stone reward; if the stone goes, `default_settings.json`'s `gymRewards` lacks `megaStone` and `npm run gate` passes from `pkmn/site/`.
- Human-run: the author answers.
- Reuse: the `gymRewards` setting ([Series 2 Rules → Settings](../../pkmn/series/2/reference/rules.md#settings)).
- Neighbors: none.
- Forbidden: the reward dropped or kept without the author; the reward's code removed rather than switched off by the setting.

**Touches:** `docs/pkmn/series/2/reference/rules.md`, `docs/pkmn/series/2/explanation/competition-format.md`, `pkmn/site/shared/series-settings.ts`, `pkmn/games/z/src/z/package/default_settings.json`
**Needs the author:**
- Does the Mega Stone stay a gym reward from gym 7, now that the placed stones are rolled and finds alone give most players several usable Megas? Recommended: keep it. It is offered only for a living species the player owns without its stone, and the setting can drop it mid-series if Megas prove too common. The alternative is to drop it before the series opens.

## Open series 2 on the production site

Added by the gardener on 2026-12-14. No entry starts series 2 where the group plays it. The site already has the steps: an admin keeps the Pokémon Z game, its base build and its package release at `/admin/games`, creates and starts a series at `/admin/series`, and sets its players and settings there. Each player then downloads their own zip with their key ([The pkmn Site → Series](../../pkmn/site/explanation/site.md#series), [Games](../../pkmn/site/explanation/site.md#games)). The sync takes uploads only from an `automatic` series that is running; once it is finished the site takes nothing more from the game ([The pkmn Site → Games](../../pkmn/site/explanation/site.md#games), "The sync"). The home page shows the feed only once such a series is running ([The pkmn Site → Feed](../../pkmn/site/explanation/site.md#feed), "Which series").

**Do:**
- [ ] Finish series 1 first: the site holds one running series at a time (`series_one_running_idx`, `pkmn/site/api/_lib/schema.ts`), and a finished series takes no player uploads (`mayUpload`, `api/_lib/series-data.ts`) while its snapshots stay team sources. Between the two, a new team has no running series to default its source and pool from (`latestSnapshot`, `seriesPool` in `api/_lib/teams.ts`).
- [ ] Create series 2's milestones as the game's milestone saves expect: "Gym N" for each gym, El Arma Definitiva marked `league`, and Hall of Fame right after it; a milestone the site cannot match is dropped by the game for good ([The pkmn Site → Games](../../pkmn/site/explanation/site.md#games), "Milestones"). Mark the cup's milestone as "Score series 2's battles and run its cup on the site" leaves it, since the game's credits snapshot lands on Hall of Fame and the cup reads the milestone marked `tournament`.
- [ ] Once production runs `4f5bd4f` or later, read production's Pokémon Z items on maps again with `npm run item-maps` ([How to Run and Deploy the Site → Read a game's items on maps again](../../pkmn/site/how-to/run-and-deploy-the-site.md#read-a-games-items-on-maps-again)). Rows read before that change lack each map's `wild`, and the items page refuses them.
- [ ] On production, with the package release built by `z release` from the commit the play-through passed: series 2 on the Pokémon Z game, `automatic`, its six players, the settings at the rulebook's values, started on the author's date. Each player downloads their zip, and the first upload of each reaches the site.
- [ ] Note the release and the start in Package Design's or The pkmn Site's Decisions, as the cut-over notes production steps.

**Acceptance:**
- Claude-run: none (production is checked by hand).
- Human-run: the owner starts series 2 on `pkmn.enbraile.vip`, each player downloads and starts their game, and the home page's feed shows each player's first capture.
- Reuse: the admin pages above; `z release` ([How to Install the Game](../../pkmn/games/z/how-to/install-the-game.md)).
- Neighbors: series 1's start.
- Forbidden: a release the play-through did not pass.

**Touches:** `docs/pkmn/site/explanation/site.md`, `docs/pkmn/games/z/explanation/package-design.md`
**After:** Play series 2's package through the whole game; Settle whether the Mega Stone stays a gym reward; Settle the readings the run's points and milestone saves took
**Needs the author:**
- On which date does series 2 start, and who are its six players?
