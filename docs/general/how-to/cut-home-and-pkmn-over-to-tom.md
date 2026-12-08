# How to Cut Home and pkmn Over to tom

Move production's home (`enbraile.vip`) and pkmn (`pkmn.enbraile.vip`) from Vercel and Neon to `tom`, data, APIs and frontends together, in one announced window. Why it is shaped this way is in [Hosting](../explanation/hosting.md) and the [tom migration's discovery](../../work-in-progress/tom-migration/discovery.md); the queue entry is [Cut home and pkmn over to tom](../../work-in-progress/tom-migration/tasks.md#cut-home-and-pkmn-over-to-tom).

Each step says who runs it: **owner** (accounts only the owner holds: Neon, Vercel, Cloudflare, 1Password, Backblaze, merges in `dloez`) or **coordinator** (the Claude session at the owner's side, with `kubectl` on `tom`). Do the steps in order. Every step says what success looks like; when a check fails, do what it says and nothing else.

The window ran on 2026-12-08. The steps below are the plan as written before it, kept as the record and as the model for the next move of the same shape, the DJ panel's. Where the window went differently, the step says so; [What Happened on 2026-12-08](#what-happened-on-2026-12-08) has the whole list.

## What Happened on 2026-12-08

Home and pkmn run on `tom` from the converted files of the final dump of 2026-12-08, every table `same`, both volumes backed up as `cutover-home` and `cutover-pkmn` before either API opened them. Both names serve Let's Encrypt certificates, and the owner found both sites working and still signed in. Where it differed from the plan:

- **No freeze and no TTL lowering.** The owner had paused pkmn's Vercel project and disabled its cron jobs, and the old site had no usage, so before-window step 7's TTL change and window step 3's freeze were not done.
- **The old records were deleted, not edited.** The owner deleted the hand-made Cloudflare records rather than patching them, and deleted `dj.enbraile.vip` and `zombies.enbraile.vip` too, on purpose: the DJ panel's page is down until its own move.
- **The names are `A` and `AAAA` records pointing at `casper`, not `CNAME`s to `pangolin.enbraile.vip`.** They are two lines in `casper`'s `dns.tf` in `dloez` (PR #55), DNS-only, TTL 300, so the clean-up has no records to import.
- **The blueprint went in before the names resolved.** The blueprint entries (PR #53, the plan's D) were merged before the DNS records existed, so Traefik's one attempt at each certificate failed. Only a restart of Traefik on `casper` made it try again ([Troubleshooting](#troubleshooting)).
- **1Password's daily cap ran out.** Service accounts share a cap of 1,000 requests a day for the whole account, and the cluster read 38 fields every hour. Every ExternalSecret failed to refresh, and the `casper` workflow's plan failed, so the DNS change was applied from the owner's machine. Since `dloez` PR #56, merged 2026-12-08, every ExternalSecret refreshes once a day (`refreshInterval: 24h`), and a changed secret is pulled at once with a forced sync: `kubectl -n <ns> annotate externalsecret <name> force-sync=$(date +%s) --overwrite`.
- **Applies in `dloez` no longer wait for an approval.** Merging a pull request applies it at once: the GitHub environment, named `casper` since PR #57, has no required reviewer. A DNS pull request therefore moves its names when it is merged.
- **The Showdown key swap (window step 10) has not been done.** It waits on 1Password ([tom Migration → Tasks](../../work-in-progress/tom-migration/tasks.md#cut-home-and-pkmn-over-to-tom)). Until it is done, signing in to Showdown through the site fails.

For the DJ panel's move: every name under `enbraile.vip` already resolves to `casper` through the wildcard `*.enbraile.vip` in `casper`'s `dns.tf` (owner's choice, applied 2026-12-08, `dloez` PR #59), so a name moves by deleting its own record and adding its blueprint entry, in either order. Count the ExternalSecrets' reads against 1Password's cap before adding more.

## What Moves

The After column is what the window left. The plan was a `CNAME` to `pangolin.enbraile.vip` at TTL 60 for both names.

| | Before | After |
|---|---|---|
| `enbraile.vip` | `CNAME` to Vercel, flattened | `A` and `AAAA` to `casper`, in `casper`'s `dns.tf`, DNS-only, TTL 300 |
| `pkmn.enbraile.vip` | `CNAME` to Vercel | `A` and `AAAA` to `casper`, in `casper`'s `dns.tf`, DNS-only, TTL 300 |
| Home's API and page | home's last Vercel build over Neon | `home/home-api` on `tom`, file `home.db` on `home-api-data` |
| pkmn's API and page | pkmn's last Vercel build over Neon | `pkmn/pkmn-api` and `pkmn/pkmn-web` on `tom`, file `pkmn.db` on `pkmn-api-data` |
| pkmn's files | `pkmn-site-enbraile` on B2, Vercel's key | the same bucket, `sully`'s new key `dloez-tom-pkmn-site` |
| Showdown login key | the pair in Vercel and `showdown-enbraile` | a new pair: private half in `Enbraile - Pkmn API`, public half in `Enbraile - Showdown` |

Unchanged: the Discord redirect `https://enbraile.vip/api/auth/callback/discord`, the cookie `__Secure-enbraile.session_token` on `Domain=enbraile.vip` (so nobody is signed out), `.mcp.json`, the Showdown server's `SHOWDOWN_LOGIN_SERVER`, zombies' and the DJ panel's `ROOT_URL` and their redirect to `https://enbraile.vip/?return=`, and the Showdown client on Vercel, whose rewrite names `pkmn.enbraile.vip` wherever it points. Zombies' and the DJ panel's configuration did not change, but their names did: the owner deleted both records in the window.

## The Pull Requests in `dloez`

Prepared on the branch `prepare-pkmn-home-cutover` (worktree `/home/david/workspace/dloez-cutover`), uncommitted, to be split in this order:

| PR | Files | Merged |
|----|-------|--------|
| A, production's bucket key | `homelab/infrastructure/terraform/sully/main.tf`, `outputs.tf`; `docs/homelab/explanation/sully.md`; `docs/work-in-progress/backlog.md` | before the window, first |
| E, rename `showdown-enbraile` | `homelab/apps/tom/showdown.yaml`; the one line of `docs/homelab/explanation/architecture.md` naming the item | before the window, at the moment the item is renamed |
| B, the production apps at `replicas: 0` | `homelab/apps/tom/home.yaml`, `pkmn.yaml`, `kustomization.yaml`; `homelab/clusters/tom/enbraile-image-automation.yaml`; the rest of `docs/homelab/explanation/architecture.md` | before the window, after A, the items and E |
| C, start the APIs | `homelab/apps/tom/home.yaml` and `pkmn.yaml`: `replicas: 0` to `replicas: 1` under `home-api` and `pkmn-api`, nothing else | in the window, step 6 |
| D, the blueprint entries | `homelab/apps/tom/pangolin.yaml`: the `home` and `pkmn` entries | in the window, step 9 |

`architecture.md` is in both E and B: stage E's one hunk with `git add -p`. C is two lines and is made on its branch when B is merged. Open C and D as drafts before the window so their checks are green and each merge is one click.

In the window C was `dloez` PR #54 and D was PR #53, merged in that order. The DNS change, which the plan made by hand in Cloudflare, was PR #55, merged after D.

## Before the Window: Owner

1. **Make production's bucket key.** Merge PR A. When `sully`'s apply has run, read the key from its sensitive outputs `tom_pkmn_site_application_key_id` and `tom_pkmn_site_application_key` as `dloez`'s `docs/homelab/explanation/sully.md` documents for its consumers' keys. The plan must add exactly one `b2_application_key.tom_pkmn_site` and read `data.b2_bucket.pkmn_site`; it must not touch any bucket.
2. **Check the production bucket** in Backblaze's console (read only): `pkmn-site-enbraile` → Lifecycle Settings. The site deletes by name, which hides a file; with "Keep all versions" hidden files stay and are billed. Note what it says; changing it is not part of the window (a backlog task in `dloez`). Its CORS rule already allows `https://pkmn.enbraile.vip`, the same origin as before.
3. **Make the new Showdown login key pair**, as step 1 of [How to Deploy the Private Showdown](../../pkmn/showdown/how-to/deploy-showdown.md) does, without Vercel:

   ```sh
   umask 077
   openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:2048 -out /tmp/showdown-login.pem
   openssl pkey -in /tmp/showdown-login.pem -pubout -out /tmp/showdown-login.pub
   awk '{printf "%s\\n", $0}' /tmp/showdown-login.pem > /tmp/showdown-login.line
   awk '{printf "%s\\n", $0}' /tmp/showdown-login.pub > /tmp/showdown-login-pub.line
   ```

   Each `.line` file is one line, its newlines written as `\n`, which both the site and the server turn back into newlines.
4. **Create the two 1Password items** in `Homelab - Tom`, of the Secure Note category (whose only built-in field, the note, check C2 leaves out), fields as concealed text:

   | Item | Field | Value |
   |------|-------|-------|
   | `Enbraile - Home API` | `better-auth-secret` | `BETTER_AUTH_SECRET` from the untracked `home/site/.env.production.local`, production's own; never a new one |
   | | `discord-client-id` | `1563596205026443535` |
   | | `discord-client-secret` | `DISCORD_CLIENT_SECRET` from the same file |
   | | `internal-secret` | new: `openssl rand -base64 32` |
   | `Enbraile - Pkmn API` | `oauth-client-secret` | the same value as `better-auth-secret`: the MCP's registered client IDs are HMACs keyed with it ([The Site's MCP Server → Decisions](../../pkmn/site/explanation/mcp.md#decisions)) |
   | | `b2-key-id`, `b2-application-key` | step 1's key |
   | | `b2-region` | the part between `s3.` and `.backblazeb2.com` in `pkmn-site-enbraile`'s S3 endpoint |
   | | `showdown-login-key` | the content of `/tmp/showdown-login.line` |
   | | `showdown-login-public-key` | the content of `/tmp/showdown-login-pub.line`, kept here for step 10 of the window |

   Then `rm /tmp/showdown-login.pem /tmp/showdown-login.pub /tmp/showdown-login.line /tmp/showdown-login-pub.line`. Nothing is read from Vercel.
5. **Rename `showdown-enbraile` to `Enbraile - Showdown`** and merge PR E straight after. Until E is applied, the old Secret stays in place, so Showdown keeps running. Then have the coordinator run [check C3](#before-the-window-coordinator).
6. **Merge PR B.** Flux creates both namespaces, ExternalSecrets, claims and Services, `pkmn-web` running, and `home-api` and `pkmn-api` at 0 pods. The coordinator runs check C4.
7. **Read the two records and lower their TTL**, at least an hour before the window. With a Cloudflare API token of your own that can edit the zone's DNS, read without echo:

   ```sh
   mkdir -p ~/enbraile-cutover && chmod 700 ~/enbraile-cutover
   read -rs "CF_API_TOKEN?Cloudflare token: "; echo; export CF_API_TOKEN
   CF=https://api.cloudflare.com/client/v4
   ZONE=$(curl -sS -H "Authorization: Bearer $CF_API_TOKEN" "$CF/zones?name=enbraile.vip" | jq -r '.result[0].id')
   for n in enbraile.vip pkmn.enbraile.vip; do curl -sS -H "Authorization: Bearer $CF_API_TOKEN" "$CF/zones/$ZONE/dns_records?name=$n" | jq -c '.result[] | {id,type,name,content,ttl,proxied}'; done | tee ~/enbraile-cutover/dns-before.json
   ```

   Step 7 of the window and the rollback use `CF`, `ZONE`, `APEX` and `PKMN` again: run these lines again in the window's shell. Each name must show one record, type `CNAME`, `proxied: false`. Keep `dns-before.json`: its two `content` values are the rollback's targets. Set `APEX` and `PKMN` to the two IDs, then lower both TTLs to 60 s, the lowest a non-Enterprise zone takes:

   ```sh
   curl -sS -X POST -H "Authorization: Bearer $CF_API_TOKEN" -H 'Content-Type: application/json' "$CF/zones/$ZONE/dns_records/batch" \
     --data "{\"patches\":[{\"id\":\"$APEX\",\"ttl\":60},{\"id\":\"$PKMN\",\"ttl\":60}]}" | jq -c '{success, errors, patches: [.result.patches[] | {name, content, ttl, proxied}]}'
   ```

   Success: `"success":true` and both records with `ttl: 60`, content unchanged. In the dashboard, the same is each record's Edit → TTL → 1 min.

   On 2026-12-08 the TTL was not lowered: the old site was paused with no usage, and the records were deleted rather than edited (window step 7).
8. **Rehearse the freeze on Neon's `dev` branch** ([The Freeze](#the-freeze)), with `dev`'s connection strings, and read back what it printed to the coordinator: the role and pooling the apps use, that a write fails in a new session through both strings, the row counts, and that the unfreeze worked. On 2026-12-08 the window skipped the freeze itself (window step 3).
9. **Pick the window:** not during a live series' game night or a LaLiga match, at least two hours with both of you free. Prepare PRs C and D as drafts.

## Before the Window: Coordinator

- **C1. The dress rehearsal with a real dump.** With a fresh production dump (step 2 of [How to Run the Site's API on tom](../../pkmn/site/how-to/run-the-api-on-tom.md#2-make-the-converted-copies), the owner pasting the connection string), run the conversion without `--identities-only`, boot both production images and the frontend on one Docker network with production's variables and home's real secret, and ask with the owner's own cookie, as in [Rehearse the Session-carrying Conversion](#rehearse-the-session-carrying-conversion). Success: every table `same`, and the owner's cookie answers as the owner through `pkmn-web`'s `/api/me` and home's `/api/me`. Delete that dump and its files afterwards; the window makes its own.
- **C2. The field labels**, each item reduced to its labels, never its values:

  ```sh
  for i in 'Enbraile - Home API' 'Enbraile - Pkmn API' 'Enbraile - Showdown'; do echo "$i: $(op item get "$i" --vault 'Homelab - Tom' --format json | jq -r '[.fields[] | select(.label != "notesPlain") | .label] | sort | join(" ")')"; done
  ```

  Expected, exactly: `better-auth-secret discord-client-id discord-client-secret internal-secret`; `b2-application-key b2-key-id b2-region oauth-client-secret showdown-login-key showdown-login-public-key`; `login-public-key site-secret ts-authkey`.
- **C3. After PR E:** `kubectl -n showdown annotate externalsecret showdown-enbraile force-sync=$(date +%s) --overwrite`, then `kubectl -n showdown get externalsecret showdown-enbraile` reads `SecretSynced` and `True`. If it reads `SecretSyncedError`, the item's title or a field label is wrong: fix it in 1Password, not in git.
- **C4. After PR B:**

  ```sh
  kubectl -n home get externalsecret,pvc,deploy,svc
  kubectl -n pkmn get externalsecret,pvc,deploy,svc,pods
  kubectl get imagepolicy -n flux-system enbraile-home-api enbraile-pkmn-api enbraile-pkmn-web
  ```

  Both ExternalSecrets `SecretSynced`; both claims `Bound` (`longhorn-encrypted` binds at once); `home-api` and `pkmn-api` `0/0`; `pkmn-web` `1/1`; each policy's latest image the tag the manifests name or newer.
- **C5. The packages pull without credentials:**

  ```sh
  for i in enbraile-home-api enbraile-pkmn-api enbraile-pkmn-web; do t=$(curl -s "https://ghcr.io/token?scope=repository:dloez/$i:pull" | jq -r .token); curl -s -o /dev/null -w "$i %{http_code}\n" -H "Authorization: Bearer $t" -H 'Accept: application/vnd.oci.image.index.v1+json' "https://ghcr.io/v2/dloez/$i/tags/list"; done
  ```

  Each prints `200`.
- **C6. The bucket key deletes by name.** Staging's key has the same four capabilities as production's. Its API's daily sweep is the one delete that is not silent: `kubectl -n pkmn-staging logs deploy/pkmn-api | grep 'file sweep'` shows `file sweep: deleted <n>, kept <m>` and never `file sweep failed`. A delete through the same key was checked on 2026-12-08 ([Hosting → Decisions](../explanation/hosting.md#decisions)).
- **C7. Last night's backups.** [Check the Backups](#check-the-backups).

## Check the Backups

Every Longhorn volume carries its last backup:

```sh
for v in $(kubectl -n longhorn-system get volumes.longhorn.io -o name); do kubectl -n longhorn-system get $v -o jsonpath='{.status.kubernetesStatus.namespace}/{.status.kubernetesStatus.pvcName} {.status.state} {.status.lastBackupAt}{"\n"}'; done
kubectl -n longhorn-system get backups.longhorn.io
```

Each volume outside `home` and `pkmn` must show a `lastBackupAt` after the last 05:00 UTC, and its backup `Completed`. Production's two volumes are excluded: they stay detached at `replicas: 0`, and Longhorn's nightly job skips a detached volume, so they show none until the window backs them up. If any other volume has no backup from last night, the nightly job has not run or failed: do not start the freeze. Find out why with the `dloez` session, or take a manual backup of that volume ([Back Up a Volume Now](#back-up-a-volume-now)) and check again.

## The Window

1. **Owner: announce** in the group: the sites are read-only from now, then down for a few minutes, about an hour in all, and a browser may show a certificate error that cannot be clicked through for a minute or two; wait and reload.
2. **Coordinator: check the precondition** ([Check the Backups](#check-the-backups)) and that `main` is quiet: `git -C ~/workspace/enbraile fetch -q && git -C ~/workspace/enbraile log -3 --format='%h %ci %s' origin/main -- pkmn/site home/site` names the commit whose images PR B carries, and nobody pushes to `pkmn/site/` or `home/site/` until the window ends.
3. **Owner: freeze** ([The Freeze](#the-freeze)), then in Vercel's `enbraile-pkmn` project, Settings → Cron Jobs → **Disable Cron Jobs**. Success: a write in a new session fails, the cron page says disabled. Send the coordinator the row counts. The freeze was not done on 2026-12-08: the owner had the old site paused, with no usage. A freeze is still needed for a move whose old site is in use.
4. **Coordinator: the final dump and the conversion**, the owner pasting the production branch's direct connection string when asked. In a durable folder, not the scratchpad:

   ```sh
   setopt pipefail
   SHA=$(for d in home/home-api pkmn/pkmn-api; do kubectl -n ${d%/*} get deploy ${d#*/} -o jsonpath='{.spec.template.spec.containers[0].image}{"\n"}'; done | sed -E 's/.*:main-//' | sort | tail -1 | cut -d- -f2); echo $SHA
   git -C ~/workspace/enbraile fetch -q origin && git -C ~/workspace/enbraile worktree add --detach ~/enbraile-cutover/code $SHA
   (cd ~/enbraile-cutover/code/home/site && npm ci --ignore-scripts) && (cd ~/enbraile-cutover/code/pkmn/site && npm ci --ignore-scripts)
   mkdir -p ~/enbraile-cutover && chmod 700 ~/enbraile-cutover && cd ~/enbraile-cutover
   read -rs "NEON?Neon's direct connection string: "; echo; export NEON
   docker run --rm -e NEON -v "$PWD:/out" postgres:18.6 sh -c 'pg_dump --format=custom --no-owner --file=/out/pkmn.dump "$NEON"'
   unset NEON
   docker run -d --name pkmn-convert -e POSTGRES_PASSWORD=postgres -p 56713:5432 postgres:18.6
   until docker exec pkmn-convert pg_isready -q -U postgres -h 127.0.0.1; do sleep 1; done
   cd ~/enbraile-cutover/code/pkmn/site
   (docker exec -i pkmn-convert pg_restore --no-owner --no-acl -f - < ~/enbraile-cutover/pkmn.dump | npx tsx scripts/drop-neon-options.ts | docker exec -i pkmn-convert psql -q -v ON_ERROR_STOP=1 -U postgres -d postgres) 2>&1 | tee ~/enbraile-cutover/restore.log
   (cd ../../home/site && SOURCE_DATABASE_URL=postgres://postgres:postgres@localhost:56713/postgres npm run from-postgres -- ~/enbraile-cutover/home.db) 2>&1 | tee ~/enbraile-cutover/home-convert.log
   SOURCE_DATABASE_URL=postgres://postgres:postgres@localhost:56713/postgres npm run from-postgres -- ~/enbraile-cutover/pkmn.db --home ~/enbraile-cutover/home.db 2>&1 | tee ~/enbraile-cutover/pkmn-convert.log
   docker rm -f pkmn-convert
   cd ~ && git -C ~/workspace/enbraile worktree remove --force ~/enbraile-cutover/code
   ```

   The conversion runs from a worktree of the newer of the two images' commits: each image is rebuilt on every push touching its site, so at that commit both sites' code is what their pods run, migrations included. Success: every line runs with no error (`pipefail` makes a failure anywhere in a pipe show);  `restore.log`'s `dump rows` equal the freeze's row counts table for table; home prints `same` for `user`, `account`, `session` and `verification`; pkmn prints `same` for every table and no missing user; both `integrity_check` `ok` and no foreign key problem. Home's `session` count is the source's minus its `pkmn-site MCP` sessions. No admin is made: production's come with their accounts. If anything prints `DIFFERENT` or fails, stop and [roll back](#rollback): nothing has changed yet but the freeze.
5. **Coordinator: load home's file, then pkmn's**, with a backup of each before any pod opens it. For home (`NS=home`, `D=home-api`, `F=home.db`, `PVC=home-api-data`), then for pkmn (`NS=pkmn`, `D=pkmn-api`, `F=pkmn.db`, `PVC=pkmn-api-data`):

   ```sh
   IMG=$(kubectl -n $NS get deploy $D -o jsonpath='{.spec.template.spec.containers[0].image}')
   kubectl -n $NS get deploy $D -o jsonpath='{.spec.replicas}{"\n"}'
   kubectl -n $NS run load --restart=Never --image=$IMG --overrides="{\"spec\":{\"securityContext\":{\"runAsNonRoot\":true,\"runAsUser\":1000,\"runAsGroup\":1000,\"fsGroup\":1000,\"seccompProfile\":{\"type\":\"RuntimeDefault\"}},\"containers\":[{\"name\":\"load\",\"image\":\"$IMG\",\"command\":[\"sleep\",\"3600\"],\"securityContext\":{\"allowPrivilegeEscalation\":false,\"capabilities\":{\"drop\":[\"ALL\"]}},\"volumeMounts\":[{\"name\":\"data\",\"mountPath\":\"/data\"}]}],\"volumes\":[{\"name\":\"data\",\"persistentVolumeClaim\":{\"claimName\":\"$PVC\"}}]}}"
   kubectl -n $NS wait --for=condition=Ready pod/load --timeout=180s
   kubectl -n $NS exec load -- rm -f /data/$F /data/$F-wal /data/$F-shm
   kubectl -n $NS cp ~/enbraile-cutover/$F load:/data/$F
   kubectl -n $NS exec load -- sync
   kubectl -n $NS exec load -- ls -l /data
   sha256sum ~/enbraile-cutover/$F; kubectl -n $NS exec load -- sha256sum /data/$F
   ```

   The replicas line must print `0`; if it prints `1`, stop: an API is running over an empty file. Success: `/data` holds only the file, with the same checksum. Then, with the pod still holding the volume, the file closed and flushed (`sync`), back it up ([Back Up a Volume Now](#back-up-a-volume-now), name `cutover-$NS`), wait for `Completed`, and only then `kubectl -n $NS delete pod load`. Do home, then pkmn.
6. **Owner: merge PR C.** Coordinator: `flux reconcile kustomization apps --with-source`, then

   ```sh
   kubectl -n home rollout status deploy/home-api --timeout=180s && kubectl -n home logs deploy/home-api
   kubectl -n pkmn rollout status deploy/pkmn-api --timeout=180s && kubectl -n pkmn logs deploy/pkmn-api
   kubectl -n pkmn port-forward svc/pkmn-web 18080:8080 &
   kubectl -n home port-forward svc/home-api 18081:8080 &
   sleep 2
   curl -sS -w ' %{http_code}\n' localhost:18080/api/health; curl -sSI localhost:18080/ | head -3
   curl -sS -w ' %{http_code}\n' localhost:18081/api/health; curl -sSI localhost:18081/ | head -3
   kill %1 %2
   ```

   Success: logs show `home api listening on 8080`, `home internal api listening on 8081`, `file sweep scheduled for <next 04:00 UTC>` and `pkmn api listening on 8080`; both health answers `{"ok":true} 200`; both pages `200`. A crash loop: read the log, fix forward or [roll back](#rollback).
7. **Owner: move both names**, in one request:

   ```sh
   curl -sS -X POST -H "Authorization: Bearer $CF_API_TOKEN" -H 'Content-Type: application/json' "$CF/zones/$ZONE/dns_records/batch" \
     --data "{\"patches\":[{\"id\":\"$APEX\",\"content\":\"pangolin.enbraile.vip\",\"ttl\":60,\"proxied\":false},{\"id\":\"$PKMN\",\"content\":\"pangolin.enbraile.vip\",\"ttl\":60,\"proxied\":false}]}" | jq -c '{success, errors, patches: [.result.patches[] | {name, type, content, ttl, proxied}]}'
   date -u +%T
   ```

   Success: `"success":true`, both `CNAME` to `pangolin.enbraile.vip`, `proxied: false`. In the dashboard: each record's Edit → Target `pangolin.enbraile.vip`, proxy off, TTL 1 min.

   What ran on 2026-12-08 instead: the owner deleted the old records in Cloudflare, and `dloez` PR #55 added both names to `casper`'s `dns.tf` as `A` and `AAAA` records pointing at `casper`, TTL 300. The `casper` workflow's plan failed, because 1Password's daily cap was spent ([What Happened on 2026-12-08](#what-happened-on-2026-12-08)), so the owner ran the apply from their own machine. Since then a merge in `dloez` applies at once, with no approval.
8. **Coordinator: wait for the names.** Until both answer `casper`'s addresses at Cloudflare and at a public resolver:

   ```sh
   dig +short pangolin.enbraile.vip A; dig +short pangolin.enbraile.vip AAAA
   for r in kinsley.ns.cloudflare.com 1.1.1.1; do for n in enbraile.vip pkmn.enbraile.vip; do echo "$r $n: $(dig +short @$r $n A | tr '\n' ' ') $(dig +short @$r $n AAAA | tr '\n' ' ')"; done; done
   ```

   Then wait 60 s more, the old TTL (300 s if it was never lowered), so Let's Encrypt's own resolvers see the new answer too. This is the start of the minutes in which a reader who already follows the new record meets Traefik's default certificate; keep them short.
9. **Owner: merge PR D.** Coordinator, at once:

   ```sh
   flux reconcile kustomization apps --with-source
   flux reconcile helmrelease pangolin-site -n pangolin
   kubectl -n pangolin get configmap pangolin-site-pangolin-cli-tom-blueprint -o yaml | grep -E 'full-domain: (enbraile.vip|pkmn.enbraile.vip)$'
   kubectl -n pangolin delete pod -l pangolin-cli.instance=tom
   kubectl -n pangolin logs -f deploy/pangolin-site-pangolin-cli-tom | grep -i blueprint
   ```

   The blueprint is a value of the connector's HelmRelease, so the Kustomization's reconcile only updates the HelmRelease; the HelmRelease's own reconcile writes the ConfigMap. Delete the pod only once the `grep` prints both lines; deleted earlier, it starts on the old blueprint. Deleting it makes it send the new blueprint when it reconnects, rather than after the kubelet refreshes its file. Success: `Blueprint file changed, resending...` or the blueprint sent on connect, and no `Blueprint application failed`. Then, every 10 s until both pass (about a minute):

   ```sh
   for n in enbraile.vip pkmn.enbraile.vip; do echo | openssl s_client -connect $n:443 -servername $n 2>/dev/null | openssl x509 -noout -issuer -subject -enddate; done
   ```

   Success: each issuer is Let's Encrypt and each subject its own name. If after three minutes a name still shows Traefik's default certificate, first check that the blueprint was sent (the connector's log above, and the resource listed in Pangolin's dashboard); if it was not, delete the connector's pod again. If it was, the attempt failed and is not retried: owner, in Pangolin's dashboard, disable that resource, wait 10 s, enable it, which drops its router from Traefik's configuration and adds it back (Pangolin leaves disabled resources out, `getTraefikConfig.ts`) and makes Traefik try again (at most five failures per name an hour). Read why on `casper` if it fails twice: `docker logs traefik 2>&1 | grep -i acme`, with SSH opened as `dloez`'s `create-casper.md` says.

   On 2026-12-08 PR D was merged before the DNS records existed, so each first attempt failed against names that did not resolve yet. Once the names resolved, the restart of Traefik on `casper` is what got the certificates ([Troubleshooting](#troubleshooting)).
10. **Swap the Showdown key.** Owner: in `Enbraile - Showdown`, set `login-public-key` to the value of `Enbraile - Pkmn API`'s `showdown-login-public-key`; the old value stays in the item's history for a rollback. Done on 2026-12-08 after the window, once 1Password answered again; `showdown-login-public-key` was then deleted from `Enbraile - Pkmn API`, the public key living only in `Enbraile - Showdown`. Coordinator:

    ```sh
    kubectl -n showdown annotate externalsecret showdown-enbraile force-sync=$(date +%s) --overwrite
    kubectl -n showdown get externalsecret showdown-enbraile
    kubectl -n showdown rollout restart deploy/showdown && kubectl -n showdown rollout status deploy/showdown --timeout=300s
    kubectl -n showdown exec deploy/showdown -- node -e "require('dns').lookup('pkmn.enbraile.vip',{all:true},(e,a)=>console.log(e||a))"
    ```

    Success: `SecretSynced`, the rollout done, and the server's resolver answering `casper`'s addresses (if it still names Vercel, wait a minute and ask again: the cluster's resolvers cache).

    Not done on 2026-12-08: 1Password's daily cap was spent, so no ExternalSecret could sync. It is a remaining item of [the queue entry](../../work-in-progress/tom-migration/tasks.md#cut-home-and-pkmn-over-to-tom). Until it is done, the Showdown server holds the old public key, and signing in to Showdown through the site fails.
11. **Verify, in this order.** First the certificates (step 9) and these:

    ```sh
    for n in enbraile.vip pkmn.enbraile.vip; do curl -sS -w " $n %{http_code}\n" https://$n/api/health; done
    curl -sSI https://pkmn.enbraile.vip/ | grep -iE '^HTTP|cache-control'
    A=$(curl -sS https://pkmn.enbraile.vip/ | grep -o '/assets/[^"]*\.js' | head -1); curl -sSI -H 'Accept-Encoding: gzip' https://pkmn.enbraile.vip$A | grep -iE '^HTTP|cache-control|content-encoding'
    curl -sS https://enbraile.vip/ | grep -o '<title>[^<]*'
    kubectl -n pkmn logs deploy/pkmn-web --since=5m | tail -3
    ```

    Both health checks `{"ok":true} 200`; the page `200` with `cache-control: no-cache`; the asset `immutable` and `content-encoding: gzip`; home's page; `pkmn-web`'s log with the coordinator's own public address as the forwarded one. Then the owner, in a browser already signed in before the window: `enbraile.vip` greets them by name without signing in again, and pkmn, zombies and the DJ panel open signed in (on 2026-12-08 only pkmn: the owner had deleted the `dj` and `zombies` records). The coordinator drives `verify-site`'s flows against production as an admin: the series page, a PC, the match page, an upload and a download. Then a Showdown battle end to end: the owner and a second player open the client from a match page's Play link, take their names (the new key signs them), play a league game, and see it recorded on the match page; `curl -s -X POST https://showdown.enbraile.vip/~~enbraile/action.php --data 'act=upkeep&challstr=1|abc' -H 'Cookie: __Secure-enbraile.session_token=<value>'` answers `"loggedin":true`. Only then:
12. **Owner: announce the end**, and that the `pkmn-site` MCP signs in once more at `/admin/mcp`. Coordinator: `site_get` of `series` through the MCP after it does.

## The Freeze

The owner runs this against a branch's connection strings: `dev` for the rehearsal, `main` in the window. Neon's project is `wandering-pine-85287086`; Postgres runs in a container, so nothing is installed:

```sh
read -rs "NEON?Direct connection string: "; echo; export NEON
docker run --rm -it -e NEON postgres:18.6 sh -c 'psql "$NEON"'
```

In `psql`, first which role and connections the apps use:

```sql
select usename, application_name, state, count(*) from pg_stat_activity where datname = current_database() and pid <> pg_backend_pid() group by 1, 2, 3 order by 1;
```

The Vercel functions connect with node-postgres pools over `DATABASE_URL` (`api/_lib/db.ts` before the port), which the Neon integration fills with its owner role; that is the role named here, usually `neondb_owner`. Write it as `ROLE` below. Then:

```sql
alter role ROLE set default_transaction_read_only = on;
select pg_terminate_backend(pid) from pg_stat_activity where usename = 'ROLE' and datname = current_database() and pid <> pg_backend_pid();
```

The setting applies only to sessions that start after it, so the open ones are ended; Neon's pooler opens fresh ones on the next query, which start read-only. A member of `neon_superuser` may end sessions of its own role. Check in a new session, through both strings (the pooled one from `npx neonctl connection-string <branch> --project-id wandering-pine-85287086 --pooled`):

```sql
show default_transaction_read_only;
update "user" set name = name where false;
```

Success: `on`, and `ERROR: cannot execute UPDATE in a read-only transaction`. A write on the live site fails too (an admin saving a game's costs at `/admin/games`; in the rehearsal, on a preview deployment). Then the row counts, to compare with the dump's:

```sql
select format('select %L as t, count(*) from public.%I', relname, relname) from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relkind = 'r' order by relname \gexec
```

The unfreeze, needed only for the rehearsal and a rollback. The role's own new sessions now start read-only, so the session lifts its own default first:

```sql
set default_transaction_read_only = off;
alter role ROLE reset default_transaction_read_only;
```

Success: a new session's `show default_transaction_read_only` answers `off`, and the `update … where false` succeeds with `UPDATE 0`. The rehearsal ends here; in the window the freeze stays until Neon is retired.

## Back Up a Volume Now

A manual Longhorn backup, kept, named by the coordinator (`cutover-home`, `cutover-pkmn`), as step 1 of `dloez`'s `docs/homelab/how-to/test-tom-restore.md` takes one, without its clean-up:

```sh
V=$(kubectl -n $NS get pvc $PVC -o jsonpath='{.spec.volumeName}')
kubectl apply -f - <<EOF
apiVersion: longhorn.io/v1beta2
kind: Snapshot
metadata: {name: cutover-$NS, namespace: longhorn-system}
spec: {volume: $V, createSnapshot: true}
---
apiVersion: longhorn.io/v1beta2
kind: Backup
metadata: {name: cutover-$NS, namespace: longhorn-system, labels: {backup-volume: $V}}
spec: {snapshotName: cutover-$NS}
EOF
kubectl -n longhorn-system get backups.longhorn.io cutover-$NS -w
```

Success: `Completed`. The volume must be attached (the load pod holds it), or Longhorn cannot snapshot it. These backups are not deleted by hand; they are the first copy of production's data on B2.

## After the Window

- **The data from the window is kept until Neon is retired.** `~/enbraile-cutover/` holds the final dump, both converted files, the logs and `dns-before.json`, with production's personal data and live session tokens. Owner, once step 12 is done: `tar -czf - -C ~ enbraile-cutover | op document create - --file-name enbraile-cutover-2026-12.tar.gz --title 'Enbraile - Cutover Data' --vault Private`, into the owner's private vault (`Personal` in some accounts), never `Homelab - Tom`, which the cluster can read. Then delete the local folder but for `dns-before.json`, which the rollback needs, kept in `~/enbraile-cutover-dns-before.json` until the clean-up. It is deleted from 1Password with Neon, in [Retire Neon](../../work-in-progress/tom-migration/tasks.md#retire-neon).
- **The next morning, coordinator:** [Check the Backups](#check-the-backups), now including `home/home-api-data` and `pkmn/pkmn-api-data`: each shows a `lastBackupAt` after 05:00 UTC and its backup `Completed`. Until both have one, Neon and the window's data stay the second copy.
- **Vercel stays as it is** until [Clean up after pkmn's cutover](../../work-in-progress/tom-migration/tasks.md#clean-up-after-pkmns-cutover): no deploy, domains attached, variables untouched, pkmn's cron never running against Neon. Vercel's logs show no function call for pkmn or home after the window.
- **The two names are in `casper`'s `dns.tf`** in `dloez` from the window on, as `A` and `AAAA` records pointing at `casper` (the plan left them hand-made in Cloudflare until the clean-up). There is nothing left to import.
- **ExternalSecrets refresh once a day.** After changing a 1Password item that the cluster reads, force a sync (`kubectl -n <ns> annotate externalsecret <name> force-sync=$(date +%s) --overwrite`) rather than waiting up to a day.

## Rollback

This is the rollback as planned. After 2026-12-08 it does not apply as written. Neon was never frozen, so step 3 has nothing to lift. The old records are gone, so step 2 cannot patch them: it would be removing the two names from `casper`'s `dns.tf` and recreating each `CNAME` by hand, with the old targets from `dns-before.json` if that file was taken. Nothing in this repository records whether it was.

Possible until the clean-up deletes the Vercel projects or Neon. It loses every write made on `tom` since the freeze, so the door closes in practice at the first write the group would not redo. In this order:

1. Owner: in `dloez`, a pull request setting `home-api` and `pkmn-api` to `replicas: 0`, merged; coordinator: `flux reconcile kustomization apps --with-source` and `kubectl -n pkmn get pods` shows no `pkmn-api`. Nothing on `tom` may sweep the bucket from here.
2. Owner: put both names back, with the two `content` values of `dns-before.json`:

   ```sh
   curl -sS -X POST -H "Authorization: Bearer $CF_API_TOKEN" -H 'Content-Type: application/json' "$CF/zones/$ZONE/dns_records/batch" \
     --data "{\"patches\":[{\"id\":\"$APEX\",\"content\":\"<apex's old target>\",\"ttl\":60,\"proxied\":false},{\"id\":\"$PKMN\",\"content\":\"<pkmn's old target>\",\"ttl\":60,\"proxied\":false}]}" | jq -c '{success, errors}'
   ```

3. Owner: the unfreeze of [The Freeze](#the-freeze) on `main`, then Vercel's `enbraile-pkmn` project, Settings → Cron Jobs → Enable.
4. Owner, if step 10 ran: put back the old `login-public-key` from the item's history; coordinator: force-sync and restart Showdown as in step 10.
5. The blueprint entries may stay or go: Pangolin keeps a resource when its entry is removed, and with the names elsewhere nothing reaches it.

Success: `curl -sI https://pkmn.enbraile.vip/` answers with `server: Vercel` once resolvers follow, and a write on the site works.

## Rehearse the Session-carrying Conversion

C1's commands, from a worktree of the commit the production images were built from (as window step 4 makes it), with both sites installed, with `pkmn.dump` a production dump made as in step 4 of the window into a private folder `$WORK` (`chmod 700`):

```sh
umask 077
S=$(grep -E '^BETTER_AUTH_SECRET=' ~/workspace/enbraile/home/site/.env.production.local | cut -d= -f2- | sed -E 's/^"(.*)"$/\1/')
I=$(openssl rand -base64 32)
printf 'SQLITE_PATH=/data/home.db\nBETTER_AUTH_URL=https://enbraile.vip\nAUTH_COOKIE_PREFIX=enbraile\nAUTH_COOKIE_DOMAIN=enbraile.vip\nTRUSTED_ORIGINS=https://enbraile.vip,https://pkmn.enbraile.vip,https://dj.enbraile.vip,https://zombies.enbraile.vip\nINTERNAL_SECRET=%s\nBETTER_AUTH_SECRET=%s\nDISCORD_CLIENT_ID=000000000000000000\nDISCORD_CLIENT_SECRET=placeholder\n' "$I" "$S" > $WORK/home.env
printf 'SQLITE_PATH=/data/pkmn.db\nSITE_URL=https://pkmn.enbraile.vip\nHOME_API_URL=http://home-api:8080\nHOME_INTERNAL_URL=http://home-api:8081\nHOME_INTERNAL_SECRET=%s\nOAUTH_CLIENT_SECRET=%s\nS3_ENDPOINT=http://minio:9000\nS3_REGION=us-east-1\nS3_BUCKET=pkmn-site\nS3_ACCESS_KEY_ID=minioadmin\nS3_SECRET_ACCESS_KEY=minioadmin\nSHOWDOWN_SECRET=rehearsal\n' "$I" "$(openssl rand -base64 32)" > $WORK/pkmn.env
unset S I; umask 022
```

Then the conversion of window step 4 into `$WORK` (with `TZ=Europe/Madrid` in front of both `npm run from-postgres`, to prove the zone plays no part), and:

```sh
docker build -t home-api -f home/site/Dockerfile . && docker build -t pkmn-api -f pkmn/site/Dockerfile . && docker build -t pkmn-web --build-arg VITE_ROOT_URL=https://enbraile.vip -f pkmn/site/web.Dockerfile .
docker network create reh
docker run -d --name reh-minio --network reh --network-alias minio -e MINIO_ROOT_USER=minioadmin -e MINIO_ROOT_PASSWORD=minioadmin pgsty/minio:RELEASE.2026-08-04T00-00-00Z server /data
for v in home pkmn; do docker volume create reh-$v-data; docker run --rm --user root -v reh-$v-data:/data -v "$WORK:/in:ro" --entrypoint sh $v-api -c "cp /in/$v.db /data/$v.db && chown -R node:node /data"; done
docker run -d --name reh-home --network reh --network-alias home-api --read-only -v reh-home-data:/data --env-file $WORK/home.env -p 127.0.0.1:56810:8080 home-api
docker run -d --name reh-pkmn --network reh --network-alias pkmn-api --read-only -v reh-pkmn-data:/data --env-file $WORK/pkmn.env pkmn-api
sleep 3; docker run -d --name reh-web --network reh --read-only --tmpfs /tmp -p 127.0.0.1:56812:8080 pkmn-web
read -rs "COOKIE?Value of __Secure-enbraile.session_token on pkmn.enbraile.vip: "; echo
curl -sS -w ' [%{http_code}]\n' -H 'Host: pkmn.enbraile.vip' -H 'X-Forwarded-Proto: https' -H "Cookie: __Secure-enbraile.session_token=$COOKIE" http://127.0.0.1:56812/api/me
curl -sS -w ' [%{http_code}]\n' -H 'Host: enbraile.vip' -H 'X-Forwarded-For: 198.51.100.1' -H "Cookie: __Secure-enbraile.session_token=$COOKIE" http://127.0.0.1:56810/api/me
unset COOKIE
curl -sS -o /dev/null -w 'zombies callback %{http_code}\n' -H 'Host: enbraile.vip' -H 'Origin: https://enbraile.vip' -H 'X-Forwarded-Proto: https' -H 'X-Forwarded-For: 198.51.100.3' -H 'Content-Type: application/json' -X POST http://127.0.0.1:56810/api/auth/sign-in/social -d '{"provider":"discord","callbackURL":"https://zombies.enbraile.vip/","errorCallbackURL":"https://enbraile.vip/?error=1"}'
docker rm -f reh-web reh-pkmn reh-home reh-minio; docker volume rm reh-home-data reh-pkmn-data; docker network rm reh
```

Success: pkmn's `/api/me` answers the owner, allowed, `200`; home's answers the owner with their Discord ID, `200`; the zombies callback `200`. A `401` from home means the secret is not production's, or the session expired. Then delete `$WORK` whole: it holds live sessions and the secret.

## Troubleshooting

| Symptom | Fix |
|---------|-----|
| A browser shows a certificate error that cannot be bypassed | Vercel sent `Strict-Transport-Security: max-age=63072000` for both names, so a browser that visited them refuses any invalid certificate. Expected between steps 7 and 9; after step 9, check the certificate as step 9 says. |
| A name answers `503` | The front door's health check has not seen a ready pod: `kubectl -n <ns> get pods`, and the pod's log. |
| The Showdown client says "Your verification signature was invalid." | Step 10 not done or not synced: the server's `login-public-key` is not the pair of `showdown-login-key`. |
| Zombies or the DJ panel cannot sign in ("Invalid callbackURL") | Home's `TRUSTED_ORIGINS` lacks their origin. |
| `pkmn-api` logs `file sweep failed` | The bucket key or region is wrong in `Enbraile - Pkmn API`. |
| A name keeps serving Traefik's default certificate once it resolves to `casper` | Traefik made its one attempt before the name resolved, as on 2026-12-08 when the blueprint was merged before the records existed, and it does not retry. Restart Traefik on `casper` (in `/srv/pangolin`, `docker compose restart traefik`, with SSH opened as `dloez`'s `create-casper.md` says). The restart makes it try again, within Let's Encrypt's five failed validations per name an hour. The wildcard `*.enbraile.vip` that the owner chose for `casper`'s `dns.tf` on 2026-12-08, being prepared in `dloez`, makes every name resolve before its blueprint entry exists. |
| Every ExternalSecret reads `SecretSyncedError`, and the `casper` workflow's plan fails reading 1Password | The account's service accounts have spent 1Password's daily cap of 1,000 requests. Wait for it to reset; apply an urgent `casper` change from the owner's machine. Since `dloez` PR #56 each ExternalSecret refreshes once a day; force one sync after a change rather than shortening the interval. |
