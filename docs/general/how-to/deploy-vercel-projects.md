# How to Deploy the Vercel Projects

One Vercel project is left: `enbraile-showdown`. Home (`enbraile-home`) and pkmn (`enbraile-pkmn`) left Vercel at the cutover of 2026-12-08 and run on `tom` ([Hosting](../explanation/hosting.md)); the DJ panel's project `enbraile-dj` and zombies' `enbraile-zombies` were deleted the same day, with their workflows and `vercel.json` files, since their names no longer pointed at Vercel. The DJ panel moves to `tom` in its own entry, and zombies is removed. Vercel goes once the Showdown client moves to `tom`.

`enbraile-showdown` serves the [private Showdown](../../pkmn/showdown/explanation/showdown.md#in-production)'s client at `showdown.enbraile.vip` and deploys differently. Its workflow, `pkmn-showdown-client.yml`, runs only on `main`, builds the client in Docker in the job, and uploads the built folder with `vercel deploy`, so Vercel builds nothing. The repository variables it reads are in [The Private Showdown → In Production](../../pkmn/showdown/explanation/showdown.md#in-production). Creating it is in [How to Deploy the Private Showdown](../../pkmn/showdown/how-to/deploy-showdown.md).

## Prerequisites

- The Vercel CLI signed in to the `dloez` team (`npx vercel whoami`).
- Admin access to the GitHub repository.

## Steps

### 1. Make a token

In Vercel, Account Settings → Tokens, create a token scoped to the `dloez` team, named `enbraile-github-actions`, and copy it.

### 2. Store it in GitHub

```sh
gh secret set VERCEL_TOKEN
```

Paste the token when asked. It is the only secret: the team and project IDs in the workflows are not secret.

### 3. Deploy

Push to `main` touching `pkmn/showdown/`. The workflow can also be run by hand from the Actions tab (`workflow_dispatch`).

## Verification

The push's run under Actions ends with the deployment's URL, and the deployment shows in the Vercel dashboard. A push not touching `pkmn/showdown/` on `main` starts no Vercel deployment.
