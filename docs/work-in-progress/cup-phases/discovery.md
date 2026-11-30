# Cup Phases — Discovery

Scoped with the owner on 2026-11-30.

## Goal

A series' cup goes through three states instead of starting in one move:

1. **Not started:** the players are still playing the game and the league; the Cup view shows "The cup is coming" as today.
2. **Team building:** an admin opens it; the bracket is drawn and shown to everyone, each entrant gets one team of eight for the whole cup, and in an open cup every entrant's Tournament snapshot is open to read, so players build against each other's sheets. No cup match can be played yet.
3. **Started:** an admin starts it; every cup team is locked as it stands, an open cup's teams show, and the matches are played.

Done looks like: an admin opens team building, players fill and optionally lock their one cup team while seeing the bracket and the sheets, the admin starts the cup, and every cup match is played with that same team.

## Decisions

### The cup's states

- **Q: How does the cup move between states?** **A:** Two admin moves. "Open team building" picks the entrants and the mode, draws the bracket and gives each entrant their team; "Start the cup" locks every cup team and makes the matches playable. **Why:** the owner decides when the cup starts, as with rounds. _(owner, 2026-11-30)_
- **Q: What does opening team building need?** **A:** Every league round match has its result, and every entrant has a snapshot at the series' Tournament milestone (the source of their team). An admin can record or fix a result to unblock it. **Why:** with every round played no closed round can still be hiding a Tournament snapshot, and a team needs its sheet. _(owner, 2026-11-30)_
- **Q: Can a player lock their cup team early?** **A:** Yes, optionally, with Lock in as today; only an admin unlocks it. The admin sees who has locked before starting; Start locks the rest. _(owner, 2026-11-30)_
- **Q: Can team building be undone?** **A:** Until the cup starts an admin can cancel it, behind a second press: the cup, its bracket and its teams are deleted and the cup is back to not started. _(owner, 2026-11-30)_
- **Q: What does the cup's mode do now?** **A:** Open and Closed both stay, with today's meaning. Open: the Tournament snapshots are public, and the teams, hidden until then, show when the cup starts (every team is locked at once). Closed: an entrant's Tournament snapshot stays hidden during their run as today, and the cup has no bans. **Why:** the owner keeps Closed as an option. _(owner, 2026-11-30)_
- **Q: When does a closed cup show an entrant's one team?** **A:** To the opponent of each of their matches once that match has its result, and to everyone once their cup run ends (knocked out, or the final played). **Why:** the owner; a team serves every match, so showing it to all after the first result would give it to later opponents. _(owner, 2026-11-30)_

### Teams

- **Q: How many teams does an entrant build?** **A:** One team of eight for the whole cup, used in every cup match they play, replacing one team per match. **Why:** the owner. _(owner, 2026-11-30)_
- **Q: What if a team is not full when the cup starts?** **A:** The admin starts whenever they choose; a team is locked as it stands. A team of two or more lets the opponent ban one each game, and its player brings up to six of what is left; a team of one cannot be banned and its player brings it; an empty team loses each of its matches 2–0 with no games and no Pokémon fainted, recorded as soon as the cup starts or the match is made, and when both teams of a match are empty the higher seed goes through. **Why:** the owner. _(owner, 2026-11-30)_

### Data

- **Q: Is there a started cup in production to migrate?** **A:** No: series 1's cup has not started on the live site, so the migration only has to carry the seed's Series 2 cup and any local data. _(owner, 2026-11-30)_
- **A cup team belongs to its cup entrant, not to a match:** a `cup_id` on `team`, unique per cup and owner, with `match_id` left for round teams; a cup team's match on a match page is found from the match's cup and the side's player. **Why:** one team serves every match of its entrant, and earlier match pages must keep reading it. _(the agent's choice, 2026-11-30)_
- **The cup's state is a column of the cup** (`building` or `started`), with who opened and who started it and when; a cup row exists from team building on. _(the agent's choice, 2026-11-30)_

### Surfaces

- **The Cup view in team building reuses the started bracket and the round banners' team marks:** each entrant's side reads Locked or Building, the admin strip lists who has not locked, with Start the cup and Cancel. No new design board. _(the agent's proposal, owner agreed, 2026-11-30)_

## Scope Edges

- No deadline or automatic start.
- No change to the league's rounds or their modes.
- The match module's bans and picks keep their shape; only the counts they check depend on the team's size.

## References

- [The pkmn Site → League](../../pkmn/site/explanation/site.md#league), "The cup", and [Snapshots](../../pkmn/site/explanation/site.md#snapshots), "Whose saves a reader sees".
- [Team Builder → Stored Teams](../../pkmn/site/explanation/team-builder.md#stored-teams), "Cup teams and locking".
- [Series 1 Rules → Final Tournament](../../pkmn/series/1/reference/rules.md#final-tournament).
- Code: `pkmn/site/api/_lib/cup.ts`, `match.ts`, `league.ts`, `series-data.ts`, `teams.ts`, `rounds.ts`; `shared/league.ts`; `src/league/cup.tsx`; `scripts/seed.ts`.
