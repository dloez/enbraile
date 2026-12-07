# How to Deploy the Vercel Projects

The four Vercel projects, `enbraile-dj` (`dj/panel/`), `enbraile-pkmn` (`pkmn/site/`), `enbraile-home` (`home/site/`) and `enbraile-zombies` (`zombies/site/`), are deployed by GitHub Actions, not by Vercel's Git integration ([Repository Layout → Decisions](../explanation/repository-layout.md#decisions)). Each has a workflow, `.github/workflows/dj-panel.yml`, `pkmn-site.yml`, `home-site.yml` and `zombies-site.yml`, that runs only on a push touching its project's folder or the workflow itself. Since 2026-12-07 `pkmn-site.yml` runs only by hand: the pkmn site's API runs on SQLite, which Vercel Functions cannot host, so production keeps its last build until the API moves to `tom` ([The pkmn Site → Hosting and Deploys](../../pkmn/site/explanation/site.md#hosting-and-deploys)). A push to `main` deploys to production; a push to any other branch makes a preview. Either way the job runs `vercel deploy` from the repository root, with the project's ID in `VERCEL_PROJECT_ID`. Vercel uploads the checkout and builds it in its own cloud with the project's root directory, build command and environment variables, as the Git integration did, so pkmn's migrations and preview seeding run unchanged. Each project's `vercel.json` sets `"git": { "deploymentEnabled": false }`, so Vercel no longer builds pushes itself.

`home-site.yml` and `pkmn-site.yml` are the exceptions: since the cutover of 2026-12-08 home and pkmn run on `tom`, deployed through their images and Flux ([Hosting](../explanation/hosting.md)). Both workflows have no `push` trigger and are never run again; `enbraile-home` and `enbraile-pkmn` keep their last builds, over the frozen Neon, pkmn's with its cron disabled, as the cutover's rollback until the clean-up deletes them ([How to Cut Home and pkmn Over to tom](cut-home-and-pkmn-over-to-tom.md)).

A fifth project, `enbraile-showdown`, serves the [private Showdown](../../pkmn/showdown/explanation/showdown.md#in-production)'s client at `showdown.enbraile.vip` and deploys differently. Its workflow, `pkmn-showdown-client.yml`, runs only on `main`, builds the client in Docker in the job, and uploads the built folder with `vercel deploy`, so Vercel builds nothing. The repository variables it reads are in [The Private Showdown → In Production](../../pkmn/showdown/explanation/showdown.md#in-production). Creating it is in [How to Deploy the Private Showdown](../../pkmn/showdown/how-to/deploy-showdown.md).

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

Push. A workflow can also be run by hand from the Actions tab (`workflow_dispatch`), which deploys the branch it is run on.

## Verification

The push's run under Actions ends with the deployment's URL, and the deployment shows in the Vercel dashboard. A push touching none of the four folders, nor `pkmn/showdown/` on `main`, starts no Vercel deployment.
