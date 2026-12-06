# Series 2 — Discovery

Opened on 2026-12-07 for the group's next series, graduating the backlog idea "pkmn: the next series' rules" (owner, 2026-12-06). It is not an interview's output: it gathers what series 1's live quiz and Wrapped say, the owner's notes from discussing them with the group, and the requirements those lean towards. Only [Already Decided](#already-decided) is settled; every open point is an entry in [tasks](tasks.md).

## Goal

Series 2's rulebook and competition format, written into `docs/pkmn/series/2/` once its open questions are answered, as series 1's are in [Series 1 Rules](../../pkmn/series/1/reference/rules.md) and [Competition Format](../../pkmn/series/1/explanation/competition-format.md).

## What Series 1's Quiz and Wrapped Say

### The Next-Series Polls

Series 1's live quiz ended with 15 polls on the next series ([The pkmn Site → Series](../../pkmn/site/explanation/site.md#series), "Wrapped and the live quiz"). The counts below were read on 2026-12-07 from series 1's live quiz session (`series/1/quiz` through the site's MCP; stored in `quiz_vote`); 6 players voted on each. The wording is the site's English (`pkmn/site/src/pages/quiz.tsx`). Counts only: who voted what is not recorded here.

| Poll | Question | Options and votes |
|------|----------|-------------------|
| `generations` | Add more generations? | Keep Gen 1–5: 1 · Add Gen 6–7 (Gen 1–7): 3 · Add Gen 6–9 (Gen 1–9): 2 |
| `abilities` | Changing a Pokémon's ability should be… | As easy as now: 6 · Harder (it costs more): 0 · Not allowed: 0 |
| `natures` | Changing a Pokémon's nature should be… | As easy as now: 2 · Harder (it costs more): 2 · Not allowed: 2 |
| `moves` | Changing a Pokémon's moves should be… | As easy as now: 6 · Harder (it costs more): 0 · Not allowed: 0 |
| `legendaries` | Legendaries and mythicals… | Catch but never use, as now: 1 · One allowed per team: 5 · All allowed: 0 |
| `shinies` | Should shinies appear more often? | Keep the normal odds: 1 · A bit more often: 5 · A lot more often: 0 |
| `fainted` | When a Pokémon faints… | It stays dead, as now: 3 · There's some way to revive it: 0 · Lives: a set number of Pokémon may fall, each faint uses one: 3 |
| `gymRewards` | Should beating a gym give a reward? | No, as now: 0 · Yes, a reward for each gym: 6 |
| `terastal` | Should Terastal be allowed? | No, banned as now: 5 · Yes: 1 |
| `mega` | Should Mega Evolution be allowed? | No, off as now: 0 · Yes: 6 |
| `league` | The league should be… | Fine as it was: 6 · Shorter: 0 |
| `tournament` | The tournament should be… | Fine as it was: 6 · Shorter: 0 |
| `format` | Battle format | Singles, 1v1, as now: 1 · Doubles, 2v2: 5 |
| `sheets` | League and cup games should be played with… | Closed sheets: teams hidden until the battle: 1 · Open sheets: both teams shown: 5 |
| `rivalPc` | Before a match, how much of your rival's PC should you see? | All of it: 2 · Limited (e.g. species only): 3 · None: 1 |

### Wrapped

Series 1's Wrapped, read on 2026-12-07 from `series/1/wrapped`, as context for the polls:

- 6 trainers.
- About 215 hours of play in all (774,174 s); the most by one trainer about 54 h, the least about 17 h.
- 1,303 trainer battles won, 10 lost, 9 blackouts.
- 160 Pokémon fallen in all; per trainer 13, 18, 21, 31, 34 and 43.

Wrapped names no series 1 champion yet.

## The Group's Notes

The owner's notes from discussing series 1 with the group, 2026-12-07, verbatim. They are what the group said, not decisions.

- legendaries / more than 600 should be controlled
- there should not be an object that grants a shiny or this object should be autoapplied to not give chances of forcing captures on known routes
- natures should be harder to swap. ideally we would just allow random obtained mints, but do not allow to buy them
- there should be a lives counter mechanics that if surpassed should have a big penalization, not a direct lose
- undecided if we want a mechanism to revive fainted pokemons
- we really enjoyed how the pokemon league worked
- being able to watch rivals pcs is crucial, it allows players to share their screen and talk about what they have found in the locke without hurting themselves in a closed league

## Leanings for Series 2

What the polls and notes lean towards. None of it is decided; where polls and notes disagree, or a leaning leaves the how open, the question is in [tasks](tasks.md).

### Strong Leanings

Unanimous or 5–1 polls that no note contradicts.

- **Gym rewards:** beating a gym gives a reward (poll `gymRewards`, 6–0). Series 1 gives none; eggs come only from league wins and the Pokémon League ([Series 1 Rules → Eggs](../../pkmn/series/1/reference/rules.md#eggs)). What the reward is, is open.
- **Mega Evolution on** (poll `mega`, 6–0). Series 1 turns it off for players and trainers alike ([Series 1 Rules → Gen 1–5 Limits](../../pkmn/series/1/reference/rules.md#gen-15-limits)).
- **Terastal stays banned** (poll `terastal`, 5–1), as series 1's Terastal Clause has it ([Series 1 Rules → Rules in Every Battle](../../pkmn/series/1/reference/rules.md#rules-in-every-battle)).
- **Changing abilities stays as easy as now** (poll `abilities`, 6–0): in series 1's team builder an ability change costs the source game's Mini Setas ([Team Builder → The Team Page](../../pkmn/site/explanation/team-builder.md#the-team-page)).
- **Changing moves stays as easy as now** (poll `moves`, 6–0); series 1's cup allowed any move of a Pokémon's rolled learnset ([Series 1 Rules → Final Tournament](../../pkmn/series/1/reference/rules.md#final-tournament)).
- **The league and the tournament keep their length** (polls `league` and `tournament`, both 6–0). The note "we really enjoyed how the pokemon league worked" agrees at least with the league's length (a reading: the note may mean the in-game Pokémon League, the group's league, or both).
- **Doubles** (poll `format`, 5–1). Series 1 plays singles Bo3 ([Series 1 Rules → The League](../../pkmn/series/1/reference/rules.md#the-league)).
- **Open sheets in league and cup games** (poll `sheets`, 5–1). Series 1 shows the rival's box sheet, not their team, before a league match, and its cup is open sheet ([Series 1 Rules → The League](../../pkmn/series/1/reference/rules.md#the-league), [Final Tournament](../../pkmn/series/1/reference/rules.md#final-tournament)); the site runs rounds and cups open or closed ([The pkmn Site → Snapshots](../../pkmn/site/explanation/site.md#snapshots), "Whose saves a reader sees").
- **One legendary or mythical per team** (poll `legendaries`, 5–1), against series 1's caught but never used ([Series 1 Rules → Rules in Every Battle](../../pkmn/series/1/reference/rules.md#rules-in-every-battle)). The note asks for legendaries and "more than 600" to be controlled, which may mean more than this.
- **Shinies a bit more often** (poll `shinies`, 5–1); series 1's wild odds are about 1 in 500 ([Series 1 Rules → Shinies](../../pkmn/series/1/reference/rules.md#shinies)). The note adds that the Shiny Potion should go, or apply itself at once.
- **More generations** (poll `generations`, 5–1 for adding), split 3 for Gen 1–7 and 2 for Gen 1–9. Series 1 is Gen 1–5 ([Series 1 Rules → Gen 1–5 Limits](../../pkmn/series/1/reference/rules.md#gen-15-limits)). How far depends on which game series 2 is played on.

### Where Polls and Notes Pull Apart

- **Natures:** the poll splits 2–2–2 (as easy as now, harder, not allowed); the note asks for harder, with mints only as random finds and never bought.
- **Fainted Pokémon:** the poll splits 3–3 between staying dead and lives, none for reviving; the note wants a lives counter whose overrun brings a big penalty rather than losing, and leaves reviving undecided.
- **The rival's PC:** the poll leans to a limited view (3 limited, 2 all, 1 none); the note calls watching rivals' PCs crucial, so players can share their screens and talk about their runs "without hurting themselves in a closed league".
- **Legendaries:** the poll leans to one per team; the note says legendaries "/ more than 600" should be controlled.
- **Shinies:** the poll asks how often; the note is about the Shiny Potion, which series 1 sells for 80 BP and puts in the random item pool ([Series 1 Rules → Shinies](../../pkmn/series/1/reference/rules.md#shinies)).

## Already Decided

Carried from the backlog idea "pkmn: the next series' rules":

- **The shiny limit stays at 6.** _(owner, 2026-12-06)_
- **The rule that a player with a living shiny always has one in the party goes** (series 1's rule is in [Series 1 Rules → Rules in Every Battle](../../pkmn/series/1/reference/rules.md#rules-in-every-battle)). _(owner, 2026-12-06)_

## Related Work

Backlog items a series 2 rule may call for, linked rather than restated:

- [pkmn/site: enforce a series' rules in team building](../backlog.md#pkmnsite-enforce-a-series-rules-in-team-building): a legendary limit, or no bought mints, held by the team builder.
- [pkmn/site: show only what a series' rules allow of others' PCs](../backlog.md#pkmnsite-show-only-what-a-series-rules-allow-of-others-pcs): a limited view of a rival's PC.
- [pkmn/site: read saves of games other than Añil](../backlog.md#pkmnsite-read-saves-of-games-other-than-añil): needed if series 2 is not played on Añil.
- [pkmn/site: several series run at once](../backlog.md#pkmnsite-several-series-run-at-once): if series 2 starts before series 1 is finished on the site.

## References

- `CLAUDE.md`, `pkmn/CLAUDE.md`, `docs/general/how-to/write-documentation.md`, `docs/work-in-progress/backlog.md`.
- `docs/pkmn/series/1/reference/rules.md`, `docs/pkmn/series/1/explanation/competition-format.md`.
- `docs/pkmn/games/anil/reference/nuzlocke.md`, `docs/pkmn/games/anil/reference/shinies.md`, `docs/pkmn/games/anil/reference/world.md` (Item and Gift Events: mints), `docs/pkmn/games/anil/explanation/randomlocke-design.md` (Nuzlocke: the lives and revive clauses).
- `docs/pkmn/site/explanation/site.md` (Series, Snapshots, League), `docs/pkmn/site/explanation/team-builder.md` (The Team Page, Decisions).
- `pkmn/site/src/pages/quiz.tsx` (the polls' wording).
- The site's MCP, 2026-12-07: `series/1/quiz` (the poll counts) and `series/1/wrapped` (the figures above).
