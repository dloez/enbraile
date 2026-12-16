# Series 2 — Tasks

Series 2's work after its questions were settled and the group accepted them on 2026-12-10, updated as it is worked on. **Done:** the rulebook, its points and its settings ([Series 2 Rules](../../pkmn/series/2/reference/rules.md)); the game facts behind them checked in game ([Story and Fights](../../pkmn/games/z/reference/story.md), [Shinies](../../pkmn/games/z/reference/shinies.md), [Species and Forms](../../pkmn/games/z/reference/species.md), [Mega Evolution](../../pkmn/games/z/reference/mega-evolution.md), [Items and Shops](../../pkmn/games/z/reference/items.md), [Challenge Modes](../../pkmn/games/z/reference/modes.md), [Randomizer](../../pkmn/games/z/reference/randomizer.md), [Saves](../../pkmn/games/z/reference/saves.md)), with how Z changes official species, moves and learnsets ([Changes to Official Data](../../pkmn/games/z/reference/official-data.md), [Changes to Official Learnsets](../../pkmn/games/z/reference/official-learnsets.md)); the package scoped ([Discovery → The Package's Build](discovery.md#the-packages-build)) and the rules held as settings on the site, which the package ships as its default settings file ([The pkmn Site → Series](../../pkmn/site/explanation/site.md#series), "Settings"); and the package itself, as far as Package Design's "Built so far" goes: the new game set up for series 2 with no mode menu, official Gen 7 species and move data, the fixed draw and random pools, the Nuzlocke, captures, nicknames, the strong-Pokémon limit, level caps, autosave, shops, gym rewards and shinies ([Package Design](../../pkmn/games/z/explanation/package-design.md)). The site builds each player's game with their own key at download, and an admin can revoke a key ([The pkmn Site](../../pkmn/site/explanation/site.md)), and it receives the uploads the game signs and sends after each autosave ([The pkmn Site → Games](../../pkmn/site/explanation/site.md#games), "The sync"; [Package Design → The Sync](../../pkmn/games/z/explanation/package-design.md#the-sync)). The series page shows each synced player's live PC, deaths counted from the stored events, and last sync ([The pkmn Site](../../pkmn/site/explanation/site.md)). The synced state carries each Pokémon's learnset, its TM moves, rolled in game before each save, its abilities and its bag's battle items. The live PC is hidden wherever the saves rule hides the player's latest snapshot. The team builder offers a Pokémon Z game's Mega Stones, their Showdown ids from the official data. Compare keeps its calc and matchups off a rival's team or PC in a series with settings. An admin page shows each player's game and flags uploads made on old settings. A player who loses every Pokémon stays on the map, fights nothing, and is flagged for an admin. Contrary and Harvest play as Showdown's Gen 7 does, without Z's crashes. A running game fetches the site's signed settings when the sync's answer offers a newer version, and applies them at the next quiet moment ([Package Design → The Site's Settings](../../pkmn/games/z/explanation/package-design.md#the-sites-settings)). For battle effects, Z's ability tests in its move, battler, effects and round code and its move classes 000 to 0FF are compared with Showdown's Gen 7 ([Changes to Official Data → Ability Effects](../../pkmn/games/z/reference/official-data.md#ability-effects), [Effect Classes](../../pkmn/games/z/reference/official-data.md#effect-classes)), and the package plays Gen 7's for the abilities and the critical-hit chance [Package Design → Z's Own Effects](../../pkmn/games/z/explanation/package-design.md#zs-own-effects) lists. The random abilities draw every official ability but the ten Showdown ties to their species and Wonder Guard, which Shedinja alone keeps. Wonder Guard stops a delayed Future Sight or Doom Desire that is not super effective, as Showdown's does. An admin revives a player's fallen Pokémon from the admin page; the game takes it signed at its next sync, applies it once with a notice, and the feed shows it. At start, online, the game installs a newer package the site serves, every file checked against its signed hash, and restarts. The site refuses uploads from a package below the minimum an admin sets, and the game keeps its events and asks the player to restart. The game reports each trainer it beats, named by the game data's key, and the site stores it without a feed post. The game reports entering El Arma Definitiva, each Pokémon League fight won or lost with its block, and the credits, and the site stores them without a feed post. Once a series is finished, the site takes nothing more from the game, which stops sending until its next start. At a gym, Cintia's fight won (the Cámaras de Reflexión checkpoint) and the first entry to El Arma Definitiva the game sends its save and state, and the site keeps them as that milestone's snapshot, the first one sent kept. The site scores each player's run from the game's events with the settings' weights and shows it on the series page; the mini-boss list names each fight by its trainer type. A page open from the start shows where items lie on each map, read from the base game's data. The game sends the maps it has used by id, and the items page marks each player's used and unused maps to those who may see their state. Series 2's league plays on the group's Showdown in its own Gen 7 doubles format, chosen per series, beside series 1's presets. Series 2's league takes its round gyms, battle level and strong-Pokémon limit from the series' settings. A draft saved with a game the package plays holds series 2's settings as version 1 from that save, its rounds marked, with no button to press ([The pkmn Site → Series](../../pkmn/site/explanation/site.md#series), "Settings"). The rules page states what the game enforces from the settings, apart from the rules the players keep ([The pkmn Site → Series](../../pkmn/site/explanation/site.md#series), "The rules page"). El Arma Definitiva scores fight by fight, each fight's points a setting, and every death from its first entry to the credits costs a point, at most 8. Each of its fights gives a reward once, a setting, an egg by default: five when the first five are beaten and three at the credits. After the credits the game sends nothing and refuses captures, a setting, until the player submits the cup's PC from the pause menu, which revives those that died in El Arma Definitiva's 8 fights and lands at Epílogo, again until the cup starts. After a round's gym the same menu option submits the round's PC, a setting, kept as a milestone of its own, "Jornada N", beside the gym's, and the round's team is built from it. An admin loads a series' rulebook from the repository, bundled in the site by the series' number, on its admin page. **Left, in this order:** every series' rules on its rules page alone and searchable, the rules page covering the whole package; the series gates, the rules exam with series 2's base questions and the mid-series save; the site's share (the admin's gifts, the battles' points and the cup); the package's remaining rules (a caught duplicate's map, a battle closed halfway, the one-hit KO moves, a Rare Candy at the cap, no Day Care eggs); the damage calc off series 2's teams and every PC open; then the package played through the whole game, and last the game's "En Braile" section. Opening series 2 on production is not queued: the owner will say when (2026-12-15). The play-through waits for the owner to deploy the site and the package, and the version's return to 1 for series 2 to be about to start. What is settled and the evidence behind it are in [Discovery](discovery.md); the meeting's own words are in [Discovery → The Meeting of 2026-12-10](discovery.md#the-meeting-of-2026-12-10).

## Show every series' rules on its rules page alone

The rules page, `/series/<n>/rules`, is the one place a series' rules are read ([The pkmn Site → Series](../../pkmn/site/explanation/site.md#series), "The rules page"). A series with settings already links it from its page as Rules; one without, as series 1, still draws its whole Markdown on the series page. Recommended by Claude on 2026-12-15, when the owner asked whether the page could replace that rulebook: it stays a page of its own rather than a part of the series page, since the search, the exam's links to a rule and a draft's rules each need an address, and the rules are too long to sit under the series' players and milestones.

**Do:**
- [ ] On the series page, link Rules for every series that has any and stop drawing the Markdown (`src/pages/series.tsx:92`, `:147`).
- [ ] Check that series 1's rules page reads well with no settings, its contents index included, and that old links to a rule's anchor on `/series/1` still reach the rule.
- [ ] Correct the save review's note on a rules change, which says they show on the series page (`src/series/save-review.tsx:23`, `:41`), and the check in How to Verify the Site that reads series 1's rules on `/series/1`.
- [ ] Update The pkmn Site → Series, "The rules page", with its dated decision.

**Acceptance:**
- Claude-run: `npm run gate` from `pkmn/site/`; through `verify-site`, series 1 and a series with settings both open their rules from the series page, at desktop and 390 px, in both languages.
- Human-run: none.
- Reuse: `src/pages/series-rules.tsx`, which already answers a series with no settings.
- Neighbors: the backlog's "pkmn/site: hold series 1's rules as settings".
- Forbidden: the rules drawn in two places.

**Touches:** `pkmn/site/src/pages/`, `pkmn/site/src/series/save-review.tsx`, `docs/pkmn/site/`

## Search a series' rulebook on its page

A search box on the rules page filters as one types, lists the matching sections with the match marked and jumps to them, ignoring accents, in the language shown ([Discovery → Series Gates and the Rulebook](discovery.md#series-gates-and-the-rulebook), "How is the rulebook read?").

**Do:**
- [ ] Add the box at the top of the rules page, in the browser only, over all of it: the cards of what the game enforces as well as the written rules and their context.

**Acceptance:**
- Claude-run: `npm run gate` from `pkmn/site/`; through `verify-site`: "evolucion" finds "Evolución", a match inside folded context opens it, at desktop and 390 px.
- Human-run: the owner finds the rule on Mega Stones by searching on their phone.
- Reuse: `src/components/rules.tsx`; the headings and their ids in `src/lib/headings.ts`; the site's existing search field component.
- Neighbors: the header's search.
- Forbidden: a server index.

**Touches:** `pkmn/site/src/components/rules.tsx`, `pkmn/site/src/pages/series-rules.tsx`, `pkmn/site/src/rules/`, `pkmn/site/src/lib/headings.ts`, `docs/pkmn/site/`
**After:** Show every series' rules on its rules page alone

## Cover everything series 2's package does in its rulebook, with examples

The rulebook covers every behaviour of the package, as explicitly as possible, with an example wherever Gen 7 or the package acts differently from what a player expects: pure Gen 7 shown with Eviolite; Knock Off, Beast Boost, the 600 line, the one capture per map, the level caps and the rest ([Discovery → Series Gates and the Rulebook](discovery.md#series-gates-and-the-rulebook), "How much does the rulebook cover?"). Claude drafts in English and Spanish; the owner reads it and proposes corrections afterwards.

The rulebook an admin loads is `rules.md`'s Player Rules alone (`playerRules`, `src/series/rulebook.ts`), so a behaviour written after that part reaches players only through a card. Cards for the round's PC, what follows the credits and El Arma Definitiva's rewards and points landed on 2026-12-16 (`rounds`, `credits`, `rewards` and `points` in `src/rules/enforced.tsx`) (noted by the gardener, 2026-12-16).

**Do:**
- [ ] Walk [Package Design](../../pkmn/games/z/explanation/package-design.md) (every package behaviour and Z's Own Effects) and [Changes to Official Data](../../pkmn/games/z/reference/official-data.md) against the rulebook; add each missing behaviour to `rules.md`, and to the rules page's cards (`pkmn/site/src/rules/text.ts`, both languages) with an example where it surprises. Split by section if it is more than one pass.

**Acceptance:**
- Claude-run: every numbered behaviour in Package Design is named by a rule (a list of each with its rule's anchor in the report); links resolve.
- Human-run: the owner reads the new rulebook and sends corrections.
- Reuse: Package Design and the reference docs as the facts; no fact restated that the docs do not hold.
- Neighbors: series 1's rulebook.
- Forbidden: a rule the package does not play; a figure the docs do not support.

**Touches:** `docs/pkmn/series/2/reference/`, `pkmn/site/src/rules/`, `docs/pkmn/site/explanation/site.md`

## Gate a series behind a rules exam

The first series gate, and with it the gates themselves: an admin turns gates on or off while the series is a draft, they combine, more may come, and admins pass them ([Discovery → Series Gates and the Rulebook](discovery.md#series-gates-and-the-rulebook)). The exam: multiple-choice questions in every supported language, each linked to the rule section it teaches; every answer right to pass, retries free with each wrong answer explained and its rule shown, questions and answers shuffled; until then the series shows the player nothing but the exam, held by the API; a pass is kept, and an admin resets one player's or everyone's.

The game's own routes (`/api/series/<n>/sync` and those under it, the PC submits' `sync/submit` among them) carry the player's key and no session, and pass the reader check by (`requireAllowed`, `api/_lib/access.ts`). The gate is on what a signed-in player is shown and does; whether it also reaches those routes is the entry "Settle whether a reset exam pass also stops the player's game", so this one leaves them as they are (noted by the gardener, 2026-12-16).

**Do:**
- [ ] The series' gates, chosen on the admin form while a draft, fixed once it starts.
- [ ] The exam's questions on the series' admin page, each refused until it has every language and a rule section.
- [ ] The exam page for a player of a series with the gate on, and the API refusing that player's session every route of that series but the exam's until they pass.
- [ ] Each player's pass on the series' admin page, with Reset for one or all.

**Acceptance:**
- Claude-run: `npm run gate` from `pkmn/site/`; through `verify-site` on a seeded series with the gate on: signed in as Red, every route of it but the exam answers 403 and its page shows the exam; a wrong try shows the explanations, an all-right try opens the series; as admin, Reset puts Red back; a series without the gate is untouched.
- Human-run: the owner takes the exam on the Sync test series.
- Reuse: the series' access rule (`seriesShown`, `findShown` in `api/_lib/series-data.ts`); the admin form's draft-only fields.
- Neighbors: the waiting page's shell gate (`src/components/site-shell.tsx`).
- Forbidden: a gate held in the browser only; a question saved in one language.

**Touches:** `pkmn/site/`, `docs/pkmn/site/`, `docs/pkmn/index.md`

## Write series 2's base exam questions

The pregenerated base set for series 2, focused on teaching its most important rules ([Discovery → Series Gates and the Rulebook](discovery.md#series-gates-and-the-rulebook), "What is the exam?"), in Spanish and English, each linked to its rule section, entered so an admin can add more.

**Do:**
- [ ] Draft the questions from the covered rulebook and enter them into series 2's exam; say in the report where the base set is kept and how a new series picks it up.

**Acceptance:**
- Claude-run: every question names an existing section of the series' rules page, a card (`CARD_IDS`, `src/rules/enforced.tsx`) or a heading of the loaded Player Rules; both languages present.
- Human-run: the owner takes the exam and reads every question.
- Reuse: the exam's admin page.
- Neighbors: series 1's quiz questions.
- Forbidden: a question on a rule the rulebook does not state.

**Touches:** `pkmn/site/`, `docs/pkmn/site/`
**After:** Cover everything series 2's package does in its rulebook, with examples; Gate a series behind a rules exam

## Settle whether a reset exam pass also stops the player's game

An admin may reset a player's pass while the series runs, and the player is back at the exam until they pass again ([Discovery → Series Gates and the Rulebook](discovery.md#series-gates-and-the-rulebook), "What is the exam?"). Their game goes on playing and sending, on routes signed with its key rather than the player's session, which "the series shows them nothing but the exam, … held by the API" does not name. Refused, those uploads would wait in the game's outbox and go out later, but a PC submitted from the menu would fail, since a failed submit keeps nothing to send later ([Package Design → The Cup's PC](../../pkmn/games/z/explanation/package-design.md#the-cups-pc)).

**Do:**
- [ ] Record the answer in The pkmn Site, dated, and hold the game's routes to the gate if the answer says so.

**Acceptance:**
- Claude-run: `npm run gate` from `pkmn/site/`; a signed upload and a signed submit for a player whose pass was reset, answered as the author settled.
- Human-run: none.
- Reuse: the exam's gate; `heldKey` in `api/_lib/sync.ts`.
- Neighbors: a finished series' and an outdated package's answers.
- Forbidden: an event or a save lost while the gate holds.

**Touches:** `pkmn/site/api/_lib/sync.ts`, `docs/pkmn/site/explanation/site.md`
**After:** Gate a series behind a rules exam
**Needs the author:**
- While a player has to take the exam again, does the site go on taking what their game sends, the PC they submit included, or refuse it until they pass?

## Ask a player added mid-series to a manual series for their save or a fresh start

The second gate, for manual series: a player added after the series started either uploads a save or says they start from the beginning of the game; the fresh start is kept with its date and shown to admins, who can reset it; after the exam when both are on ([Discovery → Series Gates and the Rulebook](discovery.md#series-gates-and-the-rulebook), "What does the mid-series save gate ask?").

**Do:**
- [ ] The gate on the admin form beside the exam, only for a manual series.
- [ ] The gate page with Upload a save and Start from the beginning, and the record on the player's place in the series with admin Reset.

**Acceptance:**
- Claude-run: `npm run gate` from `pkmn/site/`; through `verify-site`: Leaf added to a running manual series with the gate on meets it; an upload or a fresh start lets them through and the admin page shows which and when; Reset brings it back; with the exam on too, the exam comes first.
- Human-run: none.
- Reuse: the series page's save upload (`UploadDialog`); the gates from "Gate a series behind a rules exam".
- Neighbors: the exam gate.
- Forbidden: the old owed-save flag brought back.

**Touches:** `pkmn/site/`, `docs/pkmn/site/`, `docs/pkmn/index.md`
**After:** Gate a series behind a rules exam

## Give a player an item or a Pokémon from the admin page

The other two admin actions, through the revive's path: an item to the bag, a Pokémon to the party or, if full, the PC, each with a notice, reported back once and shown in the feed. An admin may give whatever they decide, held to none of the rules a random Pokémon or item is ([Discovery → Admin Tools](discovery.md#admin-tools)).

The gardener noted on 2026-12-14 that the landed revive takes one kind only. Its table holds `kind` checked against `('revive')` and a `personal_id` and `pokemon` that are `NOT NULL` (`drizzle/0012_admin-actions.sql`, `gameAction` in `api/_lib/schema.ts`). `GAME_ACTION_KINDS`, `gameActionInput` and `syncAction` in `shared/sync.ts` allow `revive` alone. The sync ties an event to its action only for a `revive` (`api/_lib/sync.ts`). The game skips any action that is not a `revive` with an integer `personalId` (`ZActions.fetched`, `z_actions.rb:84`). Past the credits the game raises no event but `revive` and `unapplied` (`AFTER_CREDITS`, `z_sync.rb:8`), so a gift applied there would never be reported back and its action would stay waiting (noted on 2026-12-16). So a gift widens each of those, with a migration that rebuilds `game_action` and `series_event` for their kind checks. The rulebook line needs its dated decision in `competition-format.md` (`pkmn/CLAUDE.md` → Series Rules), as the revive's had.

**Do:**
- [ ] Queue a gift of any item the game holds, or of a Pokémon built on the admin page, and deliver and apply it as a revive is. The admin picks any species and form the game holds and its level, and may also set its nature, ability, moves and shininess; what they leave blank the game makes as for any gift.
- [ ] Show each gift in the feed as an admin change; record in the rulebook that an admin may give items and Pokémon.
- [ ] Add `z check` cases for an item, for a Pokémon into a full party and for a gift past the credits reported back, and raise the package version as a package change does.

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; `npm run gate` from `pkmn/site/`; the `z check` cases; the actions driven through `verify-site`.
- Human-run: an admin gives a player an item and a Pokémon; the player's game shows both with their notices; the feed shows both.
- Reuse: the revive's queue, delivery and report.
- Neighbors: the revive ([Package Design → Admin Actions](../../pkmn/games/z/explanation/package-design.md#admin-actions), [The pkmn Site → Games](../../pkmn/site/explanation/site.md#games), "Admin actions"; `z_actions.rb`, `api/_lib/admin-game.ts`, `src/pages/admin-game.tsx`).
- Forbidden: a gift refused for breaking a series rule (the 600 line, the badge window, an owned species, the shiny cap, a banned item). The team's own checks stay: over the strong-Pokémon limit it goes to the PC, and it is nicknamed as any Pokémon is.

**Touches:** `pkmn/games/z/src/z/package/`, `pkmn/games/z/src/z/harness/check.py`, `docs/pkmn/games/z/`, `pkmn/site/api/_lib/`, `pkmn/site/shared/`, `pkmn/site/src/pages/admin-game.tsx`, `pkmn/site/src/feed/`, `pkmn/site/drizzle/`, `pkmn/site/scripts/seed.ts`, `docs/pkmn/site/`, `docs/pkmn/series/2/reference/rules.md`, `docs/pkmn/series/2/explanation/competition-format.md`, `docs/pkmn/index.md`

## Score series 2's battles and run its cup on the site

The rulebook gives 10 points per league match won and 2 per game won, 30, 20 and 10 to the cup's champion, finalist and semifinal losers, seeds the cup by points at the end of the league, crowns the points leader after the cup, and plays the cup with one six locked at its start from the PC submitted at Epílogo, four brought, no bans ([Series 2 Rules → The Cup](../../pkmn/series/2/reference/rules.md#the-cup), [The Battles' Points](../../pkmn/series/2/reference/rules.md#the-battles-points)); the settings hold those weights (`matchWin`, `gameWin`, `cupChampion`, `cupFinalist`, `cupSemifinal`). The site's league and cup are series 1's (`shared/league.ts`: `POINTS_PER_WIN` 1, `CUP_TEAM_SIZE` 8, `CUP_BROUGHT` 6, bans), no entry reads those weights or adds the two halves, and Discovery → The Package's Build ("The site's share") does not list them.

The credits take no snapshot: the PC a player submits after them lands at the milestone right after the `league` mark (Epílogo, `epilogueOf` in `shared/save-upload.ts`, `submitPc` in `api/_lib/ingest.ts`). The cup still reads the milestone marked `tournament` (`tournamentSheets`, `pkmn/site/api/_lib/cup.ts`), where the game puts nothing, so a submitted PC reaches no cup team and opening the cup is refused as `noSheet`. Series 2's cup has to read Epílogo's snapshot, or the latest PC the site holds for a player who submitted none. Three things follow from the code (noted by the gardener, 2026-12-16):

- A team takes its Pokémon from snapshots (`team_source`), while the latest PC may be the live one, which is the `player_state` row and no snapshot. One stored at Epílogo would read as submitted (`submittedPcs`, `api/_lib/series-data.ts`).
- A first submit while the cup is being built moves no team: `submitPc` moves the teams of the snapshot it replaces, and only a round falls back to the gym's. A cup team begun on the latest PC has to move to the submitted one.
- The fight a Pokémon died in is in the state's `fainted` (`fight`, `syncState` in `shared/sync.ts`), but a snapshot's shape does not declare it (`faintedSchema`, `shared/snapshot.ts`).

The strong limit from the settings holds round teams only: `lockNeeds` in `shared/league.ts` returns the full size for a cup team, and the lock route checks `strongPerTeam` only for a round team ([Team Builder](../../pkmn/site/explanation/team-builder.md), `POST /api/teams/<id>/lock`). The rulebook holds the cup's six to it too ([Series 2 Rules → Battles Among the Players](../../pkmn/series/2/reference/rules.md#battles-among-the-players)), and the rules page already says the limit is the same in cup teams (`strong.both`, `src/rules/text.ts`) (noted by the gardener, 2026-12-15 and 2026-12-16).

**Do:**
- [ ] Add the cup's six and four to the settings structure, with the migration that gives every stored version the default, as `drizzle/0032_round-pcs.sql` does for `submitRounds`; run `npm run default-settings`, raise the package version as a change to its settings file does, and list them in the rulebook's Settings (owner, 2026-12-11).
- [ ] Where series 2's league pages and player profiles say "Pokémon League" (`src/pages/league.tsx`, `src/league/tries.tsx`, `src/league/try-dialog.tsx`, `src/pages/player-profile.tsx`, `api/_lib/league.ts`), say El Arma Definitiva; series 1 keeps its Pokémon League (owner, 2026-12-15).
- [ ] A submitted PC has those that died in El Arma Definitiva's 8 fights alive already. For a player who submitted none, let them be picked too, read from the fight's number their PC carries, and no other dead one.
- [ ] Build series 2's cup teams from Epílogo's snapshot or, without one, the latest PC the site holds, and hold their six to the settings' strong limit at the lock and at the cup's start.
- [ ] Ties as the rulebook has them: the final points' shared win, and the cup's seeding by the league match between the tied, then fewer deaths, then a draw ([Series 2 Rules → The cup](../../pkmn/series/2/reference/rules.md#the-cup)).
- [ ] Series 2's battles' points from its matches and cup with the settings' weights, each player's run, battles and total points on the series page, the cup seeded by the total, and series 2's cup as the rulebook has it. Take the "coming back queued" note out of `competition-format.md`.

**Acceptance:**
- Claude-run: `npm run gate` from `pkmn/site/`; driven through `verify-site` on seeded matches and a cup with one entrant who submitted a PC, one who submitted none and one who first submits while the cup is being built.
- Human-run: the owner checks a player's total against a hand count.
- Reuse: `standings` and the cup in `shared/league.ts` and `api/_lib/cup.ts`; the run's points.
- Neighbors: series 1's league and cup.
- Forbidden: a weight in code instead of the settings; series 1's points or cup changed.

**Touches:** `pkmn/site/`, `docs/pkmn/site/`, `pkmn/games/z/src/z/package/`, `docs/pkmn/games/z/how-to/install-the-game.md`, `docs/pkmn/series/2/`, `docs/pkmn/index.md`

## Use up the map when a duplicate is caught

The owner's rule of 2026-12-15 ([Series 2 Rules → Nuzlocke](../../pkmn/series/2/reference/rules.md#nuzlocke)): a duplicate that is caught uses up its map, and one fled, beaten or lost to leaves it free. Today `ZCaptures.finish` (`z_captures.rb`) marks the map only when a wild Pokémon of kind `counts` was in the battle, whatever the battle's decision, so a caught duplicate leaves it free and the player can go on catching there.

**Do:**
- [ ] Mark the map used when the battle ends in a catch (decision 4) of a Pokémon judged a duplicate. A caught shiny or fixed legendary encounter still leaves it free.
- [ ] Add the `z check` cases, and raise the package version as a package change does, correcting the stamp's line in [How to Install the Game](../../pkmn/games/z/how-to/install-the-game.md) → Verification too, which still says `package_version` 7 beside v9 (`VERSION` in `sources.py`).
- [ ] Say it on the rules page (`nuzlocke.dupe` and `nuzlocke.exampleDupe` in `pkmn/site/src/rules/text.ts`, both languages), which today states only that an uncaught duplicate leaves the map free; take the "does not do the last part yet" note out of `rules.md` and the "not yet in the package" one out of `competition-format.md`; update Package Design → One Capture per Map.

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; `npm run gate` from `pkmn/site/`; `z check` cases where a duplicate fled leaves the map free, one caught uses it and the next ball there is refused, and a shiny of an owned family caught leaves it free.
- Human-run: the owner catches a duplicate in game and is refused a ball at the next Pokémon on that map.
- Reuse: `ZCaptures.kind` and `used_maps`.
- Neighbors: the fixed legendary encounters; double wild battles.
- Forbidden: a duplicate that is not caught using the map.

**Touches:** `pkmn/games/z/src/z/package/`, `pkmn/games/z/src/z/harness/check.py`, `docs/pkmn/games/z/`, `docs/pkmn/series/2/`, `pkmn/site/src/rules/text.ts`

## Tell the admins when a battle started and never ended

The owner's decision of 2026-12-15 ([Competition Format → Decisions](../../pkmn/series/2/explanation/competition-format.md#decisions)): closing the game mid-battle is cheating, and the package should catch it. Today the autosave waits for the battle to end ([Package Design → The Autosave](../../pkmn/games/z/explanation/package-design.md#the-autosave)), so a game closed halfway loads the save from before the battle and nothing records that it began.

**Do:**
- [ ] Write a mark to disk beside the save when a battle starts, outside the save itself, since the reload brings back the older one: when, the map, the kind of battle, the foe and the party's HP. Clear it when the battle ends in any way.
- [ ] When a save loads with its mark still there, send the site an event with it, once, and clear it. Tie the mark to its save slot. After the credits nothing is sent, as the rulebook has it (`AFTER_CREDITS`, `z_sync.rb:8`).
- [ ] Show the event to admins only, on the series' admin game page, not in the players' feed. It changes no points and no death count: an admin judges it, since a crash or a power cut leaves the same mark.
- [ ] Add the `z check` cases, raise the package version as a package change does, and describe it in Package Design and The pkmn Site. Take the "not yet in the package" note out of `competition-format.md`. The players' rule keeps its wording and does not explain the trick.

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; `npm run gate` from `pkmn/site/`; `z check` cases where a battle won, lost and fled leaves no mark, and a game ended mid-battle sends one event at the next load and no second one; the event seen as admin and not as a player through `verify-site`.
- Human-run: the owner closes the game in a battle, opens it again and sees the notice as admin.
- Reuse: the outbox and events of [The Sync](../../pkmn/games/z/explanation/package-design.md#the-sync); the admin game page (`src/pages/admin-game.tsx`).
- Neighbors: the autosave; the total wipe's flag to admins.
- Forbidden: a penalty applied by itself; a battle's start slowed enough to notice.

**Touches:** `pkmn/games/z/src/z/package/`, `pkmn/games/z/src/z/harness/check.py`, `docs/pkmn/games/z/`, `pkmn/site/`, `docs/pkmn/site/`, `docs/pkmn/series/2/`

## Keep the one-hit KO moves out of the random moves

The owner's rule of 2026-12-15 ([Competition Format → Decisions](../../pkmn/series/2/explanation/competition-format.md#decisions)): Fissure, Sheer Cold, Guillotine and Horn Drill must not come up in the locke. Today they can: all four are in the data file's official moves, which is what `ZRandom.official_move?` lets `invalid_move?` pass, and Z's own `MOVEBLACKLIST` (`247_RandomMain.rb:19`) names none of them.

**Do:**
- [ ] Refuse the four in the draw of level-up moves and TMs, for the player's Pokémon and the trainers' alike, as [The Random Pools](../../pkmn/games/z/explanation/package-design.md#the-random-pools) refuses an unofficial move.
- [ ] Check the ways to a move the draw does not cover (egg moves, the move relearner, tutors) and close any that gives one of the four. Metronome keeps Gen 7's own list.
- [ ] Add the `z check` cases, and raise the package version as a package change does.
- [ ] State it on the rules page (`pkmn/site/src/rules/text.ts`, both languages), which says nothing of it until the package does it; take the "not in the package yet" note out of `rules.md` → Randomizer and the decision's in `competition-format.md`; update Package Design.

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; `npm run gate` from `pkmn/site/`; a `z check` case drawing every species' level-up list and many TMs with none of the four among them.
- Human-run: none.
- Reuse: `ZRandom`'s `invalid_move?` hook.
- Neighbors: Metronome's draw; the site's learnsets, which read what the game sends.
- Forbidden: sleep or evasion moves taken out.

**Touches:** `pkmn/games/z/src/z/package/`, `pkmn/games/z/src/z/harness/check.py`, `docs/pkmn/games/z/`, `docs/pkmn/series/2/`, `pkmn/site/src/rules/text.ts`

## Let a Rare Candy evolve a Pokémon at the level cap

The owner's rule of 2026-12-15 ([Series 2 Rules → Level Cap](../../pkmn/series/2/reference/rules.md#level-cap)). Today `ZLevelCaps.candy` (`z_level_caps.rb`) refuses the candy at the cap, and Pokémon Z checks an evolution by level only when the level changes: after a battle (`pbEvolutionCheck`, `098_PField_Field.rb:1032`) and in `pbChangeLevel` (`115_PItem_Items.rb:275`).

**Do:**
- [ ] At or above the cap, ask `pbCheckEvolution(pokemon)`: with an evolution, play its scene as `pbChangeLevel` does, spend one candy and leave the level and experience as they were; with none, refuse as today and keep the candy. A cancelled evolution: settle whether the candy is spent by what Z does below the cap.
- [ ] Add the `z check` cases, and raise the package version as a package change does.
- [ ] Say it on the rules page's level card (`levels.rule` and `levels.example` in `pkmn/site/src/rules/text.ts`, both languages), take the "not in the package yet" notes out of `rules.md` and `competition-format.md`, and update Package Design → The Level Caps.

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; `npm run gate` from `pkmn/site/`; `z check` cases at the cap with a Pokémon that can evolve (evolves, same level, one candy less) and one that cannot (refused, candy kept), and an evolution into a strong Pokémon over the limit sent to the PC.
- Human-run: the owner evolves a Pokémon at the cap with a Rare Candy.
- Reuse: `ZLevelCaps.candy`; `ZEvolution`'s check; `ZStrong.joined`.
- Neighbors: several candies chosen at once below the cap.
- Forbidden: a level or a point of experience past the cap.

**Touches:** `pkmn/games/z/src/z/package/`, `pkmn/games/z/src/z/harness/check.py`, `docs/pkmn/games/z/`, `docs/pkmn/series/2/`, `pkmn/site/src/rules/text.ts`

## Stop the Day Care from giving eggs

The owner's rule of 2026-12-15 ([Series 2 Rules → Eggs](../../pkmn/series/2/reference/rules.md#eggs)): no breeding, kept by the game. Today two compatible Pokémon at the Day Care produce an egg as in Pokémon Z: every 256 steps a roll may set `$PokemonGlobal.daycareEgg` to 1 (`108_PField_DayCare.rb:396`–`408`), and `pbDayCareGenerateEgg` (`:151`) gives it, which the package only redraws ([Package Design → The Fixed Draw](../../pkmn/games/z/explanation/package-design.md#the-fixed-draw)).

**Do:**
- [ ] On a save the package set up, never let the Day Care have an egg: `daycareEgg` stays 0 and `pbDayCareGenerateEgg` gives none, an egg already waiting included. Leaving and taking back Pokémon, and their capped experience, stay as they are.
- [ ] Take out the Day Care egg's draw, which nothing reaches any more, with its `z check` case and its line in Package Design.
- [ ] Add the `z check` case, and raise the package version as a package change does.
- [ ] State it on the rules page's egg card (`pkmn/site/src/rules/text.ts`, both languages), which says nothing of it until the package does it; take the "not in the package yet" notes out of `rules.md` → Eggs and `competition-format.md`; update Package Design.

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; `npm run gate` from `pkmn/site/`; a `z check` case with a compatible pair left and many times 256 steps taken, with no egg, and both taken back.
- Human-run: none.
- Reuse: the package's existing Day Care hooks (`z_draw.rb`, `z_level_caps.rb`).
- Neighbors: gym reward eggs, the bonus egg of a shiny hatch and the game's gift eggs, which stay.
- Forbidden: the Day Care closed, or a Pokémon left there lost.

**Touches:** `pkmn/games/z/src/z/package/`, `pkmn/games/z/src/z/harness/check.py`, `docs/pkmn/games/z/`, `docs/pkmn/series/2/`, `pkmn/site/src/rules/text.ts`

## Keep the site's damage calc off series 2's teams

The owner's rule of 2026-12-15 ([Series 2 Rules → During the run](../../pkmn/series/2/reference/rules.md#during-the-run)): no damage calculator at any time. Compare keeps Head to head and Matchups off a rival's team or PC in every series with settings (`calcBarred`, `rivalBarred` in `api/_lib/teams.ts`), but still works them out for a player's own teams of that series ([Team Builder](../../pkmn/site/explanation/team-builder.md), "A rival's team or PC").

**Do:**
- [ ] Bar Head to head for any team of a series with settings, or drawing on its snapshots, the reader's own included, and say why in its place. Settle from the code whether Matchups shows damage: if it does it goes too, if it shows types alone it stays for a player's own teams.
- [ ] Update Team Builder and its decision, and take the "not on the site yet" note out of `rules.md` → Battles Among the Players.

**Acceptance:**
- Claude-run: `npm run gate` from `pkmn/site/`; through `verify-site`, a player's own series 2 team has no damage calc, and a series 1 team and a free one keep it.
- Human-run: none.
- Reuse: `calcBarred`.
- Neighbors: Compare's scoreboard and stats, which stay.
- Forbidden: series 1's or free teams' calc changed.

**Touches:** `pkmn/site/`, `docs/pkmn/site/`, `docs/pkmn/series/2/reference/rules.md`

## Show every PC at any time across the whole site

The owner's decision of 2026-12-15 was that no PC is ever hidden in series 2 ([Competition Format → Decisions](../../pkmn/series/2/explanation/competition-format.md#decisions)); on 2026-12-16 the owner said it is for the whole site, so it holds in every series, series 1 included, with no switch per series. Today `savesSeen` (`pkmn/site/shared/league.ts`) hides a player's snapshots past the round the reader's own saves have reached, from someone outside the series until every player gets there, and in a closed round until the match has a result; `liveSeen` hides the live PC with them, and `leagueSeen` the tries' Pokémon. Since 2026-12-16 the rule also hides the PC submitted for a closed round, at its own milestone "Jornada N" (`roundHolds`' `submittedId` and `roundGymId` in `shared/league.ts`), as it hides the round's gym.

**Do:**
- [ ] Take the rule out: show every snapshot, live PC and League try, at any time, to every reader who may see the series. Remove what only served it, texts that explain a hidden save included. A closed round or cup keeps hiding the teams locked for it, which are not PCs; settle from the code what else it hid through the saves rule, and record it.
- [ ] Check every reader of the rule: the PC page, the series page, the ability and move search, the items page's used maps, the team builder's sources, profiles, Compare and Wrapped.
- [ ] Update The pkmn Site → Snapshots, "Whose saves a reader sees" and "The live PC", and Games, "The round's PC" ("How it counts"), with the dated decision (owner, 2026-12-16) replacing the league's scoping decisions it reverses; take the "not on the site yet" notes out of `rules.md` and `competition-format.md`, whose decision says the old rule stays series 1's; and say it in series 1's rulebook and format if they state the old rule.

**Acceptance:**
- Claude-run: `npm run gate` from `pkmn/site/`; through `verify-site`: in series 1 and in a series with settings, a player with no save and someone outside the series see the latest PC and the live PC of one at gym 6, and the PC submitted for a closed round shows at once while the round still hides its locked teams until the result.
- Human-run: none.
- Reuse: `savesSeen`, `leagueSeen`, `liveSeen`, to remove or reduce.
- Neighbors: hidden test series, which stay hidden from everyone else; what a PC keeps from other readers (IVs, EVs and builds).
- Forbidden: a switch per series; a locked team of a closed round shown early.

**Touches:** `pkmn/site/`, `docs/pkmn/site/`, `docs/pkmn/series/`

## Play series 2's package through the whole game

Each package rule has its own `z check`, run mostly on a new game or a snapshot near the start; nothing has driven one save through the whole story with every hook installed together, where the package's wraps of Pokémon Z's own code meet maps, events and fights no check has reached (owner, 2026-12-11: test the modifications thoroughly before the series, as Añil had a check for each feature, [Randomlocke Design → How the Checks Run](../../pkmn/games/anil/explanation/randomlocke-design.md#how-the-checks-run)).

The owner settled on 2026-12-15 that the run targets the hidden Sync test series on production (number 99, [The pkmn Site → Series](../../pkmn/site/explanation/site.md#series), "Hidden test series"), set up exactly as series 2 will be: its rulebook loaded, its settings, its gates and its milestones, and that it waits until that series is finished being set up.

What that set-up meets in the code (noted by the gardener, 2026-12-16):
- **The rulebook:** the admin form offers "Load the rulebook" only to the series whose number the repository has one for (`rulebookOf`, `pkmn/site/src/series/rulebook.ts`), so series 99 is offered none. With the site as built it takes series 2's from "Copy rules from", once a series 2 on that site has loaded it, or pasted into the form by hand, again after each change to the rulebook.
- **The milestones:** the site finds a gym by the name "Gym N", the checkpoint by "Cámaras de Reflexión", El Arma Definitiva by its League mark and Epílogo as the milestone right after it (`isGym` in `shared/series.ts`, `milestoneOfEvent` in `api/_lib/sync.ts`, `epilogueOf`). Named or placed otherwise, that milestone gets no snapshot and, for a round's gym, the game shows no option to submit its PC.

**Do:**
- [ ] Drive one new game with the harness from the title to the credits on the installed package, through every gym, the prison, El Arma Definitiva's dungeon and the Pokémon League ([Story and Fights](../../pkmn/games/z/reference/story.md)), running the whole `z check` at each gym and milestone and after a save and reload at each; record each session in Runtime Reference → Package.
- [ ] On the way, meet every kind of thing the package changes at least once in play, not by eval: a wild catch and a refused second one, a gift, an egg hatched, a death and a blackout, a mart, a crafting bench, a nest, a placed Mega Stone, a gym reward, a level cap reached, an evolution blocked and one allowed, a TM taught, the Advanced Pokédex, a battle closed mid-fight and continued, each owner's human-run step the earlier entries left (a Beast Boost Ultra Beast raising a stat after a knockout, Knock Off's whole description in the summary, no wing or power item in a mart, "Una megapiedra" in the reward menu, a capped Pokémon gaining no experience) seen on the real screens with a screenshot kept, a sync online and one after playing offline.
- [ ] Meet in play what the entries of 2026-12-15 and 2026-12-16 saw only with a badge, a fight or the credits set by eval or stood in ([Package Design](../../pkmn/games/z/explanation/package-design.md) → Gym Rewards, El Arma Definitiva's Rewards, The Cup's PC, The Round's PC): a gym won and its egg, from 0 to the window's highest, hatched and evolved by play; that PC submitted for the round and the round's team built from it on the site; a death in one of El Arma Definitiva's fights and one between tries; the five eggs after the fifth fight and the three at the credits; a Poké Ball refused after the credits; and the cup's PC submitted with the first of those two alive again and the second still dead.
- [ ] Read the game's and the bridge's logs of the whole run for any error or message box; fix what the package caused, with a `z check` for each fix, and queue what it did not.
- [ ] List in Package Design what the run could not reach, by the behaviour it belongs to, as its "Not seen" notes do (it has no Not Yet Checked section), and say so in the rulebook's "Mostly not yet seen in game" paragraph.

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; the whole `z check` passing at the credits and after a reload there; no error in the run's logs.
- Human-run: the owner plays the first two gyms on a downloaded build and meets no error.
- Reuse: the harness's driving and snapshots ([How to Run the Harness](../../pkmn/games/z/how-to/run-the-harness.md)); every `z check` the package has.
- Neighbors: Añil's `anil check` groups.
- Forbidden: a check passed by eval where the entry says in play; a test file or test runner (the repository has none: a change is checked by running it).

**Touches:** `pkmn/games/z/`, `docs/pkmn/games/z/`, `docs/pkmn/series/2/reference/rules.md`
**After:** Use up the map when a duplicate is caught; Show every PC at any time across the whole site; Stop the Day Care from giving eggs; Let a Rare Candy evolve a Pokémon at the level cap; Keep the one-hit KO moves out of the random moves; Tell the admins when a battle started and never ended; Score series 2's battles and run its cup on the site; Give a player an item or a Pokémon from the admin page; Gate a series behind a rules exam; Write series 2's base exam questions; Keep the site's damage calc off series 2's teams; Show every series' rules on its rules page alone
**Needs the author:**
- The run plays on the hidden Sync test series on production, so it waits for the owner to deploy the site, upload the game zip `z release` builds from that commit, and set that series up as series 2 will be. Is it ready?
- Two open questions in the backlog would change the package the run plays, and the rulebook: [does a rematch after a new badge keep the trainer's earlier team](../backlog.md#pkmngamesz-does-a-rematch-after-a-new-badge-keep-the-trainers-earlier-team), where the rulebook says the same team on every rematch and the package draws a new one, and [should maps that share a name share one capture](../backlog.md#pkmngamesz-should-maps-that-share-a-name-share-one-capture). Are they answered before the run, or does it play the package as built?

## Set the package version back to 1 before the real series 2 starts

The owner's reminder of 2026-12-16: the version counts up while the package is built and tested, and the real series 2 starts at v1. A game updates only to a package newer than its own, and the site refuses uploads below the minimum an admin sets, so a test game left on a higher version would not take v1 by itself.

**Do:**
- [ ] When the owner says series 2 is about to start, and after the last package change, set `VERSION` to 1 in `pkmn/games/z/src/z/package/sources.py`, and the version the docs name ([How to Install the Game](../../pkmn/games/z/how-to/install-the-game.md)).
- [ ] Build that release, and check in the code and on the site that no minimum version above 1 is set for series 2 and that the players start from a fresh download, not a test game.

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; the window's title reads "Pokémon Z Randomlocke v1".
- Human-run: the owner uploads the v1 zip and a fresh download syncs.
- Reuse: `z release`.
- Neighbors: the Sync test series, whose games stay on the higher version.
- Forbidden: the version lowered before the owner says so; a package change after it without raising it again.

**Touches:** `pkmn/games/z/src/z/package/sources.py`, `docs/pkmn/games/z/how-to/install-the-game.md`
**After:** Play series 2's package through the whole game; Show the series' settings in the game, in an "En Braile" section
**Needs the author:**
- Is series 2 about to start, with no package change left to make?

## Show the series' settings in the game, in an "En Braile" section

The owner's ask of 2026-12-15, to be built last, once the rules are settled: the game's own settings screen gains an "En Braile" section where the player reads the settings in force on their game and the shiny odds as they stand now, risen with their gyms or eggs.

**Do:**
- [ ] Add the section to Z's options screen, read only, over `ZPackage.settings`: the window and level cap at the player's badges, the strong limit, the shinies held and the cap, the wild and egg odds now (`ZShinies.threshold`) with what raises them and their best, the settings' version.

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; a `z check` case reading the section's lines at 0 and 3 badges and after a shiny.
- Human-run: the owner opens the section in game.
- Reuse: `ZShinies.threshold` and `drought`, `ZDraw.window`, `ZLevelCaps.cap`; the wording of `pkmn/site/src/rules/text.ts`.
- Neighbors: the package version, if it goes back to 1 in the same build.
- Forbidden: a setting changed from the game.

**Touches:** `pkmn/games/z/src/z/package/`, `pkmn/games/z/src/z/harness/check.py`, `docs/pkmn/games/z/`
**After:** Play series 2's package through the whole game
