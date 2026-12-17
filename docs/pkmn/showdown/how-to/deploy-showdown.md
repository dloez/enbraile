# How to Deploy the Private Showdown

Put the private Showdown live: the server on `tom` at `server.showdown.enbraile.vip` and the client at `showdown.enbraile.vip`, both through the front door `casper`, signing players in through `pkmn.enbraile.vip`. Both have run on `tom` since 2026-12-08, the client as the image `enbraile-showdown-web` (step 6); the server was published through Tailscale Funnel until it moved behind `casper` the same day (step 5). Every step here is the owner's, since each needs an account the repository does not hold. How the pieces fit is in [The Private Showdown → In Production](../explanation/showdown.md#in-production).

## Prerequisites

- Admin access to the GitHub repository and `gh` signed in.
- `kubectl` and `flux` pointed at `tom`, and the `dloez` repository.
- The owner's 1Password.

## Steps

### 1. Make the production key pair

```sh
umask 077
openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:2048 -out /tmp/showdown-login.pem
openssl pkey -in /tmp/showdown-login.pem -pubout -out /tmp/showdown-login.pub
awk '{printf "%s\\n", $0}' /tmp/showdown-login.pem > /tmp/showdown-login.line
awk '{printf "%s\\n", $0}' /tmp/showdown-login.pub > /tmp/showdown-login-pub.line
openssl rand -hex 32 > /tmp/showdown-secret
```

Each `.line` file is its key on one line, its newlines written as `\n`, which the site and the server turn back into newlines. The private key goes to the `showdown-login-key` field of the 1Password item `Enbraile - Pkmn API` in `Homelab - Tom`, read as the site's `SHOWDOWN_LOGIN_KEY` on `tom` (`homelab/apps/tom/pkmn.yaml` in `dloez`), and the public key to the `login-public-key` field of `Enbraile - Showdown`, the server's item, in step 2. The public key lives only there (2026-12-08); it can be derived again from the private one (`openssl pkey -in <private> -pubout`). The shared secret in `/tmp/showdown-secret` is held by both the site and the server ([The Private Showdown → League Battles](../explanation/showdown.md#league-battles)); the site reads it from the server's item, so it is stored once, in step 2. Then `rm /tmp/showdown-login.* /tmp/showdown-login-pub.line /tmp/showdown-secret`. The site's `SHOWDOWN_CLIENT_URL`, `https://showdown.enbraile.vip`, gives the match page its Play and Watch links. The pair is production's own, never the one in a local `.env.local`. Until the cutover of 2026-12-08 the private key and the secret were Production variables of the Vercel project `enbraile-pkmn`.

### 2. Store the server's secrets

In 1Password, vault `Homelab - Tom`, create an item `Enbraile - Showdown` (`showdown-enbraile` until 2026-12-08) with the fields `login-public-key` (step 1's public key line) and `site-secret` (step 1's shared secret). The server needs no Tailscale auth key since it left Funnel on 2026-12-08.

### 3. Add the manifests to `dloez`

Model them on the bot's, which already run a process and keep its image current, leaving out `lyrics-timer` and the panel's two Deployments and Services:

1. Copy `homelab/apps/tom/dj.yaml` to `homelab/apps/tom/showdown.yaml`, add it to `homelab/apps/tom/kustomization.yaml`, and change:
   - the namespace to `showdown`, and every `dj` name to `showdown`;
   - the secret to the `Enbraile - Showdown` item, with its two fields;
   - the image to `ghcr.io/dloez/enbraile-showdown`, under the same image policy marker as dj's;
   - the container port to `8000`, with readiness and liveness probes on `GET /` at that port;
   - the environment to `SHOWDOWN_LOGIN_SERVER=https://pkmn.enbraile.vip/api/showdown/`, `SHOWDOWN_LOGIN_KEY_ALGO=RSA-SHA256`, `SHOWDOWN_LOGIN_PUBLIC_KEY` from the secret's `login-public-key` and `SHOWDOWN_SECRET` from its `site-secret`; `SHOWDOWN_CLIENT_HOST`, the host an uploaded replay's link names, is `showdown.enbraile.vip` when unset, so it is set only for a client elsewhere;
   - no volume: the server keeps nothing it cannot rebuild ([The Private Showdown → In Production](../explanation/showdown.md#in-production));
   - resources: the server idled at 293 MiB on amd64 on 2026-11-30, so a 384 Mi request and a 1 Gi limit are a starting point to adjust after a game night;
   - a Service `showdown` on port 8000, which the front door's blueprint targets in step 5 and the site reaches in the cluster in step 7.
2. Make sure `casper`'s `dns.tf`, applied with OpenTofu rather than by Flux, gives `showdown` its own records and its wildcard: `showdown` in `local.apps_with_subnames`, so `showdown.enbraile.vip` and `*.showdown.enbraile.vip` point at `casper` (`dloez` PR #74, 2026-12-08). The top wildcard `*.enbraile.vip` would answer `server.showdown.enbraile.vip` too, at any depth, but the app's own records keep `showdown.enbraile.vip` answering once anything exists below it, such as the challenge record of its wildcard certificate; why each app with such names gets both records, parent first, is in `dloez`'s `docs/homelab/explanation/tom-casper-tunnel.md` (its DNS section), and the steps in `docs/homelab/how-to/expose-service-through-casper.md`. The naming rule is in [Hosting → Decisions](../../../general/explanation/hosting.md#decisions).
3. Copy `homelab/clusters/tom/dj-image-automation.yaml` to `homelab/clusters/tom/showdown-image-automation.yaml`, pointing it at `ghcr.io/dloez/enbraile-showdown` with dj's tag filter (`main-<UTC timestamp>-<short sha>`) and dj's update path, the whole `homelab/apps/tom` directory.
4. Push. Flux creates the namespace, the secret and the server's pod, which waits for an image until step 4.

### 4. Build the first image

Push `main` touching `pkmn/showdown/server/` or the Dockerfile, or run it by hand: `gh workflow run pkmn-showdown.yml`. The `showdown image` workflow builds the server for arm64 and pushes `ghcr.io/dloez/enbraile-showdown:main-<UTC timestamp>-<short sha>`. On the first push, make the new package public, as `enbraile-dj-bot` is: `tom` has no pull secret. Flux then commits the tag to `dloez` and starts the pod. Follow it with `flux get images policy showdown` and `kubectl -n showdown rollout status deploy/showdown`.

### 5. Publish the server through `casper`

In `dloez`'s `homelab/apps/tom/pangolin.yaml`, add the blueprint entry `showdown-server`: `full-domain: server.showdown.enbraile.vip`, targeting `showdown.showdown.svc.cluster.local:8000`, `sso-enabled: false`, its health check on `/`, the path the pod's probes use, as `dloez` PR #73 did. Push, once step 3's records resolve, so Traefik's one certificate attempt finds the name pointing at `casper` ([Hosting → Decisions](../../../general/explanation/hosting.md#decisions)). Players' WebSockets pass through it to the server (`/showdown/websocket` answers `101`).

### 6. Build and serve the client

1. Set the server's address for the client's build:

   ```sh
   gh variable set SHOWDOWN_SERVER_HOST --body server.showdown.enbraile.vip
   ```

   It is step 5's name, which the client is built to connect to on port 443. It is not secret.
2. Make the sprite and sound mirror ([How to Mirror Showdown's Sprites and Sounds](mirror-showdown-assets.md), steps 1 and 2); step 3 there gives its URL.
3. Build the image: push `main` touching `pkmn/showdown/client/` or the Dockerfile, or `gh workflow run pkmn-showdown-web.yml`. The `showdown web image` workflow builds the `client-web` target for arm64 and pushes `ghcr.io/dloez/enbraile-showdown-web:main-<UTC timestamp>-<short sha>`, failing, naming the variable, while `SHOWDOWN_SERVER_HOST` is unset. On the first push, make the package public, as in step 4.
4. In `dloez`, add to `homelab/apps/tom/showdown.yaml` the Deployment and Service `showdown-web`, modelled on `pkmn-web` in `homelab/apps/tom/pkmn.yaml`: the image under its own image policy marker, port 8080 named `http`, a readiness probe on `GET /`, user 101 with `runAsNonRoot`, `readOnlyRootFilesystem`, every capability dropped, and an `emptyDir` at `/tmp`. Its environment is `SITE_API_URL=http://pkmn-api.pkmn.svc.cluster.local:8080`, a fully-qualified name with no trailing slash, and `SHOWDOWN_ASSETS_URL`, the mirror's URL. Add its image automation as step 3 did the server's, and push. Check it in the cluster with `kubectl -n showdown port-forward svc/showdown-web 18080:8080`, then `/` and `/sprites/gen5/pikachu.png` on it.
5. In `homelab/apps/tom/pangolin.yaml`, add the blueprint entry `showdown-web`: `full-domain: showdown.enbraile.vip`, targeting `showdown-web.showdown.svc.cluster.local:8080`, `sso-enabled: false`, its health check on `/`. The name already points at `casper` through step 3's records, so the certificate is issued once the entry reaches it.

### 7. Point the site at the server

In `dloez`, set `SHOWDOWN_SERVER_URL` in `homelab/apps/tom/pkmn.yaml` and push, then restart the site's API if Flux has not rolled it (`kubectl -n pkmn rollout restart deploy/pkmn-api`).

`SHOWDOWN_SERVER_URL` is the server the site's admin routes and the MCP ask about who is online, the rooms and the battles ([The Private Showdown → The Site's Reach into the Server](../explanation/showdown.md#the-sites-reach-into-the-server)): `https://server.showdown.enbraile.vip` from outside the cluster, and the in-cluster `http://showdown.showdown.svc.cluster.local:8000` for production on `tom`. Production reads `SHOWDOWN_CLIENT_URL` and `SHOWDOWN_SERVER_URL` from `homelab/apps/tom/pkmn.yaml` in `dloez`, and `SHOWDOWN_LOGIN_KEY` and `SHOWDOWN_SECRET` from 1Password, at the API's next start ([How to Run the Site's API on tom](../../site/how-to/run-the-api-on-tom.md#3-productions-configuration)).

### 8. Give the server the players' addresses

Without it, the server sees every player at the address of the Pangolin connector's pod. Showdown then counts all of them as one address for its per-address limits (30 battles in five minutes) and for locks and bans. Traefik on `casper` sets `X-Forwarded-For` and the connector, on the pod network, passes it on, so the server can trust it from the pod network:

1. In `showdown.yaml`, set `SHOWDOWN_PROXY_IPS` to the cluster's pod network, as a CIDR (comma-separated for several), and push. On `tom` it is `10.244.0.0/16`, unchanged by the move from Funnel to `casper`.
2. Signed in on the site's admin account, run `/whois <a player>` in the client: it shows the player's public IP. Only the admin account has the global rank, so a player account, the owner's own included, sees no IP in `/whois`.

### 9. Roll out the series' own formats (2026-12-15)

The server image that loads every series' formats from the site ([Series Formats](../explanation/showdown.md#series-formats)) and the site that serves them, with its migration `0026_series-showdown.sql`, go live together, once: from then on a new series or a change to a series' format needs no Showdown deploy.

1. Pick a moment with no league or tournament battle running (the site's `showdown/admin/rooms` lists none with `"league": true`). A battle started under the old presets' room ids reports a finish the new site cannot place, and an old server cannot read the new site's room ids.
2. Merge the change. The "showdown image" workflow builds the server image and the API's own image is built as [How to Run the Site's API on tom](../../site/how-to/run-the-api-on-tom.md) says; roll out both. The site's API applies the migration at start. No variable or secret is new: the server fetches with `SHOWDOWN_LOGIN_SERVER` and `SHOWDOWN_SECRET`, and the site asks it with `SHOWDOWN_SERVER_URL` and `SHOWDOWN_SECRET`, all already set.
3. If the server started before the site's new API was up, it holds no series formats and asks again every 30 s; to load them at once, `site_write` `POST showdown/admin/formats/reload` through the `pkmn-site` MCP.

Check: the same reload answers `{"reloaded":true,"formats":[…]}` naming "[Gen 9] Serie 1 Liga" among them, and the server's log reads "Showdown formats: <n> from the site" at its start. On `showdown.enbraile.vip` the format list's Enbraile section lists each series' "Liga", "Liga abierta" and "Amistoso", and "[Gen 9] League Custom Game" is gone.

## Verification

The checks on `server.showdown.enbraile.vip` wait for step 5, and those on `showdown.enbraile.vip` for step 6; until a name's blueprint entry exists it answers `404` from `casper`.

- `curl -s -o /dev/null -w '%{http_code}' https://server.showdown.enbraile.vip/` prints `200`.
- `curl -s -o /dev/null --max-time 5 -w '%{http_code}' --http1.1 -H 'Connection: Upgrade' -H 'Upgrade: websocket' -H 'Sec-WebSocket-Version: 13' -H 'Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==' https://server.showdown.enbraile.vip/showdown/websocket` prints `101` and exits with 28 when `--max-time` closes the open socket: the front door passes the client's WebSocket.
- `curl -s -o /dev/null -w '%{http_code}' https://showdown.enbraile.vip/` prints `200`, and the page is Showdown's client.
- `curl -s -X POST https://showdown.enbraile.vip/~~enbraile/action.php --data 'act=upkeep&challstr=1|abc'` prints `]{"loggedin":false,"username":"","assertion":""}`. Sent again with your session cookie, the cookie whose name ends in `enbraile.session_token`, copied from the browser on `pkmn.enbraile.vip`, as `-H 'Cookie: <name>=<value>'`, it prints `"loggedin":true` and your site name. That second answer is the client's proxy carrying the cookie to the site.
- `curl -sI https://showdown.enbraile.vip/sprites/ani/pikachu.gif` answers `200` with `Content-Type: image/gif`, served from the mirror.
- `curl -s https://server.showdown.enbraile.vip/enbraile/users` prints `{"error":"Only the site may ask this."}`, and with `-H "Authorization: Bearer $(cat /tmp/showdown-secret)"`, or the secret from 1Password, the connected users. Through the `pkmn-site` MCP, `site_get` of `showdown/admin/users` gives the same list: the site reaches the server.
- `curl -s https://showdown.enbraile.vip/replays/none` prints the site's `{"error":…}` answer for a signed-out reader, not the client's page: the replay proxy reaches the site.
- Signed in on `pkmn.enbraile.vip`, open `showdown.enbraile.vip`. The top right shows your site name, and on the site's admin account `/whois <you>` answers "Global Administrator (~)".
- A second player does the same, and the two finish a "[Gen 9] Serie 1 Liga" challenge, under Enbraile in the format list, which lists three formats per series.
- On a league game whose sixes are in, each player presses Play on Showdown on the match page, and the battle starts with no challenge, each side's Pokémon those of its six.

## Troubleshooting

| Symptom | Fix |
|---------|-----|
| The format list has no series formats, and the pod's log reads "Showdown formats: …; keeping the formats held" | The server could not reach the site's `formats` route, or the secrets differ: it asks again every 30 s; once the site answers, `POST showdown/admin/formats/reload` loads them at once. |
| A series' save logs "Showdown formats: the server answered 502, …" in the site's API | The new list did not load on the server, which kept the one before; the error names the rule or format. |
| The client stays on "Loading..." or keeps trying to connect | `SHOWDOWN_SERVER_HOST` is not `server.showdown.enbraile.vip`, the server pod is down, or its blueprint entry is missing: check `curl` on `https://server.showdown.enbraile.vip/`, then set the variable and rebuild the client (`gh workflow run pkmn-showdown-web.yml`). |
| Every name answers "Your verification signature was invalid." | The server's `login-public-key` is not the pair of the site's `SHOWDOWN_LOGIN_KEY`: redo step 1 and step 2, then restart the pod and the site's API. |
| A ready league game's battle never starts, and the pod's log reads "League game for <id>: the site answered 401" | The server's `site-secret` is not the site's `SHOWDOWN_SECRET`, or the site has none: set both to one value, restart the pod and the site's API. |
| The name box says "Sign in on the site first" while signed in on the site | The client's proxy is not carrying the cookie, or the site's `AUTH_COOKIE_DOMAIN` is not `enbraile.vip`: check the second `curl` above. |
| The name box says "The site has no Showdown login key." | Step 7 was skipped, or the site's API has not restarted since. |
| Upload and share replay pops up "This server's request IP … is not a registered server." | The server's `site-secret` is not the site's `SHOWDOWN_SECRET`, or the site has none: the site trusts an upload only with that secret as its `servertoken` ([Free Replays](../explanation/showdown.md#free-replays)). |
| `showdown/admin/…` answers 503 naming `SHOWDOWN_SERVER_URL`, or 502 "The Showdown server did not answer" | Step 7's variable is unset or wrong, or the site's API was not restarted after it. A 401 from the server inside the answer means the two `SHOWDOWN_SECRET`s differ. |
| The pod is stuck pulling its image | The `enbraile-showdown` or `enbraile-showdown-web` package is not public (steps 4 and 6). |
| Sprites and sounds answer `502`, and the client pod's log names the bucket's host | `SHOWDOWN_ASSETS_URL` is wrong, or the pod cannot resolve or reach the bucket. |
| `action.php` and replays answer `502` while the page loads | `SITE_API_URL` is wrong or not fully qualified, or pkmn's API is down. |
