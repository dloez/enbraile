# The Lyrics Timer

A Python process in `dj/timer/` that times song lyrics to the song itself, for the [DJ bot](../../bot/explanation/bot.md#decisions): when a song's lyrics come without timings, it works out when each line is sung. It runs as the `lyrics-timer` pod beside the bot on the owner's cluster, on the CPU.

## How It Works

On start, `timer.py` lowers its own priority to the lowest (`nice 19`), loads Whisper `small` through faster-whisper on the CPU (int8, `THREADS` threads, 2 by default; the model is built into the image at `/models/small`), and opens a WebSocket to `<BOT_URL>/dj/connect` with `INTERNAL_SECRET`, reconnecting when it drops. It sends `{"type": "timer", "version": n}` first; the bot sends jobs only to a connected timer.

| From | Message | Meaning |
|------|---------|---------|
| Timer | `{"type": "timer", "version": n}` | Ready, and the version of its timing (`TIMER`); a newer version makes the bot time songs again |
| Bot | `{"type": "align", "id": n, "video": id, "lines": […]}` | Time these lyrics, one entry per line, blank lines included, to the YouTube video's audio |
| Timer | `{"type": "aligned", "id": n, "times": [ms or null], "matched": share, "anchored": share, "timer": n}` | When each line starts, null for a blank line or one it could not place; the share of lyric words it heard and of lines it anchored on them |
| Timer | `{"type": "failed", "id": n, "error": …}` | It could not time them: a video over 12 minutes, or a download or transcription error |

Jobs run one at a time, in the order they come. For each, yt-dlp (pinned in `pyproject.toml`, so a YouTube change that breaks downloads needs a version bump; a failure is logged as `timing <video> failed` and answered `failed`) downloads the audio into a temporary folder, refusing a video over 12 minutes, and Whisper transcribes it with word timestamps, in Spanish or English by which language's common words the lyrics hold more of, the lyrics' first 800 characters as its prompt. The lyric words and the heard words are then matched in order, a word scoring when equal or within a quarter of its letters (Needleman–Wunsch). A line is anchored when at least 40% of its words were heard, at the median of the start its first three heard words imply, taking 0.3 s a word, plus 0.25 s, since every song scored came out early by that much; anchors that would run backwards are dropped (the longest rising run is kept), and lines between anchors are spread evenly between them. It logs `timed <video> in <s>: <matched> of words heard, <anchored> of lines anchored`.

## Deploying

A push to `main` touching `dj/timer/` runs `.github/workflows/dj-timer.yml` on GitHub's arm64 runner, which compiles `timer.py` and builds `dj/timer/Dockerfile` from the repository root, pushing `ghcr.io/dloez/enbraile-lyrics-timer:main-<UTC timestamp>-<short sha>`. Flux in `tom` picks the newest tag and rolls the pod, as it does the bot's ([The Enbraile Bot → Deploying](../../../home/bot/explanation/bot.md#deploying)); the Deployment and its image automation are in the `dloez` repository (`homelab/apps/tom/dj.yaml`, `homelab/clusters/tom/lyrics-timer-image-automation.yaml`). The pod is held to 2 CPUs and 1.5 GiB, on `worker1` with the bot, the only node that takes workloads.

## Measurements

On 2026-12-02, against the LRCLIB timings of the same songs:

| Run | Per song | Lines within 1 s of LRCLIB's | Words heard / lines anchored |
|-----|----------|------------------------------|------------------------------|
| On `worker1` in a pod held to 2 CPUs, `small`, 2 threads, two Arce songs | 203–303 s, download included | 98% (the one with LRCLIB timings) | 74–78% / 88–98% |
| On the owner's PC CPU, `small`, 2 threads, five songs | 17–61 s | 74–98% | 66–78% / 75–95% |
| The same, greedy decoding instead of a 5-wide beam | 14–51 s | 62–98% | 40–78% / 40–100% |
| On the owner's PC CPU, `base`, 4 threads, five songs | 5–18 s | 68–95% | 43–69% / 45–83% |
| Whisper large-v3 on the owner's GPU, five songs | 13–18 s | 85–98% | 73–90% / 75–100% |
| A song against another song's lyrics, large-v3 | | | 4–9% / 2–5% |

## Decisions

- **On the cluster's CPU, not the owner's PC or a hosted Whisper:** the owner does not allow the PC to be used for this, and chose the cluster over a hosted Whisper, which needed an account and a key. _(owner, 2026-12-02)_
- **Whisper `small` with a 5-wide beam on 2 threads:** `base` heard too little to anchor some songs, and greedy decoding was not reliably faster and lost TNT's timings (62% within 1 s against 94%). At 3–5 minutes a song it is slower than the music, which is fine: songs are sent when they are queued next, and each is timed once and kept. _(the agent's choice, from the measurements above, 2026-12-02)_
- **Held to 2 CPUs at the lowest priority:** it shares `worker1`, the only schedulable node, with the bot, whose audio must not stutter; no stream cuts or stalls showed in the bot's log while the measuring pod ran. _(the agent's choice, 2026-12-02)_
- **Results are trusted only when at least 60% of words were heard and 60% of lines anchored:** a song against another song's lyrics scored under 10% on both. _(the agent's choice, 2026-12-02)_
