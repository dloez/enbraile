# Cup Phases — Tasks

## One cup team per entrant for the whole cup

Each entrant builds one team of eight that serves every cup match they play ([discovery](discovery.md#teams)), in place of one team per match. The cup still starts in one move here.

**Do:**
- [ ] A `cup_id` on `team` (unique per cup and owner) with its migration; `giveCupTeams` gives each entrant one team on their Tournament snapshot; bans, picks, reveal, the team list's marks, the match page and a snapshot's move or delete read a cup team through its cup and owner.
- [ ] The seed's Series 2 cup and the rulebook's "Eight Pokémon" rule follow.

**Acceptance:**
- Claude-run: `npm run gate`; reset and `npm run seed`; through `verify-site`, Series 2's final reads both players' one cup team, its bans and picks work, and Red's team list shows one cup team.
- Human-run: none.
- Reuse: `insertTeam` (`api/_lib/teams.ts`), `tournamentSheets` (`api/_lib/cup.ts`).
- Neighbors: round teams (`api/_lib/rounds.ts`).
- Forbidden: a cup team per match.

**Touches:** `pkmn/site/api/`, `pkmn/site/drizzle/`, `pkmn/site/shared/`, `pkmn/site/src/`, `pkmn/site/scripts/seed.ts`, `docs/pkmn/`

## The cup opens team building, then starts

The three states ([discovery](discovery.md#the-cups-states)): Open team building, with its requirements, draws the bracket and gives the teams; players may lock early; Start the cup locks every team and makes the matches playable; an open cup reveals the teams at the start.

**Do:**
- [ ] A cup state with its migration; the open and start routes; the Cup view, the series page's cup section and the match page in team building.

**Acceptance:**
- Claude-run: `npm run gate`; through `verify-site`, as admin, open team building on Series 1 once its rounds have results, see the bracket and each side's Locked or Building, lock Red's team as Red, start the cup and see Blue's team locked and both shown.
- Human-run: none.
- Reuse: `settleCup`, `giveCupTeams`, the round banners' team states.
- Neighbors: opening a round (`api/_lib/rounds.ts`).
- Forbidden: a game recorded before the cup starts.

**Touches:** `pkmn/site/api/`, `pkmn/site/drizzle/`, `pkmn/site/shared/`, `pkmn/site/src/`, `pkmn/site/scripts/seed.ts`, `docs/pkmn/`
**After:** One cup team per entrant for the whole cup

## A short or empty cup team still plays

A team of two or more can be banned once a game, one of one cannot, and an empty one loses 2–0 ([discovery](discovery.md#teams)).

**Do:**
- [ ] The ban and pick checks follow the team's size; the cup records an empty team's walkovers when it starts and when a match is made.

**Acceptance:**
- Claude-run: `npm run gate`; through `verify-site`, a cup started with one team of one Pokémon and one empty: the empty side's match reads 2–0 with no games, the single Pokémon cannot be banned.
- Human-run: none.
- Reuse: `pickProblem`, `barredBan` (`shared/league.ts`), `settleCup`.
- Neighbors: the match module (`api/_lib/match.ts`).
- Forbidden: a ban that leaves a side nothing to bring.

**Touches:** `pkmn/site/api/`, `pkmn/site/shared/league.ts`, `pkmn/site/src/pages/league-match.tsx`, `docs/pkmn/`
**After:** The cup opens team building, then starts

## An admin cancels team building

Until the cup starts, an admin can cancel it back to not started ([discovery](discovery.md#the-cups-states)).

**Do:**
- [ ] A cancel route and its confirmed button in the Cup view's admin strip.

**Acceptance:**
- Claude-run: `npm run gate`; through `verify-site`, open team building, cancel, and see "Who enters" again with no cup teams left.
- Human-run: none.
- Reuse: the second-press confirm of the series form's Delete.
- Neighbors: Finish and Delete (`src/pages/admin-series.tsx`).
- Forbidden: cancelling a started cup.

**Touches:** `pkmn/site/api/_lib/cup.ts`, `pkmn/site/api/_lib/league.ts`, `pkmn/site/src/league/cup.tsx`, `docs/pkmn/site/`
**After:** The cup opens team building, then starts
