# tom Migration — Storage, Postgres and Files on tom

> **Decided instead (owner, 2026-12-07):** SQLite, not Postgres. Each app (home, pkmn, zombies) gets its own SQLite file on its own Longhorn volume, opened by its single API process. **Why:** changing the code is cheap, the Postgres-only features can be replaced, and with one node and one process per app there is no database server or operator to run; the porting cost and losing the rollback to Vercel, this comparison's objections, do not weigh for the owner. Backups are Longhorn's recurring backups of every volume to B2, not Litestream or app-level dumps. pkmn's files stay on B2 through the cutover and move to `tom` later. The decisions live in [Discovery → Storage](discovery.md#storage), [Backups](discovery.md#backups) and [Files](discovery.md#files). This comparison stays as the evidence. The task entries it names in plain text below were removed or rewritten on 2026-12-07 ([tasks](tasks.md)), and its quotes of the discovery doc, such as "B2 keeps only the backups", are of that morning's text.

The comparison asked for by the task entry "Decide the storage, Postgres and bucket software on tom". Written by the agent on 2026-12-07 from:

- this repository's code;
- the owner's `dloez` repository (`docs/homelab/`, `homelab/`), read at commit `614fc6d`, with every fact cited here rechecked against its latest `main`, `54e9ef4`. The cluster had applied `d16bb23c`;
- read-only `kubectl` and `flux` calls against `tom` on 2026-12-07;
- the official sources linked below, fetched on 2026-12-07.

A claim marked **not verified** was not confirmed against a primary source. Nothing here was decided when it was written: every recommendation waited for the owner.

## Recommendation

**Database: Postgres on `tom`, one instance, run by CloudNativePG, archiving WAL to a B2 backup bucket.** SQLite would serve six players' load easily. What makes it costly is the code and the plan's order:

- Drizzle's better-sqlite3 driver cannot run an `async` transaction, and pkmn has 25 transactions and zombies 12, most of them awaiting reads inside.
- pkmn and home are two processes over one set of sign-in tables. A SQLite file cannot be opened from both, so the sign-in split would have to come first.
- A SQLite build of pkmn cannot run on Vercel. Staging and the cutover's rollback would then no longer run the same code as production.

None of these is a performance limit. They are a rewrite and a reordering ([SQLite](#3-sqlite-per-app-with-litestream)).

**Files: keep them on Backblaze B2 for now (option C), and move only the database.** The limit the tournament hit was Neon's transfer, not B2's. B2's pricing page, as fetched on 2026-12-07, bills nothing for Class A, B or C calls, and egress is free up to three times the data stored. Today a browser talks to B2 directly. A store on `tom` would send every 16 MiB upload part through the 2 GB VPS and the home uplink. It would also put the files on the one drive `tom`'s own docs call its weak point ([The Cluster as Measured](#the-cluster-as-measured)). If the owner keeps the goal of leaving B2, the store to run is **PGSTY Silo** (the renamed `pgsty/minio` the local stack already uses) on a single-replica Longhorn volume.

**What the cluster showed overturns two assumptions in the plan.** These are evidence, not questions:

- `tom` has **one** node that takes workloads. `controlplane1` carries the `NoSchedule` control-plane taint, and Longhorn runs only on `worker1`. "Two replicas, one per node" cannot be had today. A replicated Postgres, or a two-node Garage, has nowhere to put its second copy.
- `worker1`'s drive is a DRAM-less QLC NVMe that `dloez` documents as stalling under sustained writes. A stall takes every Longhorn volume read-only at once. So the backup to B2, and a restore that has been tested, are the real safety for any choice here. In-cluster redundancy is not.

## Decisions for the Owner

1. **Postgres or SQLite?** Recommended: Postgres via CloudNativePG. The alternatives:
   - Postgres as a plain StatefulSet with nightly dumps;
   - SQLite per app with Litestream, which reorders the plan ([What Each Choice Changes in the Tasks](#what-each-choice-changes-in-the-tasks)).
2. **Do pkmn's files leave B2 in this migration?** Recommended: no; keep `pkmn-site-enbraile` on B2 and revisit after the cutover. The alternative is a store on `tom` (Silo), reached through `casper`. Choosing to keep them reopens two of the owner's 2026-12-07 decisions: that "the buckets" move to `tom`, and that "B2 keeps only the backups" ([Discovery → Goal](discovery.md#goal)).
3. **Does the data live with one copy on `worker1` until it has a better drive or a second worker?** Recommended: yes, explicitly, with continuous backups to B2 as the safety. The alternative is to untaint `controlplane1` and add its disk to Longhorn, so a volume can keep two replicas. That is a homelab change in `dloez`, and the homelab docs recommend it as the durable fix.

The entry's other questions, logs and alerts and an outside uptime check, left the queue on 2026-12-07: the owner builds monitoring in parallel, outside it.

## What the Apps Need

### Write Concurrency

- **One API process per app** on `tom`, per the plan.
- **About six players.** On a league night, a handful of match pages ask the league clock every 5 to 20 s ([Site League → Decisions](../../pkmn/site/explanation/league.md#decisions)). In the quiz, each player's page asks `quiz/clock` every second.
- **Reads dominate.** The writes are a ban, a pick, a result, a quiz answer, a snapshot upload or a team edit: one at a time per player, in transactions of a few statements.
- **One write per run per reply in zombies.** A coach reply holds a lease row for up to 60 s, but outside any transaction (`acquire`/`release` in `zombies/site/api/_lib/coach.ts`). No transaction anywhere awaits a call to Claude, S3 or another service: the S3 read in `ingest` happens before its transaction (`pkmn/site/api/_lib/ingest.ts`).
- **Peak writes are a few per second, each lasting milliseconds.** Both engines handle that with room to spare. SQLite's own guidance puts sites under 100K hits a day well inside its range ([whentouse.html](https://www.sqlite.org/whentouse.html)).

### pkmn (`pkmn/site/`)

**Size.** 28 tables in `api/_lib/schema.ts` and 44 forward migrations in `drizzle/`.

**Data volume.** The data is small:

- A snapshot's export is about 384 KB of JSON ([The pkmn Site → Performance](../../pkmn/site/explanation/site.md#performance), "Database transfer (2026-12-05)").
- Series 1 has 6 players, 11 milestones and 6 snapshots, read through the site's admin routes on 2026-12-07. Their save zips are 0.9 to 2.7 MB.
- So even a full series of 66 snapshots is about 25 MB of JSON.
- The database's total size was not measured: Neon's console was not read.

**Transfer.** The tournament's limit was Neon's 5 GB of monthly transfer, used up in five days, after which pkmn moved to Neon's Launch plan on 2026-12-05. Most of that transfer was whole snapshots read every 5 s by the match page. `listFields` and `itemsMatching` (`api/_lib/snapshot-parts.ts`) cut the match page's read from 862 to 39 KB ([The pkmn Site → Data and Storage](../../pkmn/site/explanation/site.md#data-and-storage), and Decisions). On `tom` the database sits beside the API, so transfer stops costing anything under either engine.

**Postgres features used**, with what SQLite would need instead:

| Feature | Where | SQLite equivalent or redesign |
|---|---|---|
| `jsonb` columns (16) | `snapshot.data`, `world`, `missing`, `tm_rolls`; `team.slots`, `pool`, `free_pool`; `series.pool`; `pokemon_set.moves`, `tags`; `league_try.members`; `quiz_session.script`; and others | `text({ mode: "json" })` |
| `jsonb_array_elements … with ordinality`, `jsonb_agg`, `jsonb_object_agg`, `jsonb_each`, `= any(array[…]::text[])` | `api/_lib/snapshot-parts.ts` (`listFields` and `pokemonFields`, called from `league.ts`, `series.ts`, `spends.ts`, `wrapped.ts` and `export/export.ts`) | `json_each` (its `key` gives the order), `json_group_array`, `json_group_object`, `IN (…)`. A rewrite of the one helper. The owner's transfer optimisation stays, since the shape is the same |
| `jsonb_path_query_array` with a filter and `like_regex … flag "i"` | `snapshot-parts.ts` `itemsMatching`, used by `spends.ts`; `teams.ts:184` | No JSON path in SQLite. `json_each` plus `WHERE`, and a regex function registered from Node (better-sqlite3 has `function()`), or the filter moved into TypeScript |
| `->`, `->>`, `::int`, `::float8`, `jsonb_typeof`, `jsonb_array_length` | `series-data.ts:280-287`, `spends.ts:36`, `league.ts:198`, `overrides.ts:74`, `item-icons.ts:126`, `wrapped.ts:186-190,475` | `->`, `->>` (SQLite 3.38+), `json_type`, `json_array_length`, `CAST` |
| `jsonb_array_length` inside `CHECK` | `team_slots_size`, `pokemon_set_moves`, `league_try_members` | `json_array_length` works in a SQLite `CHECK` |
| `GREATEST` in a `CHECK` | `league_match_score` | `max(a, b)` |
| A sequence plus 13 `FOR EACH STATEMENT` triggers and one `FOR EACH ROW` (the league clock) | `drizzle/0041_league_clock.sql`, `0042_league_clock_triggers.sql`; read with `last_value`/`is_called` in `league.ts:620` | No sequences, and only `FOR EACH ROW` triggers. A one-row counter table bumped by row triggers. The reason a sequence was chosen ("`nextval` takes no lock and so cannot deadlock against the match module's row locks") does not arise with a single writer. Bulk writes bump it once per row, harmless for a "has it moved?" clock |
| `SELECT … FOR UPDATE` (21) | `match.ts`, `rounds.ts`, `tournament.ts`, `teams.ts`, `ingest.ts` | None. SQLite has one writer, so a write transaction started with `BEGIN IMMEDIATE` serialises them. This holds only if every write transaction takes the write lock before it reads |
| Interactive transactions (25 `db.transaction(async …)`) with awaits inside | `teams.ts`, `match.ts`, `tournament.ts`, `rounds.ts`, `ingest.ts`, `league.ts`, `overrides.ts`, `admin-series.ts`, `tags.ts`, `players.ts` | **The largest cost** ([below](#drizzles-sqlite-transactions)) |
| `selectDistinctOn` | `league.ts:203` (`hatchedOf`) | A window function (`row_number() over (partition by …)`) |
| `regexp_replace(lower(…), '[^a-z0-9]+', '', 'g')` | `showdown.ts:348` | A registered function, or a stored normalised ID |
| Partial unique indexes | `series_one_running_idx`, `quiz_session_one_open` | Supported, and Drizzle's sqlite-core has `.where()` on an index |
| 8 `pgEnum`s | `scene`, `ingestion`, `series_state`, `milestone_mark`, `league_mode`, `tournament_state`, `showdown_outcome`, `quiz_phase` | `text` with a `CHECK`, or Drizzle's `text({ enum })` |
| `onConflictDoUpdate` with `setWhere`, `excluded.*`, `RETURNING` | `showdown.ts:205`, `ingest.ts:146`, `scripts/league-import.ts:387`, `wrapped.ts:499` | Supported (`ON CONFLICT … DO UPDATE … WHERE`, `RETURNING` since 3.35) |
| 50 `timestamp` columns without time zone; `defaultNow()` | throughout | `integer({ mode: "timestamp_ms" })`, the shape Better Auth's CLI generates. Postgres keeps them as they are; the container's time zone must stay UTC, as on Vercel (**not verified** on Vercel) |
| Better Auth over `user`, `session`, `account`, `verification` | `api/_lib/auth.ts` (`drizzleAdapter(db, { provider: "pg" })`) | `provider: "sqlite"`. Leave the adapter's `transaction` option off, its default, with better-sqlite3 ([Better Auth → Drizzle adapter](https://www.better-auth.com/docs/adapters/drizzle)) |
| Direct `DATABASE_URL` access from scripts | `scripts/admin-create.ts`, `seed.ts`, `league-import.ts`, `wipe-imports.ts`, guarded by `scripts/target.ts` | With SQLite they can only run inside the pod, through `kubectl exec`, or against a restored copy. The plan's "`npm run admin:create` against the staging database" becomes an exec into the pod |

The site's MCP server calls the API's own routes and never SQL ([The Site's MCP Server](../../pkmn/site/explanation/mcp.md)). Neither engine changes it.

### home (`home/site/`)

- Better Auth (`home/site/api/_lib/auth.ts`) over pkmn's four sign-in tables, through its own `pg` pool (`max: 3`).
- Its schema (`api/_lib/schema.ts`, 4 tables) has no migrations of its own today. pkmn's migrations create the tables.
- It needs nothing Postgres-specific beyond what Better Auth needs, so after [the split](discovery.md#the-sign-in-split) it is the easiest app for SQLite.
- Before the split, it is a second process writing the same tables as pkmn (sessions, accounts). That is the one thing a SQLite file on a `ReadWriteOnce` volume cannot serve.

### zombies (`zombies/site/`)

**Size.** 18 tables and 18 migrations. Map images up to 4 MB each are kept in `map_images.bytes` (`bytea`, a `customType`).

**Postgres features used:**

- `pg_advisory_xact_lock(hashtext(…))` at 6 sites: `maps.ts` ×3, `runs.ts` (`lockPerson`, and the coach lock), and `coach.ts` `deliver`.
- 12 `db.transaction(async …)` with awaits inside.
- One `for("update")`, in `runs.ts:729`.
- `generatedAlwaysAsIdentity` keys.
- Partial unique indexes: `run_members_one_active_run`, and `feedback_one_rating_per_card` used as an `onConflict` `targetWhere`.
- `timestamp with time zone`.
- Raw SQL with `cross join lateral jsonb_array_elements`, `jsonb_build_object`, `jsonb_agg` and `union all` over five tables (`runs.ts:123`, `runs.ts:755`).

**Driver choice.** The zombies site docs say `pg` was kept over Neon's serverless driver for these "interactive transactions and advisory locks" (The Zombies Site → Decisions).

**Fit for SQLite.** A single writer makes the advisory locks unnecessary, but the transactions hit the same wall as pkmn's. Zombies has the most raw SQL per table of the three apps. Its scripts (`npm run runs`, `watch`, `publish`, `delete-run`) go through its API, not the database.

### dj and the Bot

- The DJ panel (`dj/panel/`) has no database: its API forwards to the bot.
- The bot (`home/bot/src/db.ts`) already runs SQLite through `node:sqlite` with `journal_mode = WAL`, on a 1 Gi `longhorn-single-replica` volume, in one process ([The Enbraile Bot → How It Runs](../../home/bot/explanation/bot.md#how-it-runs)). That pattern works on `tom` today.
- No backup of that volume was found: Longhorn's backup target is empty, and no Litestream runs.

### Files

**Buckets.** `pkmn-site-enbraile` and `pkmn-site-preview-enbraile` hold (on 2026-12-07; the preview bucket was deleted on 2026-12-08, and production's files moved to a store on `tom` on 2026-12-09, [tasks](tasks.md#serve-pkmns-files-from-a-bucket-store-on-tom)):

- game zips under `games/`;
- save zips under `saves/`, up to 100 MiB (`shared/save-upload.ts`);
- item icon sheets;
- Showdown battle logs under `showdown/battles/`.

No doc records the buckets' sizes, and they were not read (**not verified**).

**How the code reaches them** (`api/_lib/files.ts`):

- **Uploads** are multipart from the browser, with presigned `UploadPart` URLs: parts of at least 16 MiB, four at once (`shared/upload.ts`).
- **Downloads** use presigned `GetObject` URLs with a `Content-Disposition`.
- **The API itself** calls `CreateMultipartUpload`, `CompleteMultipartUpload`, `AbortMultipartUpload`, `ListMultipartUploads`, `HeadObject`, `GetObject` (whole and by `Range`, `readRange` for item icons), `PutObject`, `DeleteObject` and `ListObjectsV2`.
- **The daily sweep** (`api/_lib/sweep.ts`) lists the bucket and deletes what no row names.
- **The S3 client** sets `forcePathStyle` and checksums `WHEN_REQUIRED`.

**Out of scope.** The bot's transcripts bucket and the Showdown asset mirror stay on B2 ([Discovery → Scope Edges](discovery.md#scope-edges)). Nothing below changes them.

**What the docs say about B2's limits.** They record no B2 limit being hit. Whether B2 came near one was asked in the load check's entry, and dropped from it on 2026-12-07, since the files stay on B2 through the cutover either way.

## The Cluster as Measured

Read on 2026-12-07 with `kubectl get nodes`, `kubectl describe node`, the kubelet's `/stats/summary` (the Metrics API is not installed, so `kubectl top` fails), and Longhorn's `nodes`, `volumes`, `settings` and `backuptargets`:

| | `controlplane1` | `worker1` |
|---|---|---|
| CPU, memory | 4 cores, 15.6 GiB | 4 cores, 15.6 GiB |
| Taint | `node-role.kubernetes.io/control-plane:NoSchedule` | none |
| Memory in use (working set) | 2.0 GiB | 4.1 GiB; **11.5 GiB available** |
| CPU in use | 0.23 cores | 0.34 cores |
| Requests / limits | 1.0 GiB / 0.3 GiB | 2.3 GiB / 10.4 GiB (69 % of allocatable) |
| Root disk | 997 GB, 975 GB free | 100 GB, 47 GB free |
| Longhorn | not a Longhorn node | `default-disk` (`/var/lib/longhorn`, 100 GB, 47 GB available, 30 GB reserved); `persistent-cluster-data` (895 GB, **877 GB available**) |

Workloads today: pihole, dj (bot, `lyrics-timer`, tailscale), showdown, Pangolin's site connector, Flux, Longhorn, cert-manager, external-secrets, external-dns, MetalLB and Traefik. The heaviest are `showdown` (455 MiB) and `lyrics-timer` (385 MiB, limited to 2 CPUs).

**Storage classes.**

- The class marked default on the cluster is `longhorn`, made by the Helm chart: `numberOfReplicas: 3`, and `replica-soft-anti-affinity` is `false`. A claim that names no class would get a volume whose replicas cannot all be scheduled.
- `docs/homelab/explanation/architecture.md` (Storage) says the default is `longhorn-single-replica`. The cluster disagrees with that doc. **Every manifest here must name `longhorn-single-replica`.**
- The only volume is the bot's `dj-data`: 1 Gi, one replica, on `worker1`.

**Backups and snapshots.** Longhorn's backup target `default` has no URL (`available: false`), and there are no recurring jobs. The CSI `VolumeSnapshot` CRDs are not installed, so CloudNativePG's volume-snapshot backups are not available without adding the snapshot controller.

**The drive.** `docs/homelab/explanation/architecture.md` (Storage) records:

- `worker1`'s drive is a DRAM-less QLC NVMe that stalls under sustained writes.
- A stall takes every Longhorn volume down at once, aborts their ext4 journals, and sometimes wedges the node until a power-cycle.
- `engineReplicaTimeout` is 30 s.
- `nodeDrainPolicy` is `always-allow`, so draining `worker1` takes every volume offline.
- "The durable fix is a drive with DRAM/PLP or a second node so `numberOfReplicas` can be 2."

**Memory is not the constraint.** Every option below fits in a few hundred MiB against 11.5 GiB available. The drive and the single node are the constraint, and they hit Postgres, SQLite and a bucket store alike.

**The front door.**

- `casper` is UpCloud's 1 CPU / 2 GB plan.
- Its Traefik sets `readTimeout: 30m` and no request body cap (`homelab/apps/casper/config/traefik/traefik_config.yml`).
- On `tom`, the Pangolin site connector runs in namespace `pangolin`, and its blueprint ConfigMap is empty (`public-resources: {}`).
- The home uplink's upload bandwidth is not recorded anywhere read (**not verified**).

## Database Options

### 1. Postgres by CloudNativePG

**Versions and images.**

- CloudNativePG 1.30.2 (2026-11-17) is the latest stable ([releases](https://github.com/cloudnative-pg/cloudnative-pg/releases)).
- Its supported-releases table gives 1.30 for Kubernetes 1.34–1.36. It lists 1.37, `tom`'s version, as "tested, but not supported". 1.31, which adds 1.37, is at RC2 (2026-12-04) and expected in December 2026 ([supported releases](https://github.com/cloudnative-pg/cloudnative-pg/blob/main/docs/src/supported_releases.md)).
- Postgres 18 is supported, and the default operand is `18.7-system-trixie`.
- The operator, operand and Barman Cloud plugin images all publish `linux/arm64` (image indexes on `ghcr.io`, read 2026-12-07).

**Backups.**

- The in-tree `barmanObjectStore` is deprecated and removed in 1.32 (about March 2027). Backups go through the **Barman Cloud Plugin** (v0.16.0, 2026-11-09), which needs CloudNativePG 1.30 or newer. It recommends cert-manager for its certificates, or certificates of your own, and cert-manager already runs on `tom` ([plugin-barman-cloud](https://github.com/cloudnative-pg/plugin-barman-cloud)).
- It provides continuous WAL archiving plus base backups to an S3-compatible `endpointURL`, point-in-time restore, and a retention window.
- A restore is a new `Cluster` bootstrapped from the object store, so it can be tested beside the live one.

**B2 compatibility.**

- Newer boto3 sends checksum headers that B2 has rejected ("Unsupported header 'x-amz-checksum-algorithm'", in third-party reports from 2025). The plugin documents `AWS_REQUEST_CHECKSUM_CALCULATION=when_required` and `AWS_RESPONSE_CHECKSUM_VALIDATION=when_required` on its sidecar for such stores ([object stores](https://cloudnative-pg.io/plugin-barman-cloud/docs/object_stores/)). One user reports WAL archiving and weekly backups to B2 working through the plugin (plugin issue #657, 2025-11).
- A bot's answer on [CNPG issue #9681](https://github.com/cloudnative-pg/cloudnative-pg/issues/9681) (closed 2026-01) says retention deletes fail on B2 because boto3 now sends `Content-MD5` on `DeleteObjects`. **Not verified**: the backup entry must test that old backups are actually deleted.
- B2's own S3 page does not mention checksum headers.

**Memory.**

- The operator's default manifest requests 100 MiB and limits at 200 MiB.
- One user measured a single-instance cluster with the Barman sidecar at a 108–148 MiB working set ([CNPG issue #11230](https://github.com/cloudnative-pg/cloudnative-pg/issues/11230), 2026-07). This is third-party.
- Postgres' own default `shared_buffers` is 128 MB.
- In total, roughly 0.3–0.6 GiB for everything, against 11.5 GiB free.

**Instances, failover and Longhorn.**

- `instances: 1` is supported. Its PodDisruptionBudget blocks a drain unless `enablePDB: false` is set ([Kubernetes upgrades](https://github.com/cloudnative-pg/cloudnative-pg/blob/main/docs/src/kubernetes_upgrade.md)). That matters because `talosctl upgrade` drains `worker1`.
- A second instance buys nothing on `tom`: it would sit on the same node and the same drive.
- CloudNativePG's storage guidance for Longhorn is one Longhorn replica, with Postgres replicating across nodes ([storage](https://github.com/cloudnative-pg/cloudnative-pg/blob/main/docs/src/storage.md)). One replica is already what `tom` can do.
- If a second worker arrives, the better redundancy is two CloudNativePG instances on `strict-local` volumes, not one instance on two Longhorn replicas. Either way, Longhorn's minimum for production is three nodes ([best practices](https://longhorn.io/docs/1.12.2/best-practices/)).

**The apps.** No code changes in any app. `DATABASE_URL` points at the cluster's `-rw` Service. Migrations run as today, `npm run db:migrate` in an init container. A `pg_dump` from Neon loads as is.

**Running it.**

- Two HelmReleases, the operator and the plugin, plus a `Cluster`, an `ObjectStore` and a `ScheduledBackup`.
- Minor upgrades are rolled by the operator.
- A major upgrade (18 to 19) is a new cluster from an import or `pg_upgrade`.
- `psql` and the admin scripts reach it through a port-forward.

### 2. Postgres as a Plain StatefulSet

**Image.** The official `postgres:18.7` image publishes arm64/v8 (Docker Hub, updated 2026-11-26). From 18 on, the volume mounts at `/var/lib/postgresql`, not `…/data` ([image docs](https://github.com/docker-library/docs/blob/master/postgres/content.md)).

**Backups.**

- A CronJob runs `pg_dump -Fc` and uploads with `rclone`. The common ready-made image, `eeshugerman/postgres-backup-s3`, has been archived since 2024-08.
- Restore is `pg_restore` into an empty database, which is the same tool the plan already uses to load Neon's dump.
- Point-in-time restore is lost: a mistake is undone to last night's dump. Neon's point-in-time restore is what the docs rely on today (`delete-run` in The Zombies Site, and [The pkmn Site → Data and Storage](../../pkmn/site/explanation/site.md#data-and-storage)).

**Memory.** Postgres alone; no operator or sidecar.

**Running it.** Upgrades are image bumps, and majors are dump and restore. Everything else is ours to write: the backup job, its alerting, retention on B2 (a lifecycle rule) and the restore how-to.

**Compared with option 1.** Simpler, with fewer moving parts and no dependence on boto3's quirks with B2. In exchange the recovery point is up to a day, against seconds to minutes for WAL archiving. That matters on a drive that is documented to abort its journals.

### 3. SQLite per App with Litestream

**Replication: Litestream is maintained.**

- v0.5.19 came out 2026-12-02, with commits up to 2026-12-06 and arm64 binaries and images ([releases](https://github.com/benbjohnson/litestream/releases)).
- v0.5 (2025-09-30) moved to the LTX format with compaction levels and point-in-time restore (`litestream restore -timestamp`), and allows one replica destination per database.
- It detects B2 endpoints by itself ([B2 guide](https://litestream.io/guides/backblaze/)).
- The Kubernetes pattern is one replica, an init container `restore -if-db-not-exists -if-replica-exists`, and a `replicate` sidecar ([Kubernetes guide](https://litestream.io/guides/kubernetes/)).
- It asks the app to set `busy_timeout` and to turn autocheckpointing off (`wal_autocheckpoint = 0`), so Litestream checkpoints itself ([tips](https://litestream.io/tips/)).
- The data-loss window is the 1 s sync interval.
- A B2 issue reported heap growth to OOM ([#1640](https://github.com/benbjohnson/litestream/issues/1640), 2026-11-19, closed the same day). Whether the fix is in v0.5.19 is **not verified**.

**The alternatives are not candidates.**

- LiteFS has had no release since 2025-04-22. Fly says it is "outside our scope of support" ([docs](https://docs.fly.io/litefs)).
- Self-hosted `sqld` (libSQL server) has had no release since 2025-02-14. libSQL's README points new projects at Turso's Rust rewrite, which is pre-1.0 ([libsql](https://github.com/tursodatabase/libsql)).

**WAL on Longhorn.**

- SQLite rules out WAL on network filesystems, because WAL needs shared memory on one host ([wal.html](https://www.sqlite.org/wal.html)).
- A Longhorn `ReadWriteOnce` volume is a block device formatted ext4 and mounted on the pod's node ([concepts](https://longhorn.io/docs/latest/concepts/)), so it is a local filesystem to SQLite. Longhorn's `ReadWriteMany` volumes are NFS and must not be used.
- No source specific to SQLite on Longhorn was found. The bot's database is the working local example.

**Drivers.**

- better-sqlite3 13.2.0 (2026-11-14) ships linux-arm64 prebuilds for glibc and musl, and bundles SQLite 3.54.1.
- `node:sqlite` is a release candidate in Node 24 and 26 ([Node docs](https://nodejs.org/docs/latest-v24.x/api/sqlite.html)). Drizzle 0.45.4, the version pinned here, has no `node:sqlite` driver; only `1.0.0-rc.6` adds one.
- So with today's Drizzle the choice is better-sqlite3 or libsql (`@libsql/client` 0.18.0, 2026-09-02).

#### Drizzle's SQLite Transactions

Every `db.transaction` in pkmn and zombies is `async` and awaits queries inside it. In Drizzle 0.45.4's better-sqlite3 driver, read in `node_modules/drizzle-orm/better-sqlite3/session.js` on 2026-12-07:

- `transaction()` hands the callback straight to better-sqlite3's synchronous `db.transaction()`.
- better-sqlite3 throws on a callback that returns a promise ("Transaction functions do not work with async functions", [better-sqlite3 API](https://github.com/WiseLibs/better-sqlite3/blob/master/docs/api.md), reported by the research pass).
- Drizzle's issue [#2275](https://github.com/drizzle-team/drizzle-orm/issues/2275) ("sqlite transactions can't be async") has been open since 2024-05.

There are two ways out:

- **better-sqlite3:** rewrite each of the 37 transactions (25 in pkmn, 12 in zombies) as a synchronous function using `.run()`, `.get()` and `.all()`, with any async work moved before or after it. This is a real refactor of `teams.ts`, `match.ts`, `tournament.ts`, `rounds.ts` and zombies' `runs.ts`, `coach.ts` and `maps.ts`.
- **libsql:** Drizzle's libsql driver does `await client.transaction()` and awaits the callback (same file tree, `libsql/session.js`), so the code keeps its shape. How `@libsql/client` isolates two concurrent transactions on one local file in one process is **not verified**, and that is exactly the case the `FOR UPDATE`s guard today. It would need a test before anything depends on it.

**Migrations.**

- The 44 + 18 Postgres migrations cannot be replayed on SQLite. Each app needs a new SQLite baseline, then a data copy from Neon: a script per app, converting `jsonb` to text, timestamps to integer milliseconds and `bytea` to blobs. `db-to-sqlite`'s last release was in 2023.
- drizzle-kit 0.31.11 rebuilds a table for most `ALTER`s inside one transaction, where `PRAGMA foreign_keys=OFF` is a no-op. Open issue [#5782](https://github.com/drizzle-team/drizzle-orm/issues/5782) (2026-05) reports that this wipes child rows through `ON DELETE CASCADE`.
- pkmn's schema cascades from `user`, `series`, `save`, `team` and `quiz_session`, so every future migration that rebuilds one of those tables would need review by hand.

**What it changes operationally.**

| | Postgres (option 1) | SQLite + Litestream |
|---|---|---|
| Server to run and upgrade | operator, plugin, one instance | none; one sidecar per app |
| Memory | about 0.3–0.6 GiB in all | tens of MiB per sidecar (**not verified**); immaterial here |
| Backup and point-in-time restore | WAL to B2, restore to a time | LTX to B2, restore to a time, 1 s window |
| Testing a restore | a second `Cluster` from the store | `litestream restore -timestamp` into a scratch file, then row counts |
| Migrations at deploy | init container, as today | init container on the same volume, before the app opens the file |
| Several API replicas | possible | impossible: one writer, one `ReadWriteOnce` volume |
| Two apps on one database | yes (pkmn and home before the split) | no |
| Ad hoc SQL | `psql` through a port-forward | `kubectl exec` with a `sqlite3` binary in the image, or a restored copy. The MCP is unaffected |
| Local stack | `compose.yaml`'s Postgres, as today | a file; no container |
| Vercel previews and functions | can reach any Postgres | cannot hold the file, so previews end with the change |
| Staging on `tom` against production on Vercel | same code on both | the SQLite code can run only on `tom`, so staging no longer tests what production runs |

**What is lost:** concurrent writers, Postgres extensions (none are used: no migration in either app runs `CREATE EXTENSION`), more than one replica, any second process on a database, `psql` with a port-forward, and point-in-time restore on Neon during the overlap, since the code no longer runs there.

**Honest summary.** SQLite on `tom` would run these apps well. Litestream gives a better recovery point than nightly dumps, and the bot shows the pattern works on this cluster. It costs a dialect port of three apps, with a transaction refactor whose size is set by the driver. It also forces the sign-in split before or with the move, and makes the cutover a one-way door, since the Vercel copy can no longer run the new code. The memory it saves is not scarce on `tom`.

### 4. Hybrids

- **SQLite for home after the split, Postgres for pkmn and zombies.** Home has four tables, Better Auth supports SQLite, and its adapter needs no transactions. But a Postgres runs anyway, so a second engine adds a dialect, a backup path and a restore how-to to save one database. Not recommended.
- **SQLite for zombies.** It has the most Postgres-specific SQL of the three and as many transactions as pkmn's core modules. Not recommended.
- No hybrid is supported by the evidence.

## File Options

### A. An S3-compatible Store on tom

| Store | Latest, date | Licence | arm64 | Per-bucket CORS, `ListMultipartUploads`, presigned URLs | Fit on `tom` |
|---|---|---|---|---|---|
| **PGSTY Silo** (was `pgsty/minio`, renamed 2026-08-06) | `RELEASE.2026-12-07T07-00-00Z` | AGPL-3.0 | yes (`docker.io/pgsty/silo`) | yes; its own `PutBucketCors` handlers, read in source (**not run**) | one process on a single-replica volume; Helm chart `silo` 7.3.0; same lineage as the local stack's `pgsty/minio` ([Silo](https://silo.pgsty.com/)) |
| Versity S3 Gateway | v1.11.0, 2026-11-06 | Apache-2.0 | yes | yes on its POSIX backend, read in source (**not run**) | one gateway over a filesystem, so it sits on a Longhorn volume naturally ([versitygw](https://github.com/versity/versitygw)) |
| Garage | v2.6.0, 2026-11-24 | AGPL-3.0 | yes | yes, per its [compatibility page](https://garagehq.deuxfleurs.fr/documentation/reference-manual/s3-compatibility/) and source | built for several nodes: with two at `replication_factor` 2, writes stop when one is down, and it recommends three. A single node "should not be used in production" ([quick start](https://garagehq.deuxfleurs.fr/documentation/quick-start/)). It advises against ext4, which Longhorn formats ([real-world cookbook](https://garagehq.deuxfleurs.fr/documentation/cookbook/real-world/)). Replication is in its [configuration](https://garagehq.deuxfleurs.fr/documentation/reference-manual/configuration/) |
| SeaweedFS | 4.56, 2026-11-30 | Apache-2.0 | yes | yes ([S3 API](https://github.com/seaweedfs/seaweedfs/wiki/Amazon-S3-API)) | master, volume and filer; `weed mini` for one node. More parts than this needs |
| RustFS | 1.0.7, 2026-11-26 | Apache-2.0 | yes | present in code (**not run**) | GA only since 2026-09-16 |
| MinIO community | archived 2026-04-25 | AGPL-3.0 | no images since 2025-10 | **no** per-bucket `PutBucketCors` ("dummy call" in its router) | out ([minio/minio](https://github.com/minio/minio)) |
| Ceph RGW (Rook) | Rook v1.21.3 | | | | out: Ceph asks 4 GB or more per OSD and 5 GB or more per monitor ([hardware](https://docs.ceph.com/en/squid/start/hardware-recommendations/)) |

**Memory.** No candidate documents its memory but Garage (1 GB minimum), so it is **not verified** for the others.

**Choosing one.** Silo is the closest to what the code was written against: the local stack runs `pgsty/minio`, whose image stopped at `RELEASE.2026-08-04T00-00-00Z` with the rename. versitygw is the smallest moving part.

**Exposure.**

- A Pangolin resource at a name such as `files.pkmn.enbraile.vip` to the store's S3 port.
- Pangolin 1.27.2 has no per-resource body cap or rate limit. A cap for every public hostname would go in `casper`'s Traefik through `additional_middlewares`, and it must stay above 16 MiB (`docs/homelab/explanation/tom-casper-tunnel.md` in `dloez`, "Rate limits and request size caps", 2026-12-07). None is set today.
- SigV4 signs the `host` header ([AWS](https://docs.aws.amazon.com/IAM/latest/UserGuide/create-signed-request.html)). A URL signed for the in-cluster name fails at the public one. So either the API signs against the public name, which settles the open point in [Discovery → Files](discovery.md#files), or a second endpoint variable is added for signing.

**Cost.** Every upload and download crosses the home uplink and the 2 GB VPS, and the files sit on `worker1`'s drive with one copy.

**Backups.** Mirror the bucket to a B2 backup bucket with `rclone sync` on a CronJob. Restore is the same command reversed, and it is tested by comparing `rclone size` and object counts.

### B. No Object Store: Files on a Volume, Served by the API

**Code changes.** `files.ts` becomes filesystem reads and writes. Every presigned flow becomes an API route:

- the multipart upload, through four routes;
- the download, streamed by the API with its `Content-Disposition`;
- the sweep, which walks a directory.

**Load and limits.** Uploads up to 100 MiB go through the Node process, the tunnel and `casper`.

**Backups.** `restic` or `rclone` to B2.

**Verdict.** This undoes the owner's decision that browsers keep uploading and downloading straight from the bucket ([Discovery → Files](discovery.md#files)). It is also forbidden by the bucket entry ("routing uploads through the API"). It needs the least software and the most code. Not recommended.

### C. Keep the Files on B2

**What stays the same.** `files.ts`, the CORS rule, the presigned flows and the sweep all stay as they are. Only the API's host changes.

**Cost.**

- B2 bills $6.95 per TB a month after the first 10 GB, and Class A, B and C calls are free ([pricing](https://www.backblaze.com/cloud-storage/pricing), fetched 2026-12-07).
- Egress is free up to three times the average data stored, then $0.01/GB.
- The API on `tom` reads objects from B2 for `ingest` (a whole save zip, up to 100 MiB) and for item icons (`readRange`). That counts against the egress allowance. At the series' sizes it stays well inside it (**not verified** against the buckets' real sizes).
- B2's transaction page still quotes an older $5/TB price, so Backblaze's own pages disagree.

**Failure modes.** B2's durability is Backblaze's. A file deleted by mistake is protected only by B2's bucket lifecycle and versioning settings, which were not read (**not verified**).

**What it changes in the plan.** It contradicts "Neon and the B2 buckets the apps use are retired" and "B2 keeps only the backups" ([Discovery → Goal](discovery.md#goal)), so it needs the owner. The bucket entry is deferred, not dropped.

## Failure Modes

The plain Postgres StatefulSet (option 2) behaves as option 1 in every row, except that a lost or corrupted volume is restored to the last nightly dump: up to a day of writes lost, against seconds to minutes.

| Event | Postgres (CloudNativePG, 1 instance) | SQLite + Litestream | Store on `tom` (A) | B2 (C) |
|---|---|---|---|---|
| `worker1` dies | every API down until it returns: nothing else can run them | same | uploads and downloads down | files still served; the API is down anyway |
| Drive stall (documented) | volume goes read-only, Postgres stops; on recovery it replays its WAL. Archived WAL bounds the loss | volume goes read-only; on recovery SQLite rolls back an unfinished transaction from its WAL. Litestream bounds the loss to about 1 s | the store's volume goes read-only too | unaffected |
| Disk full | a failing WAL archive keeps WAL on disk until it fills the volume; needs an alert. 877 GB is free on the data disk | a stopped sidecar lets the WAL grow, since autocheckpoint is off; needs an alert | the bucket's volume fills | not ours |
| Corrupted volume | restore a new cluster from B2 | `litestream restore` from B2 | `rclone` back from the B2 mirror | not ours |
| Power cut | both are crash-safe when `fsync` is honoured; Longhorn is crash-consistent ([concepts](https://longhorn.io/docs/latest/concepts/)) | same | depends on the store; Garage's LMDB metadata "tends to become corrupted after an unclean shutdown" ([configuration](https://garagehq.deuxfleurs.fr/documentation/reference-manual/configuration/)) | not ours |
| B2 unreachable | archiving queues on disk; the app keeps working | replication queues; the app keeps working | unaffected | file flows fail |

## Risks

- **One copy on a stall-prone drive.** Whatever is chosen, the backups to B2 are the only second copy until `worker1` gets a better drive or a second worker joins Longhorn. A restore counts only once it has been tested, as the plan already says.
- **CloudNativePG on Kubernetes 1.37** before 1.31 is released: 1.30 lists 1.37 as tested, not supported. The agent proposes that the Postgres entry start on 1.31 once it is released, expected in December 2026, and otherwise on 1.30 with that caveat stated. The owner can overturn this.
- **Barman on B2:** checksum headers, and possibly retention deletes. The Postgres entry must test a backup, a restore and a retention delete against the real bucket. If retention fails, a B2 lifecycle rule on the backup bucket can stand in (**not verified**).
- **The default storage class** is `longhorn` with three replicas, against the homelab doc's claim. A claim that names no class lands on it.
- **The local stack's MinIO image** is the last `pgsty/minio` before the rename, so it gets no updates. That is out of scope here, and it matters only if option A is chosen.

## What Each Choice Changes in the Tasks

Noted here before the owner answered. The queue was rewritten for SQLite on 2026-12-07 ([tasks](tasks.md)), so the entries below are named as they stood then.

- **Every choice**, in "Decide the storage, Postgres and bucket software on tom": its "two replicas, one per node" recommendation cannot be met, and every volume names `longhorn-single-replica`.
- **Postgres by CloudNativePG** keeps the order as written. "Run Postgres on tom with nightly backups to B2 and a tested restore" changes in three ways:
  - "nightly backups" become WAL archiving plus scheduled base backups;
  - its restore becomes a recovery `Cluster`;
  - it adds the checksum variables, `enablePDB: false` and the Kubernetes 1.37 support check.
- **Plain StatefulSet:** the order and that entry stay as written, with a dump CronJob.
- **SQLite:**
  - A new entry before staging ports each app's schema, transactions and raw SQL to SQLite and writes the data-copy scripts.
  - "Split the sign-in tables into a home database" moves before the cutover, or into it. That reverses the owner's "after the cutover, … never in the same window" ([Discovery → The Sign-in Split](discovery.md#the-sign-in-split)).
  - The Postgres entry becomes "Litestream sidecars and a tested restore".
  - "Run the pkmn API on tom at a staging hostname" loads its copy through the conversion script, not `pg_restore`.
  - "Cut pkmn and the home sign-in over to tom" loses rollback by repointing: Vercel cannot run the SQLite code, so rollback is redeploying the last Postgres commit against Neon, with a reverse copy for any writes.
  - "Decide what replaces preview deployments for the API" (answered 2026-12-07: none, localhost and production are enough) loses its "keep Vercel's function previews on Neon `dev`" alternative.
  - "Move the zombies API and database to tom" carries its own port.
- **Files on B2 (C):** "Serve a copy of pkmn's files from a bucket store on tom" is deferred. Staging and the cutover use the existing B2 buckets: staging with the preview bucket or a scratch copy, and never the production bucket, per its Forbidden. "Retire Neon and the apps' B2 buckets" keeps `pkmn-site-enbraile`.
- **A store on `tom` (A):** the bucket entry stands, naming Silo or versitygw. Its "rclone sync from B2" step and the CORS rule stay. Its "body cap per resource" cannot be set in Pangolin 1.27.2, so any cap is global on `casper` and above 16 MiB.

## What Would Change This Recommendation

- **Towards SQLite:**
  - the owner accepting the sign-in split before the cutover and a one-way cutover;
  - a test showing Drizzle's libsql driver keeps today's async transactions correct under concurrent requests on one file, which would make the port mostly a schema and SQL change;
  - Drizzle 1.0 shipping `node:sqlite` with working async transactions.
- **Towards a plain StatefulSet:** the Barman plugin failing against B2 in the Postgres entry's test, or CloudNativePG 1.31 slipping well past December.
- **Towards a store on `tom`:** the owner holding to "B2 keeps only the backups", or a measured B2 cost or limit. **Away from it:** a measured home upload speed too slow for 16 MiB parts, four at once, through `casper`.
- **Towards replicas:** `controlplane1` joining Longhorn and taking workloads, or a second worker.
