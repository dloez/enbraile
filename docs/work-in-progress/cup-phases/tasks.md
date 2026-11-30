# Cup Phases — Tasks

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
