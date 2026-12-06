# Series 2 — Tasks

The open questions of series 2, updated as it is worked on; the evidence behind them is in [Discovery](discovery.md).

## Decide which game series 2 is played on

Every other question depends on the game: what its mechanics already do (lives, mints, the shiny item, Mega Evolution, gym rewards) and which generations it can hold. Series 1 is Pokémon Añil v4.14 with the Randomlocke mod, held to Gen 1–5 species, moves and forms, with Gen 3–5 abilities ([Series 1 Rules → The Package](../../pkmn/series/1/reference/rules.md#the-package), [Gen 1–5 Limits](../../pkmn/series/1/reference/rules.md#gen-15-limits)); Añil's National Pokédex is 1,027 species ([Series 1 Rules → Shinies](../../pkmn/series/1/reference/rules.md#shinies)). Poll `generations`: keep Gen 1–5 1, add Gen 6–7 3, add Gen 6–9 2, so 5–1 for adding and split on how far. The site reads Añil saves only ([backlog: read saves of games other than Añil](../backlog.md#pkmnsite-read-saves-of-games-other-than-añil)).

**Needs the author:**
- Is series 2 played on Añil again (a new Randomlocke package), or on another game?
- Which generations does it allow: Gen 1–7, Gen 1–9, or what the chosen game holds?

**Acceptance:**
- Claude-run: once `docs/pkmn/series/2/` exists, the answer recorded as a dated decision in its `explanation/competition-format.md` and the rule in its `reference/rules.md` ([`pkmn/CLAUDE.md`](../../../pkmn/CLAUDE.md) → Series Rules).
- Human-run: none.
- Reuse: none.
- Neighbors: series 1's The Package and Gen 1–5 Limits.
- Forbidden: none.

**Touches:** `docs/pkmn/series/2/`

## Decide how fainted Pokémon count

Poll `fainted`: it stays dead, as now 3 · some way to revive it 0 · lives, a set number may fall, each faint uses one 3. The note: "there should be a lives counter mechanics that if surpassed should have a big penalization, not a direct lose", and "undecided if we want a mechanism to revive fainted pokemons". In series 1 fainted means dead, and losing every living Pokémon loses the challenge, which puts a player out of the league and the cup ([Series 1 Rules → Nuzlocke](../../pkmn/series/1/reference/rules.md#nuzlocke), [Losing the Challenge](../../pkmn/series/1/reference/rules.md#losing-the-challenge)). Añil's Challenge Modes have a lives clause ("Cláusula Vidas", `MODOVIDAS`) and a revive clause ("Cláusula Revivir", `MODOASISTIDO`), both off in series 1 ([Randomlocke Design → Nuzlocke](../../pkmn/games/anil/explanation/randomlocke-design.md#nuzlocke)); no doc says how either behaves in game. Series 1 already brings back the Pokémon that died in the Pokémon League for the cup, and allows quitting to save a Pokémon in the postgame ([Series 1 Rules → The Pokémon League](../../pkmn/series/1/reference/rules.md#the-pokémon-league-1), [The Postgame](../../pkmn/series/1/reference/rules.md#the-postgame)). Sizing evidence, series 1's Wrapped: 160 fallen in all, per trainer 13, 18, 21, 31, 34 and 43.

**Needs the author:**
- Does series 2 have lives, or does a fainted Pokémon stay dead as in series 1?
- If lives: how many, and for the whole run or per stretch (per gym, per round)?
- What is the penalty once they are used up (lost points, a lost egg, a smaller league or cup team, something else), given the note rules out losing outright?
- Does anything revive a fainted Pokémon, and if so what, and how often?
- Is it held by the game's own clauses (once checked in game) or by the players?

**Acceptance:**
- Claude-run: once `docs/pkmn/series/2/` exists, the answers recorded as dated decisions in its `explanation/competition-format.md` and the rules in its `reference/rules.md`.
- Human-run: none.
- Reuse: none.
- Neighbors: series 1's Nuzlocke and Losing the Challenge.
- Forbidden: none.

**Touches:** `docs/pkmn/series/2/`
**After:** Decide which game series 2 is played on

## Decide how legendaries and strong Pokémon are controlled

Poll `legendaries`: catch but never use, as now 1 · one allowed per team 5 · all allowed 0. The note: "legendaries / more than 600 should be controlled". A reading, not the note's words: "more than 600" is a base stat total above 600, so strong non-legendaries (pseudo-legendaries such as Dragonite or Garchomp at exactly 600 would sit on the line) fall under the control too. In series 1 legendaries and mythicals may be caught but never used, eggs included, and the game's legendary clause keeps the map's encounter ([Series 1 Rules → Rules in Every Battle](../../pkmn/series/1/reference/rules.md#rules-in-every-battle), [Eggs](../../pkmn/series/1/reference/rules.md#eggs)). Mega Evolution, which the group wants on, raises base stat totals past 600 ([Decide how Mega Evolution is allowed](#decide-how-mega-evolution-is-allowed)). The site could hold a limit in team building ([backlog: enforce a series' rules in team building](../backlog.md#pkmnsite-enforce-a-series-rules-in-team-building)).

**Needs the author:**
- What is the control: one legendary or mythical per team, a ban, or something else?
- What does "more than 600" measure: the base stat total (the reading above), and is 600 itself in or out?
- Do Pokémon over the line share the legendaries' limit (one of either per team) or have their own?
- Does a Mega Evolution's base stat total count?
- Does it apply to the league, the cup, or both?

**Acceptance:**
- Claude-run: once `docs/pkmn/series/2/` exists, the answers recorded as dated decisions in its `explanation/competition-format.md` and the rules in its `reference/rules.md`.
- Human-run: none.
- Reuse: none.
- Neighbors: series 1's legendary rule in Rules in Every Battle.
- Forbidden: none.

**Touches:** `docs/pkmn/series/2/`
**After:** Decide which game series 2 is played on

## Decide how natures are changed

Poll `natures`: as easy as now 2 · harder (it costs more) 2 · not allowed 2. The note: "natures should be harder to swap. ideally we would just allow random obtained mints, but do not allow to buy them". Today mints can be bought in two places. In Añil two marts sell all 21 mints at $30,000 each, and an alpha nest gives two at random ([World Reference → Item and Gift Events](../../pkmn/games/anil/reference/world.md#item-and-gift-events)); series 1 allows mints ([Series 1 Rules → Rules in Every Battle](../../pkmn/series/1/reference/rules.md#rules-in-every-battle)). The site's team builder takes a mint from the snapshot's bag, else buys one with the snapshot's money at the game's mint price, and in a manual series the players spend nothing in the game for it ([Team Builder → The Team Page](../../pkmn/site/explanation/team-builder.md#the-team-page), [Decisions](../../pkmn/site/explanation/team-builder.md#decisions)); so a rule against bought mints falls mostly on the site ([backlog: enforce a series' rules in team building](../backlog.md#pkmnsite-enforce-a-series-rules-in-team-building)). Whether mints are in the random item pool, so can be "randomly obtained", is not checked.

**Needs the author:**
- Are natures changed only with mints found or received (none bought), or made harder another way (a higher price, a limit per team)?
- If none may be bought: are the game's mint marts closed by the package, by a player rule, or left to the team builder?

**Acceptance:**
- Claude-run: once `docs/pkmn/series/2/` exists, the answers recorded as dated decisions in its `explanation/competition-format.md` and the rules in its `reference/rules.md`.
- Human-run: none.
- Reuse: none.
- Neighbors: series 1's mint line in Rules in Every Battle.
- Forbidden: none.

**Touches:** `docs/pkmn/series/2/`
**After:** Decide which game series 2 is played on

## Decide how often shinies appear and what happens to the shiny item

Poll `shinies`: keep the normal odds 1 · a bit more often 5 · a lot more often 0. The note: "there should not be an object that grants a shiny or this object should be autoapplied to not give chances of forcing captures on known routes". In series 1 a wild Pokémon is shiny about 1 in 500, and the Shiny Potion ("Poción Brillante") makes the next wild Pokémon shiny; the Battle Tower sells it for 80 BP and any random item can be one, about 1 in 576 ([Series 1 Rules → Shinies](../../pkmn/series/1/reference/rules.md#shinies), [Shinies → The Shiny Potion](../../pkmn/games/anil/reference/shinies.md#the-shiny-potion)). A shiny never uses up a map's encounter, which is why a saved potion can force a catch on a known route. The limit of 6 shinies stays ([Discovery → Already Decided](discovery.md#already-decided)), so more frequent shinies meet that cap sooner.

**Needs the author:**
- How much more often: what wild shiny rate, against series 1's about 1 in 500?
- The Shiny Potion: removed from the game (shop and item pool), or applied at once when obtained so it cannot be saved for a chosen route?

**Acceptance:**
- Claude-run: once `docs/pkmn/series/2/` exists, the answers recorded as dated decisions in its `explanation/competition-format.md` and the rules in its `reference/rules.md`.
- Human-run: none.
- Reuse: none.
- Neighbors: series 1's Shinies.
- Forbidden: none.

**Touches:** `docs/pkmn/series/2/`
**After:** Decide which game series 2 is played on

## Decide where doubles are played

Poll `format`: singles, 1v1, as now 1 · doubles, 2v2 5. Series 1 plays every league and cup game as a singles Bo3 on the group's Showdown, the cup bringing six of eight after a ban ([Series 1 Rules → The League](../../pkmn/series/1/reference/rules.md#the-league), [Final Tournament](../../pkmn/series/1/reference/rules.md#final-tournament)).

**Needs the author:**
- Doubles in the league, the cup, or both?
- How many does a doubles game bring (four of six, as in official doubles, or six), and does the cup's ban stay?

**Acceptance:**
- Claude-run: once `docs/pkmn/series/2/` exists, the answers recorded as dated decisions in its `explanation/competition-format.md` and the rules in its `reference/rules.md`.
- Human-run: none.
- Reuse: none.
- Neighbors: series 1's The League and Final Tournament.
- Forbidden: none.

**Touches:** `docs/pkmn/series/2/`

## Decide what of a rival's PC a player sees, and when

Poll `rivalPc`: all of it 2 · limited (e.g. species only) 3 · none 1. Poll `sheets`: closed sheets 1 · open sheets, both teams shown 5. The note: "being able to watch rivals pcs is crucial, it allows players to share their screen and talk about what they have found in the locke without hurting themselves in a closed league". In series 1, before a league match each player knows the other's box sheet (species, possible abilities, items, TMs) but not their team, and the cup is open sheet ([Series 1 Rules → The League](../../pkmn/series/1/reference/rules.md#the-league), [Final Tournament](../../pkmn/series/1/reference/rules.md#final-tournament)). The site lets a player see another's saves up to their own round, and a closed round hides its players' saves until the match has a result ([The pkmn Site → Snapshots](../../pkmn/site/explanation/site.md#snapshots), "Whose saves a reader sees"); another player never sees a Pokémon's in-game build ([Team Builder → Stored Teams](../../pkmn/site/explanation/team-builder.md#stored-teams), "Whose in-game builds a reader sees"). A limited view beyond that is [backlog: show only what a series' rules allow of others' PCs](../backlog.md#pkmnsite-show-only-what-a-series-rules-allow-of-others-pcs).

**Needs the author:**
- What of a rival's PC does a player see: all of it, species only, or another limit?
- When: always, as the note's screen sharing suggests, or only before a match, or only after it?
- Are league and cup games open sheet (5–1 in the poll), and does "closed league" in the note mean the rounds are closed, or that a closed league is what seeing PCs would otherwise hurt?

**Acceptance:**
- Claude-run: once `docs/pkmn/series/2/` exists, the answers recorded as dated decisions in its `explanation/competition-format.md` and the rules in its `reference/rules.md`.
- Human-run: none.
- Reuse: none.
- Neighbors: series 1's box sheet rule in The League.
- Forbidden: none.

**Touches:** `docs/pkmn/series/2/`

## Decide what beating a gym rewards

Poll `gymRewards`: no, as now 0 · yes, a reward for each gym 6. Series 1 rewards league wins and the Pokémon League's best try with eggs, and gyms with nothing beyond the game's own ([Series 1 Rules → Eggs](../../pkmn/series/1/reference/rules.md#eggs)).

**Needs the author:**
- What is the reward: an egg, an item, a free mint or Mini Seta, a life back, something else?
- Every gym, or only those that open a league round?

**Acceptance:**
- Claude-run: once `docs/pkmn/series/2/` exists, the answers recorded as dated decisions in its `explanation/competition-format.md` and the rules in its `reference/rules.md`.
- Human-run: none.
- Reuse: none.
- Neighbors: series 1's Eggs.
- Forbidden: none.

**Touches:** `docs/pkmn/series/2/`
**After:** Decide which game series 2 is played on

## Decide how Mega Evolution is allowed

Poll `mega`: no, off as now 0 · yes 6. Series 1 turns Mega Evolution off in game for players and trainers, while Mega Stones stay as items ([Series 1 Rules → Gen 1–5 Limits](../../pkmn/series/1/reference/rules.md#gen-15-limits)).

**Needs the author:**
- In game, on Showdown, or both?
- One Mega Evolution per battle, as in the official games, in singles and doubles alike?
- Do Mega Stones come only as found items, or also from shops?

**Acceptance:**
- Claude-run: once `docs/pkmn/series/2/` exists, the answers recorded as dated decisions in its `explanation/competition-format.md` and the rules in its `reference/rules.md`.
- Human-run: none.
- Reuse: none.
- Neighbors: series 1's Gen 1–5 Limits.
- Forbidden: none.

**Touches:** `docs/pkmn/series/2/`
**After:** Decide which game series 2 is played on

## Decide what "how the pokemon league worked" keeps

The note: "we really enjoyed how the pokemon league worked". Polls `league` and `tournament`: fine as it was 6 each, shorter 0. A reading, not the note's words: it at least agrees with the polls that the league's length was fine. It may mean the in-game Pokémon League as series 1 runs it (retried at will, the best try giving points and eggs), the group's league (five rounds after gyms 1, 2, 3, 5 and 7, each opponent once), or both ([Series 1 Rules → The League](../../pkmn/series/1/reference/rules.md#the-league), [The Pokémon League](../../pkmn/series/1/reference/rules.md#the-pokémon-league-1)).

**Needs the author:**
- Which does the note mean: the in-game Pokémon League, the group's league, or both, and does series 2 keep it as series 1 had it?

**Acceptance:**
- Claude-run: once `docs/pkmn/series/2/` exists, the answer recorded as a dated decision in its `explanation/competition-format.md` and the rules in its `reference/rules.md`.
- Human-run: none.
- Reuse: none.
- Neighbors: series 1's The League and The Pokémon League.
- Forbidden: none.

**Touches:** `docs/pkmn/series/2/`
