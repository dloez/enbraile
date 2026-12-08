# How to Deploy the Private Showdown

Put the private Showdown live: the server on `tom` behind Tailscale Funnel, and the client at `showdown.enbraile.vip`, signing players in through `pkmn.enbraile.vip`. The client has not been served since its Vercel project was deleted on 2026-12-08; it is built as the image `enbraile-showdown-web` and is served from `tom` once step 6 runs it there ([tom Migration → Serve the Showdown client from tom](../../../work-in-progress/tom-migration/tasks.md#serve-the-showdown-client-from-tom)). Every step here is the owner's, since each needs an account the repository does not hold. How the pieces fit is in [The Private Showdown → In Production](../explanation/showdown.md#in-production).

## Prerequisites

- Admin access to the GitHub repository and `gh` signed in.
- `kubectl` and `flux` pointed at `tom`, and the `dloez` repository.
- The Tailscale admin console, with MagicDNS and HTTPS Certificates already on for the Enbraile bot ([How to Run and Deploy the Bot → Set It Up Once](../../../home/bot/how-to/run-and-deploy-the-bot.md#set-it-up-once)).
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

Each `.line` file is its key on one line, its newlines written as `\n`, which the site and the server turn back into newlines. The private key goes to the `showdown-login-key` field of the 1Password item `Enbraile - Pkmn API` in `Homelab - Tom`, read as the site's `SHOWDOWN_LOGIN_KEY` on `tom` (`homelab/apps/tom/pkmn.yaml` in `dloez`), and the public key to the `login-public-key` field of `Enbraile - Showdown`, the server's item, in step 3. The public key lives only there (2026-12-08); it can be derived again from the private one (`openssl pkey -in <private> -pubout`). The shared secret in `/tmp/showdown-secret` is held by both the site and the server ([The Private Showdown → League Battles](../explanation/showdown.md#league-battles)); the site reads it from the server's item, so it is stored once, in step 3. Then `rm /tmp/showdown-login.* /tmp/showdown-login-pub.line /tmp/showdown-secret`. The site's `SHOWDOWN_CLIENT_URL`, `https://showdown.enbraile.vip`, gives the match page its Play and Watch links. The pair is production's own, never the one in a local `.env.local`. Until the cutover of 2026-12-08 the private key and the secret were Production variables of the Vercel project `enbraile-pkmn`.

### 2. Let the Funnel pod in

In the Tailscale admin console:

1. In Access Controls, add `"tag:showdown": ["autogroup:admin"]` to `tagOwners`, and `"tag:showdown"` to the `target` of the `nodeAttrs` entry that grants `funnel`.
2. In Settings → Keys, generate an auth key: pre-approved, tagged `tag:showdown`, not ephemeral.

### 3. Store the server's secrets

In 1Password, vault `Homelab - Tom`, create an item `Enbraile - Showdown` (`showdown-enbraile` until 2026-12-08) with the fields `login-public-key` (step 1's public key line), `site-secret` (step 1's shared secret) and `ts-authkey` (step 2's key).

### 4. Add the manifests to `dloez`

Model them on the bot's, which already run a process behind a Funnel pod and keep its image current:

1. Copy `homelab/apps/tom/dj.yaml` to `homelab/apps/tom/showdown.yaml`, add it to `homelab/apps/tom/kustomization.yaml`, and change:
   - the namespace to `showdown`, and every `dj` name to `showdown`;
   - the secret to the `Enbraile - Showdown` item, with its three fields;
   - the image to `ghcr.io/dloez/enbraile-showdown`, under the same image policy marker as dj's;
   - the container port to `8000`, with readiness and liveness probes on `GET /` at that port;
   - the environment to `SHOWDOWN_LOGIN_SERVER=https://pkmn.enbraile.vip/api/showdown/`, `SHOWDOWN_LOGIN_KEY_ALGO=RSA-SHA256`, `SHOWDOWN_LOGIN_PUBLIC_KEY` from the secret's `login-public-key` and `SHOWDOWN_SECRET` from its `site-secret`; `SHOWDOWN_CLIENT_HOST`, the host an uploaded replay's link names, is `showdown.enbraile.vip` when unset, so it is set only for a client elsewhere;
   - no volume: the server keeps nothing it cannot rebuild ([The Private Showdown → In Production](../explanation/showdown.md#in-production));
   - resources: the server idled at 293 MiB on amd64 on 2026-11-30, so a 384 Mi request and a 1 Gi limit are a starting point to adjust after a game night;
   - the Funnel pod's hostname to `showdown`, funnelling to the server's Service on port 8000; its `tag:showdown` comes from step 2's auth key.
2. Add no DNS record for `showdown.enbraile.vip`: the wildcard `*.enbraile.vip` in `casper`'s `dns.tf` points it at the front door, and its blueprint entry comes in step 6. A record of its own would hide it from the wildcard; it had one until 2026-12-08, a `DNSEndpoint` here pointing it at Vercel.
3. Copy `homelab/clusters/tom/dj-image-automation.yaml` to `homelab/clusters/tom/showdown-image-automation.yaml`, pointing it at `ghcr.io/dloez/enbraile-showdown` with dj's tag filter (`main-<UTC timestamp>-<short sha>`) and dj's update path, the whole `homelab/apps/tom` directory.
4. Push. Flux creates the namespace, the secret and both pods. The server pod waits for an image until step 5.

### 5. Build the first image

Push `main` touching `pkmn/showdown/server/` or the Dockerfile, or run it by hand: `gh workflow run pkmn-showdown.yml`. The `showdown image` workflow builds the server for arm64 and pushes `ghcr.io/dloez/enbraile-showdown:main-<UTC timestamp>-<short sha>`. On the first push, make the new package public, as `enbraile-dj-bot` is: `tom` has no pull secret. Flux then commits the tag to `dloez` and starts the pod. Follow it with `flux get images policy showdown` and `kubectl -n showdown rollout status deploy/showdown`.

### 6. Build and serve the client

1. Set the server's address for the client's build:

   ```sh
   gh variable set SHOWDOWN_SERVER_HOST --body showdown.<tailnet>.ts.net
   ```

   It is the Funnel address from step 4, which the client is built to connect to on port 443. It is not secret, but it is only known once the pod exists.
2. Make the sprite and sound mirror ([How to Mirror Showdown's Sprites and Sounds](mirror-showdown-assets.md), steps 1 and 2); step 3 there gives its URL.
3. Build the image: push `main` touching `pkmn/showdown/client/` or the Dockerfile, or `gh workflow run pkmn-showdown-web.yml`. The `showdown web image` workflow builds the `client-web` target for arm64 and pushes `ghcr.io/dloez/enbraile-showdown-web:main-<UTC timestamp>-<short sha>`, failing, naming the variable, while `SHOWDOWN_SERVER_HOST` is unset. On the first push, make the package public, as in step 5.
4. In `dloez`, add to `homelab/apps/tom/showdown.yaml` the Deployment and Service `showdown-web`, modelled on `pkmn-web` in `homelab/apps/tom/pkmn.yaml`: the image under its own image policy marker, port 8080 named `http`, a readiness probe on `GET /`, user 101 with `runAsNonRoot`, `readOnlyRootFilesystem`, every capability dropped, and an `emptyDir` at `/tmp`. Its environment is `SITE_API_URL=http://pkmn-api.pkmn.svc.cluster.local:8080`, a fully-qualified name with no trailing slash, and `SHOWDOWN_ASSETS_URL`, the mirror's URL. Add its image automation as step 4 did the server's, and push. Check it in the cluster with `kubectl -n showdown port-forward svc/showdown-web 18080:8080`, then `/` and `/sprites/gen5/pikachu.png` on it.
5. In `homelab/apps/tom/pangolin.yaml`, add the blueprint entry `showdown-web`: `full-domain: showdown.enbraile.vip`, targeting `showdown-web.showdown.svc.cluster.local:8080`, `sso-enabled: false`, its health check on `/`. The name already points at `casper` through the wildcard, so the certificate is issued once the entry reaches it.

### 7. Point the site at the server

In `dloez`, set `SHOWDOWN_SERVER_URL` in `homelab/apps/tom/pkmn.yaml` and push, then restart the site's API if Flux has not rolled it (`kubectl -n pkmn rollout restart deploy/pkmn-api`).

`SHOWDOWN_SERVER_URL` is the server the site's admin routes and the MCP ask about who is online, the rooms and the battles ([The Private Showdown → The Site's Reach into the Server](../explanation/showdown.md#the-sites-reach-into-the-server)): the Funnel address from step 4 with `https://` from outside the cluster, and the in-cluster `http://showdown.showdown.svc.cluster.local:8000` for production on `tom`. Production reads `SHOWDOWN_CLIENT_URL` and `SHOWDOWN_SERVER_URL` from `homelab/apps/tom/pkmn.yaml` in `dloez`, and `SHOWDOWN_LOGIN_KEY` and `SHOWDOWN_SECRET` from 1Password, at the API's next start ([How to Run the Site's API on tom](../../site/how-to/run-the-api-on-tom.md#4-productions-configuration)).

### 8. Give the server the players' addresses

Without it, the server sees every player at the Funnel pod's address. Showdown then counts all of them as one address for its per-address limits (30 battles in five minutes) and for locks and bans. The Funnel pod sends `X-Forwarded-For` (checked on `tom` on 2026-11-30), so the server can trust it from the pod:

1. In `showdown.yaml`, set `SHOWDOWN_PROXY_IPS` to the cluster's pod network, as a CIDR (comma-separated for several), and push.
2. Signed in on the site's admin account, run `/whois <a player>` in the client: it shows the player's public IP. Only the admin account has the global rank, so a player account, the owner's own included, sees no IP in `/whois`.

## Verification

The checks on `showdown.enbraile.vip` wait for step 6; until its blueprint entry exists the name answers `404` from `casper`.

- `curl -s -o /dev/null -w '%{http_code}' https://showdown.<tailnet>.ts.net/` prints `200`. The first request after the pod starts is slow while it gets its certificate.
- `curl -s -o /dev/null -w '%{http_code}' https://showdown.enbraile.vip/` prints `200`, and the page is Showdown's client.
- `curl -s -X POST https://showdown.enbraile.vip/~~enbraile/action.php --data 'act=upkeep&challstr=1|abc'` prints `]{"loggedin":false,"username":"","assertion":""}`. Sent again with your session cookie, the cookie whose name ends in `enbraile.session_token`, copied from the browser on `pkmn.enbraile.vip`, as `-H 'Cookie: <name>=<value>'`, it prints `"loggedin":true` and your site name. That second answer is the client's proxy carrying the cookie to the site.
- `curl -sI https://showdown.enbraile.vip/sprites/ani/pikachu.gif` answers `200` with `Content-Type: image/gif`, served from the mirror.
- `curl -s https://showdown.<tailnet>.ts.net/enbraile/users` prints `{"error":"Only the site may ask this."}`, and with `-H "Authorization: Bearer $(cat /tmp/showdown-secret)"`, or the secret from 1Password, the connected users. Through the `pkmn-site` MCP, `site_get` of `showdown/admin/users` gives the same list: the site reaches the server.
- `curl -s https://showdown.enbraile.vip/replays/none` prints the site's `{"error":…}` answer for a signed-out reader, not the client's page: the replay proxy reaches the site.
- Signed in on `pkmn.enbraile.vip`, open `showdown.enbraile.vip`. The top right shows your site name, and on the site's admin account `/whois <you>` answers "Global Administrator (~)".
- A second player does the same, and the two finish a "[Gen 9] League Custom Game" challenge.
- On a league game whose sixes are in, each player presses Play on Showdown on the match page, and the battle starts with no challenge, each side's Pokémon those of its six.

## Troubleshooting

| Symptom | Fix |
|---------|-----|
| The client stays on "Loading..." or keeps trying to connect | `SHOWDOWN_SERVER_HOST` is wrong or the server pod is down: check `curl` on the Funnel URL, then set the variable and rebuild the client (`gh workflow run pkmn-showdown-web.yml`). |
| Every name answers "Your verification signature was invalid." | The server's `login-public-key` is not the pair of the site's `SHOWDOWN_LOGIN_KEY`: redo step 1 and step 3, then restart the pod and the site's API. |
| A ready league game's battle never starts, and the pod's log reads "League game for <id>: the site answered 401" | The server's `site-secret` is not the site's `SHOWDOWN_SECRET`, or the site has none: set both to one value, restart the pod and the site's API. |
| The name box says "Sign in on the site first" while signed in on the site | The client's proxy is not carrying the cookie, or the site's `AUTH_COOKIE_DOMAIN` is not `enbraile.vip`: check the second `curl` above. |
| The name box says "The site has no Showdown login key." | Step 7 was skipped, or the site's API has not restarted since. |
| Upload and share replay pops up "This server's request IP … is not a registered server." | The server's `site-secret` is not the site's `SHOWDOWN_SECRET`, or the site has none: the site trusts an upload only with that secret as its `servertoken` ([Free Replays](../explanation/showdown.md#free-replays)). |
| `showdown/admin/…` answers 503 naming `SHOWDOWN_SERVER_URL`, or 502 "The Showdown server did not answer" | Step 7's variable is unset or wrong, or the site's API was not restarted after it. A 401 from the server inside the answer means the two `SHOWDOWN_SECRET`s differ. |
| The pod is stuck pulling its image | The `enbraile-showdown` or `enbraile-showdown-web` package is not public (steps 5 and 6). |
| Sprites and sounds answer `502`, and `kubectl -n showdown logs deploy/showdown-web` names the bucket's host | `SHOWDOWN_ASSETS_URL` is wrong, or the pod cannot resolve or reach the bucket. |
| `action.php` and replays answer `502` while the page loads | `SITE_API_URL` is wrong or not fully qualified, or pkmn's API is down. |
