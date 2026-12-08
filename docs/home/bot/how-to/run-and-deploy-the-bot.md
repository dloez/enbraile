# How to Run and Deploy the Bot

## Prerequisites

- `home/bot/.env.local` (gitignored) holding `DISCORD_APPLICATION_ID`, `DISCORD_PUBLIC_KEY`, `DISCORD_BOT_TOKEN` and `INTERNAL_SECRET`.
- For the cluster steps, `kubectl` and `flux` pointed at `tom`, and the owner's `dloez` repository.

## Run It Locally

1. From `home/bot/`: `npm ci`, which also links each module's `node_modules` to the host's, then `npm run gate`.
2. `npm run dev`. It logs in with the real bot token, registers the slash commands and serves the API on port 8080, with its database in `data/` (gitignored). Only one copy of the bot should join voice at a time, so don't play anything locally while the cluster's bot is in a call.
3. Point the panel at it with `BOT_URL=http://localhost:8080` in `dj/panel/.env.local`.

## Deploy

Push to `main`. The `bot image` workflow builds and pushes the image, and within a few minutes Flux commits the new tag to `dloez` and rolls the pod. A rollout restarts the bot, which rejoins the call and resumes the song from its last saved position. Check it by running `/play` in a voice channel and listening.

Follow a deploy with `flux get images policy dj` (the tag it picked) and `kubectl -n dj rollout status deploy/dj`. Read the logs with `kubectl -n dj logs deploy/dj`.

To roll back, revert the commit in `enbraile` and push, which builds a newer image of the older code.

## Set It Up Once

1. In 1Password, vault `Homelab - Tom`, create an item `Enbraile - Discord Bot` with the fields `bot-token` (the bot token) and `internal-secret` (the same `INTERNAL_SECRET` as the panel's).
2. In `dloez`, `homelab/apps/tom/dj.yaml` sets `PUBLIC_URL` to `https://bot.dj.enbraile.vip`, and the blueprint resource `bot` in `homelab/apps/tom/pangolin.yaml` serves that name from the bot's Service through `casper`, with the connector's NetworkPolicy letting it reach the bot's pod (`dloez`'s `docs/homelab/how-to/expose-service-through-casper.md`). Merged through a pull request, Flux creates the namespace, the secret, the volume and the pods, and then keeps the bot's image current.
3. In the Discord developer portal, check that the application has no Interactions Endpoint URL, so Discord sends commands over the gateway. The bot registers its slash commands itself on every start.
4. The panel's API reaches the bot in-cluster, its `BOT_URL` `http://dj.dj.svc.cluster.local:8080` in `dloez`'s `dj.yaml`; only the browser's live socket uses `PUBLIC_URL`, the public name (`wss://bot.dj.enbraile.vip/dj/live`) ([How to Run the Panel on tom](../../../dj/panel/how-to/run-on-tom.md)).

## Verification

- `curl -s https://bot.dj.enbraile.vip/healthz` prints `{"ok":true}`, and `curl -s -o /dev/null -w '%{http_code}' https://bot.dj.enbraile.vip/dj/state` prints `404`, since it has no secret.
- Signed in on `dj.enbraile.vip`, `/api/me` gives a `live.url` of `wss://bot.dj.enbraile.vip/dj/live`, and the page's live socket connects.
- The panel at `dj.enbraile.vip` loads the player, and a search lists songs.
- `/play` in a voice channel plays.
