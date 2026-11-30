# How to Run the Private Showdown Locally

Run the private Showdown's server and client beside the site's local stack, and sign in to it with a site account. How it works is in [The Private Showdown](../explanation/showdown.md).

## Prerequisites

- The site's local stack set up as [How to Run and Deploy the Site](../../site/how-to/run-and-deploy-the-site.md) steps 1 to 3 say, with `.env.local` in `pkmn/site/`.
- Docker with Compose and Buildx, and network access to GitHub for the first build.
- Port 443 free on the machine, and the server's port (8000, or `SHOWDOWN_PORT`).

## Steps

### 1. Make the login key pair

From `pkmn/site/`, once per checkout:

```sh
openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:2048 -out /tmp/showdown-login.pem
openssl pkey -in /tmp/showdown-login.pem -pubout -out /tmp/showdown-login.pub
printf 'SHOWDOWN_LOGIN_KEY=%s\nSHOWDOWN_LOGIN_PUBLIC_KEY=%s\n' \
  "$(awk '{printf "%s\\n", $0}' /tmp/showdown-login.pem)" \
  "$(awk '{printf "%s\\n", $0}' /tmp/showdown-login.pub)" >> .env.local
rm /tmp/showdown-login.pem /tmp/showdown-login.pub
```

Each key goes on one line, with its newlines written as `\n`. The site signs with `SHOWDOWN_LOGIN_KEY`; the server checks with `SHOWDOWN_LOGIN_PUBLIC_KEY`. Both stay in `.env.local`, which git ignores.

### 2. Start the server and the client

From `pkmn/site/`:

```sh
docker compose --env-file .env.local --profile showdown up -d --wait --build
```

The first build fetches both upstream repositories at their pinned commits and builds the client's dex data, a few minutes; later builds reuse the cache. It starts the site's Postgres and MinIO too, and adds:

- `showdown`, the server, on `SHOWDOWN_PORT` (8000), checking assertions against the site's key;
- `showdown-client`, the client at `https://localhost`, on port 443, whose `/~~enbraile/action.php` goes to the site's `/api/showdown/action.php` on `API_PORT` (8787) on the host.

`--env-file .env.local` hands Compose the public key, and the ports when `.env.local` sets them: for a second stack, put `COMPOSE_PROJECT_NAME`, `POSTGRES_PORT`, `MINIO_PORT`, `MINIO_CONSOLE_PORT` and `SHOWDOWN_PORT` in `.env.local`. The client is built for its server's port, so changing `SHOWDOWN_PORT` needs `--build`. The client has to stay on port 443 ([why](../explanation/showdown.md#the-client)).

### 3. Run the site

Start the site with `npm run dev` ([How to Run and Deploy the Site](../../site/how-to/run-and-deploy-the-site.md) step 4). The client's sign-in calls go to its API, so the site has to be running for anyone to take a name.

### 4. Sign in

Sign in on the site in a browser, as a test player (`http://localhost:5173/api/auth/dev/sign-in?username=red`) or as the admin ([How to Verify the Site](../../site/how-to/verify-the-site.md) step 1), then open `https://localhost` in the same browser and accept its certificate. The client names itself after the site name. Two players need two browser profiles, or two Playwright contexts, since one browser holds one site session.

### 5. Stop it

```sh
docker compose --env-file .env.local --profile showdown down
```

Add `-v` to delete the site's data as well.

## Verification

- Signed in as Red, `https://localhost` shows "Red" at the top right; signed in as Blue in another context, "Blue".
- Red challenges Blue in "[Gen 9] League Custom Game", under Enbraile in the format list; the battle's first lines name the format and Species Clause, Sleep Clause Mod, OHKO Clause and Evasion Moves Clause, and it plays to "Red won the battle!" or Blue's.
- Signed in as `admin`, the client shows "admin", and `/whois admin` answers "Global Administrator (~)".
- Signed in as Leaf, who waits for an admin, the name box says "An admin has not let you in on the site yet." Signed out, the client stays on "Choose name", and choosing one says "Sign in on the site first, then reload Showdown."
- `curl -sk -X POST https://localhost/~~enbraile/action.php --data 'act=upkeep&challstr=1|abc'` prints `]{"loggedin":false,"username":"","assertion":""}`.

## Troubleshooting

| Symptom | Fix |
|---------|-----|
| `docker compose up` stops with "set SHOWDOWN_LOGIN_PUBLIC_KEY" | Pass `--env-file .env.local`, after step 1. |
| The client stays on "Loading..." | It is not at `https://localhost` on port 443; the client works nowhere else. |
| Every name answers "Your verification signature was invalid." | The two keys in `.env.local` are not a pair, or the server started with an old one: redo step 1 and `up -d` again. |
| The name box says "The site has no Showdown login key." | `SHOWDOWN_LOGIN_KEY` was added after `npm run dev` started; restart it. |
| Sign-in calls answer 502 | The site's API is not running on `API_PORT`, or `.env.local`'s `API_PORT` differs from the one the stack was started with. |
| Sprites and sounds are missing | They come from `play.pokemonshowdown.com` through the client's proxy; the machine needs internet access. |
