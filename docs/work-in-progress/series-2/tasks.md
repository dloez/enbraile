# Series 2 — Tasks

Series 2's work after its questions were settled and the group accepted them on 2026-12-10, updated as it is worked on. **Done:** the rulebook, its points and its settings ([Series 2 Rules](../../pkmn/series/2/reference/rules.md)); the game facts behind them checked in game ([Story and Fights](../../pkmn/games/z/reference/story.md), [Shinies](../../pkmn/games/z/reference/shinies.md), [Species and Forms](../../pkmn/games/z/reference/species.md), [Mega Evolution](../../pkmn/games/z/reference/mega-evolution.md), [Items and Shops](../../pkmn/games/z/reference/items.md), [Challenge Modes](../../pkmn/games/z/reference/modes.md), [Randomizer](../../pkmn/games/z/reference/randomizer.md), [Saves](../../pkmn/games/z/reference/saves.md)), with how Z changes official species, moves and learnsets ([Changes to Official Data](../../pkmn/games/z/reference/official-data.md), [Changes to Official Learnsets](../../pkmn/games/z/reference/official-learnsets.md)); the package scoped ([Discovery → The Package's Build](discovery.md#the-packages-build)) and the rules held as settings on the site, which the package ships as its default settings file ([The pkmn Site → Series](../../pkmn/site/explanation/site.md#series), "Settings"); and the package itself, as far as Package Design's "Built so far" goes: the new game set up for series 2 with no mode menu, official Gen 7 species and move data, the fixed draw and random pools, the Nuzlocke, captures, nicknames, the strong-Pokémon limit, level caps, autosave, shops, gym rewards and shinies ([Package Design](../../pkmn/games/z/explanation/package-design.md)). The site builds each player's game with their own key at download, and an admin can revoke a key ([The pkmn Site](../../pkmn/site/explanation/site.md)), and it receives the uploads the game signs and sends after each autosave ([The pkmn Site → Games](../../pkmn/site/explanation/site.md#games), "The sync"; [Package Design → The Sync](../../pkmn/games/z/explanation/package-design.md#the-sync)). The series page shows each synced player's live PC, deaths counted from the stored events, and last sync ([The pkmn Site](../../pkmn/site/explanation/site.md)). The synced state carries each Pokémon's learnset, its TM moves, rolled in game before each save, its abilities and its bag's battle items. Every snapshot, submitted PC and live PC shows to everyone who may see the series, in every series. The team builder offers a Pokémon Z game's Mega Stones, their Showdown ids from the official data. Compare keeps its calc and matchups off every team of a series with settings, the reader's own included. An admin page shows each player's game and flags uploads made on old settings. A player who loses every Pokémon stays on the map, fights nothing, and is flagged for an admin. Contrary and Harvest play as Showdown's Gen 7 does, without Z's crashes. A running game fetches the site's signed settings when the sync's answer offers a newer version, and applies them at the next quiet moment ([Package Design → The Site's Settings](../../pkmn/games/z/explanation/package-design.md#the-sites-settings)). For battle effects, Z's ability tests in its move, battler, effects and round code and its move classes 000 to 0FF are compared with Showdown's Gen 7 ([Changes to Official Data → Ability Effects](../../pkmn/games/z/reference/official-data.md#ability-effects), [Effect Classes](../../pkmn/games/z/reference/official-data.md#effect-classes)), and the package plays Gen 7's for the abilities and the critical-hit chance [Package Design → Z's Own Effects](../../pkmn/games/z/explanation/package-design.md#zs-own-effects) lists. The random abilities draw every official ability but the ten Showdown ties to their species and Wonder Guard, which Shedinja alone keeps. Wonder Guard stops a delayed Future Sight or Doom Desire that is not super effective, as Showdown's does. An admin revives a player's fallen Pokémon from the admin page; the game takes it signed at its next sync, applies it once with a notice, and the feed shows it. At start, online, the game installs a newer package the site serves, every file checked against its signed hash, and restarts. The site refuses uploads from a package below the minimum an admin sets, and the game keeps its events and asks the player to restart. The game reports each trainer it beats, named by the game data's key, and the site stores it without a feed post. The game reports entering El Arma Definitiva, each Pokémon League fight won or lost with its block, and the credits, and the site stores them without a feed post. Once a series is finished, the site takes nothing more from the game, which stops sending until its next start. At a gym, Cintia's fight won (the Cámaras de Reflexión checkpoint) and the first entry to El Arma Definitiva the game sends its save and state, and the site keeps them as that milestone's snapshot, the first one sent kept. The site scores each player's run from the game's events with the settings' weights and shows it on the series page; the mini-boss list names each fight by its trainer type. A page open from the start shows where items lie on each map, read from the base game's data. The game sends the maps it has used by id, and the items page marks each player's used and unused maps to those who may see their state. Series 2's league plays on the group's Showdown in its own Gen 7 doubles format, chosen per series, beside series 1's presets. Series 2's league takes its round gyms, battle level and strong-Pokémon limit from the series' settings. A draft saved with a game the package plays holds series 2's settings as version 1 from that save, its rounds marked, with no button to press ([The pkmn Site → Series](../../pkmn/site/explanation/site.md#series), "Settings"). The rules page states what the game enforces from the settings, apart from the rules the players keep ([The pkmn Site → Series](../../pkmn/site/explanation/site.md#series), "The rules page"). El Arma Definitiva scores fight by fight, each fight's points a setting, and every death from its first entry to the credits costs a point, at most 8. Each of its fights gives a reward once, a setting, an egg by default: five when the first five are beaten and three at the credits. After the credits the game sends nothing and refuses captures, a setting, until the player submits the cup's PC from the pause menu, which revives those that died in El Arma Definitiva's 8 fights and lands at Epílogo, again until the cup starts. After a round's gym the same menu option submits the round's PC, a setting, kept as a milestone of its own, "Jornada N", beside the gym's, and the round's team is built from it. An admin loads a series' rulebook from the repository, bundled in the site by the series' number, on its admin page. Every series' rules are read on its rules page alone, linked from the series page. The rules page is searched from a box at its top. A series may be gated behind a rules exam, chosen on its draft, whose questions an admin keeps on its page; until they pass, its players see nothing of it but the exam. A manual series may ask a player added after it started for their save, or to say they start from the beginning, before they enter; an admin sees which and when, and can reset it. An admin gives a player any item or Pokémon the game holds from the player's game page; it arrives as a revive does and the feed shows it. Series 2's league scores each player's run, battles and total with the settings' weights, seeds the cup by the total and shares the win on a tie. Its cup teams come from the PC submitted at Epílogo, or the latest the site holds with those that died in El Arma Definitiva's 8 fights alive, and hold to the strong limit. The cup is played with six, four brought and no bans, the two numbers settings. Its league shows each player's best try of El Arma Definitiva's eight fights from the game's events, with no tries to log and no eggs. A battle that started and never ended is told to the admins alone, on the player's game page. No random move is a one-hit KO one, a Rare Candy evolves a Pokémon at the level cap, the Day Care gives no eggs, and the pause menu shows series 2's level cap. **Left, in this order:** the rulebook covering the battles' Gen 7 data and effects; the rulebook and its page brought level with what landed on 2026-12-16; series 2's base exam questions; the owner's answers on a reset exam pass, a Pokémon given above 600, a revive or gift after the credits and what of a rival's PC shows; what the admins are told of a game closed after a battle ends; `z check` made to run on a save late in the story; then the package played through the whole game, the game's "En Braile" section, and last the version back to 1. Opening series 2 on production is not queued: the owner will say when (2026-12-15). The play-through waits for the owner to deploy the site and the package, and the version's return to 1 for series 2 to be about to start. What is settled and the evidence behind it are in [Discovery](discovery.md); the meeting's own words are in [Discovery → The Meeting of 2026-12-10](discovery.md#the-meeting-of-2026-12-10).

## Cover the battles' Gen 7 data and effects in series 2's rulebook, with examples

**Attempted twice:** 2026-12-16: everything is written on the local branch `wq/cover-battles-2` (it replaces `wq/cover-battles`; `CARD_IDS` has since moved to `shared/series-rules.ts`, where its four new cards go) and cleared by a validator but one sentence, what Magic Bounce does not send back from behind Protect (`rules.md`, and `text.ts` in both languages), corrected after the last validation round and not validated. Since what landed later that day the branch no longer merges cleanly: `enforced.tsx` conflicts in two places, its `Card` and `CARD_IDS`, and the Abilities and moves card, where the branch's side lacks the one-hit KO line (`t.moves.ohko`) that has to stay.

The second half of the rulebook's coverage ([Discovery → Series Gates and the Rulebook](discovery.md#series-gates-and-the-rulebook), "How much does the rulebook cover?"): battles play Gen 7's official data and effects where Pokémon Z has its own, so a player who knows Pokémon Z or a later generation is caught out. The run's half is covered, Eviolite included (the `evolutions` card). Knock Off and Beast Boost are this half's examples from the owner. The rules page has an Abilities and moves card (`moves` in `src/rules/enforced.tsx`), and the game's box says only that stats, types, abilities and moves are Gen 7's. The many rounding and ordering items are one rule for a player, that damage is worked out as on the group's Showdown, not one each. Claude drafts in English and Spanish; the owner reads it and proposes corrections afterwards.

**Do:**
- [ ] Walk [Package Design](../../pkmn/games/z/explanation/package-design.md)'s Official Gen 7 Data, What the Screens Show, Long Move Descriptions, Added Abilities and Z's Own Effects (items 1 to 59), and [Changes to Official Data](../../pkmn/games/z/reference/official-data.md), against the rulebook; add each missing behaviour to `rules.md`, grouped by what a player meets (status, weather and terrain, abilities, items, moves, damage), and to the rules page's cards (`pkmn/site/src/rules/text.ts`, both languages) with an example where it surprises.

**Acceptance:**
- Claude-run: every numbered behaviour of those sections is named by a rule, its own or its group's (a list of each with its rule's anchor in the report); links resolve; `npm run gate` from `pkmn/site/`, and the rules page driven through `verify-site` in both languages.
- Human-run: the owner reads the new rules and sends corrections.
- Reuse: Package Design and the reference docs as the facts; the Abilities and moves card; no fact restated that the docs do not hold.
- Neighbors: the run's cards; series 1's rulebook.
- Forbidden: a rule the package does not play; a figure the docs do not support.

**Touches:** `docs/pkmn/series/2/reference/`, `pkmn/site/src/rules/`, `docs/pkmn/site/`
**Needs the author:**
- Does the branch `wq/cover-battles-2` go in as it stands? Its open sentence reads: "Magic Bounce also sends back Spikes, Toxic Spikes, Stealth Rock and Sticky Web, and moves such as Growl to both foes. It doesn't send back a move that Protect has already stopped, and in the middle of Fly it sends nothing back." It agrees with `bounce_held?` in `z_abilities.rb`, as the run's orchestrator read it.

## Bring series 2's rulebook and rules page level with what landed on 2026-12-16

Found by the gardener on 2026-12-16, reading that day's landings side by side. Each behaviour below is built and in Package Design or The pkmn Site; what players and readers are told of it lags:
- **Gifts are on no card.** The rulebook says an admin may give any item or Pokémon ([Series 2 Rules → Nuzlocke](../../pkmn/series/2/reference/rules.md#nuzlocke)), but `pkmn/site/src/rules/text.ts` names only the revive (`nuzlocke.admin`), and its `shinies.cap` says that from the cap on "the game gives you no more", while a shiny gift is given past it.
- **The pause menu's level cap is in neither.** "Nivel Máx.: N" is the cap in force since package v18 ([The Level Caps](../../pkmn/games/z/explanation/package-design.md#the-level-caps), step 6).
- **The Player Rules send the player to the wrong place.** They put the submit option in "el menú Pokémon del juego" ("the game's Pokémon menu"), but it is a row of the pause menu, where "Pokémon" is another row that opens the party (`z_submit.rb`; `206_Menu_Mejorado.rb:1342`). The cup's own rule and the cards say "el menú del juego".
- **The rulebook's "Mostly not yet seen in game" paragraph** says no rule it does not list is verified in the running game. It leaves out some Package Design records as seen on 2026-12-16, such as a duplicate caught using up the map, the Day Care giving no egg and an admin's gifts. It also calls the reward eggs since 2026-12-15 "not yet seen in game", as Package Design → Gym Rewards does, while [The Round's PC](../../pkmn/games/z/explanation/package-design.md#the-rounds-pc) tells of one taken from the menu and hatched.
- **Two site docs show old shapes:** The pkmn Site → Games, "The sync", ends with each waiting action as `{ id, kind, personalId }`, a revive's alone, and [How to Verify the Site](../../pkmn/site/how-to/verify-the-site.md) prints a sync answer without its `rounds`.

**Do:**
- [ ] State the gifts on the rules page's cards in both languages, a shiny one past the cap included, and the pause menu's cap in `rules.md` and on the Level cap card.
- [ ] Say "el menú del juego" ("the game's menu") for the submit option in `rules.es.md`, `rules.md` and Competition Format.
- [ ] Correct the paragraph, Package Design → Gym Rewards and the two site docs from what Package Design and the code record, claiming no more than was seen.

**Acceptance:**
- Claude-run: `npm run gate` from `pkmn/site/`; the rules page driven through `verify-site` in both languages; `grep -rn "menú Pokémon\|Pokémon menu" docs/pkmn/series/2` finds nothing; each rule the paragraph gains named in the report with the Package Design paragraph that saw it.
- Human-run: the owner reads the changed Player Rules lines, and an admin loads the rulebook again where a series already holds it.
- Reuse: the rulebook's own sentences; `CARD_IDS`.
- Neighbors: the branch `wq/cover-battles-2`, which edits the same files; series 1's rulebook.
- Forbidden: a rule changed; a behaviour called seen in game from a check that stood its screen in.

**Touches:** `docs/pkmn/series/2/`, `pkmn/site/src/rules/`, `docs/pkmn/site/`, `docs/pkmn/games/z/explanation/package-design.md`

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
**After:** Cover the battles' Gen 7 data and effects in series 2's rulebook, with examples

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

## Settle whether a Pokémon an admin gives above 600 may be played

An admin may give a Pokémon above 600 base stat total, the rulebook says, and it also says "Nothing above 600 base stat total in any team", in the story or among the players ([Series 2 Rules → Strong Pokémon](../../pkmn/series/2/reference/rules.md#strong-pokémon)). Nothing holds the second once the first has happened: the strong limit counts only from `strongFrom` to `catchMax`, in the game (`strong?` in `z_strong.rb`) and on the site (`isStrong` in `shared/league.ts`), so a gifted Pokémon of 680 counts as none, stays in the party beside two strong ones, and locks into a round's or the cup's team. Until gifts landed on 2026-12-16 no such Pokémon could be had.

**Do:**
- [ ] Record the answer in Competition Format, dated, and hold the rulebook, the package and the site to it.

**Acceptance:**
- Claude-run: the gates of `pkmn/site/` and `pkmn/games/z/`; a Pokémon above 600 given on the local site, in the party, in a round team and in a cup team, treated in each as the answer says.
- Human-run: none.
- Reuse: `ZStrong`; `isStrong` and the two places a league team is held to the limit.
- Neighbors: a Mega Evolution, which counts as its base form; trainers, who may exceed 600.
- Forbidden: what an admin may give narrowed, unless the answer says so.

**Touches:** `pkmn/games/z/src/z/package/`, `pkmn/games/z/src/z/harness/check.py`, `pkmn/site/`, `docs/pkmn/`
**Needs the author:**
- May a Pokémon above 600 that an admin gave be carried in the story and played in the league and the cup? If it may, does it count among the 2 strong ones?

## Settle whether a revive or a gift after the credits reaches the cup without a new submit

After the credits the game takes an admin's revive or gift and reports it, but sends no newer PC ([Package Design → The Sync](../../pkmn/games/z/explanation/package-design.md#the-sync), step 6). So the site's state stays the credits' or the last submitted one, until the player submits. A player who submits no PC after it plays the cup without what the admin gave: the stand-in is built from that state (`latestPc` in `api/_lib/cup.ts`). The player's game page shows the action applied and still lists the revived Pokémon as fallen, with Revive to press again, which the game then answers with `not fallen` (`api/_lib/admin-game.ts` reads both from the state). The rulebook says the last PC the site has is played, and nothing tells the player or the admin to submit again.

**Do:**
- [ ] Record the answer in Competition Format, dated, and make the game, the site's page and the rulebook say and do it.

**Acceptance:**
- Claude-run: the gates of `pkmn/site/` and `pkmn/games/z/`; on the local site, a revive and a gift applied past the credits, before any submit and after one, then the cup opened: each PC, the stand-in and the player's game page as the answer says.
- Human-run: none.
- Reuse: `z check submit` and `admin-gifts`, which apply a revive and gifts past the credits.
- Neighbors: a revive or a gift after a round's PC is submitted, which also leaves that PC as it was.
- Forbidden: anything else the player did after the credits reaching the site without a submit.

**Touches:** `pkmn/games/z/src/z/package/`, `pkmn/games/z/src/z/harness/check.py`, `pkmn/site/`, `docs/pkmn/`
**Needs the author:**
- When an admin revives or gives a Pokémon after the credits, does it reach the cup by itself, or only once the player submits their PC again, with the player and the admin told so?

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
**After:** Write series 2's base exam questions; Settle whether a Pokémon an admin gives above 600 may be played; Settle whether a revive or a gift after the credits reaches the cup without a new submit; Catch a game closed after a battle ends and before its autosave; Let the whole `z check` run on a save late in the story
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
