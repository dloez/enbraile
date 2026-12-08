# How to Deploy the Vercel Projects

The Vercel projects `enbraile-dj` (`dj/panel/`) and `enbraile-zombies` (`zombies/site/`) are deployed by GitHub Actions, not by Vercel's Git integration ([Repository Layout → Decisions](../explanation/repository-layout.md#decisions)). Each has a workflow, `.github/workflows/dj-panel.yml` and `zombies-site.yml`, that runs only on a push touching its project's folder or the workflow itself. A push to `main` deploys to production; a push to any other branch makes a preview. Either way the job runs `vercel deploy` from the repository root, with the project's ID in `VERCEL_PROJECT_ID`. Vercel uploads the checkout and builds it in its own cloud with the project's root directory, build command and environment variables, as the Git integration did. Each project's `vercel.json` sets `"git": { "deploymentEnabled": false }`, so Vercel no longer builds pushes itself.

Home (`enbraile-home`, `home/site/`) and pkmn (`enbraile-pkmn`, `pkmn/site/`) left Vercel at the cutover of 2026-12-08: they run on `tom`, deployed through their images and Flux ([Hosting](../explanation/hosting.md)), and their workflows, `vercel.json` files and pkmn's function entry were removed from the repository on 2026-12-08.

A third project, `enbraile-showdown`, serves the [private Showdown](../../pkmn/showdown/explanation/showdown.md#in-production)'s client at `showdown.enbraile.vip` and deploys differently. Its workflow, `pkmn-showdown-client.yml`, runs only on `main`, builds the client in Docker in the job, and uploads the built folder with `vercel deploy`, so Vercel builds nothing. The repository variables it reads are in [The Private Showdown → In Production](../../pkmn/showdown/explanation/showdown.md#in-production). Creating it is in [How to Deploy the Private Showdown](../../pkmn/showdown/how-to/deploy-showdown.md).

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

### 3. Set up a new project

Once per project, from its folder:

1. Link it: `npx vercel link --project <project>`. Then set its root directory to the folder (`rootDirectory` and `sourceFilesOutsideRootDirectory` through `PATCH /v9/projects/<project>`). Left at the repository root, a deploy ships an empty site over the live one.
2. Set its Production variables (`npx vercel env add`, or the dashboard). A sensitive variable never shows again, so keep its value where the project's docs say.
3. Deploy once with `npx vercel deploy --prod`, and attach its domain with `npx vercel domains add <name> <project>`.
4. Give the name its own DNS-only `CNAME` to the target Vercel names (`npx vercel api "/v6/domains/<name>/config"`, `recommendedCNAME`). A proxied record would be blocked during LaLiga matches. Without a record of its own the name falls under the wildcard `*.enbraile.vip`, which points at `casper` ([Hosting → Decisions](../explanation/hosting.md#decisions)). If HTTPS fails once the record resolves, issue the certificate with `npx vercel certs issue <name>`.
5. Add its workflow, as `dj-panel.yml` is, with the project's ID, and `"git": { "deploymentEnabled": false }` in its `vercel.json`.

### 4. Deploy

Push. A workflow can also be run by hand from the Actions tab (`workflow_dispatch`), which deploys the branch it is run on.

## Verification

The push's run under Actions ends with the deployment's URL, and the deployment shows in the Vercel dashboard. A push touching neither `dj/panel/` nor `zombies/site/`, nor `pkmn/showdown/` on `main`, starts no Vercel deployment.
