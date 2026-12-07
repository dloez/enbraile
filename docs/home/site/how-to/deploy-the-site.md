# How to Deploy the Root Site

Since the cutover of 2026-12-08 production runs on `tom` and deploys through its image and Flux ([The Root Site → Where It Runs](../explanation/site.md#where-it-runs), [How to Run the API on tom](run-the-api-on-tom.md)). These steps made the Vercel project `enbraile-home`, frozen since and kept only as the cutover's rollback until the clean-up. Production's secrets now live in the 1Password item `Enbraile - Home API`; `home/site/.env.production.local` holds the same values until the clean-up.

## Prerequisites

- The Vercel CLI signed in (`npx vercel whoami`).
- `https://enbraile.vip/api/auth/callback/discord` among the Discord application's redirects (registered 2026-11-06).

## Steps

1. From `home/site/`, link a Vercel project: `npx vercel link --project enbraile-home`. Then set its root directory to `home/site` (`rootDirectory` and `sourceFilesOutsideRootDirectory` through `PATCH /v9/projects/enbraile-home`), as pkmn's is. Left at the repository root, a deploy ships an empty site over the live one.
2. Connect pkmn's Neon store (`pkmn-site`) to the project for Production, from the Vercel dashboard's Storage tab or `POST /v1/storage/stores/<store id>/connections`; that sets `DATABASE_URL`. pkmn's variables are sensitive, so `vercel env pull` hands back placeholders and none can be copied.
3. Set Production's `DISCORD_CLIENT_ID` (`1563596205026443535`), `DISCORD_CLIENT_SECRET` and a `BETTER_AUTH_SECRET` (`openssl rand -base64 32`). Keep both secrets in the untracked `home/site/.env.production.local`: pkmn's Production `BETTER_AUTH_SECRET` and `DISCORD_CLIENT_SECRET` must hold the same values, or pkmn cannot read the shared session.
4. Deploy once with `npx vercel deploy --prod`, and attach the domain with `npx vercel domains add enbraile.vip enbraile-home`.
5. In Cloudflare DNS, add a CNAME for `@` to the target Vercel names (`vercel api "/v6/domains/enbraile.vip/config"`, `recommendedCNAME`), with the proxy off; Cloudflare flattens it at the apex. A proxied record would be blocked during LaLiga matches. If HTTPS fails once the record resolves, issue the certificate with `npx vercel certs issue enbraile.vip`.
6. Sign in at `https://enbraile.vip` with Discord and check the links appear.

To switch pkmn on, set its Production `AUTH_COOKIE_DOMAIN=enbraile.vip`, `VITE_ROOT_URL=https://enbraile.vip` and the root site's `BETTER_AUTH_SECRET`, then deploy it; everyone signs in once more. To roll back, unset both and redeploy; the rows never moved.

After the first deploy, the `home-site.yml` workflow deployed every push to `main` that touched `home/site/`. Since the SQLite port it runs only by hand and the build refuses, so production keeps its last Vercel build until the cutover to `tom` ([The Root Site → Where It Runs](../explanation/site.md#where-it-runs)). The ported API runs as in [How to Run the API on tom](run-the-api-on-tom.md).
