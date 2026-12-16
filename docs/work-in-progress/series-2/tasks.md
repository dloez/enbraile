# Series 2 — Tasks

Series 2's work after its questions were settled and the group accepted them on 2026-12-10, updated as it is worked on. **Done:** the rulebook, its points and its settings ([Series 2 Rules](../../pkmn/series/2/reference/rules.md)); the game facts behind them checked in game ([Story and Fights](../../pkmn/games/z/reference/story.md), [Shinies](../../pkmn/games/z/reference/shinies.md), [Species and Forms](../../pkmn/games/z/reference/species.md), [Mega Evolution](../../pkmn/games/z/reference/mega-evolution.md), [Items and Shops](../../pkmn/games/z/reference/items.md), [Challenge Modes](../../pkmn/games/z/reference/modes.md), [Randomizer](../../pkmn/games/z/reference/randomizer.md), [Saves](../../pkmn/games/z/reference/saves.md)), with how Z changes official species, moves and learnsets ([Changes to Official Data](../../pkmn/games/z/reference/official-data.md), [Changes to Official Learnsets](../../pkmn/games/z/reference/official-learnsets.md)); the package scoped ([Discovery → The Package's Build](discovery.md#the-packages-build)) and the rules held as settings on the site, which the package ships as its default settings file ([The pkmn Site → Series](../../pkmn/site/explanation/site.md#series), "Settings"); and the package itself, as far as Package Design's "Built so far" goes: the new game set up for series 2 with no mode menu, official Gen 7 species and move data, the fixed draw and random pools, the Nuzlocke, captures, nicknames, the strong-Pokémon limit, level caps, autosave, shops, gym rewards and shinies ([Package Design](../../pkmn/games/z/explanation/package-design.md)). The site builds each player's game with their own key at download, and an admin can revoke a key ([The pkmn Site](../../pkmn/site/explanation/site.md)), and it receives the uploads the game signs and sends after each autosave ([The pkmn Site → Games](../../pkmn/site/explanation/site.md#games), "The sync"; [Package Design → The Sync](../../pkmn/games/z/explanation/package-design.md#the-sync)). The series page shows each synced player's live PC, deaths counted from the stored events, and last sync ([The pkmn Site](../../pkmn/site/explanation/site.md)). The synced state carries each Pokémon's learnset, its TM moves, rolled in game before each save, its abilities and its bag's battle items. Every snapshot, submitted PC and live PC shows to everyone who may see the series, in every series. The team builder offers a Pokémon Z game's Mega Stones, their Showdown ids from the official data. Compare keeps its calc and matchups off every team of a series with settings, the reader's own included. An admin page shows each player's game and flags uploads made on old settings. A player who loses every Pokémon stays on the map, fights nothing, and is flagged for an admin. Contrary and Harvest play as Showdown's Gen 7 does, without Z's crashes. A running game fetches the site's signed settings when the sync's answer offers a newer version, and applies them at the next quiet moment ([Package Design → The Site's Settings](../../pkmn/games/z/explanation/package-design.md#the-sites-settings)). For battle effects, Z's ability tests in its move, battler, effects and round code and its move classes 000 to 0FF are compared with Showdown's Gen 7 ([Changes to Official Data → Ability Effects](../../pkmn/games/z/reference/official-data.md#ability-effects), [Effect Classes](../../pkmn/games/z/reference/official-data.md#effect-classes)), and the package plays Gen 7's for the abilities and the critical-hit chance [Package Design → Z's Own Effects](../../pkmn/games/z/explanation/package-design.md#zs-own-effects) lists. The random abilities draw every official ability but the ten Showdown ties to their species and Wonder Guard, which Shedinja alone keeps. Wonder Guard stops a delayed Future Sight or Doom Desire that is not super effective, as Showdown's does. An admin revives a player's fallen Pokémon from the admin page; the game takes it signed at its next sync, applies it once with a notice, and the feed shows it. At start, online, the game installs a newer package the site serves, every file checked against its signed hash, and restarts. The site refuses uploads from a package below the minimum an admin sets, and the game keeps its events and asks the player to restart. The game reports each trainer it beats, named by the game data's key, and the site stores it without a feed post. The game reports entering El Arma Definitiva, each Pokémon League fight won or lost with its block, and the credits, and the site stores them without a feed post. Once a series is finished, the site takes nothing more from the game, which stops sending until its next start. At a gym, Cintia's fight won (the Cámaras de Reflexión checkpoint) and the first entry to El Arma Definitiva the game sends its save and state, and the site keeps them as that milestone's snapshot, the first one sent kept. The site scores each player's run from the game's events with the settings' weights and shows it on the series page; the mini-boss list names each fight by its trainer type. A page open from the start shows where items lie on each map, read from the base game's data. The game sends the maps it has used by id, and the items page marks each player's used and unused maps to those who may see their state. Series 2's league plays on the group's Showdown in its own Gen 7 doubles format, chosen per series, beside series 1's presets. Series 2's league takes its round gyms, battle level and strong-Pokémon limit from the series' settings. A draft saved with a game the package plays holds series 2's settings as version 1 from that save, its rounds marked, with no button to press ([The pkmn Site → Series](../../pkmn/site/explanation/site.md#series), "Settings"). The rules page states what the game enforces from the settings, apart from the rules the players keep ([The pkmn Site → Series](../../pkmn/site/explanation/site.md#series), "The rules page"). El Arma Definitiva scores fight by fight, each fight's points a setting, and every death from its first entry to the credits costs a point, at most 8. Each of its fights gives a reward once, a setting, an egg by default: five when the first five are beaten and three at the credits. After the credits the game sends nothing and refuses captures, a setting, until the player submits the cup's PC from the pause menu, which revives those that died in El Arma Definitiva's 8 fights and lands at Epílogo, again until the cup starts. After a round's gym the same menu option submits the round's PC, a setting, kept as a milestone of its own, "Jornada N", beside the gym's, and the round's team is built from it. An admin loads a series' rulebook from the repository, bundled in the site by the series' number, on its admin page. Every series' rules are read on its rules page alone, linked from the series page. The rules page is searched from a box at its top. A series may be gated behind a rules exam, chosen on its draft, whose questions an admin keeps on its page; until they pass, its players see nothing of it but the exam. A manual series may ask a player added after it started for their save, or to say they start from the beginning, before they enter; an admin sees which and when, and can reset it. An admin gives a player any item or Pokémon the game holds from the player's game page; it arrives as a revive does and the feed shows it. Series 2's league scores each player's run, battles and total with the settings' weights, seeds the cup by the total and shares the win on a tie. Its cup teams come from the PC submitted at Epílogo, or the latest the site holds with those that died in El Arma Definitiva's 8 fights alive, and hold to the strong limit. The cup is played with six, four brought and no bans, the two numbers settings. Its league shows each player's best try of El Arma Definitiva's eight fights from the game's events, with no tries to log and no eggs. A battle that started and never ended is told to the admins alone, on the player's game page. No random move is a one-hit KO one, a Rare Candy evolves a Pokémon at the level cap, the Day Care gives no eggs, and the pause menu shows series 2's level cap. **Left, in this order:** the rulebook's short rule that battles follow Gen 7; the rulebook and its page brought level with what landed on 2026-12-16; series 2's base exam questions; the owner's answers on a reset exam pass and what of a rival's PC shows; what the admins are told of a game closed after a battle ends; `z check` made to run on a save late in the story; then the package played through the whole game, the game's "En Braile" section, and last the version back to 1. Opening series 2 on production is not queued: the owner will say when (2026-12-15). The play-through waits for the owner to deploy the site and the package, and the version's return to 1 for series 2 to be about to start. What is settled and the evidence behind it are in [Discovery](discovery.md); the meeting's own words are in [Discovery → The Meeting of 2026-12-10](discovery.md#the-meeting-of-2026-12-10).

## Say in series 2's rulebook that battles follow Gen 7, with its exceptions

The owner's decision of 2026-12-16 ([Discovery → Series Gates and the Rulebook](discovery.md#series-gates-and-the-rulebook), "How much does the rulebook cover?"): the rulebook does not list how Gen 7's moves, abilities, items and statuses behave, since a player can look each up in a source such as WikiDex. It says that battles follow Gen 7 and what does not. It replaces covering every battle effect one by one, which is written on the local branch `wq/cover-battles-2` (over `wq/cover-battles`) and is not to be merged; the branch stays as a source.

**Do:**
- [ ] State one short rule in `rules.md` and on the rules page, both languages: battles follow Gen 7, so look up a move or ability as it is in the seventh generation, since a source may show the latest games first; with one or two examples, Knock Off and Beast Boost the owner's.
- [ ] Read the branch's text and [Package Design](../../pkmn/games/z/explanation/package-design.md) → Z's Own Effects for what plays otherwise than Gen 7 and a player would notice, and state only those.

**Acceptance:**
- Claude-run: `npm run gate` from `pkmn/site/`; the rules page driven through `verify-site` in both languages; the report lists each exception with its source, or says that there is none.
- Human-run: the owner reads the new lines.
- Reuse: the Abilities and moves card; the game box's line that stats, types, abilities and moves are Gen 7's.
- Neighbors: the Evolutions card, which already states Pokémon Z's own levels.
- Forbidden: the branch merged; a Gen 7 behaviour restated beyond the examples.

**Touches:** `docs/pkmn/series/2/reference/rules.md`, `pkmn/site/src/rules/`, `docs/pkmn/site/`

## Write series 2's base exam questions

The pregenerated base set for series 2, focused on teaching its most important rules ([Discovery → Series Gates and the Rulebook](discovery.md#series-gates-and-the-rulebook), "What is the exam?"), in Spanish and English, each linked to its rule section, entered so an admin can add more.

**Do:**
- [ ] Draft the questions from the covered rulebook and enter them into series 2's exam; say in the report where the base set is kept and how a new series picks it up.

**Acceptance:**
- Claude-run: every question names an existing section of the series' rules page, a card (`CARD_IDS`, `shared/series-rules.ts`, the anchor `rule-<card>` in both languages) or a heading of the loaded Player Rules, whose anchor differs by language; both languages present.
- Human-run: the owner takes the exam and reads every question.
- Reuse: the exam's admin page.
- Neighbors: series 1's quiz questions.
- Forbidden: a question on a rule the rulebook does not state.

**Touches:** `pkmn/site/`, `docs/pkmn/site/`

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

**Touches:** `pkmn/site/api/_lib/sync.ts`, `pkmn/site/api/_lib/access.ts`, `docs/pkmn/site/explanation/site.md`
**Needs the author:**
- While a player has to take the exam again, does the site go on taking what their game sends, the PC they submit included, or refuse it until they pass?

## Keep a Pokémon above 600 that an admin gives out of every team

An admin may give a Pokémon above 600 base stat total, the rulebook says, and it also says "Nothing above 600 base stat total in any team", in the story or among the players ([Series 2 Rules → Strong Pokémon](../../pkmn/series/2/reference/rules.md#strong-pokémon)). Nothing holds the second once the first has happened: the strong limit counts only from `strongFrom` to `catchMax`, in the game (`strong?` in `z_strong.rb`) and on the site (`isStrong` in `shared/league.ts`), so a gifted Pokémon of 680 counts as none, stays in the party beside two strong ones, and locks into a round's or the cup's team. Until gifts landed on 2026-12-16 no such Pokémon could be had.

The owner's answer of 2026-12-16: it may not be played. It stays in the PC, never in a team, in the story, the league or the cup; if an admin finds a case for an exception, the package is changed then ([Competition Format → Decisions](../../pkmn/series/2/explanation/competition-format.md#decisions)).

**Do:**
- [ ] In the package, send a given Pokémon above `catchMax` to the PC, with a message that says why, and keep it out of the party every way one gets in (the PC, the Day Care, an evolution into one), as the strong limit's third Pokémon is.
- [ ] On the site, refuse it in a round's and the cup's team, at the lock and at the cup's start.
- [ ] Say it on the rules page, in both languages, and take the "not in the package yet" notes out of `rules.md` and `competition-format.md`.

**Acceptance:**
- Claude-run: the gates of `pkmn/site/` and `pkmn/games/z/`; a Pokémon above 600 given on the local site, in the party, in a round team and in a cup team, kept in the PC and refused in each team.
- Human-run: none.
- Reuse: `ZStrong`; `isStrong` and the two places a league team is held to the limit.
- Neighbors: a Mega Evolution, which counts as its base form; trainers, who may exceed 600.
- Forbidden: what an admin may give narrowed; a switch or an exception for one player, which the owner will ask for if a case comes.

**Touches:** `pkmn/games/z/src/z/package/`, `pkmn/games/z/src/z/harness/check.py`, `pkmn/site/`, `docs/pkmn/`

## Hold the cup until every player has submitted their PC, and post each submit in the feed

The owner's answer of 2026-12-16 ([Competition Format → Decisions](../../pkmn/series/2/explanation/competition-format.md#decisions)): after El Arma Definitiva nothing is uploaded by itself, and whatever happens from then on, an admin's revive or gift included, reaches the cup only when the player submits their PC, which is their responsibility. A player who cannot beat it may submit too, from their first entry, and that ends their run: no more tries, no more points. So the cup waits until every player has confirmed they are ready with their submit, and a submit shows in the feed.

Today the game already sends no PC after the credits on its own ([Package Design → The Cup's PC](../../pkmn/games/z/explanation/package-design.md#the-cups-pc)). But the cup starts without a player's submit, on a stand-in made of their latest PC (`standInFor`, `latestPc` and `startCup` in `api/_lib/cup.ts`); a submit posts nothing in the feed, only a line on the series page; and after a revive past the credits the player's game page still lists the Pokémon as fallen, with Revive to press again (`api/_lib/admin-game.ts` reads it from the last state the site holds).

**Do:**
- [ ] Refuse to start the cup while any of its players has not submitted their PC, naming who is missing, and show on the cup's page who is ready.
- [ ] Post each cup submit in the feed as a kind of its own, a later one included.
- [ ] In the package, show the cup's submit from the first entry to El Arma Definitiva. Before the credits it warns that the run ends there, asks twice, and once the site has taken the PC does what the credits do: the fights cannot be entered again, captures are refused and nothing is sent but a later submit. Settle from the code how the site scores it (the run closed at that submit) and how it stands beside the round's option after gym 12, and record it.
- [ ] Take out the stand-ins and what only served them. Someone who never enters El Arma Definitiva is left off the cup by the admin, who already picks who enters.
- [ ] On the admin's page, show a revive or gift applied after the player's last submit as not in their cup PC yet, in place of the Pokémon still fallen.
- [ ] Bring the rules page in line in both languages, which says the option shows after the credits, and take the "not built yet" notes out of `rules.md` and `competition-format.md`. The Player Rules say it already.

**Acceptance:**
- Claude-run: the gates of `pkmn/site/` and `pkmn/games/z/`; through `verify-site`: the cup refused with one player missing and started once they submit; each submit in the feed; a revive and a gift applied past the credits shown as pending until the next submit; `z check` cases where a player who has entered and not won submits, and can then neither enter the fights again nor score.
- Human-run: none.
- Reuse: `submitPc` in `api/_lib/ingest.ts`; the feed's own kinds (`shared/feed.ts`); `z check submit` and `admin-gifts`.
- Neighbors: a round's submit, which keeps the gym's PC when there is none; series 1's cup.
- Forbidden: a PC sent after the credits without the player asking.

**Touches:** `pkmn/site/`, `pkmn/games/z/src/z/package/`, `pkmn/games/z/src/z/harness/check.py`, `docs/pkmn/`

## Settle what of a rival's PC the players' rules call public

The Player Rules say "Every player's PC is public, with everything in it" ("con todo lo que tiene"). The site shows every PC at any time, but a Pokémon's IVs, EVs, stats, nature, current ability and known moves only to its player and the admins ([The pkmn Site → Snapshots](../../pkmn/site/explanation/site.md#snapshots), "Whose saves a reader sees"; [Team Builder → Stored Teams](../../pkmn/site/explanation/team-builder.md#stored-teams)). A player who opens a rival's PC after reading the rule finds those missing. The meeting asked for everything, "como ahora", when the IVs, EVs and builds were already hidden.

**Do:**
- [ ] Record the answer, dated, and change the rule's words in both languages, or what series 2's PCs show.

**Acceptance:**
- Claude-run: `npm run gate` from `pkmn/site/`; a rival's PC opened through `verify-site` shows what the rule says, in both languages.
- Human-run: none.
- Reuse: `api/_lib/spreads.ts`.
- Neighbors: series 1's PCs; the teams hidden in a closed round or cup.
- Forbidden: a hidden league team shown.

**Touches:** `docs/pkmn/series/2/`, `docs/pkmn/site/`, `pkmn/site/`
**Needs the author:**
- Does the rule say that IVs, EVs and the build in use stay private, or does the site show them in series 2?

## Catch a game closed after a battle ends and before its autosave

Found on 2026-12-16 while building the battle mark. The mark is deleted when the battle returns its result ([Package Design → The Battle Mark](../../pkmn/games/z/explanation/package-design.md#the-battle-mark)), but the autosave waits for the map to be idle ([The Autosave](../../pkmn/games/z/explanation/package-design.md#the-autosave)). While a trainer's last lines or a blackout's message show, there is no mark and no save yet, so closing the game there loads the save from before the battle: a death or a loss is undone and no admin is told. Seen in game on a lost wild battle: the mark was gone and the blackout's message was up before any autosave.

**Do:**
- [ ] Keep the mark until the battle's autosave is written, for a battle that makes one due, and say in its event whether the battle had ended and how.
- [ ] Show an admin that difference on the player's game page, and extend `z check battle-mark` and Package Design.

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; `npm run gate` from `pkmn/site/`; a game closed during a blackout's message sends one event at the next load, and one closed after the autosave sends none.
- Human-run: none.
- Reuse: `z_battle_mark.rb`; `ZAutosave.save`.
- Neighbors: a battle that makes no save due; the total wipe's message.
- Forbidden: a penalty applied by itself; a mark left by a battle whose autosave was written.

**Touches:** `pkmn/games/z/src/z/package/`, `pkmn/games/z/src/z/harness/check.py`, `docs/pkmn/games/z/`, `pkmn/site/`, `docs/pkmn/site/`
**Needs the author:**
- Should a game closed after a battle has ended, but before its autosave, be told to the admins too? Recommended: yes, since it undoes a death or a loss just as a close mid-battle does. The alternative is to leave it to the players' rule.

## Let the whole `z check` run on a save late in the story

The play-through runs the group `newgame` at each gym and milestone, and at the credits. Those checks were written for a game near its start, and some cannot pass there whatever the package does (read in `pkmn/games/z/src/z/harness/check.py` by the gardener, 2026-12-16): `autosave` stops with "every badge is held: the check sets one more"; `strong-party` expects a `capture` event of each catch, which the game does not raise past the credits; `captures` expects a shiny's Poké Ball to be allowed, which the credits refuse; and `nuzlocke`, `captures`, `nicknames` and `autosave` need free places in the party. With the player's key in the working copy `league-rewards` refuses to run, and the others do not: `autosave` lets a Pokémon faint and loses to a trainer, and each autosave sends what happened, so that death and that blackout would count in the series being played ([How the Checks Run](../../pkmn/games/z/explanation/package-design.md#how-the-checks-run)).

**Do:**
- [ ] Run `newgame` on a throwaway copy of a package save with a full party, at 12 badges and then past the credits, with no `z_player.json`, and make each check that fails for where the save is set up its own start and put it back.
- [ ] Keep the checks that raise events from running with a player's key in the working copy, as `league-rewards` does, and write in How to Run the Harness how to check a save being played: on a copy of it, with `z_player.json` out of the working copy.

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; `newgame` passing on that copy at 12 badges, past the credits and after a reload there, and still on a new game past the carriage; refused, with nothing sent, while `z_player.json` is there.
- Human-run: none.
- Reuse: each check's own set-up and put-back; `league-rewards`' refusal; `z run --save`.
- Neighbors: the checks that write their own `z_player.json` for the local site; `abilities`' unsteady Relic Song case ([Backlog](../backlog.md#pkmngamesz-make-z-check-abilities-relic-song-check-steady)).
- Forbidden: a check's expectation loosened or a case dropped to make it pass; the package changed for a check.

**Touches:** `pkmn/games/z/src/z/harness/check.py`, `docs/pkmn/games/z/`

## Run the game's checks on several copies at once

The owner's ask of 2026-12-16. A round of the group `newgame` takes about 5 minutes, and a change is checked at several points of the story (a new game, 12 badges, past the credits, after a reload), one after another on one game: that day's entry on late saves launched the game more than 30 times in two hours. Nothing in the harness asks for one game: the working copy, the data root and the port each have their setting (`Z_GAME_DIR`, `Z_DATA`, `Z_BRIDGE_PORT`), the lock file is the data root's, and a game is stopped by its process or its folder ([Runtime Design → Data Root and Settings](../../pkmn/games/z/explanation/runtime-design.md#data-root-and-settings)). A game takes about 260 MB of memory and little CPU; a working copy is 0.9 GB.

**Do:**
- [ ] One command that runs rounds side by side, each on a working copy, data root and port of its own: given the starts to check (a new game, a save, a snapshot, a reload), it installs the same package on as many copies as it is told, copies each start in, runs its round, stops its game and prints one result per start. The copies stand beside `Pokemon Z-enbraile-2` under names of their own; the owner's `Pokemon Z-enbraile` is never one.
- [ ] Split one round's checks between copies too, if the first part shows it pays: `abilities` alone takes about half of it, so it bounds the round unless it is split.
- [ ] Keep one at a time what shares something outside the copy: the checks that use the local site's player and series, and `draw-reload` after its `draw`.
- [ ] Write it in How to Run the Harness and Runtime Design, with how many copies paid off here, and replace there whatever says one game runs at a time.

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; the same starts run one after another and side by side, with the same results and both times in the report; one start made to fail shows as failed and stops no other; no game and no lock left after a run, an interrupted one included.
- Human-run: none.
- Reuse: `z.settings.Settings`; `z install --harness`; `harness/launch.py`; `expand` and `run_checks` in `harness/check.py`.
- Neighbors: Añil's harness, which this does not touch; the play-through, which checks the save at each gym.
- Forbidden: a check's expectation loosened or a case dropped to go faster; a game stopped that the command did not start; a test runner.

**Touches:** `pkmn/games/z/src/z/`, `docs/pkmn/games/z/`
**After:** Let the whole `z check` run on a save late in the story

## Play series 2's package through the whole game

Each package rule has its own `z check`, run mostly on a new game or a snapshot near the start; nothing has driven one save through the whole story with every hook installed together, where the package's wraps of Pokémon Z's own code meet maps, events and fights no check has reached (owner, 2026-12-11: test the modifications thoroughly before the series, as Añil had a check for each feature, [Randomlocke Design → How the Checks Run](../../pkmn/games/anil/explanation/randomlocke-design.md#how-the-checks-run)).

The owner settled on 2026-12-15 that the run targets the hidden Sync test series on production (number 99, [The pkmn Site → Series](../../pkmn/site/explanation/site.md#series), "Hidden test series"), set up exactly as series 2 will be: its rulebook loaded, its settings, its gates and its milestones, and that it waits until that series is finished being set up.

What that set-up meets in the code (noted by the gardener, 2026-12-16):
- **The rulebook:** the admin form offers "Load the rulebook" only to the series whose number the repository has one for (`rulebookOf`, `pkmn/site/src/series/rulebook.ts`), so series 99 is offered none. With the site as built it takes series 2's from "Copy rules from", once a series 2 on that site has loaded it, or pasted into the form by hand, again after each change to the rulebook.
- **The milestones:** the site finds a gym by the name "Gym N", the checkpoint by "Cámaras de Reflexión", El Arma Definitiva by its League mark and Epílogo as the milestone right after it (`isGym` in `shared/series.ts`, `milestoneOfEvent` in `api/_lib/sync.ts`, `epilogueOf`). Named or placed otherwise, that milestone gets no snapshot and, for a round's gym, the game shows no option to submit its PC.
- **The gates:** an exam is turned on only while the series is a draft and needs a question to start, so the base questions are entered there too; and with it on, the series answers its player nothing, the game's download included, until they pass (`holdGates`, `pkmn/site/api/_lib/access.ts`). The mid-series save is for manual series alone.

**Do:**
- [ ] Drive one new game with the harness from the title to the credits on the installed package, through every gym, the prison, El Arma Definitiva's dungeon and the Pokémon League ([Story and Fights](../../pkmn/games/z/reference/story.md)), running the whole `z check` at each gym and milestone and after a save and reload at each, always on a copy of the save with `z_player.json` out of the working copy, so that no death or blackout a check makes up reaches the series; record each session in Runtime Reference → Package.
- [ ] On the way, meet every kind of thing the package changes at least once in play, not by eval: a wild catch and a refused second one, a gift, an egg hatched, a death and a blackout, a mart, a crafting bench, a nest, a placed Mega Stone, a gym reward, a level cap reached, an evolution blocked and one allowed, a TM taught, the Advanced Pokédex, a battle closed mid-fight and continued, each owner's human-run step the earlier entries left (a Beast Boost Ultra Beast raising a stat after a knockout, Knock Off's whole description in the summary, no wing or power item in a mart, "Una megapiedra" in the reward menu, a capped Pokémon gaining no experience) seen on the real screens with a screenshot kept, a sync online and one after playing offline.
- [ ] Meet in play what the entries of 2026-12-15 and 2026-12-16 saw only with a badge, a fight or the credits set by eval or stood in ([Package Design](../../pkmn/games/z/explanation/package-design.md) → Gym Rewards, El Arma Definitiva's Rewards, The Cup's PC, The Round's PC): a gym won and its egg, from 0 to the window's highest, hatched and evolved by play; that PC submitted for the round and the round's team built from it on the site; a death in one of El Arma Definitiva's fights and one between tries; the five eggs after the fifth fight and the three at the credits; a Poké Ball refused after the credits; and the cup's PC submitted with the first of those two alive again and the second still dead.
- [ ] Meet in play what that day's later entries saw only through a check, a pass's own eval or a stood-in screen, or not at all (Package Design → The Random Pools, The Level Caps, The Day Care, The Battle Mark, Admin Actions): a Rare Candy evolving a Pokémon at the cap on the evolution scene, once let through and once stopped; the pause menu's "Nivel Máx." before and after a gym; the trainers Donato, Ginia and the Heraldo del Oro fought with none of the four one-hit KO moves, and a Rotom turned into its guillotine form on map 331; two Pokémon left at the Day Care long enough for Pokémon Z's own roll, with no egg; the game closed in the middle of a trainer's battle, and the admin's flag for it; and a revive and a gift queued on the admin page during the run and past the credits.
- [ ] Read the game's and the bridge's logs of the whole run for any error or message box; fix what the package caused, with a `z check` for each fix, and queue what it did not.
- [ ] List in Package Design what the run could not reach, by the behaviour it belongs to, as its "Not seen" notes do (it has no Not Yet Checked section), and say so in the rulebook's "Mostly not yet seen in game" paragraph.

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; the whole `z check` passing at the credits and after a reload there; no error in the run's logs.
- Human-run: the owner plays the first two gyms on a downloaded build and meets no error.
- Reuse: the harness's driving and snapshots ([How to Run the Harness](../../pkmn/games/z/how-to/run-the-harness.md)); every `z check` the package has.
- Neighbors: Añil's `anil check` groups.
- Forbidden: a check passed by eval where the entry says in play; a test file or test runner (the repository has none: a change is checked by running it).

**Touches:** `pkmn/games/z/`, `docs/pkmn/games/z/`, `docs/pkmn/series/2/reference/rules.md`
**After:** Write series 2's base exam questions; Keep a Pokémon above 600 that an admin gives out of every team; Hold the cup until every player has submitted their PC, and post each submit in the feed; Catch a game closed after a battle ends and before its autosave; Let the whole `z check` run on a save late in the story; Run the game's checks on several copies at once
**Needs the author:**
- The run plays on the hidden Sync test series on production, so it waits for the owner to deploy the site, upload the game zip `z release` builds from that commit, and set that series up as series 2 will be. Is it ready?
- Two open questions in the backlog would change the package the run plays, and the rulebook: [does a rematch after a new badge keep the trainer's earlier team](../backlog.md#pkmngamesz-does-a-rematch-after-a-new-badge-keep-the-trainers-earlier-team), where the package draws a new one, which the rulebook now states as it is, marked open, and [should maps that share a name share one capture](../backlog.md#pkmngamesz-should-maps-that-share-a-name-share-one-capture). Are they answered before the run, or does it play the package as built?

## Show the series' settings in the game, in an "En Braile" section

The owner's ask of 2026-12-15, to be built last, once the rules are settled: the game's own settings screen gains an "En Braile" section where the player reads the settings in force on their game and the shiny odds as they stand now, risen with their gyms or eggs.

**Do:**
- [ ] Add the section to Z's options screen, read only, over `ZPackage.settings`: the window and level cap at the player's badges, the strong limit, the shinies held and the cap, the wild and egg odds now (`ZShinies.threshold`) with what raises them and their best, the settings' version.

**Acceptance:**
- Claude-run: `uv run ruff check .`, `uv run ruff format --check .` and `uv run ty check` from `pkmn/games/z/`; a `z check` case reading the section's lines at 0 and 3 badges and after a shiny.
- Human-run: the owner opens the section in game.
- Reuse: `ZShinies.threshold` and `drought`, `ZDraw.window`, `ZLevelCaps.cap`; the wording of `pkmn/site/src/rules/text.ts`.
- Neighbors: the package version, if it goes back to 1 in the same build; the pause menu's "Nivel Máx.", the same cap (`ZLevelCaps`).
- Forbidden: a setting changed from the game.

**Touches:** `pkmn/games/z/src/z/package/`, `pkmn/games/z/src/z/harness/check.py`, `docs/pkmn/games/z/`
**After:** Play series 2's package through the whole game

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
