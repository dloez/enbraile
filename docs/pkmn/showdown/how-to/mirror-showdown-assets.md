# How to Mirror Showdown's Sprites and Sounds

Copy Showdown's `sprites/` and `audio/` into the bucket the private Showdown's client serves them from, locally or in production, and refresh the copy later. Why there is a mirror and what it holds is in [The Private Showdown → Sprites and Sounds](../explanation/showdown.md#sprites-and-sounds).

## Prerequisites

- `uv`, which installs the script's one pinned package, `boto3`, on its own.
- Network access to `play.pokemonshowdown.com`.
- Locally: the stack up with the `showdown` profile ([How to Run the Private Showdown Locally](run-showdown-locally.md) step 2), which makes the `showdown-assets` bucket and lets anyone read it.
- In production: the Backblaze B2 account that holds the site's buckets ([How to Run and Deploy the Site](../../site/how-to/run-and-deploy-the-site.md)).

## Steps

### 1. Make the production bucket (production only, once)

In Backblaze B2, make a bucket `showdown-assets-enbraile` with the type Public, in the same account and region as `pkmn-site-enbraile`, and an application key limited to it, with read and write access. Only this bucket is public: the site's buckets stay private. Its base URL for the client is the B2 S3 endpoint with the bucket as the path, `https://s3.<region>.backblazeb2.com/showdown-assets-enbraile`, the same endpoint as the site's `S3_ENDPOINT`.

### 2. Run the mirror

From the repository root, with the bucket's endpoint and key in the environment. Locally, those are the stack's MinIO, from `pkmn/site/.env.local`:

```sh
env $(grep -E '^S3_(ENDPOINT|REGION|ACCESS_KEY_ID|SECRET_ACCESS_KEY)=' pkmn/site/.env.local | xargs) \
  SHOWDOWN_ASSETS_BUCKET=showdown-assets uv run pkmn/showdown/scripts/mirror-assets.py
```

In production, set `S3_ENDPOINT`, `S3_REGION`, `S3_ACCESS_KEY_ID` and `S3_SECRET_ACCESS_KEY` to step 1's endpoint, region and key (the first mirror's key, `showdown-assets-mirror`, was deleted on 2026-12-08, so a new refresh makes a key limited to the bucket again and deletes it after), without writing them to a file in the repository, and `SHOWDOWN_ASSETS_BUCKET=showdown-assets-enbraile`.

The first run lists the trees, then copies about 56,000 files, 16 at a time; it took about 10 minutes locally on 2026-11-30. It prints its progress every 2,000 files and ends with how many files and megabytes the mirror holds. A run that stops part-way keeps what it copied up to its last progress line, where it saves its manifest: the next run starts from there.

### 3. Point the client at it (production only, once)

The production client's Deployment, `showdown-web` in `homelab/apps/tom/showdown.yaml` in `dloez`, sets the mirror's URL as an environment variable, which its nginx reads at start:

```yaml
- name: SHOWDOWN_ASSETS_URL
  value: https://s3.<region>.backblazeb2.com/showdown-assets-enbraile
```

The client's nginx sends `/sprites/` and `/audio/` that the build does not ship to this URL once the Deployment runs ([How to Deploy the Private Showdown → Build and Serve the Client](deploy-showdown.md#6-build-and-serve-the-client)). The repository variable `SHOWDOWN_ASSETS_URL` held it for the client's Vercel rewrites until 2026-12-08; nothing reads that variable now. Locally the client already points at the MinIO bucket (`SHOWDOWN_ASSETS_URL` in `pkmn/site/compose.yaml`).

### 4. Refresh it

Run step 2 again whenever Showdown adds sprites, as after a new generation's Pokémon reach the server. It copies only the files that are new or changed since the last run.

## Verification

- The run ends with `Copied … files` and no failed files.
- Locally, `curl -skI https://localhost/sprites/ani/pikachu.gif` answers `200` with `Content-Type: image/gif`, and `curl -skI https://localhost/audio/cries/pikachu.mp3` `200` with `audio/mpeg`.
- In production, once the client is served from `tom`, the same two paths on `https://showdown.enbraile.vip` answer the same, and `curl -sI <SHOWDOWN_ASSETS_URL>/sprites/ani/pikachu.gif` answers `200` without any key.
- A replay opened with every request to `*.pokemonshowdown.com` blocked in the browser plays with its sprites, background, music and cries.

## Troubleshooting

| Symptom | Fix |
|---------|-----|
| The run stops with "the listing's markup changed" | Showdown changed its directory listing page: update the patterns at the top of `mirror-assets.py` to read it. |
| The run ends with a list of failed files | Run it again; it retries only those. |
| Sprites answer `403` through the client | The bucket is not public: locally, bring the stack up again so the `bucket` service sets it; in production, set the bucket's type to Public. |
| Sprites answer `404` through the client | The mirror is empty or `SHOWDOWN_ASSETS_URL` names the wrong bucket: run step 2, or check the variable and rebuild the client. |
