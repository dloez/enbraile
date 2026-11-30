# Cup Phases — Tasks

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
