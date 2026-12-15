# Series 2 — Tasks

Series 2's work after its questions were settled and the group accepted them on 2026-12-10, updated as it is worked on. **Done:** the rulebook, its points and its settings ([Series 2 Rules](../../pkmn/series/2/reference/rules.md)); the game facts behind them checked in game ([Story and Fights](../../pkmn/games/z/reference/story.md), [Shinies](../../pkmn/games/z/reference/shinies.md), [Species and Forms](../../pkmn/games/z/reference/species.md), [Mega Evolution](../../pkmn/games/z/reference/mega-evolution.md), [Items and Shops](../../pkmn/games/z/reference/items.md), [Challenge Modes](../../pkmn/games/z/reference/modes.md), [Randomizer](../../pkmn/games/z/reference/randomizer.md), [Saves](../../pkmn/games/z/reference/saves.md)), with how Z changes official species, moves and learnsets ([Changes to Official Data](../../pkmn/games/z/reference/official-data.md), [Changes to Official Learnsets](../../pkmn/games/z/reference/official-learnsets.md)); the package scoped ([Discovery → The Package's Build](discovery.md#the-packages-build)) and the rules held as settings on the site, which the package ships as its default settings file ([The pkmn Site → Series](../../pkmn/site/explanation/site.md#series), "Settings"); and the package itself, as far as Package Design's "Built so far" goes: the new game set up for series 2 with no mode menu, official Gen 7 species and move data, the fixed draw and random pools, the Nuzlocke, captures, nicknames, the strong-Pokémon limit, level caps, autosave, shops, gym rewards and shinies ([Package Design](../../pkmn/games/z/explanation/package-design.md)). The site builds each player's game with their own key at download, and an admin can revoke a key ([The pkmn Site](../../pkmn/site/explanation/site.md)), and it receives the uploads the game signs and sends after each autosave ([The pkmn Site → Games](../../pkmn/site/explanation/site.md#games), "The sync"; [Package Design → The Sync](../../pkmn/games/z/explanation/package-design.md#the-sync)). The series page shows each synced player's live PC, deaths counted from the stored events, and last sync ([The pkmn Site](../../pkmn/site/explanation/site.md)). The synced state carries each Pokémon's learnset, its TM moves, rolled in game before each save, its abilities and its bag's battle items. The live PC is hidden wherever the saves rule hides the player's latest snapshot. The team builder offers a Pokémon Z game's Mega Stones, their Showdown ids from the official data. Compare keeps its calc and matchups off a rival's team or PC in a series with settings. An admin page shows each player's game and flags uploads made on old settings. A player who loses every Pokémon stays on the map, fights nothing, and is flagged for an admin. Contrary and Harvest play as Showdown's Gen 7 does, without Z's crashes. A running game fetches the site's signed settings when the sync's answer offers a newer version, and applies them at the next quiet moment ([Package Design → The Site's Settings](../../pkmn/games/z/explanation/package-design.md#the-sites-settings)). For battle effects, Z's ability tests in its move, battler, effects and round code and its move classes 000 to 0FF are compared with Showdown's Gen 7 ([Changes to Official Data → Ability Effects](../../pkmn/games/z/reference/official-data.md#ability-effects), [Effect Classes](../../pkmn/games/z/reference/official-data.md#effect-classes)), and the package plays Gen 7's for the abilities and the critical-hit chance [Package Design → Z's Own Effects](../../pkmn/games/z/explanation/package-design.md#zs-own-effects) lists. The random abilities draw every official ability but the ten Showdown ties to their species and Wonder Guard, which Shedinja alone keeps. Wonder Guard stops a delayed Future Sight or Doom Desire that is not super effective, as Showdown's does. An admin revives a player's fallen Pokémon from the admin page; the game takes it signed at its next sync, applies it once with a notice, and the feed shows it. At start, online, the game installs a newer package the site serves, every file checked against its signed hash, and restarts. The site refuses uploads from a package below the minimum an admin sets, and the game keeps its events and asks the player to restart. The game reports each trainer it beats, named by the game data's key, and the site stores it without a feed post. The game reports entering El Arma Definitiva, each Pokémon League fight won or lost with its block, and the credits, and the site stores them without a feed post. Once a series is finished, the site takes nothing more from the game, which stops sending until its next start. At a gym, Cintia's fight won (the Cámaras de Reflexión checkpoint), El Arma Definitiva and the credits the game sends its save and state, and the site keeps them as that milestone's snapshot, the first one sent kept. The site scores each player's run from the game's events with the settings' weights and shows it on the series page; the mini-boss list names each fight by its trainer type. A page open from the start shows where items lie on each map, read from the base game's data. The game sends the maps it has used by id, and the items page marks each player's used and unused maps to those who may see their state. Series 2's league plays on the group's Showdown in its own Gen 7 doubles format, chosen per series, beside series 1's presets. Series 2's league takes its round gyms, battle level and strong-Pokémon limit from the series' settings. A draft saved with a game the package plays holds series 2's settings as version 1 from that save, its rounds marked, with no button to press ([The pkmn Site → Series](../../pkmn/site/explanation/site.md#series), "Settings"). The rules page states what the game enforces from the settings, apart from the rules the players keep ([The pkmn Site → Series](../../pkmn/site/explanation/site.md#series), "The rules page"). **Left, in this order:** the player rules loaded from the repository and searchable, the rules page covering the whole package; the series gates, the rules exam with series 2's base questions and the mid-series save; the site's share (the admin's gifts, the battles' points and the cup); then the package played through the whole game. Opening series 2 on production is not queued: the owner will say when (2026-12-15). Nothing waits on the author. What is settled and the evidence behind it are in [Discovery](discovery.md); the meeting's own words are in [Discovery → The Meeting of 2026-12-10](discovery.md#the-meeting-of-2026-12-10).

## Load a series' rulebook from the repository on its admin page

The repository's `rules.md`, with the Spanish `rules.es.md` beside it, is the one source of the rules text a series shows: for series 2 its Player Rules section, whose headings go up one level on the site, and for series 1 the whole file; the site holds a copy per series that an admin loads ([Discovery → Series Gates and the Rulebook](discovery.md#series-gates-and-the-rulebook), "Where does the rulebook players read come from?"). Today an admin pastes the text into the form, and its repository links (`../../games/z/…`) lead nowhere on the site.

**Do:**
- [ ] Bundle every series' player rules text into the site at build time.
- [ ] On the series' admin page, show when the bundled rulebook differs from the series' and load it at a press, each repository link turned into a link that works on the site (a section of the same rulebook, or the repository's file on GitHub for anything else).

**Acceptance:**
- Claude-run: `npm run gate` from `pkmn/site/`; through `verify-site` as admin: a seeded series shows the difference, loads the bundled rulebook, and every link in it opens something.
- Human-run: the owner loads series 2's rulebook into its series on production after a rules change and reads it in Spanish and English.
- Reuse: the form's rules fields (`PUT /api/admin/series/<id>/rules`).
- Neighbors: "Copy from" on the admin form.
- Forbidden: a shell or cluster command as a step; a rulebook kept anywhere but the repository.

**Touches:** `pkmn/site/`, `docs/pkmn/series/2/reference/rules.es.md`, `docs/pkmn/site/`, `docs/pkmn/index.md`

## Show every series' rules on its rules page alone

The rules page, `/series/<n>/rules`, is the one place a series' rules are read ([The pkmn Site → Series](../../pkmn/site/explanation/site.md#series), "The rules page"). A series with settings already links it from its page as Rules; one without, as series 1, still draws its whole Markdown on the series page. Recommended by Claude on 2026-12-15, when the owner asked whether the page could replace that rulebook: it stays a page of its own rather than a part of the series page, since the search, the exam's links to a rule and a draft's rules each need an address, and the rules are too long to sit under the series' players and milestones.

**Do:**
- [ ] On the series page, link Rules for every series that has any and stop drawing the Markdown (`src/pages/series.tsx:92`, `:147`).
- [ ] Check that series 1's rules page reads well with no settings, its contents index included, and that old links to a rule's anchor on `/series/1` still reach the rule.
- [ ] Update The pkmn Site → Series, "The rules page", with its dated decision.

**Acceptance:**
- Claude-run: `npm run gate` from `pkmn/site/`; through `verify-site`, series 1 and a series with settings both open their rules from the series page, at desktop and 390 px, in both languages.
- Human-run: none.
- Reuse: `src/pages/series-rules.tsx`, which already answers a series with no settings.
- Neighbors: the backlog's "pkmn/site: hold series 1's rules as settings".
- Forbidden: the rules drawn in two places.

**Touches:** `pkmn/site/src/pages/`, `docs/pkmn/site/`

## Search a series' rulebook on its page

A search box on the rules page filters as one types, lists the matching sections with the match marked and jumps to them, ignoring accents, in the language shown ([Discovery → Series Gates and the Rulebook](discovery.md#series-gates-and-the-rulebook), "How is the rulebook read?").

**Do:**
- [ ] Add the box at the top of the rules page, in the browser only, over all of it: the cards of what the game enforces as well as the written rules and their context.

**Acceptance:**
- Claude-run: `npm run gate` from `pkmn/site/`; through `verify-site`: "evolucion" finds "Evolución", a match inside folded context opens it, at desktop and 390 px.
- Human-run: the owner finds the rule on Mega Stones by searching on their phone.
- Reuse: `src/components/rules.tsx`; the site's existing search field component.
- Neighbors: the header's search.
- Forbidden: a server index.

**Touches:** `pkmn/site/src/components/rules.tsx`, `pkmn/site/src/pages/series-rules.tsx`, `pkmn/site/src/rules/`, `docs/pkmn/site/`
**After:** Show every series' rules on its rules page alone

## Cover everything series 2's package does in its rulebook, with examples

The rulebook covers every behaviour of the package, as explicitly as possible, with an example wherever Gen 7 or the package acts differently from what a player expects: pure Gen 7 shown with Eviolite; Knock Off, Beast Boost, the 600 line, the one capture per map, the level caps and the rest ([Discovery → Series Gates and the Rulebook](discovery.md#series-gates-and-the-rulebook), "How much does the rulebook cover?"). Claude drafts in English and Spanish; the owner reads it and proposes corrections afterwards.

**Do:**
- [ ] Walk [Package Design](../../pkmn/games/z/explanation/package-design.md) (every package behaviour and Z's Own Effects) and [Changes to Official Data](../../pkmn/games/z/reference/official-data.md) against the rulebook; add each missing behaviour to `rules.md`, and to the rules page's cards (`pkmn/site/src/rules/text.ts`, both languages) with an example where it surprises. Split by section if it is more than one pass.

**Acceptance:**
- Claude-run: every numbered behaviour in Package Design is named by a rule (a list of each with its rule's anchor in the report); links resolve.
- Human-run: the owner reads the new rulebook and sends corrections.
- Reuse: Package Design and the reference docs as the facts; no fact restated that the docs do not hold.
- Neighbors: series 1's rulebook.
- Forbidden: a rule the package does not play; a figure the docs do not support.

**Touches:** `docs/pkmn/series/2/reference/rules.md`, `pkmn/site/src/rules/`
**After:** Load a series' rulebook from the repository on its admin page

## Gate a series behind a rules exam

The first series gate, and with it the gates themselves: an admin turns gates on or off while the series is a draft, they combine, more may come, and admins pass them ([Discovery → Series Gates and the Rulebook](discovery.md#series-gates-and-the-rulebook)). The exam: multiple-choice questions in every supported language, each linked to the rule section it teaches; every answer right to pass, retries free with each wrong answer explained and its rule shown, questions and answers shuffled; until then the series shows the player nothing but the exam, held by the API; a pass is kept, and an admin resets one player's or everyone's.

**Do:**
- [ ] The series' gates, chosen on the admin form while a draft, fixed once it starts.
- [ ] The exam's questions on the series' admin page, each refused until it has every language and a rule section.
- [ ] The exam page for a player of a series with the gate on, and the API refusing every route of that series but the exam's until they pass.
- [ ] Each player's pass on the series' admin page, with Reset for one or all.

**Acceptance:**
- Claude-run: `npm run gate` from `pkmn/site/`; through `verify-site` on a seeded series with the gate on: as Red, every route of it but the exam answers 403 and its page shows the exam; a wrong try shows the explanations, an all-right try opens the series; as admin, Reset puts Red back; a series without the gate is untouched.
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
- Claude-run: every question names an existing rule anchor; both languages present.
- Human-run: the owner takes the exam and reads every question.
- Reuse: the exam's admin page.
- Neighbors: series 1's quiz questions.
- Forbidden: a question on a rule the rulebook does not state.

**Touches:** `docs/work-in-progress/series-2/`, `pkmn/site/`
**After:** Cover everything series 2's package does in its rulebook, with examples; Gate a series behind a rules exam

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

The gardener noted on 2026-12-14 that the landed revive takes one kind only. Its table holds `kind` checked against `('revive')` and a `personal_id` and `pokemon` that are `NOT NULL` (`drizzle/0012_admin-actions.sql`, `gameAction` in `api/_lib/schema.ts`). `GAME_ACTION_KINDS`, `gameActionInput` and `syncAction` in `shared/sync.ts` allow `revive` alone. The sync ties an event to its action only for a `revive` (`api/_lib/sync.ts`). The game skips any action that is not a `revive` with an integer `personalId` (`ZActions.fetched`, `z_actions.rb:80`). So a gift widens each of those, with a migration that rebuilds `game_action` and `series_event` for their kind checks. The rulebook line needs its dated decision in `competition-format.md` (`pkmn/CLAUDE.md` → Series Rules), as the revive's had.

**Do:**
- [ ] Queue a gift of any item the game holds, or of a Pokémon built on the admin page, and deliver and apply it as a revive is. The admin picks any species and form the game holds and its level, and may also set its nature, ability, moves and shininess; what they leave blank the game makes as for any gift.
- [ ] Show each gift in the feed as an admin change; record in the rulebook that an admin may give items and Pokémon.
- [ ] Add `z check` cases for an item and for a Pokémon into a full party.

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; `npm run gate` from `pkmn/site/`; the `z check` cases; the actions driven through `verify-site`.
- Human-run: an admin gives a player an item and a Pokémon; the player's game shows both with their notices; the feed shows both.
- Reuse: the revive's queue, delivery and report.
- Neighbors: the revive ([Package Design → Admin Actions](../../pkmn/games/z/explanation/package-design.md#admin-actions), [The pkmn Site → Games](../../pkmn/site/explanation/site.md#games), "Admin actions"; `z_actions.rb`, `api/_lib/admin-game.ts`, `src/pages/admin-game.tsx`).
- Forbidden: a gift refused for breaking a series rule (the 600 line, the badge window, an owned species, the shiny cap, a banned item). The team's own checks stay: over the strong-Pokémon limit it goes to the PC, and it is nicknamed as any Pokémon is.

**Touches:** `pkmn/games/z/src/z/package/ruby/`, `pkmn/games/z/src/z/harness/check.py`, `docs/pkmn/games/z/`, `pkmn/site/api/_lib/`, `pkmn/site/shared/`, `pkmn/site/src/pages/admin-game.tsx`, `pkmn/site/src/feed/`, `pkmn/site/drizzle/`, `pkmn/site/scripts/seed.ts`, `docs/pkmn/site/`, `docs/pkmn/series/2/reference/rules.md`, `docs/pkmn/series/2/explanation/competition-format.md`, `docs/pkmn/index.md`

## Score El Arma Definitiva fight by fight

The owner's rules of 2026-12-15 ([Series 2 Rules → The Run's Points](../../pkmn/series/2/reference/rules.md#the-runs-points)): its fights give 2, 2, 2, 2, 3, 2, 2 and 5 points, and every death from the first entry to the credits costs one, at most 8 counted. Today `runPointsOf` (`pkmn/site/shared/run-points.ts`) splits `leagueBestTry` evenly and charges only a death followed by a `league` event, and the rules page and the settings form say only "Best try at El Arma Definitiva +20", which the owner found unclear.

**Do:**
- [ ] Replace `leagueBestTry` with a list of eight points, one per fight, defaulting to 2, 2, 2, 2, 3, 2, 2, 5, with a migration of the stored `series_settings` rows as `drizzle/0025` did, and `npm run default-settings`. The best try per block stays, summing the points of the fights it won.
- [ ] Charge every counted death after the first `arma` and before the credits as `leagueDeath`, up to `leagueDeathsMax`, and drop the look at the next event.
- [ ] Word it as the rulebook does on the rules page and in the settings form, both languages: each fight by name with its points, the running total, that only the best try of each block counts, the deaths between tries, and a worked example. Take "the League" out of the form's labels for it (`settings-editor.tsx`).
- [ ] Take the "not on the site yet" notes out of `rules.md` and `competition-format.md`, and update The pkmn Site → The run's points and its decision.

**Acceptance:**
- Claude-run: `npm run gate` from `pkmn/site/`; through `verify-site`, the totals after 1 to 8 fights read 2, 4, 6, 8, 11, 13, 15 and 20, a death between tries costs a point, a ninth death none, and a stored settings version from before opens in the form.
- Human-run: the owner reads the rules page and the settings form and understands the scoring from them alone.
- Reuse: `LEAGUE_TRAINERS`; the settings' per-gym level caps control.
- Neighbors: the death threshold.
- Forbidden: a fight's points in code.

**Touches:** `pkmn/site/`, `pkmn/games/z/src/z/package/default_settings.json`, `docs/pkmn/`

## Give a reward for each fight won in El Arma Definitiva

The owner's rule of 2026-12-15 ([Series 2 Rules → Eggs](../../pkmn/series/2/reference/rules.md#eggs)): an egg per fight, five when the first five are beaten and three at the credits, each once a save, and what each fight gives set by an admin.

**Do:**
- [ ] A setting holding each fight's reward, one bundle of parts per fight or none, defaulting to an egg each, edited on the form beside the gym rewards, with a migration of the stored rows and `npm run default-settings`.
- [ ] In the package, give fights 1–5's rewards without a choice once the player is free after fight 5 (map 492), and 6–8's once they are free after the credits, keeping what was paid in the save. A part that cannot be given is skipped and logged.
- [ ] State it on the rules page as what the game enforces, from the setting, in both languages.
- [ ] Add the `z check` cases, raise the package version, take the "not in the package yet" notes out of `rules.md` and `competition-format.md`, and update Package Design.

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; `npm run gate` from `pkmn/site/`; `z check` cases where beating fight 5 gives five eggs, a loss at fight 4 and one at fight 7 give none, the credits give three, nothing is given twice after a reload, a full party sends the eggs where a gym reward's go, and a changed setting changes what is given.
- Human-run: none.
- Reuse: `ZRewards` and the gym rewards' bundle editor and checks (`shared/series-settings.ts`).
- Neighbors: the egg shiny odds and the bonus egg of a shiny hatch.
- Forbidden: a fight paid twice in a save.

**Touches:** `pkmn/games/z/src/z/package/`, `pkmn/games/z/src/z/harness/check.py`, `pkmn/site/`, `docs/pkmn/`

## Submit the cup's PC from the game's menu

The owner's rule of 2026-12-15 ([Series 2 Rules → The cup](../../pkmn/series/2/reference/rules.md#the-cup)): after the credits the game sends nothing and refuses captures, until the player, their eggs hatched and their PC prepared, submits it. The game then revives those that died in El Arma Definitiva's 8 fights, saves, and sends that save as Epílogo's. Today the credits' autosave is itself kept as Epílogo's snapshot (`MILESTONE_KINDS`, `z_sync.rb:5`), the site refuses any later one for that milestone (`kept: false`, `api/_lib/sync.ts`), the game goes on sending until the series is finished, and nothing records in which battle a Pokémon died.

**Do:**
- [ ] When a Pokémon dies in one of the 8 fights (`ZSync.league_fight`), keep the fight's number on it beside `z_dead` and send it with that Pokémon in the state. An admin's revive clears it.
- [ ] The `credits` event still reaches the site and ends the scoring, but takes no snapshot. After it the game sends no event and no state of its own accord; events held from before it still go. Settle from the code how an admin's action and a package update reach a game past the credits, and record it.
- [ ] Add a setting, on by default, that blocks captures after the credits, on the series' admin form while it is a draft and after, with a migration of the stored rows and `npm run default-settings`. While it is on the game refuses Poké Balls after the credits and says why; the rules page states it as enforced, in both languages, only while it is on.
- [ ] Add an option to the game's Pokémon menu (the pause menu), built so that the rounds' entry below uses the same one, shown from the credits on and staying after a submit. Its wording at the endgame is dramatic, the option and its messages both, while still saying that it sends the PC for the cup; put the Spanish texts in the report for the owner: it reminds the player to hatch and evolve first, asks to confirm, revives the marked Pokémon with no event and no death taken off the count, saves, sends the save and the state, and says whether the site took them, offline included.
- [ ] On the site, keep the submitted one as Epílogo's snapshot, a later submit replacing it until the cup starts and refused after with a message the game shows, and show on the series page and to admins who has submitted.
- [ ] Add the `z check` cases, raise the package version, take the "not yet" notes out of `rules.md` and `competition-format.md`, state on the rules page what the game enforces here, and update Package Design → The Sync and The pkmn Site → Milestones.

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; `npm run gate` from `pkmn/site/`; `z check` cases where the option is absent before the credits and there after them; a Poké Ball after the credits is refused, and allowed with the setting off; a death after the credits sends nothing; a submit revives one dead in a finale fight and not one dead between tries, and lands at Epílogo with an egg hatched after the credits in it; a second submit replaces it, and one after the cup starts is refused; one made offline says so and can be made again.
- Claude-run: through `verify-site`, the capture setting is on a draft's form and the rules page follows it.
- Human-run: the owner submits a PC from the menu and sees it on the site.
- Reuse: the milestone upload (`keep_milestone`, `start_milestone`, `keepGameMilestone`); `ZNuzlocke.revive`; the captures' Poké Ball refusal (`z_captures.rb`).
- Neighbors: El Arma Definitiva's snapshot, kept from the first entry; a finished series, which takes nothing.
- Forbidden: a PC sent after the credits without the player asking.

**Touches:** `pkmn/games/z/src/z/package/`, `pkmn/games/z/src/z/harness/check.py`, `pkmn/site/`, `docs/pkmn/`
**After:** Give a reward for each fight won in El Arma Definitiva

## Submit a round's PC from the same option

The owner's rule of 2026-12-16 ([Series 2 Rules → The league](../../pkmn/series/2/reference/rules.md#the-league)): after a round's gym the player submits the round's PC from the game's menu, so that the gym's egg can hatch and evolve first. Today the round uses the snapshot the game sends at the gym, taken right after the reward, with the egg unhatched and so left out of the state. The two stay apart: no snapshot is rewritten or filled in from the live PC.

**Do:**
- [ ] Show the endgame's menu option from a round gym's badge until the next badge, or the first entry to El Arma Definitiva after gym 12, worded plainly here ("Enviar PC para la jornada"). It reminds the player to hatch and evolve, asks to confirm, saves, sends the save and the state, and says whether the site took them. It revives nobody. The game learns which gyms are rounds from the site, since the milestones' marks hold them and the settings do not.
- [ ] On the site, keep it as a snapshot of its own for the round, between the round's gym and the next milestone ("Jornada 2"), a later submit replacing only it; refuse one once the player's team for the round is locked, with a message the game shows. Settle from the code whether it is a milestone of its own, and how the saves rule, the level cap and the journey count it; no admin makes it by hand.
- [ ] Build the round's team from the submitted PC, or the gym's when there is none. A team begun on the gym's PC and not locked moves to the submitted one, and a member no longer alive in it is dropped with a note.
- [ ] Add a setting, on by default, for submitting in the rounds, with a line on the form saying what it does and what happens when it is off, a migration of the stored rows and `npm run default-settings`. The rules page explains it as enforced, in both languages: when the option shows, until when, which PC counts, and an example of a gym's egg hatched, evolved and played.
- [ ] Add the `z check` cases, raise the package version, take the "not in the package yet" note out of `rules.md` and `competition-format.md`, and update Package Design → The Sync and The pkmn Site → Milestones and League.

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; `npm run gate` from `pkmn/site/`; `z check` cases where the option is absent after gym 5, there after gym 6 and gone after gym 7, and absent with the setting off; a submit after hatching a gym's egg holds the hatched Pokémon, and the gym's snapshot is unchanged byte for byte; through `verify-site`, the round's team offers the submitted PC, a player who submitted none gets the gym's, and a submit after the lock is refused.
- Human-run: the owner beats a round's gym, hatches its egg, submits from the menu and picks that Pokémon for the round.
- Reuse: the option and upload of "Submit the cup's PC from the game's menu"; `learnableMoves`, whose cap is the next gym's for both PCs.
- Neighbors: series 1's rounds, which keep the gym's save.
- Forbidden: a PC made of two saves; the gym's snapshot changed.

**Touches:** `pkmn/games/z/src/z/package/`, `pkmn/games/z/src/z/harness/check.py`, `pkmn/site/`, `docs/pkmn/`
**After:** Submit the cup's PC from the game's menu

## Score series 2's battles and run its cup on the site

The rulebook gives 10 points per league match won and 2 per game won, 30, 20 and 10 to the cup's champion, finalist and semifinal losers, seeds the cup by points at the end of the league, crowns the points leader after the cup, and plays the cup with one six locked at its start from the PC submitted at Epílogo, four brought, no bans ([Series 2 Rules → The Cup](../../pkmn/series/2/reference/rules.md#the-cup), [The Battles' Points](../../pkmn/series/2/reference/rules.md#the-battles-points)); the settings hold those weights (`matchWin`, `gameWin`, `cupChampion`, `cupFinalist`, `cupSemifinal`). The site's league and cup are series 1's (`shared/league.ts`: `POINTS_PER_WIN` 1, `CUP_TEAM_SIZE` 8, `CUP_BROUGHT` 6, bans), no entry reads those weights or adds the two halves, and Discovery → The Package's Build ("The site's share") does not list them.

The game's credits snapshot lands at the milestone after the `league` mark (Epílogo, named Hall of Fame until 2026-12-15), while the cup builds its teams from the milestone marked `tournament` (`tournamentSheets`, `pkmn/site/api/_lib/cup.ts`), so series 2's cup has to read Epílogo's snapshot, or the latest PC the site holds for a player who submitted none (noted by the queue, 2026-12-15). The strong limit from the settings holds round teams only: `lockNeeds` in `shared/league.ts` returns the full size for a cup team, and the lock route checks `strongPerTeam` only for a round team ([Team Builder](../../pkmn/site/explanation/team-builder.md), `POST /api/teams/<id>/lock`). The rulebook holds the cup's six to it too (`rules.md:121`) (noted by the gardener, 2026-12-15).

**Do:**
- [ ] Add the cup's six and four to the settings structure, run `npm run default-settings` and list them in the rulebook's Settings (owner, 2026-12-11).
- [ ] Where series 2's league pages and player profiles say "Pokémon League" (`src/pages/league.tsx`, `src/league/tries.tsx`, `src/league/try-dialog.tsx`, `src/pages/player-profile.tsx`, `api/_lib/league.ts`), say El Arma Definitiva; series 1 keeps its Pokémon League (owner, 2026-12-15).
- [ ] A submitted PC has those that died in El Arma Definitiva's 8 fights alive already. For a player who submitted none, let them be picked too, read from the fight's number their PC carries, and no other dead one.
- [ ] Ties as the rulebook has them: the final points' shared win, and the cup's seeding by the league match between the tied, then fewer deaths, then a draw ([Series 2 Rules → The cup](../../pkmn/series/2/reference/rules.md#the-cup)).
- [ ] Series 2's battles' points from its matches and cup with the settings' weights, each player's run, battles and total points on the series page, the cup seeded by the total, and series 2's cup as the rulebook has it.

**Acceptance:**
- Claude-run: `npm run gate` from `pkmn/site/`; driven through `verify-site` on seeded matches and a cup.
- Human-run: the owner checks a player's total against a hand count.
- Reuse: `standings` and the cup in `shared/league.ts` and `api/_lib/cup.ts`; the run's points.
- Neighbors: series 1's league and cup.
- Forbidden: a weight in code instead of the settings; series 1's points or cup changed.

**Touches:** `pkmn/site/`, `docs/pkmn/site/`, `pkmn/games/z/src/z/package/default_settings.json`, `docs/pkmn/series/2/reference/rules.md`, `docs/pkmn/index.md`
**After:** Score El Arma Definitiva fight by fight; Submit the cup's PC from the game's menu

## Use up the map when a duplicate is caught

The owner's rule of 2026-12-15 ([Series 2 Rules → Nuzlocke](../../pkmn/series/2/reference/rules.md#nuzlocke)): a duplicate that is caught uses up its map, and one fled, beaten or lost to leaves it free. Today `ZCaptures.finish` (`z_captures.rb`) marks the map only when a wild Pokémon of kind `counts` was in the battle, whatever the battle's decision, so a caught duplicate leaves it free and the player can go on catching there.

**Do:**
- [ ] Mark the map used when the battle ends in a catch (decision 4) of a Pokémon judged a duplicate. A caught shiny or fixed legendary encounter still leaves it free.
- [ ] Add the `z check` cases, and raise the package version as a package change does.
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
- [ ] When a save loads with its mark still there, send the site an event with it, once, and clear it. Tie the mark to its save slot.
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

## Show every PC at any time in an open series

The owner's decision of 2026-12-15 ([Competition Format → Decisions](../../pkmn/series/2/explanation/competition-format.md#decisions)): series 2 is all open, so no PC is ever hidden. An open round and an open cup already hide nothing of their own, but `savesSeen` (`pkmn/site/shared/league.ts`) still hides, in open and closed rounds alike, a player's snapshots past the round the reader's own saves have reached, and from someone outside the series until every player gets there; `liveSeen` hides the live PC with them, and `leagueSeen` the tries' Pokémon.

**Do:**
- [ ] Give a series a way to be all open, and in one show every snapshot, live PC and League try to every reader who may see the series. Series 2 is; series 1 keeps its rule. Settle from the code whether it is a switch on the admin form or follows from what the series already holds, and record it.
- [ ] Check every reader of the rule: the PC page, the series page, the ability and move search, the items page's used maps, the team builder's sources, profiles, Compare and Wrapped.
- [ ] Update The pkmn Site → Snapshots, "Whose saves a reader sees" and "The live PC", and take the "not on the site yet" notes out of `rules.md` and `competition-format.md`.

**Acceptance:**
- Claude-run: `npm run gate` from `pkmn/site/`; through `verify-site`: in an open series a player with no save sees the latest PC and the live PC of one at gym 6, and in series 1's seed the old rule still hides them.
- Human-run: none.
- Reuse: `savesSeen`, `leagueSeen`, `liveSeen`.
- Neighbors: hidden test series, which stay hidden from everyone else; what a PC keeps from other readers (IVs, EVs and builds).
- Forbidden: series 1's rule changed.

**Touches:** `pkmn/site/`, `docs/pkmn/site/`, `docs/pkmn/series/2/`

## Play series 2's package through the whole game

Each package rule has its own `z check`, run mostly on a new game or a snapshot near the start; nothing has driven one save through the whole story with every hook installed together, where the package's wraps of Pokémon Z's own code meet maps, events and fights no check has reached (owner, 2026-12-11: test the modifications thoroughly before the series, as Añil had a check for each feature, [Randomlocke Design → How the Checks Run](../../pkmn/games/anil/explanation/randomlocke-design.md#how-the-checks-run)).

The owner settled on 2026-12-15 that the run targets the hidden Sync test series on production (number 99, [The pkmn Site → Series](../../pkmn/site/explanation/site.md#series), "Hidden test series"), set up exactly as series 2 will be: its rulebook loaded, its settings, its gates and its milestones, and that it waits until that series is finished being set up.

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
**After:** Use up the map when a duplicate is caught; Show every PC at any time in an open series; Stop the Day Care from giving eggs; Let a Rare Candy evolve a Pokémon at the level cap; Keep the one-hit KO moves out of the random moves; Tell the admins when a battle started and never ended; Score series 2's battles and run its cup on the site; Give a player an item or a Pokémon from the admin page; Load a series' rulebook from the repository on its admin page; Gate a series behind a rules exam; Write series 2's base exam questions; Keep the site's damage calc off series 2's teams; Show every series' rules on its rules page alone; Score El Arma Definitiva fight by fight; Give a reward for each fight won in El Arma Definitiva; Submit the cup's PC from the game's menu; Submit a round's PC from the same option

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

**Touches:** `pkmn/games/z/src/z/package/ruby/`, `pkmn/games/z/src/z/harness/check.py`, `docs/pkmn/games/z/`
