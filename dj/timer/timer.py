import asyncio
import json
import os
import re
import tempfile
import time
import unicodedata

from faster_whisper import WhisperModel
from websockets.asyncio.client import connect
from websockets.exceptions import ConnectionClosed
from yt_dlp import YoutubeDL

TIMER = 1
MAX_S = 12 * 60
SHIFT_S = 0.25
WORD_S = 0.3
ANCHOR_SHARE = 0.4
GAP = -0.6
PROMPT_CHARS = 800
VIDEO_ID = re.compile(r"^[\w-]{11}$")
STOPWORDS = {
    "es": {"que", "de", "la", "el", "y", "en", "los", "se", "no", "me", "mi", "con", "por", "una", "lo", "pero", "si", "yo", "tu", "te", "las", "es", "para", "del", "como"},
    "en": {"the", "and", "you", "i", "to", "a", "me", "my", "it", "in", "of", "that", "on", "your", "is", "be", "for", "with", "can", "dont", "im", "just", "all", "so", "but"},
}


def log(*parts):
    print(time.strftime("%H:%M:%S"), *parts, flush=True)


def token(word):
    return re.sub(r"[^a-z0-9]", "", unicodedata.normalize("NFD", word.lower()).encode("ascii", "ignore").decode())


def distance(a, b):
    row = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        prev, row[0] = row[0], i
        for j, y in enumerate(b, 1):
            prev, row[j] = row[j], min(row[j] + 1, row[j - 1] + 1, prev + (x != y))
    return row[-1]


def lyrics_language(lines):
    words = [token(word) for line in lines for word in line.split()]
    counts = {code: sum(word in stop for word in words) for code, stop in STOPWORDS.items()}
    return max(counts, key=counts.get)


def word_score(a, b):
    if a == b:
        return 2.0
    return 1.0 if 1 - distance(a, b) / max(len(a), len(b)) >= 0.75 else -1.0


def match_words(lyric, heard):
    n, m = len(lyric), len(heard)
    score = [[0.0] * (m + 1) for _ in range(n + 1)]
    move = [[2] * (m + 1) for _ in range(n + 1)]
    for i in range(1, n + 1):
        score[i][0] = i * GAP
        move[i][0] = 1
    for i in range(1, n + 1):
        word, row, prev = lyric[i - 1][0], score[i], score[i - 1]
        skip = GAP if i < n else 0.0
        for j in range(1, m + 1):
            best, step = prev[j - 1] + word_score(word, heard[j - 1][0]), 0
            if prev[j] + GAP > best:
                best, step = prev[j] + GAP, 1
            if row[j - 1] + skip > best:
                best, step = row[j - 1] + skip, 2
            row[j], move[i][j] = best, step
    pairs = {}
    i, j = n, max(range(m + 1), key=lambda k: score[n][k])
    while i > 0 and j > 0:
        step = move[i][j]
        if step == 0:
            if word_score(lyric[i - 1][0], heard[j - 1][0]) > 0:
                pairs[i - 1] = heard[j - 1][1]
            i, j = i - 1, j - 1
        elif step == 1:
            i -= 1
        else:
            j -= 1
    return pairs


def rising(anchors):
    tails, back = [], {}
    for k, (_, at) in enumerate(anchors):
        lo, hi = 0, len(tails)
        while lo < hi:
            mid = (lo + hi) // 2
            if anchors[tails[mid]][1] < at:
                lo = mid + 1
            else:
                hi = mid
        back[k] = tails[lo - 1] if lo else None
        if lo == len(tails):
            tails.append(k)
        else:
            tails[lo] = k
    kept, k = [], tails[-1] if tails else None
    while k is not None:
        kept.append(anchors[k])
        k = back[k]
    return kept[::-1]


def line_times(lines, heard):
    lyric = [(token(word), index) for index, line in enumerate(lines) for word in line.split() if token(word)]
    pairs = match_words(lyric, heard)
    per_line = {}
    for k, (_, line) in enumerate(lyric):
        entry = per_line.setdefault(line, [0, []])
        if k in pairs:
            entry[1].append((entry[0], pairs[k]))
        entry[0] += 1
    anchors = []
    for line in sorted(per_line):
        total, hits = per_line[line]
        if hits and len(hits) >= max(1, ANCHOR_SHARE * total):
            starts = sorted(at - index * WORD_S for index, at in hits[:3])
            anchors.append((line, max(0.0, starts[len(starts) // 2] + SHIFT_S)))
    anchors = rising(anchors)
    known = dict(anchors)
    sung = [index for index, line in enumerate(lines) if line.strip()]
    rank = {line: position for position, line in enumerate(sung)}
    times = [None] * len(lines)
    for index in sung:
        if index in known:
            times[index] = known[index]
            continue
        before = [(k, at) for k, at in anchors if k < index]
        after = [(k, at) for k, at in anchors if k > index]
        if before and after:
            (a, ta), (b, tb) = before[-1], after[0]
            times[index] = ta + (tb - ta) * (rank[index] - rank[a]) / (rank[b] - rank[a])
    return times, len(pairs) / max(1, len(lyric)), len(anchors) / max(1, len(sung))


def song_audio(video, folder):
    options = {"format": "bestaudio/best", "outtmpl": f"{folder}/song.%(ext)s", "quiet": True, "no_warnings": True, "noplaylist": True, "noprogress": True}
    with YoutubeDL(options) as ydl:
        info = ydl.extract_info(f"https://www.youtube.com/watch?v={video}", download=False)
        if (info.get("duration") or 0) > MAX_S:
            raise ValueError(f"longer than {MAX_S // 60} min")
        ydl.process_info(info)
        return ydl.prepare_filename(info)


def time_lyrics(model, video, lines):
    lyrics = [line.strip() for line in lines]
    prompt = " ".join(line for line in lyrics if line)[:PROMPT_CHARS]
    with tempfile.TemporaryDirectory(prefix="timer-") as folder:
        path = song_audio(video, folder)
        segments, _ = model.transcribe(path, language=lyrics_language(lyrics), word_timestamps=True, initial_prompt=prompt, condition_on_previous_text=False)
        heard = [(token(word.word), word.start) for segment in segments for word in segment.words or [] if token(word.word)]
    return line_times(lyrics, heard)


async def serve(model, url, secret):
    async for socket in connect(url, additional_headers={"Authorization": f"Bearer {secret}"}, max_size=None):
        log("connected to", url)
        try:
            await socket.send(json.dumps({"type": "timer", "version": TIMER}))
            async for message in socket:
                data = json.loads(message)
                if data.get("type") != "align":
                    continue
                id, video, lines = data.get("id"), str(data.get("video", "")), [str(line) for line in data.get("lines", [])]
                started = time.time()
                try:
                    if not VIDEO_ID.match(video) or not lines:
                        raise ValueError("needs a video ID and lyrics")
                    times, matched, anchored = await asyncio.to_thread(time_lyrics, model, video, lines)
                    log(f"timed {video} in {time.time() - started:.0f}s: {matched:.0%} of words heard, {anchored:.0%} of lines anchored")
                    await socket.send(json.dumps({"type": "aligned", "id": id, "times": [None if at is None else round(at * 1000) for at in times], "matched": round(matched, 3), "anchored": round(anchored, 3), "timer": TIMER}))
                except ConnectionClosed:
                    raise
                except Exception as error:
                    log(f"timing {video} failed: {error}")
                    await socket.send(json.dumps({"type": "failed", "id": id, "error": str(error)[:200]}))
        except ConnectionClosed:
            log("disconnected, reconnecting")


def main():
    os.nice(19)
    threads = int(os.environ.get("THREADS", "2"))
    started = time.time()
    model = WhisperModel(os.environ.get("WHISPER_MODEL", "small"), device="cpu", compute_type="int8", cpu_threads=threads)
    log(f"ready: {os.environ.get('WHISPER_MODEL', 'small')} on {threads} threads in {time.time() - started:.1f}s")
    url = os.environ["BOT_URL"].rstrip("/").replace("https://", "wss://").replace("http://", "ws://") + "/dj/connect"
    asyncio.run(serve(model, url, os.environ["INTERNAL_SECRET"]))


if __name__ == "__main__":
    main()
