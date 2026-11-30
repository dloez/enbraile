# How to Deploy the Private Showdown

Put the private Showdown live: the server on `tom` behind Tailscale Funnel, and the client at `showdown.enbraile.vip` on Vercel, signing players in through `pkmn.enbraile.vip`. Every step here is the owner's, since each needs an account the repository does not hold. How the pieces fit is in [The Private Showdown → In Production](../explanation/showdown.md#in-production).

## Prerequisites

- The Vercel CLI signed in to the `dloez` team (`npx vercel whoami`), and `VERCEL_TOKEN` already set in GitHub ([How to Deploy the Vercel Projects](../../../general/how-to/deploy-vercel-projects.md)).
- Admin access to the GitHub repository and `gh` signed in.
- `kubectl` and `flux` pointed at `tom`, and the `dloez` repository.
- The Tailscale admin console, with MagicDNS and HTTPS Certificates already on for the Enbraile bot ([How to Run and Deploy the Bot → Set It Up Once](../../../home/bot/how-to/run-and-deploy-the-bot.md#set-it-up-once)).
- The Cloudflare `enbraile.vip` zone and the owner's 1Password.

## Steps

### 1. Make the production key pair

```sh
openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:2048 -out /tmp/showdown-login.pem
openssl pkey -in /tmp/showdown-login.pem -pubout -out /tmp/showdown-login.pub
v=$(awk '{printf "%s\\n", $0}' /tmp/showdown-login.pem)
printf %s "$v" | npx vercel env add SHOWDOWN_LOGIN_KEY --environment production --sensitive
unset v
awk '{printf "%s\\n", $0}' /tmp/showdown-login.pub
openssl rand -hex 32 | tee /tmp/showdown-secret | tr -d '\n' | npx vercel env add SHOWDOWN_SECRET --environment production --sensitive
printf %s https://showdown.enbraile.vip | npx vercel env add SHOWDOWN_CLIENT_URL --environment production
```

The private key goes to the `enbraile-pkmn` project's Production variables, piped in so it never reaches a command line, as one line with its newlines written as `\n`. Run it from `pkmn/site/`, which is linked to that project. Keep the public key line `awk` prints, and the shared secret in `/tmp/showdown-secret`, which the site and the server both hold ([The Private Showdown → League Battles](../explanation/showdown.md#league-battles)), for step 3, then `rm /tmp/showdown-login.pem /tmp/showdown-login.pub /tmp/showdown-secret`. `SHOWDOWN_CLIENT_URL` gives the match page its Play and Watch links. The pair is production's own, never the one in a local `.env.local`.

### 2. Let the Funnel pod in

In the Tailscale admin console:

1. In Access Controls, add `"tag:showdown": ["autogroup:admin"]` to `tagOwners`, and `"tag:showdown"` to the `target` of the `nodeAttrs` entry that grants `funnel`.
2. In Settings → Keys, generate an auth key: pre-approved, tagged `tag:showdown`, not ephemeral.

### 3. Store the server's secrets

In 1Password, vault `Homelab - Tom`, create an item `showdown-enbraile` with the fields `login-public-key` (step 1's public key line), `site-secret` (step 1's shared secret) and `ts-authkey` (step 2's key).

### 4. Add the manifests to `dloez`

Model them on the bot's, which already run a process behind a Funnel pod and keep its image current:

1. Copy `homelab/apps/tom/dj.yaml` to `homelab/apps/tom/showdown.yaml` and change:
   - the namespace to `showdown`, and every `dj` name to `showdown`;
   - the secret to the `showdown-enbraile` item, with its three fields;
   - the image to `ghcr.io/dloez/enbraile-showdown`, under the same image policy marker as dj's;
   - the container port to `8000`, with readiness and liveness probes on `GET /` at that port;
   - the environment to `SHOWDOWN_LOGIN_SERVER=https://pkmn.enbraile.vip/api/showdown/`, `SHOWDOWN_LOGIN_KEY_ALGO=RSA-SHA256`, `SHOWDOWN_LOGIN_PUBLIC_KEY` from the secret's `login-public-key` and `SHOWDOWN_SECRET` from its `site-secret`;
   - no volume: the server keeps nothing it cannot rebuild ([The Private Showdown → In Production](../explanation/showdown.md#in-production));
   - resources: the server idled at 293 MiB on amd64 on 2026-11-30, so a 384 Mi request and a 1 Gi limit are a starting point to adjust after a game night;
   - the Funnel pod's hostname to `showdown`, its tag to `tag:showdown`, and what it funnels to the server's Service on port 8000.
2. Copy `clusters/tom/dj-image-automation.yaml` to `clusters/tom/showdown-image-automation.yaml`, pointing it at `ghcr.io/dloez/enbraile-showdown` with dj's tag filter (`main-<UTC timestamp>-<short sha>`), and the update path at `homelab/apps/tom/showdown.yaml`.
3. Push. Flux creates the namespace, the secret and both pods. The server pod waits for an image until step 5.

### 5. Build the first image

Push `main` touching `pkmn/showdown/`, or run it by hand: `gh workflow run pkmn-showdown.yml`. The `showdown image` workflow builds the server for arm64 and pushes `ghcr.io/dloez/enbraile-showdown:main-<UTC timestamp>-<short sha>`. On the first push, give `tom` the same pull access to the new package as it has to `enbraile-dj-bot`, through the package's visibility or the cluster's pull secret. Flux then commits the tag to `dloez` and starts the pod. Follow it with `flux get images policy showdown` and `kubectl -n showdown rollout status deploy/showdown`.

### 6. Create the Vercel project

```sh
npx vercel project add enbraile-showdown
npx vercel project inspect enbraile-showdown
npx vercel domains add showdown.enbraile.vip enbraile-showdown
```

In the project's settings, keep the framework preset at Other, with no Root Directory, no build command and no Git repository connected: the workflow uploads files that are already built. Note the project's ID from `inspect` (`prj_…`).

### 7. Add the DNS record

In Cloudflare's `enbraile.vip` zone, add a `CNAME` for `showdown` to the target Vercel gives for the domain (`npx vercel api /v6/domains/showdown.enbraile.vip/config`, `recommendedCNAME`), with the proxy off. A proxied record would be blocked during LaLiga matches ([The pkmn Site → Decisions](../../site/explanation/site.md#decisions)).

### 8. Set the repository variables and deploy the client

```sh
gh variable set SHOWDOWN_VERCEL_PROJECT_ID --body prj_…
gh variable set SHOWDOWN_SERVER_HOST --body showdown.<tailnet>.ts.net
gh workflow run pkmn-showdown-client.yml
```

Before running the workflow, make the sprite and sound mirror ([How to Mirror Showdown's Sprites and Sounds](mirror-showdown-assets.md), steps 1 and 2) and set the third variable the workflow needs, `SHOWDOWN_ASSETS_URL`, as its step 3 says; its workflow run is then this step's. `SHOWDOWN_SERVER_HOST` is the Funnel address from step 4, which the client is built to connect to on port 443. None of the three is secret, but each is only known once the project, the pod or the bucket exists. The `showdown client deploy` workflow fails at once, naming the variable, while any of the three is unset. Changing the server's address takes setting the variable again and rerunning the workflow.

### 9. Point the site at the server and redeploy it

From `pkmn/site/`:

```sh
printf %s https://showdown.<tailnet>.ts.net | npx vercel env add SHOWDOWN_SERVER_URL --environment production
```

`SHOWDOWN_SERVER_URL` is the Funnel address from step 4 with `https://`, which the site's admin routes and the MCP ask about who is online, the rooms and the battles ([The Private Showdown → The Site's Reach into the Server](../explanation/showdown.md#the-sites-reach-into-the-server)). Then push `main` touching `pkmn/site/`, or run `gh workflow run pkmn-site.yml`, so production reads step 1's `SHOWDOWN_LOGIN_KEY`, `SHOWDOWN_SECRET` and `SHOWDOWN_CLIENT_URL` and this `SHOWDOWN_SERVER_URL`.

### 10. Give the server the players' addresses

Without it, the server sees every player at the Funnel pod's address. Showdown then counts all of them as one address for its per-address limits (30 battles in five minutes) and for locks and bans.

1. In `showdown.yaml`, set `SHOWDOWN_PROXY_IPS` to the cluster's pod network, as a CIDR (comma-separated for several), and push.
2. Signed in as an admin, run `/whois <a player>` in the client. It shows the player's IP.
   - If it shows their public address, keep the variable.
   - If it shows nothing or a cluster address, the Funnel pod does not send `X-Forwarded-For`. Remove the variable, since with it set and no header every player's address reads empty.

## Verification

- `curl -s -o /dev/null -w '%{http_code}' https://showdown.<tailnet>.ts.net/` prints `200`. The first request after the pod starts is slow while it gets its certificate.
- `curl -s -o /dev/null -w '%{http_code}' https://showdown.enbraile.vip/` prints `200`, and the page is Showdown's client.
- `curl -s -X POST https://showdown.enbraile.vip/~~enbraile/action.php --data 'act=upkeep&challstr=1|abc'` prints `]{"loggedin":false,"username":"","assertion":""}`. Sent again with your session cookie, the cookie whose name ends in `enbraile.session_token`, copied from the browser on `pkmn.enbraile.vip`, as `-H 'Cookie: <name>=<value>'`, it prints `"loggedin":true` and your site name. That second answer is the rewrite carrying the cookie to the site.
- `curl -sI https://showdown.enbraile.vip/sprites/ani/pikachu.gif` answers `200` with `Content-Type: image/gif`, served from the mirror.
- `curl -s https://showdown.<tailnet>.ts.net/enbraile/users` prints `{"error":"Only the site may ask this."}`, and with `-H "Authorization: Bearer $(cat /tmp/showdown-secret)"`, or the secret from 1Password, the connected users. Through the `pkmn-site` MCP, `site_get` of `showdown/admin/users` gives the same list: the site reaches the server.
- `curl -s https://showdown.enbraile.vip/replays/none` prints the site's `{"error":…}` answer for a signed-out reader, not the client's page: the replay rewrite reaches the site.
- Signed in on `pkmn.enbraile.vip`, open `showdown.enbraile.vip`. The top right shows your site name, and as an admin `/whois <you>` answers "Global Administrator (~)".
- A second player does the same, and the two finish a "[Gen 9] League Custom Game" challenge.
- On a league game whose sixes are in, each player presses Play on our Showdown on the match page, and the battle starts with no challenge, each side's Pokémon those of its six.

## Troubleshooting

| Symptom | Fix |
|---------|-----|
| The client stays on "Loading..." or keeps trying to connect | `SHOWDOWN_SERVER_HOST` is wrong or the server pod is down: check `curl` on the Funnel URL, then set the variable and rerun the client workflow. |
| Every name answers "Your verification signature was invalid." | The server's `login-public-key` is not the pair of the site's `SHOWDOWN_LOGIN_KEY`: redo step 1 and step 3, then restart the pod and redeploy the site. |
| A ready league game's battle never starts, and the pod's log reads "League game for <id>: the site answered 401" | The server's `site-secret` is not the site's `SHOWDOWN_SECRET`, or the site has none: set both to one value, restart the pod and redeploy the site. |
| The name box says "Sign in on the site first" while signed in on the site | The rewrite is not carrying the cookie, or the site's `AUTH_COOKIE_DOMAIN` is not `enbraile.vip`: check the second `curl` above. |
| The name box says "The site has no Showdown login key." | Step 9 was skipped. |
| `showdown/admin/…` answers 503 naming `SHOWDOWN_SERVER_URL`, or 502 "The Showdown server did not answer" | Step 9's variable is unset or not the Funnel address, or the site was not redeployed after it. A 401 from the server inside the answer means the two `SHOWDOWN_SECRET`s differ. |
| The pod is stuck pulling its image | `tom` has no pull access to `enbraile-showdown` (step 5). |
