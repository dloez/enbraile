# Backlog

Laid out as the `/scope` skill's work-in-progress layout says. An entry's heading starts with its category or project (e.g. `pkmn/site: …`).

## Questions

### dj/bot: should disconnecting the bot by hand end the session?

When someone disconnects the bot from the call in Discord, the bot joins the same channel again within about 5 s and resumes, as it does after a network drop, since the two look alike from the voice connection ([The DJ Bot → How It Runs](../dj/bot/explanation/bot.md#how-it-runs)). A member who kicks it probably wants it gone. Telling the cases apart needs the bot's own voice state update with no channel, which a kick sends and a network drop does not. Open: stop the session on a kick, or keep rejoining. Raised by the connection-handling loop, 2026-11-08.

### general: where does `casper` live — stay on UpCloud Madrid, or move to OVH or Vultr Madrid?

UpCloud's support answered on 2026-12-09 that there is no other route: after their change, `es-mad1` reaches Digi players through Arelion Madrid → Barcelona (47 ms round trip from the owner's line, was 62 ms), but Digi's traffic still enters UpCloud in Frankfurt, and the way out to Telefónica/Movistar still goes Amsterdam → Warsaw → Frankfurt (about 48 ms). From the owner's Digi line the same day: OVH Madrid answered in 6.5 ms (handed over in Madrid, `be106.mad-mad2-pb2-8k.es.eu`, target `141.227.128.1`), Vultr Madrid in 14 ms (`mad-es-ping.vultr.com`, 208.76.222.30). No Movistar player has measured OVH or Vultr yet.

Prices and fit, read from the providers' own pages and APIs on 2026-12-08/09 (casper needs, in OpenTofu: the server, a firewall in front of it, cloud-init, IPv4 and IPv6; it uses 1 vCPU and about 870 MB of 1.8 GB at idle, Pangolin documents a 2 GB minimum; a game night's load is not yet measured):
- **UpCloud `es-mad1` STARTER-1xCPU-2GB** (today): €6/mo excl. VAT (search snippet; UpCloud's page blocked automated reads). Fits as is.
- **OVH VPS-1 LZ 2027, `EU-SOUTH-LZ-MAD`**: 2 vCore, 4 GB, 40 GB NVMe, 500 Mbps unlimited, 1 IPv4 and an IPv6 /128; €5.49 + mandatory backup €0.35 = €5.84/mo excl. VAT (about €7.07 with Spain's 21%), from `https://eu.api.ovh.com/v1/order/catalog/public/vps?ovhSubsidiary=ES`. `ovh/ovh`'s `ovh_vps` orders and terminates it (monthly subscription), takes an SSH key, but has **no cloud-init or user data**, and the provider firewall `ovh_ip_firewall` covers **IPv4 only**: casper would need a bootstrap over SSH and an nftables firewall on the host for IPv6. Whether OVH's termination needs an email confirmation is not checked.
- **Vultr Madrid `vc2-1c-2gb`**: $10/mo, 55 GB (Vultr's API; IPv4 billing and VAT not read). `vultr/vultr` has `vultr_firewall_group`, `user_data` (cloud-init) and `enable_ipv6`: casper moves almost unchanged. 1 vCPU like today; Vultr's 2-core Madrid plans not researched.
- Also passing all requirements but dearer or with a catch: Akamai/Linode Madrid 2 GB $12; Exoscale Madrid about €18; IONOS Cloud Cube XS €5.11 (+€5 fixed IPv4) but in Logroño; Oracle Madrid Arm A1 about €8.83 paid, or Always Free with idle reclaim. Kamatera has no firewall or IPv6 in its provider; Hetzner, DigitalOcean and Scaleway have no Spanish location.

A move is a migration of its own: a new server from OpenTofu, Pangolin's database and certificates restored ([`dloez` → restore casper](https://github.com/dloez/dloez/blob/main/docs/homelab/how-to/restore-casper.md)), DNS switched, and `casper`'s IPv4 changed where it is written: `tom`'s NetworkPolicy `pangolin-site`, Blocky's `pangolin.dloez.dev` mapping, and the IP filter on any Cloudflare token tied to it. Open: stay, OVH (cheapest, closest, 2 cores, needs a different bootstrap), or Vultr (closer than UpCloud, fits the setup). Raised by the migration's routing reports, 2026-12-09.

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

### general: roll the APIs on tom over without a gap

The owner asked for it on 2026-12-08. `pkmn-api` and `home-api` deploy with `Recreate` (`homelab/apps/tom/pkmn.yaml` and `home.yaml` in `dloez`), so on every new image the old pod stops before the new one opens the SQLite file, and the API is down while the new pod starts. `pkmn-web` already rolls with no gap. Measured on 2026-12-08 at the deploy of `eb4b25f`: `pkmn.enbraile.vip/api/health` failed for about 50 s, about 20 s of `502` while the pods were replaced, then `503` ("no available server") until Pangolin's next health check, 30 s after it had marked the target unhealthy. A rollover with no failed check never marks it unhealthy, so it saves both parts. The volume does not force `Recreate`: `ReadWriteOnce` binds a volume to a node, not a pod, `tom` has one worker, and SQLite in WAL mode with `busy_timeout = 5000` (`api/_lib/db.ts` in both sites) lets two processes on one host share the file. What does force it is that the code and its decisions assume exactly one process ([Hosting](../general/explanation/hosting.md), [The pkmn Site → Decisions](../pkmn/site/explanation/site.md#decisions)).

**Do:**
- [ ] In `dloez`, as a pull request announced to its session: both APIs' Deployments to `RollingUpdate` with `maxSurge: 1` and `maxUnavailable: 0`, and a required pod affinity to the app's own pods on `kubernetes.io/hostname`, so the new pod lands on the node that holds the volume if a second Longhorn node ever joins.
- [ ] Make each start safe beside a running old process:
  - Migrations become expand and contract: a migration must work with the previous release's code (add a column now, drop the old one a release later). Write the rule into `pkmn/site/CLAUDE.md` and `home/site/`'s rules, and into the migration decisions of both sites' docs.
  - pkmn's start recreates the league clock's triggers. Make that one transaction, or skip it when they already match, so no write by the old process misses a clock bump.
  - Check what else each start writes or assumes it has alone.
- [ ] Reword the decisions that rest on one process, each saying what holds during the overlap:
  - the daily sweep timer, which runs once with no lock;
  - the in-memory request limits, split between two pods for a few seconds;
  - home's in-memory sign-in limiter;
  - "opened by that app's one process" in Hosting;
  - the `Recreate` lines in the how-tos.

**Acceptance:**
- Claude-run:
  - `npm run gate` in `pkmn/site/` and `home/site/`.
  - Deploy a new image of each API while a loop calls `/api/health` once a second through `casper`: no failed request, and `kubectl get pods -w` shows the new pod ready before the old one ends.
  - The same with a migration that adds a column, while a write runs every second through the site.
- Human-run: the owner merges the `dloez` pull request.
- Reuse: `pkmn-web`'s `RollingUpdate`.
- Neighbors: the tom migration's clean-up entries, which touch the same manifests.
- Forbidden: more than one replica at rest; a migration that breaks the previous release's code.

**Touches:** `pkmn/site/api/_lib/db.ts`, `pkmn/site/CLAUDE.md`, `home/site/`, `docs/pkmn/site/`, `docs/home/site/`, `docs/general/explanation/hosting.md`

## Ideas

### pkmn/site: enforce a series' rules in team building

A series' rules are Markdown the site only shows ([The pkmn Site → Series](../pkmn/site/explanation/site.md#series)). Later, team building could hold teams to them (e.g. one legendary per team).

### pkmn/site: show only what a series' rules allow of others' PCs

Every PC at every snapshot was open to every player at first ([The pkmn Site → Decisions](../pkmn/site/explanation/site.md#decisions)). A series' rules may limit what a player sees of others' boxes (the league's box sheet), and the site could show only that. Left out of site v2. _(owner, 2026-10-22)_ The league already limits it: a player sees others' saves only up to their own round, and a closed round hides its snapshots until the match has a result ([The pkmn Site → Snapshots](../pkmn/site/explanation/site.md#snapshots), "Whose saves a reader sees"); this idea is what a series' rules allow beyond that.

### pkmn/site: read saves of games other than Añil

Any game can be created and downloaded, but the save upload reads Añil saves only ([Save Export](../pkmn/site/explanation/save-export.md)). A series played on another game needs an export for that game's saves. Left out of site v2 until such a series is planned. _(owner, 2026-10-22)_

### dj: count skips against a song in autoplay

Explore seeds autoplay from the songs each listener asked for, weighted by how often ([The DJ Bot → Decisions](../dj/bot/explanation/bot.md#decisions)), and history saves a song when it starts, with no record of a skip. A song its requester, or the call, skipped quickly could weigh less as a seed, or be kept out of picks. Unscoped: what counts as a quick skip, whose skip counts, and whether it applies to Session too. Left out when Explore was built. _(owner, 2026-11-07)_
