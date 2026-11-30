# Backlog

Laid out as the `/scope` skill's work-in-progress layout says. An entry's heading starts with its category or project (e.g. `pkmn/site: …`).

## Questions

### dj/bot: should disconnecting the bot by hand end the session?

When someone disconnects the bot from the call in Discord, the bot joins the same channel again within about 5 s and resumes, as it does after a network drop, since the two look alike from the voice connection ([The DJ Bot → How It Runs](../dj/bot/explanation/bot.md#how-it-runs)). A member who kicks it probably wants it gone. Telling the cases apart needs the bot's own voice state update with no channel, which a kick sends and a network drop does not. Open: stop the session on a kick, or keep rejoining. Raised by the connection-handling loop, 2026-11-08.

### pkmn/showdown: may an unnamed connection read the lobby?

The private Showdown never signs a name for anyone who is not an allowed site player or an admin, so nobody else can chat, challenge or battle ([The Private Showdown → Open](../pkmn/showdown/explanation/showdown.md#open)). A connection that has not taken a name still joins public rooms as an unnamed guest and can read them. Should "no guests" (owner, 2026-11-30) also hide the lobby and other rooms from such a connection, for example by making them private to named users? Or is reading without a name acceptable? Recommended: acceptable for now, since the server is only reachable through the group's links and nothing can be said or played unnamed.

## Tasks

### pkmn/site: several series run at once

The owner wants more than one series running at a time (2026-10-27). A partial unique index, `series_one_running_idx` in `api/_lib/schema.ts`, lets one run, and the site leans on that: `/` sends a player to the running series (`src/pages/home.tsx`), the header's PC section opens their PC in it (`src/components/site-nav.tsx`), the team builder takes the sources a player may start from and a new team's pool from it (`api/_lib/teams.ts`), the admin overview shows one running banner (`src/pages/admin.tsx`), and starting a series needs the running one finished (`startChecklist` in `shared/series.ts`, `otherRunning` in `api/_lib/series-data.ts`). Joining mid-series already handles several: the waiting page offers an upload per owed series ([The pkmn Site → Series](../pkmn/site/explanation/site.md#series)).

**Do:**
- [ ] Per the author's answers: drop the index with its migration, and make each place above handle several running series.

**Acceptance:**
- Claude-run: `npm run gate`; through `verify-site`, start a second series beside the seeded Series 1, add Leaf to both mid-way, and see the waiting page offer both uploads; read `/`, the PC tab, New team and the admin overview with both running.
- Human-run: none.
- Reuse: `owedSeries` and the waiting page's per-series buttons; the series list's banners (`src/pages/series-list.tsx`).
- Neighbors: the league ([The pkmn Site → League](../pkmn/site/explanation/site.md#league)), which draws its rounds per series.
- Forbidden: none yet.

**Touches:** `pkmn/site/api/`, `pkmn/site/shared/series.ts`, `pkmn/site/src/`, `pkmn/site/drizzle/`, `pkmn/site/scripts/seed.ts`, `docs/pkmn/site/`
**Needs the author:**
- Where `/` sends a player in several running series: the series list, the newest, or the one they last opened?
- Which series the header's PC tab opens.
- Which running series' snapshots and pool the team builder starts a new team from.
- How the admin overview shows several running series.
- Whether starting a series still asks for anything about the ones running.

### pkmn/site: a locked league team's badge opens its cup or round

On a locked league team's page the head's badge reads "Locked · Cup" or "Locked · Round <n>" (`lockedTo` in `pkmn/site/src/pages/team.tsx`, around line 684) and leads nowhere. The owner wants it to open what the team was locked for: a cup team's badge the league page's cup, a round team's its match page (owner, 2026-11-30).

**Do:**
- [ ] Make the badge a link: a round team's to its match page (`/series/<n>/league/matches/<id>`, the match the team's `league` already names), a cup team's to the league page's cup (`/series/<n>/league`), keeping its look and adding the hover the design system gives links; a reader who may not open that page (a closed round's hidden pair) gets the plain badge, as now.
- [ ] Check the team list's kind chip (`KindChip` in `pkmn/site/src/pages/teams.tsx`): it sits inside the card's own link, so it stays plain there unless the design system has a pattern for a link inside a card.
- [ ] Update the team page's head in `docs/pkmn/site/explanation/team-builder.md`.

**Acceptance:**
- Claude-run: `npm run gate`; through `verify-site`, a locked round team's badge opens its match page and a locked cup team's opens the league page's cup, in English and Spanish.
- Human-run: none.
- Reuse: the team page's `league` data; `Link` from the router.
- Neighbors: the team list's waiting note, whose Round chip sits beside a link to the series page.
- Forbidden: a link to a page the reader is refused.

**Touches:** `pkmn/site/src/pages/team.tsx`, `pkmn/site/src/pages/teams.tsx`, `docs/pkmn/site/explanation/team-builder.md`

### pkmn/site: open a recorded cup game's bans and picks from its card

On a cup match's page, each recorded game's card shows its winner, each side's fainted and a Replay link ([The pkmn Site → League](../pkmn/site/explanation/site.md#league), "The match page"); the game's bans and picks (`league_game_side`) show only while the game is being drafted. The owner wants a click on the card, anywhere but the Replay link, to open that game's summary: both teams of eight with each side's ban greyed and tagged and its six marked, the same view the page draws while the game is drafted (owner, 2026-11-30).

**Do:**
- [ ] Make a recorded cup game's card select it, showing the two teams' columns in that game's draft state (ban, six, not brought) from its `league_game_side` rows; the Replay link keeps opening the replay, and an admin's Edit keeps its form.
- [ ] A round game has no bans or picks: its card stays as now, or shows the two locked sixes; follow the match boards and say which in the doc.
- [ ] Update "The match page" in `docs/pkmn/site/explanation/site.md`.

**Acceptance:**
- Claude-run: `npm run gate`; through `verify-site`, on the seeded cup final with a recorded game, clicking its card shows that game's bans and picks, the Replay link still opens the replay, and a hidden match stays hidden.
- Human-run: none.
- Reuse: the draft marks the match page already draws (`markOf`, the `banned`, `brought` and `dim` tones in `pkmn/site/src/pages/league-match.tsx`) and the match read's `sides`.
- Neighbors: the game cards' Edit, which already turns the panel into one game's view.
- Forbidden: a second rendering of the team columns.

**Touches:** `pkmn/site/src/pages/league-match.tsx`, `pkmn/site/api/_lib/league.ts`, `pkmn/site/shared/league.ts`, `docs/pkmn/site/explanation/site.md`

## Ideas

### pkmn/site: enforce a series' rules in team building

A series' rules are Markdown the site only shows ([The pkmn Site → Series](../pkmn/site/explanation/site.md#series)). Later, team building could hold teams to them (e.g. one legendary per team).

### pkmn/site: show only what a series' rules allow of others' PCs

Every PC at every snapshot was open to every player at first ([The pkmn Site → Decisions](../pkmn/site/explanation/site.md#decisions)). A series' rules may limit what a player sees of others' boxes (the league's box sheet), and the site could show only that. Left out of site v2. _(owner, 2026-10-22)_ The league already limits it: a player sees others' saves only up to their own round, and a closed round hides its snapshots until the match has a result ([The pkmn Site → Snapshots](../pkmn/site/explanation/site.md#snapshots), "Whose saves a reader sees"); this idea is what a series' rules allow beyond that.

### pkmn/site: read saves of games other than Añil

Any game can be created and downloaded, but the save upload reads Añil saves only ([Save Export](../pkmn/site/explanation/save-export.md)). A series played on another game needs an export for that game's saves. Left out of site v2 until such a series is planned. _(owner, 2026-10-22)_

### dj: count skips against a song in autoplay

Explore seeds autoplay from the songs each listener asked for, weighted by how often ([The DJ Bot → Decisions](../dj/bot/explanation/bot.md#decisions)), and history saves a song when it starts, with no record of a skip. A song its requester, or the call, skipped quickly could weigh less as a seed, or be kept out of picks. Unscoped: what counts as a quick skip, whose skip counts, and whether it applies to Session too. Left out when Explore was built. _(owner, 2026-11-07)_

### home: take the sign-in tables out of pkmn's database

The shared sign-in (`home/site`) runs Better Auth over pkmn's `user`, `session`, `account` and `verification` tables, which pkmn's migrations own ([The Root Site](../home/site/explanation/site.md)), so every app's sign-in depends on pkmn's Neon project. The owner wants them decoupled (2026-11-15, scoping zombies-coach). About twenty pkmn tables reference `user` with foreign keys, and `admin`/`allowed` are pkmn's flags. Unscoped: a home Neon project owning the auth tables, and whether pkmn keeps a mirror of users for its foreign keys or drops them. Apps that sign in through `enbraile.vip/api/me` (DJ, zombies) need no change. _(owner, 2026-11-15)_

### zombies: the site as the hub of the group's runs

The zombies site becomes where the group's runs live: a history of every run, how many easter eggs the group has beaten, and each run open to review afterwards. Runs already stay open and are never closed for now, a map's view lists every attempt on it, and an attempt is marked beaten once every required step is done ([The Zombies Site → Decisions](../zombies/site/explanation/site.md#decisions)). Unscoped: whether the agent's reading of beaten is the one the group wants, what a history across maps shows, and what review adds over reading the run. _(owner, 2026-11-15)_
