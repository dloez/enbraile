# tom Migration — SQLite Spike for the pkmn Site

A technical spike, run by the agent on 2026-12-07, after the owner decided on 2026-12-07 that the apps move to SQLite: one file per app on its own volume, opened by one Node process. It checks whether the pkmn site's API can make that move on its hardest code, and how. It builds on [Storage](storage.md), whose SQLite section argued for Postgres. Every claim here comes with the command that shows it ([Rerun Everything](#rerun-everything)). A claim marked **not verified** was not run.

Nothing here is merged. The code is on the branch `pkmn-sqlite-spike`, in `pkmn/site/spike/` ([What Is Kept and What Is Throwaway](#what-is-kept-and-what-is-throwaway)).

## Verdict

**Go, with these changes.** The match and tournament write paths were ported to SQLite and run. On the same moves they return the same answers and leave the same rows as the Postgres code. The real match page read returns deep-equal JSON on both engines. Better Auth signs in and reads sessions on SQLite. The conversion copies every table with matching checksums. Measured on one machine, with Postgres behind a localhost TCP round trip per statement, writes are about 17 to 28 times faster and the league clock read tens of times faster. Reads that walk snapshot JSON are slower unless that JSON is stored as SQLite JSONB.

What the port must do:

1. **Driver:** better-sqlite3 13.2.0 with drizzle-orm 0.45.4 (today's stable).
2. **Transactions:** every write transaction becomes synchronous, through one `write()` helper that opens it with `BEGIN IMMEDIATE`. The helper's type refuses an `async` callback. All 21 `FOR UPDATE`s go away.
3. **League clock:** a one-row table bumped by row triggers. The app recreates the triggers at every start and refuses to start without all 42.
4. **Snapshot JSON:** `snapshot.data`, `world`, `missing` and `tm_rolls` are stored as SQLite JSONB, through a custom column type. Smaller JSON columns stay as text.
5. **Migrations** run in the app at start, with `foreign_keys` off, then `PRAGMA foreign_key_check`, then `foreign_keys` on. Never `drizzle-kit migrate` or `push`. A fresh SQLite baseline replaces the 44 Postgres migrations.
6. **Two drizzle SQLite traps** must be handled everywhere ([Traps](#traps-the-port-must-handle)):
   - correlated `sql` fragments lose their table qualifiers in single-table selects;
   - a query builder not ended with `.run()`, `.all()` or `.get()` silently does nothing.

The full port is about 8 to 10 working days ([Full-Port Inventory](#full-port-inventory)).

## Driver and Versions

### What exists today

Checked with `npm view` against the published packages on 2026-12-07; release notes were not read, and the driver claims below rest on the installed source and on runs:

| Package | Stable | Pre-release | SQLite it bundles |
|---|---|---|---|
| `drizzle-orm` / `drizzle-kit` | 0.45.4 / 0.31.11 | `1.0.0-rc.6` (2026-11-20), `1.0.0-beta.22` | n/a |
| `better-sqlite3` | 13.2.0 (2026-11-14) | none | 3.54.1 |
| Node's `node:sqlite` | Node 24.19.0 (no experimental warning on load) | n/a | 3.53.3 |
| `@libsql/client` | 0.18.0 | `0.17.3-pre.2` | 3.45.1 |
| `@types/better-sqlite3` | 9.6.0 | n/a | n/a |

All three SQLite versions have `->`, `->>`, `json_each`, JSONB functions (3.45 and up) and `ORDER BY` inside aggregates (3.44 and up). `select jsonb('{"a":[1,2]}') ->> '$.a[1]'` returned `2` on better-sqlite3 and on `node:sqlite` (`spike/sqlite/drivers/ver.mjs`).

The SQLite drivers in drizzle-orm 0.45.4's package are `better-sqlite3`, `libsql`, `bun-sqlite`, `durable-sqlite`, `expo-sqlite`, `op-sqlite` and `sqlite-proxy`; there is no `node-sqlite` (`ls node_modules/drizzle-orm`). `1.0.0-rc.6` adds `node-sqlite`.

better-sqlite3 13.2.0 ships prebuilt binaries in the package, `linux-arm64` and `linuxmusl-arm64` among them (`node_modules/better-sqlite3/prebuilds/`). `lib/binding.js` loads them. npm infers `node-gyp rebuild` as its install script from `binding.gyp`. The spike records `"better-sqlite3": false` under `allowScripts` (`npm deny-scripts better-sqlite3`), so nothing compiles on install. It loads and reports SQLite 3.54.1 on linux-x64; on arm64 this is **not verified**.

### Transaction behaviour, proven by running

`spike/sqlite/drivers/interleave.mjs`, `rc-node-sqlite.mjs` and `libsql-timeout.mjs` ([Rerun Everything](#rerun-everything)):

| Case | Result |
|---|---|
| A. drizzle 0.45.4 better-sqlite3, `db.transaction(async …)` that writes, awaits, writes, then throws | throws "Transaction function cannot return a promise" at once. The statements after the `await` still run later, outside any transaction, and **stay written**: the log held `["after await"]`. The callback's rejection is unhandled |
| B. Same driver, synchronous transactions, 500 concurrent read-modify-write requests | counter ends at 500: nothing interleaves, because JavaScript runs one synchronous callback at a time |
| C. One connection, a hand-written async transaction (`BEGIN IMMEDIATE`, `await`, `ROLLBACK`), with another request's write in the gap | the other request's write was **rolled back with it**: on one connection, statements from another request join the open transaction |
| D. drizzle 0.45.4 libsql on a local file, 10 concurrent async read-modify-write transactions, default (deferred) | 1 succeeded, 9 failed `SQLITE_BUSY` |
| D2. The same with `behavior: "immediate"`, no busy timeout | 1 succeeded, 9 `SQLITE_BUSY` |
| D3. libsql, deferred, `PRAGMA busy_timeout = 2000` on each transaction's connection, 4 concurrent (immediate together with a timeout was not run: **not verified**) | 1 succeeded, 3 `SQLITE_BUSY` after 11 ms: the timeout does not help a read-to-write upgrade. libsql's own next read then returned `n = 0`, while better-sqlite3 read `n = 1` from the file. Why that read was stale was not investigated |
| E. drizzle `1.0.0-rc.6` `node-sqlite`, `db.transaction(async …)` that writes, awaits, writes, then throws | **no error at all**: it returns a Promise, commits at the first `await`, and both rows stay written although the callback threw |
| E2. rc.6 `node-sqlite`, 500 synchronous transactions | 500 |
| F. An in-process mutex around async transactions on one connection, a reader on the same connection | the reader saw `n = 1` from a transaction that later rolled back: a dirty read |

The real app shows case A's failure too. `spike/sqlite/http-check.ts` runs the unported Postgres `recordGame` on SQLite through the real Hono routes. It threw "Transaction function cannot return a promise". The continuation then failed on `.for`, an unhandled rejection that ended the Node process. An unported write path takes the server down, so the port must be complete.

### Recommendation

**better-sqlite3 13.2.0 + drizzle-orm 0.45.4.**

- Both are the stable releases.
- It has prebuilt arm64 binaries.
- Synchronous transactions make interleaving impossible (case B).
- An `async` callback fails loudly (case A), and the spike's `write()` helper rejects one at compile time ([Transaction Model](#transaction-model)).
- It is what Better Auth's SQLite path was run against ([Better Auth](#better-auth)).

**Runner-up: `node:sqlite` via drizzle `1.0.0-rc.6`.** It needs no native module, and the bot already uses `node:sqlite` (`home/bot/src/db.ts`: `DatabaseSync`, `journal_mode = WAL`, no transactions, no busy timeout). It loses because:

- it means pinning a release candidate, which the repo's rule (latest stable, pinned exactly) excludes;
- its transaction API is just as synchronous, so the port is the same work;
- an `async` callback silently commits half a transaction (case E) instead of failing.

Move to it when drizzle 1.0 is stable, if the native module is ever a problem.

**Not libsql.** Its async API keeps the code's shape, but in one process concurrent transactions fail with `SQLITE_BUSY` (D, D2, D3). Making them correct needs an app-level mutex, and then a reader on the shared connection sees uncommitted writes (F). It also bundles the oldest SQLite (3.45.1), and showed a stale read in D3.

**Pragmas** (`spike/sqlite/db.ts`): `journal_mode = WAL`, `synchronous = NORMAL`, `foreign_keys = ON`, `busy_timeout = 5000`.

- `synchronous = NORMAL`: in WAL a crash can lose the last commits but never corrupts. FULL cost 1.43 ms against 0.24 ms per write ([Measurements](#measurements)). With volume snapshots as the only backup, NORMAL's loss window is small. Choosing FULL is the owner's call if every acknowledged write must survive a power cut.
- better-sqlite3 turns `foreign_keys` on by default anyway: the drizzle-kit CLI run below had it on.

### Better Auth

Better Auth 1.7.12's drizzle adapter (`node_modules/@better-auth/drizzle-adapter/dist/index.mjs`):

- opens its own transactions only for `provider: "mysql"` (lines 117, 492 and 533);
- wraps calls in `db.transaction` only when `transaction: true` (line 563), and the default is false;
- on SQLite uses single statements with `returning`.

`spike/sqlite/http-check.ts` ran on a swapped copy with `provider: "sqlite"` over better-sqlite3:

- `POST /api/auth/sign-in/username` as `admin` answered 200 with a token;
- `GET /api/auth/get-session` read the session back;
- `GET /api/auth/dev/sign-in?username=red` set the cookie;
- Red then read the tournament final's match page (200) and the league clock (`{"clock":"164"}`).

Discord sign-in was not run (**not verified**).

## Transaction Model

### Inventory

`spike/sqlite/drivers/txscan.py` found every `db.transaction(` in `api/_lib/` and `scripts/` and listed what each awaits. The flagged ones were then read by hand. Results:

- **25 transactions** in `api/_lib/`: teams 6, tournament 3, rounds 3, admin-series 3, match 2, overrides 2, ingest 2, league 2, tags 1, players 1.
- **10** more in `scripts/`: seed 8, league-import 1, accounts 1.
- **21 `.for("update")`**: teams 9, tournament 7, match 2, rounds 2, ingest 1.
- **No advisory locks** in pkmn.

**Every transaction awaits only database calls.** The rest of the work sits outside them:

- `ingest.ts` reads the S3 object before its transactions and deletes old objects after them;
- `overrides.ts` drops files after its transaction;
- `scripts/accounts.ts` hashes the password before its transaction;
- `league.ts:893` and `:937` pass the request context `c` into `placeTryTeam`, which uses it only for translated text (`t(c).tryTeam`);
- `showdown.ts:394` calls `recordGame` outside any transaction.

Helpers awaited inside, such as `leagueOf(tx)` in `rounds.ts`, `shownSnapshots` and `sourceIds` in `teams.ts`, and `standsOn`, `startOver` and `giveRoundTeams` in `overrides.ts`, query only the database.

So every transaction can become synchronous with no I/O moved. This confirms the comparison's count and its claim, by a fresh read.

### What replaces the locks

- The `FOR UPDATE` row locks serialise writers that read, decide, then write: a match's games, a tournament's draw, a series' rounds and a team's slots.
- On one SQLite connection in one process, a synchronous transaction runs from `BEGIN` to `COMMIT` without yielding the event loop. No other request's statement can run inside it or between its read and its write (case B).
- `write()` opens it with `BEGIN IMMEDIATE`, so the write lock is taken before the first read. Against a second process on the file, such as a `kubectl exec` script, the transaction waits up to `busy_timeout` at `BEGIN` rather than failing mid-way.
- Each `FOR UPDATE` is therefore dropped, and `lockTournament` is deleted.
- Reads outside transactions stay `await db.select()…`: the sync driver's builders resolve immediately (`spike/sqlite/noop-check.ts` prints the row), so read-only code keeps its shape.

The helper, in `spike/sqlite/db.ts` and `conn.ts`:

```ts
export type Sync<T> = T extends PromiseLike<unknown> ? never : T;

export function write<T>(fn: (tx: Tx) => Sync<T>): T {
  return db.transaction(fn, { behavior: "immediate" }) as T;
}
```

`write(async (tx) => …)` fails to compile: `error TS2322: Type 'Promise<{ id: number; value: number; }[]>' is not assignable to type 'never'.` Plain `db.transaction(async …)` does compile: in the swap below, tsc reported no error at any of the 25 async transactions. Only the helper catches them, so the port must forbid calling `db.transaction` directly.

### Before and after: `move` in `match.ts`

Before (`api/_lib/match.ts:64`):

```ts
async function move(matchId: string, input: GameInput, by: string | null, place: …): Promise<Move> {
  return db.transaction(async (tx): Promise<Move> => {
    const [home] = await tx.select({ tournamentId: leagueMatch.tournamentId }).from(leagueMatch).where(eq(leagueMatch.id, matchId));
    if (home?.tournamentId) await lockTournament(tx, home.tournamentId);
    const [match] = await tx.select().from(leagueMatch).where(eq(leagueMatch.id, matchId)).for("update");
    if (!match) return { done: false, refused: "noMatch" };
    if (await tournamentBuilding(tx, match.tournamentId)) return { done: false, refused: "building" };
    …
    if (held) await tx.update(leagueGame).set(written).where(eq(leagueGame.id, held.id));
    else await tx.insert(leagueGame).values({ id: crypto.randomUUID(), matchId, number, ...written });
    …
    if (match.tournamentId) await settleTournament(tx, match.tournamentId);
    return { done: true };
  }).catch(tournamentRefusal);
}
```

After (`spike/sqlite/match.ts`):

```ts
function move(matchId: string, input: GameInput, by: string | null, place: …): Move {
  try {
    return write((tx): Move => {
      const match = tx.select().from(leagueMatch).where(eq(leagueMatch.id, matchId)).get();
      if (!match) return { done: false, refused: "noMatch" };
      if (tournamentBuilding(tx, match.tournamentId)) return { done: false, refused: "building" };
      …
      if (held) tx.update(leagueGame).set(written).where(eq(leagueGame.id, held.id)).run();
      else tx.insert(leagueGame).values({ id: crypto.randomUUID(), matchId, number, ...written }).run();
      …
      if (match.tournamentId) settleTournament(tx, match.tournamentId);
      return { done: true };
    });
  } catch (error) {
    if (error instanceof TournamentConflict) return { done: false, refused: "later" };
    throw error;
  }
}
```

The pattern:

- `await tx.select()` becomes `.all()` or `.get()`; `await tx.insert/update/delete` becomes `.run()`;
- helpers that take a `tx` become synchronous;
- the first `select` and `lockTournament`, which only existed to take the tournament's row lock first, are gone.

The callers in `league.ts` still `await` the result, which is harmless on a plain value.

### Ported and checked

`spike/sqlite/match.ts`, `tournament.ts` and `league-bits.ts` port all of `match.ts` and `tournament.ts`, plus `insertTeam` and `revealed()`. They type-check under the site's strict options (`npx tsc -p spike/tsconfig.json`).

`spike/sqlite/equivalence.ts` drives the same 20 moves through the Postgres modules on a clone of the seeded database (`pkmn_eq`) and through the port on its conversion:

- bans on the series 2 tournament final: by the wrong player, a barred slot, Red's, then Blue's;
- picks: before the bans, both sides, then again;
- recording games 2 and 3, fixing game 2, recording past the end, fixing game 1 to the other winner, and a missing match;
- the tournament: opening series 1's (rounds open), opening series 3's with a bad size, opening it with six, again, starting it (every match walks over), and cancelling the started tournament.

Every refusal matched, and every resulting row matched: tournaments, entrants, matches, games, sides and teams, with ids and times left out. Output, 2026-12-07:

```
same  ban by someone else: {"done":false,"refused":"notSide"}
same  ban the barred slot: {"done":false,"refused":"barred"}
same  Red bans: {"done":true}
…
same  fix game 1 to Blue: {"done":false,"refused":"past"}
same  open series 3 tournament: {"done":true}
same  start series 3 tournament: {"done":true}
same  cancel a started tournament: {"done":false,"refused":"started"}
same  rows of tournaments: 2 vs 2
same  rows of entrants: 8 vs 8
same  rows of matches: 10 vs 10
same  rows of games: 3 vs 3
same  rows of sides: 4 vs 4
same  rows of teams: 8 vs 8
```

Concurrency is not re-tested on the port, since case B already proves it for any synchronous transaction.

## Traps the Port Must Handle

1. **Correlated `sql` fragments lose their qualifiers.** In a select over one table with no join, drizzle's SQLite dialect writes every column of the selection's `sql` fragments without its table name (`isSingleTable` in `node_modules/drizzle-orm/sqlite-core/dialect.js:263`). The pg dialect has no such branch.
   - Inside a correlated subquery this rebinds names silently. `revealed()` returned as a field rendered `where "tournament_id" = "tournament_id"` (always true) and failed at run time with `ambiguous column name: id`.
   - Columns in a nested `sql` object are left alone. So the fix is to wrap the fragment (`qualified()` in `spike/sqlite/league-bits.ts`), which production code already does in `sql<boolean>\`(${revealed()})\``.
   - Every `sql` field with a subquery needs this check.
2. **A builder not run does nothing.** Inside `write()`, a `tx.update(…)` without `.run()` neither errors nor writes (`spike/sqlite/noop-check.ts`: `written: false`). tsc does not catch it. Proposed guard, **not verified**: typescript-eslint's `no-floating-promises`, which flags unhandled thenables, which drizzle's builders are. It would join the gate, which today is `tsc -b` alone.
3. **Raw `sql<T>` results change type silently.**
   - JSON expressions come back as text and need `.mapWith(JSON.parse)` (done in `spike/sqlite/snapshot-parts.ts`).
   - `sql<boolean>` comes back as `0` or `1`. It works for truthiness, but changes JSON output. There are four sites: `match.ts:136`, `league.ts:455`, `league.ts:818` and `overrides.ts:74`. The swap fixed only the first two with `.mapWith(Boolean)`, which the match page needed; the other two are left to the port.
   - `json_type` says `integer` or `real`, never `number`.
4. **Postgres-only builder calls** fail at type-check: `selectDistinctOn`, `db.execute`, `.for("update")` and `pg-core`'s `alias`. Raw SQL fails only at run time: `jsonb_*`, `::int`, `regexp_replace`, `last_value`, `like_regex`, `array_agg`, `with ordinality`, `= any(array[…])`. Both lists are in [Full-Port Inventory](#full-port-inventory).

## League Clock

Postgres had a sequence bumped by 13 statement-level triggers and one row trigger on `team` (`drizzle/0041`, `0042`).

The SQLite clock (`spike/sqlite/clock.ts`) is:

- a one-row table `league_clock (id = 1, value)`;
- 42 row triggers: `AFTER INSERT`, `UPDATE` and `DELETE` on each of the same 13 tables, plus three on `team` with the old `WHEN` condition (the row is in a match or a tournament).

`ensureClock()` runs at every start, after migrations:

- it creates any missing trigger (`CREATE TRIGGER IF NOT EXISTS`) and the row;
- then it counts the triggers and throws unless there are 42.

A drizzle-kit table rebuild drops a table's triggers ([Migrations](#migrations-and-the-baseline)), so recreating them at start keeps the clock true across migrations. No write path can forget it, because the database does the bump.

The clock is read with `readClock()`, a primary-key select, served as a string as today. Clients compare it only for change, so the new numbers mean nothing beyond that.

`spike/sqlite/clock-check.ts` on the converted database:

```
triggers: 42
rename a free team: clock 218 -> 218 (+0) 1
rename a tournament team: clock 218 -> 219 (+1) 1
record a round game: clock 219 -> 221 (+2) {"done":true}
an update that matches no row: clock 221 -> 221 (+0) 0
a refused move: clock 221 -> 221 (+0) {"done":false,"refused":"noMatch"}
delete a player, cascading to matches, games and teams: clock 221 -> 252 (+31) 1
```

Foreign-key cascades fire the triggers. A write that changes nothing no longer moves the clock, where Postgres's statement triggers did. That means fewer needless re-reads.

## Snapshot Reads

The ports are in `spike/sqlite/snapshot-parts.ts`:

| Postgres | SQLite |
|---|---|
| `listFields`: `jsonb_array_elements … with ordinality`, `jsonb_object_agg(…) where key = any(array[…])`, `jsonb_agg(… order by ordinality)` | `json_each(data, '$.<list>')`, `json_group_object(…) where key in (…)`, `json_group_array(json(…) order by mon.key)`, parsed with `mapWith` |
| `itemsMatching('$[*] ? (@.item == "TINYMUSHROOM" \|\| @.item like_regex "^[a-z]+mint$" flag "i")')` | `spendableItems()`: `json_each(data, '$.items')` where `item ->> 'item' = 'TINYMUSHROOM'`, or `lower(item) glob '?*mint' and not glob '*[^a-z]*'`. No registered function is needed |
| `jsonb_path_query_array(data->'pokemon', '$[*].species')` (`teams.ts:184`) | `speciesList()`: `json_group_array` over `json_each` where `json_type(value, '$.species') is not null` |
| `hatchedIn`: `jsonb_typeof(…) = 'number'` | `json_type(…) in ('integer', 'real')` |
| `selectDistinctOn([save.userId], …)` (`hatchedOf`) | `row_number() over (partition by user order by position desc)` in a subquery, keeping rank 1 |
| `(data->'trainer'->>'money')::int` | `cast(data ->> '$.trainer.money' as integer)` |

`spike/sqlite/bench-reads.ts` runs each Postgres read (the production helpers) and its port on the same data. It deep-compares the parsed results and times them. All seven comparable reads matched on text storage and on JSONB storage.

### Text JSON or JSONB

The same reads were timed on two copies of the converted database:

- **text:** the drizzle `text({ mode: "json" })` column;
- **JSONB:** `update snapshot set data = jsonb(data), world = jsonb(world), tm_rolls = jsonb(tm_rolls)`, then `vacuum`.

Medians of 30 to 50 runs, in ms, on the grown data (98 snapshots):

| Read | Postgres | SQLite text | SQLite JSONB |
|---|---|---|---|
| Fainted lists, one series (66 snapshots, `series.ts:188`) | 26.6 | 32.0 | **4.4** |
| Species, nickname and ability, one series (66 snapshots) | 51.0 | 70.2 | **43.3** |
| Match page team sheets | 3.1 | 3.4 | **2.2** |
| Spends ledger, one player (11 snapshots, `spends.ts`) | 19.3 | 23.6 | **10.4** |
| Hatched eggs at each player's latest snapshot (`hatchedOf`) | 46.6 | 104.6 | **48.7** |
| Living species of a team (`teams.ts:184`) | 1.0 | 1.4 | 1.0 |
| One whole `data` (about 380 KB) | 4.6 | **1.4** | 1.9 (through `json()`) |

**Decision (forced by these numbers, 2026-12-07): JSONB for the snapshot's four document columns, text JSON for the rest.**

- JSONB is faster on every read that walks the JSON, from about 1.5 times (species list, team sheets) to 7 times (fainted lists), and 22% smaller (`data`: 26.0 MB against 32.9 MB).
- Reading a whole document costs 0.5 ms more.
- The site's reads that block the event loop are exactly the walks.

How it is stored, checked in `spike/sqlite/jsonb-column.ts`:

- a drizzle `customType` whose `toDriver` returns `` sql`jsonb(${JSON.stringify(value)})` `` stores JSONB on insert, update and `onConflictDoUpdate({ set })`, the form `ingest.ts`'s upsert uses (`typeof(doc)` is `blob` after each);
- reading a whole document goes through `` sql`json(${column})` `` mapped with `JSON.parse`;
- the type's `fromDriver` throws, so a `select({ data: snapshot.data })` that forgets the wrapper fails loudly. There are 34 references to `snapshot.data` in `api/` and `scripts/` to route through the helpers.

The spike's own schema still declares these columns as text. The JSONB columns were measured on a converted copy, so the switch is part of the port.

The `hatchedOf` timed here counts hatched eggs in every snapshot before keeping rank 1. The swap's `hatchedOf` (`read-path.patch`) counts only after the rank filter, so it reads 6 snapshots instead of 66, and returned the same league page. It was not timed on its own.

## Match Page Read, End to End

To time the real `matchOf` and `leagueOf` from `api/_lib/league.ts`, a throwaway copy of the site had its schema and `db.ts` swapped for SQLite. Five files were patched on the read path; the diff is `spike/sqlite/read-path.patch` and the patcher `read-path-patch.py`:

- `db.ts` to better-sqlite3;
- `auth.ts` to `provider: "sqlite"`;
- `league.ts`: `hatchedOf`, the clock route, `alias` and the boolean `seen`;
- `match.ts`: the boolean `revealed`;
- `series-data.ts`: `alias`.

`spike/sqlite/match-read.ts` then ran the same four reads on Postgres and on SQLite text storage, without JSONB.

| Read | Postgres median (max) | SQLite median (max) | Same JSON |
|---|---|---|---|
| Tournament final as Red | 47.4 (52.0) | 16.3 (29.8) | yes, 3,505 bytes |
| Tournament final as admin | 39.7 (41.7) | 15.8 (20.3) | yes |
| Series 1 round match as Red | 26.6 (27.9) | 4.0 (5.5) | yes |
| Series 1 league page as Red | 17.6 (18.5) | 3.2 (4.1) | yes, 18,496 bytes |

## Migrations and the Baseline

### drizzle-kit issue #5782, reproduced

`spike/sqlite/kit-repro/` takes a parent table with an `ON DELETE CASCADE` child and drops `NOT NULL` from a parent column. drizzle-kit 0.31.11 generates the standard rebuild:

```
PRAGMA foreign_keys=OFF; CREATE TABLE `__new_parent` …; INSERT INTO `__new_parent` … SELECT …; DROP TABLE `parent`; ALTER TABLE `__new_parent` RENAME TO `parent`; PRAGMA foreign_keys=ON;
```

drizzle-orm's SQLite migrator runs every pending migration inside one `BEGIN … COMMIT` (`sqlite-core/dialect.js:657`), where `PRAGMA foreign_keys` is a no-op. `spike/sqlite/kit-repro/run.ts` fills two child rows and a trigger on the parent, then applies the rebuild:

```
in-app migrate(), foreign_keys ON before it: children 0 of 2, parent trigger kept: false, foreign_keys now 1
in-app migrate(), foreign_keys OFF before it: children 2 of 2, parent trigger kept: false, foreign_keys now 0
drizzle-kit migrate (CLI): children 0 of 2, parent trigger kept: false, foreign_keys now 1
```

The bug is real on the versions to pin:

- the CLI wipes the children, and so does `migrate()` on a connection with foreign keys on, as better-sqlite3 opens them by default;
- a rebuild always drops the table's triggers;
- after an in-app run with foreign keys off, they stay off, since the migration's own `PRAGMA foreign_keys=ON` is also a no-op.

### The safe way

1. Generate with `drizzle-kit generate` (dialect `sqlite`, `spike/sqlite/drizzle.config.ts`) as today, and read every migration. One with `__new_` is a rebuild, whose triggers the start recreates.
2. Never run `drizzle-kit migrate` or `drizzle-kit push` against a real file.
3. The app migrates at start, in `migrated()` (`spike/sqlite/db.ts`), before it listens:
   - set `foreign_keys = OFF` on the connection;
   - run `migrate()`;
   - run `PRAGMA foreign_key_check`, and throw on any row;
   - set `foreign_keys = ON`;
   - then `ensureClock()` recreates any dropped clock trigger.

   One replica and one process means nothing races it. An init container on the same volume would work too, but would need the same code; the start is simpler.
4. Since a bad migration then stops the app from starting, take a volume snapshot before deploying one. Backups are volume snapshots, as decided.

### Baseline

- The 44 Postgres migrations in `drizzle/` are not replayed. The port replaces `drizzle/` with one generated SQLite baseline: `spike/sqlite/drizzle/0000_baseline.sql` is that baseline for the spike's schema, to regenerate after the JSONB change. git keeps the Postgres history.
- The production file is made by the conversion below, so the baseline is applied by `migrated()` before the copy. `__drizzle_migrations` then records it, and later migrations apply normally.

### Schema port

`spike/sqlite/schema.ts` ports all 28 tables and generates a clean baseline:

| Postgres | SQLite |
|---|---|
| 8 `pgEnum`s | `text({ enum })` plus a named `CHECK … IN (…)` (drizzle's `enum` option checks only types) |
| 50 `timestamp`s, `defaultNow()` | `integer({ mode: "timestamp_ms" })`, `DEFAULT (cast(unixepoch('subsec') * 1000 as integer))` |
| `boolean` | `integer({ mode: "boolean" })`; the generated `DEFAULT true` is accepted by SQLite 3.23 and up |
| 16 `jsonb` | `text({ mode: "json" })`; object defaults are written as JSON literals. The four snapshot documents become JSONB at the port |
| `bigint({ mode: "number" })` | `integer` |
| `jsonb_array_length` in `CHECK` | `json_array_length` |
| `GREATEST` in `league_match_score` | `max(a, b)` |
| partial unique indexes | the same, `uniqueIndex().on().where()` |
| `pgSequence("league_clock")` | the `league_clock` table and triggers above |
| `onDelete` cascades, set null, restrict | the same. `foreign_keys = ON` makes them work, as `foreign_key_check` and the cascade test showed |

## Data Conversion

`spike/sqlite/convert.ts` copies the Postgres database named by `DATABASE_URL` into a new SQLite file at `SQLITE_PATH`:

1. It applies the baseline with `migrated()`.
2. It reads every table through the Postgres drizzle schema and inserts it through the SQLite one, pairing the tables by name. JSON, booleans and timestamps convert through the column types.
3. With foreign keys off, it loads in one immediate transaction, because `team`, `league_match` and `league_tournament` refer to each other.
4. It installs the clock at Postgres's `last_value + 1`.
5. It runs `foreign_key_check` and `integrity_check`.
6. It reads every table back through both schemas and compares the counts and a SHA-256 of the rows, each canonicalised with sorted keys and ISO dates.

Run on the seeded local stack grown to 98 snapshots, 2026-12-07:

```
28 tables, every one "same": e.g. snapshot 98 = 98 (checksums equal), team 38 = 38, league_game 29 = 29, user 13 = 13
{ seconds: '5.35', bytes: 117305344, foreignKeyProblems: 0, integrity: 'ok', allSame: true }
```

**What the production run from Neon needs:**

- **Time zone.** It does not matter. Converting the same database under `TZ=UTC` and under `TZ=Europe/Madrid` gave identical `created_at` integers (`user` 2uBI…: `1796657872445` both times, which is 15:37:52.445Z, the value Postgres holds as `2026-12-07 15:37:52.445606`). drizzle's pg `timestamp` columns write and read the zone-less values as UTC whatever the process zone is.
- **Precision.** Postgres keeps microseconds and JavaScript `Date`s keep milliseconds, so times truncate to the millisecond. The checksums compare through `Date` on both sides and do not see it. No code compares two times closer than a millisecond (**not verified** beyond reading `hatchedOf` and the team locks).
- **Key order.** `jsonb` reorders object keys, so converted JSON text has Postgres's key order. Nothing in the site depends on key order.
- **Connection.** Use the direct (non-pooler) connection with `sslmode=verify-full`. Stop writes first, for example by cutting over after a league night with the site read-only or down, so the copy is consistent.
- **Where it runs.** On a machine that reaches Neon, then copy the file onto the volume, or as a one-off Job mounting the volume, before the app starts. Neon's data size was not read (**not verified**); the local 98-snapshot copy took 5.4 s.
- **Converted tables.** `__drizzle_migrations` is not copied: the SQLite baseline writes its own.

## Measurements

**Method:**

- One WSL2 machine (Linux 5.15, x64), Node 24.19.0.
- Postgres 18.6 in Docker on `localhost:55432`, through Docker's port mapping. **Its numbers include a localhost TCP round trip per statement**, and `matchOf` makes about twenty sequential statements.
- SQLite is a file on the same disk.
- Data: the seed plus `npm run league-import`, grown by `spike/sqlite/grow.sql` with a third series of 6 players × 11 milestones copying the existing snapshots. That makes 98 snapshots, about the "full series of 66" ceiling in [Storage](storage.md) plus the seed's 32.
- Each figure is a median after 5 warm-up runs (writes: 100 runs, reads: 30 to 50). Writes ran on clones, `pkmn_bench` and `bench.db`.

| Operation | Postgres | SQLite |
|---|---|---|
| Record a game: fix a tournament final game (`fixGame`, settles the tournament) | 12.55 ms | 0.72 ms |
| Fix a round game | 4.53 ms | 0.16 ms |
| League clock read | 0.46 ms | 0.01 ms |
| Match page, tournament final as Red (`matchOf`, text storage) | 47.4 ms | 16.3 ms |
| Snapshot walks | see [Snapshot Reads](#text-json-or-jsonb) | |

"A game being recorded" is timed with `fixGame`. It runs the same `move` transaction as `recordGame` (read the match and its games, write the game, recount the match, settle the tournament), and it can repeat on the same game without the match closing after two wins.

`write()` rolls back on a throw: `noop-check.ts` updated a team inside it and then threw, and the name was unchanged afterwards (`rolledBack: true`). The same path returns `later` on a `TournamentConflict`, which the equivalence run never reached.

**Writes and the WAL** (`spike/sqlite/bench-writes.ts`):

- A burst of 2,000 `fixGame` writes took 476 ms (0.24 ms each).
- The WAL peaked at 4,120,032 bytes, SQLite's default auto-checkpoint of 1,000 pages. It stayed at that size and was reused, and the database file did not grow.
- With `synchronous = FULL` a write took 1.43 ms.

**File size:**

- Postgres's `snapshot` table is 42 MB, compressed by TOAST.
- The SQLite file is 117 MB as text and 91 MB as JSONB, almost all of it snapshots (`dbstat`).
- Per snapshot, as text: `data` about 335 KB, `world` 626 KB, `tm_rolls` 225 KB.
- A 66-snapshot series is about 80 MB as text. That is small for a volume, but `world` is the largest column, and whether it must stay in the database was not looked at.

**Event loop.**

- A synchronous query blocks the event loop for its whole duration: one series-wide 66-snapshot walk took 72.5 ms as text and 43.3 ms as JSONB.
- Reads that arrive together queue: N of them hold the loop for about N times one read. A synthetic burst (30 requests within 30 ms) gave stalls of 1,268 ms on text and 55 ms on JSONB. That pair does not fit 20 × 43 ms, depends on timer batching, and is not used as evidence.
- Under Postgres, async I/O would interleave them instead.
- At six players this is acceptable, and JSONB makes each read shorter. A single page that reads every snapshot of a series is the thing to watch.

**Another process holding the lock** (`bench-writes.ts`, a child process holding `BEGIN IMMEDIATE` for 2 s):

- With `busy_timeout = 5000` the API's write waited 2,004 ms and wrote. The whole event loop was stalled for those 2,004 ms, because better-sqlite3 waits synchronously.
- With `busy_timeout = 0` it failed at once with `SQLITE_BUSY`.
- So scripts run in the pod (`admin:create`, imports) must keep their transactions short. A long one freezes every request for that long.

## Not Ported in the Spike

Two Postgres-only reads named in the brief were not ported or run. They are sized in the inventory below:

- `showdown.ts:348`'s `regexp_replace`;
- `wrapped.ts`'s quiz-script reads (`jsonb_array_elements … with ordinality`, `array_agg`).

## Full-Port Inventory

From reading `api/_lib/` and `scripts/`, plus a type-check of the whole site with the SQLite schema and `db.ts` swapped in. That type-check gave 57 errors: `teams.ts` 13, `league.ts` 11, `tournament.ts` 10, `league-import.ts` 7, `rounds.ts` 5, `series-data.ts` 4, `match.ts` 2, and 1 each in `ingest`, `seed`, `wipe-imports`, `item-icons` and `admin-create`. Raw-SQL idioms were found by grep, since tsc misses them. Effort is a guess in working days.

| Module | What changes | Effort |
|---|---|---|
| `schema.ts`, `db.ts`, migrations | Move in the spike's schema, `db.ts`, `write()`, `migrated()` and the clock. JSONB custom type on the four snapshot documents. Regenerate the baseline and delete `drizzle/` | 0.5 |
| `match.ts`, `tournament.ts` | Move in the port (done in the spike) | 0.5 |
| `teams.ts` | 6 transactions, 9 `FOR UPDATE`, `homeMatches` and `drafting` sync, `livingOn` → `speciesList()`, `startOver`'s whole-snapshot read through `json()` | 1.5 |
| `rounds.ts`, `overrides.ts`, `ingest.ts`, `admin-series.ts`, `tags.ts`, `players.ts` | 13 transactions to sync. `rounds.ts`'s `leagueOf(tx)` becomes sync. `overrides.ts:74` `jsonb_typeof`. `ingest.ts`'s snapshot upsert writes JSONB | 1.5 |
| `league.ts` | 2 transactions, `hatchedOf` (window), clock route, `alias`, `sql<boolean>` ×2 | 0.5 |
| `series.ts`, `spends.ts`, `wrapped.ts`, `series-data.ts`, `profiles.ts`, `admin-reads.ts` | `snapshot-parts` port (done). `spends.ts` → `spendableItems()`. `wrapped.ts`'s quiz script reads (`jsonb_array_elements … with ordinality`, `array_agg`, `jsonb_array_length`). `series-data.ts`'s `::int`/`::float8` casts and `alias`. Whole-document reads in `admin-reads.ts:129` and `series.ts:114` through `json()` | 1.5 |
| `showdown.ts` | `regexp_replace(lower(id), '[^a-z0-9]+', '', 'g')` at `:348`. Imported match ids are not all UUIDs (`league-import.ts` keeps the dump's), so a better-sqlite3 user function (`client.function(…)`) or a match in JavaScript over the few candidates (**not verified**). The Showdown login server endpoints read `user` and need nothing else Postgres-only | 0.5 |
| `auth.ts`, home sign-in | `provider: "sqlite"` (run above). pkmn keeps its own `user`, `session` and `account`; learning the reader from home's `/api/me` is the separate sign-in split, not sized here | 0.25 (plus the split) |
| `oauth.ts`, `mcp.ts`, `mcp-view.ts` | No database access of their own (`oauth.ts` imports only `auth` and `env`; the MCP calls the site's routes). Nothing changes | 0 |
| `sweep.ts`, `showdown-admin.ts`, `games.ts`, `item-icons.ts`, `files.ts`, `sets.ts`, `access.ts` | Plain builder queries; check each `sql` fragment for the qualifier trap | 0.5 |
| Scripts | `admin-create`, `seed` (8 transactions), `league-import` (1 transaction, `onConflictDoUpdate` with `excluded`), `wipe-imports` and `item-icons` all import `pool` and use `db.transaction(async …)`. `target.ts` guards on `DATABASE_URL`'s host and becomes a guard on `SQLITE_PATH`. In production they run in the pod through `kubectl exec`, with short transactions ([Measurements](#measurements)). `convert.ts` moves to `scripts/` for the cutover | 1.5 |
| Local stack | `compose.yaml` loses `postgres` (MinIO stays). `.env.example` drops `DATABASE_URL` for `SQLITE_PATH`. `drizzle.config.ts` switches to dialect `sqlite`. `scripts/dev-api.ts` is unchanged, since `db.ts` migrates at start. `package.json` drops `pg`, `@types/pg` and `db:migrate` | 0.25 |
| Vercel | `vercel.json`'s `buildCommand` (build, `db:migrate`, preview seed) and crons go with the move off Vercel. The daily sweep needs a cluster CronJob | with the deploy task |
| Gate | Add `spike/tsconfig.json`-style coverage. Forbid `db.transaction` outside `write()`. Consider `no-floating-promises` | 0.25 |
| Docs | [The pkmn Site](../../pkmn/site/explanation/site.md) (Data and Storage, Performance, the league clock decision), [How to Run and Deploy the Site](../../pkmn/site/how-to/run-and-deploy-the-site.md), [How to Verify the Site](../../pkmn/site/how-to/verify-the-site.md) and the `verify-site` skill | 0.5 to 1 |

**Total: about 8 to 10 days**, excluding the sign-in split, the container image and the cluster manifests.

## Open Risks

- **arm64.** The prebuilt `linux-arm64` binary was not loaded on an arm64 machine (**not verified**). `docker run --platform linux/arm64 node:24-slim` failed with `exec format error`: this machine has no arm64 emulation, and installing it was out of scope. If it fails, the fallback is `node-gyp` in the image build or `node:sqlite`.
- **Event-loop stalls.** Every SQLite call is synchronous. A route that walks many snapshots, or a script holding the write lock from another process, freezes all requests for its duration ([Measurements](#measurements)). JSONB, short script transactions and a modest `busy_timeout` contain it.
- **Silent no-ops and lost qualifiers** ([Traps](#traps-the-port-must-handle)) are invisible to tsc. The port's check is to drive every write route on the local stack and read the database back. The `verify-site` skill does this, with the equivalence approach as a model.
- **Migration discipline.** A forgotten `foreign_keys = OFF`, or one run of `drizzle-kit migrate` or `push` on a real file, deletes child rows through cascades.
- **`synchronous = NORMAL`** can lose the last transactions on power loss: an owner choice.
- **WAL on Longhorn.** A `ReadWriteOnce` Longhorn volume is ext4 on a block device ([Storage](storage.md)), so WAL is safe there. This was not tested on `tom` (**not verified**).
- **Discord sign-in** on SQLite was not run.
- **`npm outdated`** in `pkmn/site/` already lists outdated packages on `main` (for example `@aws-sdk/client-s3` 3.1156.0 against 3.1185.0). That is unrelated to the spike; the two packages it adds are at their latest.

## What Is Kept and What Is Throwaway

All of it is under `pkmn/site/spike/` and outside the gate's `tsconfig.api.json`. It is type-checked by `npx tsc -p spike/tsconfig.json`, and `npm run gate` still passes. `package.json` gains `better-sqlite3` 13.2.0, `@types/better-sqlite3` 9.6.0 and the `allowScripts` entry.

**Meant to be kept**, moved into `api/_lib/` and `scripts/` by the port:

- `sqlite/schema.ts`, `db.ts`, `conn.ts` (becomes `api/_lib/db.ts`) and `clock.ts`;
- `match.ts`, `tournament.ts`, `league-bits.ts` (its pieces go back to `series-data.ts` and `teams.ts`) and `snapshot-parts.ts`;
- `drizzle.config.ts` and `drizzle/0000_baseline.sql` (regenerated after JSONB);
- `convert.ts`.

**Throwaway:**

- `bench-reads.ts`, `bench-writes.ts`, `equivalence.ts`, `match-read.ts`, `http-check.ts`, `clock-check.ts`, `noop-check.ts` and `jsonb-column.ts`;
- `kit-repro/`, `read-path.patch`, `read-path-patch.py`, `grow.sql` and `spike/tsconfig.json`;
- `drivers/`, the driver proofs and the transaction scan.

## Rerun Everything

- **Branch:** `pkmn-sqlite-spike`
- **Worktree:** `/home/david/workspace/enbraile/.claude/worktrees/agent-a64e527eec211ee8a`

From `pkmn/site/` in the worktree:

```sh
npm ci
cp .env.example .env.local   # then point DATABASE_URL at :55432 and S3_ENDPOINT at :59000, set BETTER_AUTH_SECRET
export COMPOSE_PROJECT_NAME=sqlspike POSTGRES_PORT=55432 MINIO_PORT=59000 MINIO_CONSOLE_PORT=59001
SHOWDOWN_LOGIN_PUBLIC_KEY=x docker compose up -d --wait postgres minio bucket
npm run db:migrate && npm run seed && npm run league-import     # saves/ copied from the main checkout
docker exec -i sqlspike-postgres-1 psql -U postgres -d pkmn < spike/sqlite/grow.sql
npx tsc -p spike/tsconfig.json && npm run gate

npx tsx --env-file=.env.local spike/sqlite/convert.ts                    # Postgres → spike/sqlite/data/pkmn.db
npx tsx --env-file=.env.local spike/sqlite/bench-reads.ts                # snapshot reads, text
cp spike/sqlite/data/pkmn.db spike/sqlite/data/jsonb.db
node -e "new (require('better-sqlite3'))('spike/sqlite/data/jsonb.db').exec('update snapshot set data = jsonb(data), world = jsonb(world), missing = jsonb(missing), tm_rolls = jsonb(tm_rolls); vacuum')"
JSONB=1 SQLITE_PATH=spike/sqlite/data/jsonb.db npx tsx --env-file=.env.local spike/sqlite/bench-reads.ts

docker exec sqlspike-postgres-1 psql -U postgres -c "drop database if exists pkmn_eq" -c "create database pkmn_eq template pkmn"
DATABASE_URL=postgres://postgres:postgres@localhost:55432/pkmn_eq SQLITE_PATH=spike/sqlite/data/eq.db npx tsx --env-file=.env.local spike/sqlite/convert.ts
DATABASE_URL=postgres://postgres:postgres@localhost:55432/pkmn_eq SQLITE_PATH=spike/sqlite/data/eq.db npx tsx --env-file=.env.local spike/sqlite/equivalence.ts
SQLITE_PATH=spike/sqlite/data/eq.db npx tsx spike/sqlite/clock-check.ts
SQLITE_PATH=spike/sqlite/data/eq.db npx tsx spike/sqlite/noop-check.ts

docker exec sqlspike-postgres-1 psql -U postgres -c "drop database if exists pkmn_bench" -c "create database pkmn_bench template pkmn"
DATABASE_URL=postgres://postgres:postgres@localhost:55432/pkmn_bench SQLITE_PATH=spike/sqlite/data/bench.db npx tsx --env-file=.env.local spike/sqlite/convert.ts
DATABASE_URL=postgres://postgres:postgres@localhost:55432/pkmn_bench SQLITE_PATH=spike/sqlite/data/bench.db npx tsx --env-file=.env.local spike/sqlite/bench-writes.ts

npx tsx spike/sqlite/kit-repro/run.ts                                    # drizzle-kit #5782
npx tsx spike/sqlite/jsonb-column.ts                                     # JSONB custom column
npx tsx --env-file=.env.local spike/sqlite/match-read.ts /tmp/match-pg.json   # match page on Postgres
```

**The match page on SQLite, and the HTTP and Better Auth check**, run in a throwaway copy of the site with the swap applied:

```sh
mkdir swap && cp -r api scripts shared spike swap/ && cp -r api swap/api.orig
ln -s "$PWD/node_modules" swap/node_modules && echo '{ "type": "module" }' > swap/package.json
sed 's#../../api/_lib/export/export.js#./export/export.js#' spike/sqlite/schema.ts > swap/api/_lib/schema.ts
cp spike/sqlite/snapshot-parts.ts swap/api/_lib/snapshot-parts.ts
uv run python3 -I spike/sqlite/read-path-patch.py swap/api/_lib
```

Then, from `swap/`:

```sh
SQLITE_PATH=<worktree>/pkmn/site/spike/sqlite/data/pkmn.db npx tsx --env-file=<worktree>/pkmn/site/.env.local spike/sqlite/match-read.ts /tmp/match-lite.json
SQLITE_PATH=<a copy of pkmn.db> npx tsx --env-file=<worktree>/pkmn/site/.env.local spike/sqlite/http-check.ts
```

**The driver programs** are in `spike/sqlite/drivers/`. They write their database files next to themselves, so copy them into a scratch directory and run them there:

- `interleave.mjs`, `libsql-timeout.mjs` and `ver.mjs` need `npm i --save-exact better-sqlite3@13.2.0 @libsql/client@0.18.0 drizzle-orm@0.45.4` in that directory;
- `rc-node-sqlite.mjs` needs `drizzle-orm@1.0.0-rc.6` in a separate one;
- `uv run python3 -I spike/sqlite/drivers/txscan.py .` runs from `pkmn/site/`.
