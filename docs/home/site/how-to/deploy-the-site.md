# How to Deploy the Root Site

Production, `enbraile.vip`, runs on `tom` in the namespace `home` since the cutover of 2026-12-08 ([The Root Site → Where It Runs](../explanation/site.md#where-it-runs)), and a push deploys it. Its configuration, secrets, converted data and the image's probe are in [How to Run the Root Site's API on tom](run-the-api-on-tom.md).

## Prerequisites

- Push access to `main`.
- `kubectl` pointed at `tom`, to watch the rollout.

## Steps

### 1. Push

Merge or push the change to `main`. A push touching `home/site/` runs `.github/workflows/home-api.yml`: the gate, then `ghcr.io/dloez/enbraile-home-api:main-<UTC timestamp>-<short sha>` for `linux/arm64`.

### 2. Let Flux roll it out

Flux's image automation `enbraile-production` in `dloez` finds the new tag within minutes, commits it into `homelab/apps/tom/home.yaml` on `dloez`'s `main` (`deploy enbraile <images>`, by `fluxcdbot`), and rolls the Deployment `home-api` out with `Recreate`, so the old pod closes the file before the new one opens it and migrates it. For those seconds `enbraile.vip` answers `503`.

```sh
kubectl -n home rollout status deploy/home-api
```

### 3. Roll back

Revert the commit and push, which builds the image again and Flux rolls it out. A migration that ran stays: a schema change is undone by a new forward migration, and lost data comes back from Longhorn's nightly backup of `home-api-data`.

## Verification

`kubectl -n home get deploy/home-api -o jsonpath='{.spec.template.spec.containers[0].image}'` names the new tag, and [How to Run the Root Site's API on tom → Verification](run-the-api-on-tom.md#verification) passes.
