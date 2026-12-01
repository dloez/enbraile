import asyncio
import ctypes
import gc
import glob
import hashlib
import io
import json
import logging
import os
import random
import re
import struct
import subprocess
import sys
import tempfile
import time
import unicodedata
import warnings
import wave
from pathlib import Path
from types import SimpleNamespace

import nvidia.cublas
import nvidia.cudnn

for lib_dir in (nvidia.cublas.__path__[0], nvidia.cudnn.__path__[0]):
    for so in sorted(set(glob.glob(f"{lib_dir}/lib/*.so*")) - set(glob.glob(f"{lib_dir}/lib/libnvblas*"))):
        try:
            ctypes.CDLL(so, mode=ctypes.RTLD_GLOBAL)
        except OSError:
            pass

import numpy as np  # noqa: E402
import soundfile as sf  # noqa: E402
from num2words import num2words  # noqa: E402
from faster_whisper import WhisperModel  # noqa: E402
from websockets.asyncio.client import connect  # noqa: E402
from yt_dlp import YoutubeDL  # noqa: E402
from websockets.exceptions import ConnectionClosed  # noqa: E402

BOT_URL = os.environ["BOT_URL"].rstrip("/").replace("https://", "wss://").replace("http://", "ws://")
SECRET = os.environ["INTERNAL_SECRET"]
WHISPER_MODEL = os.environ.get("WHISPER_MODEL", "large-v3")
LANGUAGE = os.environ.get("LANGUAGE", "es")
PIPER_VOICE = os.environ.get("PIPER_VOICE", "es_ES-davefx-medium")
DATA = Path(os.environ.get("DATA_DIR", Path(__file__).parent / "data"))
RICHTOFEN_DIR = Path(os.environ.get("RICHTOFEN_DIR", DATA / "richtofen-cosyvoice"))
RICHTOFEN_HOP = int(os.environ.get("RICHTOFEN_HOP", "16"))
RICHTOFEN_STEPS = int(os.environ.get("RICHTOFEN_STEPS", "5"))
STREAM = os.environ.get("STREAM", "") == "1"
RICHTOFEN_POLL_S = 0.01
COSYVOICE_REPO = "https://github.com/FunAudioLLM/CosyVoice.git"
COSYVOICE_COMMIT = "074ca6dc9e80a2f424f1f74b48bdd7d3fea531cc"
COSYVOICE_INSTRUCT = "You are a helpful assistant.<|endofprompt|>"
VOICES = [name.strip() for name in os.environ.get("VOICES", "piper").split(",") if name.strip()]
DEFAULT_VOICE = os.environ.get("DEFAULT_VOICE", VOICES[0] if VOICES else "")
WARM_VOICES = [name.strip() for name in os.environ.get("WARM_VOICES", DEFAULT_VOICE).split(",") if name.strip()]
LOAD_WAIT_S = float(os.environ.get("LOAD_WAIT_S", "30"))
FOLLOW_UP_S = 8
CLIPS = DATA / "clips"
CLIP_WAIT_S = 4
TRIGGER_FOLLOW_S = 30
PREPARE_IDLE_S = 5
CHATTERBOX_PRESETS = {"chatterbox": (0.5, 0.5), "chatterbox-expressive": (0.8, 0.3)}
CHATTERBOX_BASE = ("ResembleAI/chatterbox", ["ve.pt", "conds.pt", "s3gen.pt", "Cangjie5_TC.json"])
CHATTERBOX_SPAIN = ("ResembleAI/Chatterbox-Multilingual-es-es", ["t3_es_es.safetensors", "grapheme_mtl_merged_expanded_v1.json"])
SENTENCE = re.compile(r"(?<=[.!?…])\s+")
GAP_S = 0.15
FADE_IN_S = 0.008
FADE_OUT_S = 0.02
EDGE_PAD_S = 0.03
SHORT_CLIP_S = 0.3
SPEAK_TRIES = 3
ALIGNER = 1
ALIGN_MAX_S = 12 * 60
ALIGN_SHIFT_S = 0.25
ALIGN_WORD_S = 0.3
ALIGN_ANCHOR_SHARE = 0.4
ALIGN_GAP = -0.6
ALIGN_PROMPT_CHARS = 800
ALIGN_QUIET_S = 10
VIDEO_ID = re.compile(r"^[\w-]{11}$")
STOPWORDS = {
    "es": {"que", "de", "la", "el", "y", "en", "los", "se", "no", "me", "mi", "con", "por", "una", "lo", "pero", "si", "yo", "tu", "te", "las", "es", "para", "del", "como"},
    "en": {"the", "and", "you", "i", "to", "a", "me", "my", "it", "in", "of", "that", "on", "your", "is", "be", "for", "with", "can", "dont", "im", "just", "all", "so", "but"},
}


def log(*parts):
    print(time.strftime("%H:%M:%S"), *parts, flush=True)


def plain(word):
    return re.sub(r"[^a-z]", "", unicodedata.normalize("NFD", word.lower()).encode("ascii", "ignore").decode())


def sound(word):
    word = plain(word).replace("th", "t").replace("k", "c").replace("y", "i")
    return re.sub(r"(.)\1+", r"\1", word)


def distance(a, b):
    row = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        prev, row[0] = row[0], i
        for j, y in enumerate(b, 1):
            prev, row[j] = row[j], min(row[j] + 1, row[j - 1] + 1, prev + (x != y))
    return row[-1]


def token(word):
    return re.sub(r"[^a-z0-9]", "", unicodedata.normalize("NFD", word.lower()).encode("ascii", "ignore").decode())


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
        score[i][0] = i * ALIGN_GAP
        move[i][0] = 1
    for i in range(1, n + 1):
        word, row, prev = lyric[i - 1][0], score[i], score[i - 1]
        skip = ALIGN_GAP if i < n else 0.0
        for j in range(1, m + 1):
            best, step = prev[j - 1] + word_score(word, heard[j - 1][0]), 0
            if prev[j] + ALIGN_GAP > best:
                best, step = prev[j] + ALIGN_GAP, 1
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
        if hits and len(hits) >= max(1, ALIGN_ANCHOR_SHARE * total):
            starts = sorted(at - index * ALIGN_WORD_S for index, at in hits[:3])
            anchors.append((line, max(0.0, starts[len(starts) // 2] + ALIGN_SHIFT_S)))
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
        if (info.get("duration") or 0) > ALIGN_MAX_S:
            raise ValueError(f"longer than {ALIGN_MAX_S // 60} min")
        ydl.process_info(info)
        return ydl.prepare_filename(info)


def wake(spoken, triggers):
    heard = sound(spoken)
    if not heard:
        return None
    for word in triggers:
        target = sound(word)
        allowed = 0 if len(target) < 6 else 1 if len(target) < 9 else 2
        if heard == target or (allowed and distance(heard, target) <= allowed):
            return word
    return None


def opus(wav_bytes):
    return subprocess.run(
        ["ffmpeg", "-hide_banner", "-loglevel", "error", "-i", "pipe:0", "-ac", "2", "-ar", "48000", "-c:a", "libopus", "-b:a", "96k", "-f", "ogg", "pipe:1"],
        input=wav_bytes,
        capture_output=True,
        check=True,
    ).stdout


def chime():
    wav = subprocess.run(
        ["ffmpeg", "-hide_banner", "-loglevel", "error", "-f", "lavfi", "-i", "sine=frequency=880:duration=0.12", "-f", "lavfi", "-i", "sine=frequency=1320:duration=0.18",
         "-filter_complex", "[0][1]concat=n=2:v=0:a=1,afade=t=out:st=0.22:d=0.08,volume=0.5", "-ar", "48000", "-f", "wav", "pipe:1"],
        capture_output=True,
        check=True,
    ).stdout
    return opus(wav)


def sentences(text):
    return [part.strip() for part in SENTENCE.split(text.strip()) if part.strip()]


SOUNDED = {
    "mein gott": "main got",
    "gott": "got",
    "wunderbar": "vúnderbar",
    "nein": "nain",
    "dummkopf": "dúmkopf",
    "achtung": "ajtung",
    "natürlich": "natúrlij",
    "ausgezeichnet": "áusgetsaijnet",
    "scheiße": "sháise",
    "scheisse": "sháise",
    "kaputt": "kapút",
    "schnell": "shnel",
    "jawohl": "yavól",
    "ach": "aj",
    "herr": "jer",
}
SOUNDED_RE = re.compile(r"\b(" + "|".join(sorted(map(re.escape, SOUNDED), key=len, reverse=True)) + r")\b", re.IGNORECASE)
SHORT_WORDS = 3


def spoken_form(text):
    text = SOUNDED_RE.sub(lambda match: SOUNDED[match.group(0).lower()], text)
    text = re.sub(r"\d+", lambda match: num2words(int(match.group(0)), lang="es"), text)
    text = re.sub(r"…+|\.{3,}", ",", text)
    text = re.sub(r",\s*([.!?])", r"\1", text).strip()
    return re.sub(r",$", ".", text)


def merged(parts):
    out = []
    for part in parts:
        if out and len(out[-1].split()) < SHORT_WORDS:
            out[-1] = f"{out[-1]} {part}"
        else:
            out.append(part)
    if len(out) > 1 and len(out[-1].split()) < SHORT_WORDS:
        last = out.pop()
        out[-1] = f"{out[-1]} {last}"
    return out


def wav_bytes(samples, rate):
    buffer = io.BytesIO()
    sf.write(buffer, samples, rate, format="WAV")
    return buffer.getvalue()


def joined(parts, rate):
    gap = np.zeros(int(rate * GAP_S), dtype=np.float32)
    pieces = []
    for part in parts:
        pieces += [np.asarray(part, dtype=np.float32).reshape(-1), gap]
    return np.concatenate(pieces[:-1]) if pieces else gap


class PolledTime:
    @staticmethod
    def sleep(seconds):
        time.sleep(min(seconds, RICHTOFEN_POLL_S))


def one_step(self, xs, masks, cache=None):
    outs = self.model(inputs_embeds=xs, output_hidden_states=True, return_dict=True, use_cache=True, past_key_values=cache)
    return outs.hidden_states[-1], outs.past_key_values


def cosyvoice_code():
    folder = DATA / "cosyvoice"
    stamp = folder / ".commit"
    if not stamp.exists() or stamp.read_text() != COSYVOICE_COMMIT:
        subprocess.run(["rm", "-rf", str(folder)], check=True)
        subprocess.run(["git", "clone", "--quiet", COSYVOICE_REPO, str(folder)], check=True)
        subprocess.run(["git", "-C", str(folder), "checkout", "--quiet", COSYVOICE_COMMIT], check=True)
        subprocess.run(["git", "-C", str(folder), "submodule", "update", "--quiet", "--init", "--recursive"], check=True)
        stamp.write_text(COSYVOICE_COMMIT)
    for path in (folder / "third_party" / "Matcha-TTS", folder):
        if str(path) not in sys.path:
            sys.path.insert(0, str(path))


class Piper:
    def __init__(self, whisper):
        from piper import PiperVoice

        model_path = DATA / f"{PIPER_VOICE}.onnx"
        if not model_path.exists():
            subprocess.run([sys.executable, "-m", "piper.download_voices", "--data-dir", str(DATA), PIPER_VOICE], check=True)
        self.voice = PiperVoice.load(str(model_path))

    def wav(self, text, preset):
        buffer = io.BytesIO()
        with wave.open(buffer, "wb") as file:
            self.voice.synthesize_wav(text, file)
        return buffer.getvalue()


class Chatterbox:
    def __init__(self, whisper):
        from chatterbox.mtl_tts import ChatterboxMultilingualTTS
        from huggingface_hub import hf_hub_download

        folder = DATA / "chatterbox-es"
        folder.mkdir(parents=True, exist_ok=True)
        for repo, names in (CHATTERBOX_BASE, CHATTERBOX_SPAIN):
            for name in names:
                target = folder / ("t3_mtl23ls_v2.safetensors" if name == "t3_es_es.safetensors" else name)
                if not target.exists():
                    target.unlink(missing_ok=True)
                    target.symlink_to(hf_hub_download(repo, name))
        self.model = ChatterboxMultilingualTTS.from_local(folder, "cuda")
        self.wav("Hola.", CHATTERBOX_PRESETS["chatterbox"])

    def wav(self, text, preset):
        exaggeration, cfg_weight = preset
        parts = [self.model.generate(sentence, language_id="es", exaggeration=exaggeration, cfg_weight=cfg_weight).squeeze(0).numpy() for sentence in sentences(text)]
        return wav_bytes(joined(parts, self.model.sr), self.model.sr)


class Richtofen:
    def __init__(self, whisper):
        cosyvoice_code()
        import cosyvoice.cli.cosyvoice as cosyvoice_cli
        import cosyvoice.cli.model as cosyvoice_model
        import cosyvoice.llm.llm as cosyvoice_llm
        import torch
        AutoModel = cosyvoice_cli.AutoModel

        cosyvoice_model.time = PolledTime
        cosyvoice_cli.tqdm = lambda items, **kwargs: items
        logging.getLogger().setLevel(logging.WARNING)
        warnings.filterwarnings("ignore", category=FutureWarning, module=r"cosyvoice\.")
        qwen = cosyvoice_llm.Qwen2ForCausalLM
        cosyvoice_llm.Qwen2ForCausalLM = SimpleNamespace(from_pretrained=lambda path: qwen.from_pretrained(path, dtype=torch.float32))
        cosyvoice_llm.Qwen2Encoder.forward_one_step = one_step
        self.tts = AutoModel(model_dir=str(RICHTOFEN_DIR))
        self.rate = self.tts.sample_rate
        decoder = self.tts.model.flow.decoder
        forward = decoder.forward
        decoder.forward = lambda *args, **kwargs: forward(*args, **{**kwargs, "n_timesteps": RICHTOFEN_STEPS})
        reference = (RICHTOFEN_DIR / "ref.txt").read_text().strip()
        if not self.tts.add_zero_shot_spk(f"{COSYVOICE_INSTRUCT}{reference}", str(RICHTOFEN_DIR / "ref.wav"), "richtofen"):
            raise RuntimeError("the richtofen reference clip did not load")
        self.wav("Hola.", None)

    def part(self, text):
        self.tts.model.token_hop_len = RICHTOFEN_HOP
        fade_in = int(self.rate * FADE_IN_S)
        fade_out = int(self.rate * FADE_OUT_S)
        held = None
        first = True
        for chunk in self.tts.inference_zero_shot(spoken_form(text), "", "", zero_shot_spk_id="richtofen", stream=True, text_frontend=False):
            audio = chunk["tts_speech"].float().cpu().numpy().reshape(-1).copy()
            if first:
                count = min(fade_in, len(audio))
                audio[:count] *= np.linspace(0.0, 1.0, count, dtype=np.float32)
                yield np.zeros(int(self.rate * EDGE_PAD_S), dtype=np.float32)
                first = False
            if held is not None:
                yield held
            held = audio
        if held is not None:
            count = min(fade_out, len(held))
            held[len(held) - count :] *= np.linspace(1.0, 0.0, count, dtype=np.float32)
            yield held
            yield np.zeros(int(self.rate * EDGE_PAD_S), dtype=np.float32)

    def stream(self, text):
        for index, part in enumerate(merged(sentences(text))):
            if index:
                yield np.zeros(int(self.rate * GAP_S), dtype=np.float32)
            yield from self.part(part)

    def wav(self, text, preset):
        return wav_bytes(np.concatenate(list(self.stream(text))), self.rate)


ENGINES = {"piper": (Piper, None), "richtofen": (Richtofen, None)} | {name: (Chatterbox, preset) for name, preset in CHATTERBOX_PRESETS.items()}


def seconds(wav):
    return sf.info(io.BytesIO(wav)).duration


def fingerprint(name):
    kind, preset = ENGINES[name]
    if kind is Richtofen:
        parts = [str(RICHTOFEN_STEPS), f"edges {FADE_IN_S} {FADE_OUT_S} {EDGE_PAD_S}"] + [f"{path.name}:{path.stat().st_size}:{int(path.stat().st_mtime)}" for path in sorted(RICHTOFEN_DIR.iterdir()) if path.is_file()]
    elif kind is Piper:
        parts = [PIPER_VOICE]
    else:
        parts = [repr(preset)]
    return hashlib.sha256("\n".join([name, *parts]).encode()).hexdigest()[:12]


def frame(header, body):
    head = json.dumps(header).encode()
    return struct.pack(">I", len(head)) + head + body


def unframe(data):
    size = struct.unpack(">I", data[:4])[0]
    return json.loads(data[4 : 4 + size]), data[4 + size :]


class Worker:
    def __init__(self):
        unknown = [name for name in VOICES + WARM_VOICES if name not in ENGINES]
        if unknown or not VOICES:
            raise SystemExit(f"VOICES must name one or more of {', '.join(ENGINES)}; unknown: {', '.join(unknown) or 'none given'}")
        if DEFAULT_VOICE not in VOICES:
            raise SystemExit(f"DEFAULT_VOICE {DEFAULT_VOICE} is not in VOICES")
        outside = [name for name in WARM_VOICES if name not in VOICES]
        if outside:
            raise SystemExit(f"WARM_VOICES {', '.join(outside)} not in VOICES")
        DATA.mkdir(parents=True, exist_ok=True)
        started = time.time()
        self.whisper = WhisperModel(WHISPER_MODEL, device="cuda", compute_type="float16")
        list(self.whisper.transcribe(np.random.uniform(-0.1, 0.1, 16000 * 3).astype(np.float32), language=LANGUAGE)[0])
        self.engines = {}
        self.broken = set()
        self.wanted = set()
        for kind in self.kinds(WARM_VOICES):
            self.load(kind)
        self.chime = chime()
        self.clips = {}
        self.preparing = asyncio.Lock()
        self.last_ack = {}
        self.pending = {}
        self.triggers = {}
        self.socket = None
        self.turn = asyncio.Lock()
        self.using = asyncio.Lock()
        self.heard = asyncio.Queue()
        self.saying = 0
        self.quiet = asyncio.Event()
        self.quiet.set()
        self.last_say = 0.0
        self.last_clip = 0.0
        self.triggered = {}
        self.prints = {}
        self.to_prepare = {}
        self.prepared = asyncio.Event()
        self.changed = asyncio.Condition()
        self.wake = asyncio.Event()
        self.to_align = asyncio.Queue()
        self.transcribing = 0
        log(f"ready: {WHISPER_MODEL}, voices {', '.join(VOICES)} (default {DEFAULT_VOICE}), loaded {', '.join(self.loaded()) or 'none'} in {time.time() - started:.1f}s")

    @staticmethod
    def kinds(names):
        return list(dict.fromkeys(ENGINES[name][0] for name in names))

    def loaded(self):
        return [name for name in VOICES if ENGINES[name][0] in self.engines]

    def target(self):
        return [name for name in VOICES if name in self.wanted or name in WARM_VOICES]

    def loading(self, name):
        kind = ENGINES[name][0]
        return name in self.target() and kind not in self.engines and kind not in self.broken

    def load(self, kind):
        started = time.time()
        try:
            self.engines[kind] = kind(self.whisper)
        except Exception as error:
            self.broken.add(kind)
            log(f"{kind.__name__.lower()} failed to load: {error}")
            self.free()
            return
        log(f"{kind.__name__.lower()} loaded in {time.time() - started:.1f}s")

    def unload(self, kind):
        del self.engines[kind]
        self.free()
        log(f"{kind.__name__.lower()} unloaded")

    @staticmethod
    def free():
        gc.collect()
        import torch

        if torch.cuda.is_available():
            torch.cuda.empty_cache()

    def cached(self, name, text):
        key = (name, text)
        if key in self.clips:
            return self.clips[key]
        if name not in self.prints:
            self.prints[name] = fingerprint(name)
        path = CLIPS / f"{name}-{self.prints[name]}" / f"{hashlib.sha256(text.encode()).hexdigest()[:24]}.ogg"
        if path.exists():
            self.clips[key] = path.read_bytes()
            return self.clips[key]
        return None

    def keep(self, name, text, audio):
        self.clips[(name, text)] = audio
        if name not in self.prints:
            self.prints[name] = fingerprint(name)
        folder = CLIPS / f"{name}-{self.prints[name]}"
        folder.mkdir(parents=True, exist_ok=True)
        (folder / f"{hashlib.sha256(text.encode()).hexdigest()[:24]}.ogg").write_bytes(audio)

    async def make(self, text, name):
        return await asyncio.to_thread(self.speak, text, name)

    def ack(self, word):
        spec = self.triggers.get(word)
        if not isinstance(spec, dict):
            return self.chime
        ready = [line for line in spec["lines"] if (spec["voice"], line) in self.clips]
        if not ready:
            return None
        fresh = [line for line in ready if line != self.last_ack.get(word)] or ready
        line = random.choice(fresh)
        self.last_ack[word] = line
        return self.clips[(spec["voice"], line)]

    async def prepare_acks(self):
        async with self.preparing:
            await self.make_acks()

    async def make_acks(self):
        for spec in list(self.triggers.values()):
            if not isinstance(spec, dict) or spec.get("voice") not in self.loaded():
                continue
            for line in spec.get("lines", []):
                if self.cached(spec["voice"], line) is not None:
                    continue
                async with self.turn:
                    async with self.using:
                        if spec["voice"] not in self.loaded():
                            break
                        try:
                            audio, _ = await self.make(line, spec["voice"])
                            self.keep(spec["voice"], line, audio)
                        except Exception as error:
                            log(f"ack in {spec['voice']} failed: {error}")
                            break
            if any((spec["voice"], line) in self.clips for line in spec.get("lines", [])):
                log(f"acks ready in {spec['voice']}: {sum((spec['voice'], line) in self.clips for line in spec['lines'])}")

    async def announce(self):
        asyncio.create_task(self.prepare_acks())
        self.prepared.set()
        if self.socket:
            try:
                await self.socket.send(json.dumps({"type": "voices", "voices": VOICES, "default": DEFAULT_VOICE, "loaded": self.loaded(), "aligner": ALIGNER}))
            except ConnectionClosed:
                pass
        async with self.changed:
            self.changed.notify_all()

    async def reconcile(self):
        while True:
            await self.wake.wait()
            self.wake.clear()
            needed = self.kinds(self.target())
            for kind in [kind for kind in self.engines if kind not in needed]:
                async with self.using:
                    if kind not in self.kinds(self.target()):
                        self.unload(kind)
                await self.announce()
            for kind in needed:
                if self.wake.is_set():
                    break
                if kind not in self.engines and kind not in self.broken:
                    await asyncio.to_thread(self.load, kind)
                    await self.announce()

    async def want(self, names):
        unknown = [name for name in names if name not in VOICES]
        if unknown:
            log("asked for voices it may not load:", ", ".join(unknown))
        wanted = {name for name in names if name in VOICES}
        if wanted != self.wanted:
            log("wanted voices", ", ".join(sorted(wanted)) or "none")
        self.wanted = wanted
        self.broken.clear()
        self.wake.set()
        async with self.changed:
            self.changed.notify_all()

    async def voice_for(self, name):
        try:
            async with asyncio.timeout(LOAD_WAIT_S):
                async with self.changed:
                    await self.changed.wait_for(lambda: name in self.loaded() or not self.loading(name))
        except TimeoutError:
            pass
        if name in self.loaded():
            return name
        loaded = self.loaded()
        fallback = DEFAULT_VOICE if DEFAULT_VOICE in loaded else (loaded[0] if loaded else None)
        reason = f"still loading after {LOAD_WAIT_S:.0f}s" if self.loading(name) else "not loaded"
        log(f"voice {name} {reason}, speaking with {fallback or 'nothing'}")
        return fallback

    def transcribe(self, clip):
        hotwords = " ".join(self.triggers) or None
        segments, info = self.whisper.transcribe(io.BytesIO(clip), language=LANGUAGE, vad_filter=True, beam_size=5, hotwords=hotwords)
        return " ".join(segment.text.strip() for segment in segments).strip(), info.duration

    def trigger(self, user, text):
        words = text.split()
        now = time.time()
        word, at = self.pending.pop(user, (None, 0))
        if word and now - at < FOLLOW_UP_S and words:
            return word, text
        for index, spoken in enumerate(words):
            matched = wake(spoken, self.triggers)
            if matched:
                rest = " ".join(words[index + 1 :]).lstrip(" ,.;:")
                if len(plain(rest)) < 2:
                    self.pending[user] = (matched, now)
                    return matched, None
                return matched, rest
        return None, None

    def speak(self, text, name):
        kind, preset = ENGINES[name]
        letters = len(re.sub(r"[^a-záéíóúñü]", "", text.lower()))
        for _ in range(SPEAK_TRIES):
            wav = self.engines[kind].wav(text, preset)
            length = seconds(wav)
            if letters < 2 or length >= SHORT_CLIP_S + 2 * EDGE_PAD_S:
                break
            log(f"{name} made {length:.2f}s for {letters} letters, making it again")
        return opus(wav), length

    async def prepare(self):
        while True:
            await self.prepared.wait()
            self.prepared.clear()
            for name in list(self.to_prepare):
                lines = self.to_prepare.get(name, [])
                if name not in self.loaded():
                    continue
                missing = [line for line in lines if self.cached(name, line) is None]
                made = 0
                started = time.time()
                for line in missing:
                    if self.prepared.is_set() or name not in self.loaded():
                        break
                    while not self.heard.empty() or self.turn.locked() or self.saying or time.time() - max(self.last_say, self.last_clip) < PREPARE_IDLE_S:
                        await asyncio.sleep(1)
                    if self.cached(name, line) is not None:
                        continue
                    async with self.turn:
                        async with self.using:
                            if name not in self.loaded():
                                break
                            try:
                                audio, _ = await self.make(line, name)
                            except Exception as error:
                                log(f"prepare in {name} failed: {error}")
                                continue
                            self.keep(name, line, audio)
                            made += 1
                left = sum(self.cached(name, line) is None for line in lines)
                log(f"prepared {name}: {len(lines)} lines, {len(lines) - len(missing)} kept, {made} made in {time.time() - started:.0f}s, {left} left")
                if left and made and not self.prepared.is_set():
                    self.prepared.set()
                    await asyncio.sleep(PREPARE_IDLE_S)

    async def stream_say(self, socket, id, engine, text):
        loop = asyncio.get_running_loop()
        queue = asyncio.Queue()
        encoder = subprocess.Popen(
            ["ffmpeg", "-hide_banner", "-loglevel", "error", "-f", "f32le", "-ar", "24000", "-ac", "1", "-i", "pipe:0", "-ac", "2", "-ar", "48000", "-c:a", "libopus", "-b:a", "96k", "-page_duration", "20000", "-flush_packets", "1", "-f", "ogg", "pipe:1"],
            stdin=subprocess.PIPE,
            stdout=subprocess.PIPE,
        )

        def produce():
            try:
                for chunk in engine.stream(text):
                    encoder.stdin.write(chunk.astype(np.float32).tobytes())
                    encoder.stdin.flush()
            finally:
                encoder.stdin.close()

        def drain():
            while True:
                data = encoder.stdout.read1(16384)
                loop.call_soon_threadsafe(queue.put_nowait, data)
                if not data:
                    return

        started = time.time()
        producing = asyncio.create_task(asyncio.to_thread(produce))
        draining = asyncio.create_task(asyncio.to_thread(drain))
        first = None
        while True:
            data = await queue.get()
            if not data:
                break
            if first is None:
                first = time.time() - started
            await socket.send(frame({"type": "audio", "id": id, "stream": True}, data))
        await draining
        try:
            await producing
        finally:
            encoder.wait()
        await socket.send(frame({"type": "audio", "id": id, "stream": True, "end": True}, b""))
        log(f"streamed in {time.time() - started:.2f}s, first audio after {first or 0:.2f}s")

    async def on_say(self, socket, id, text, voice):
        self.saying += 1
        self.quiet.clear()
        try:
            await self.say(socket, id, text, voice)
        finally:
            self.saying -= 1
            if not self.saying:
                self.quiet.set()

    async def say(self, socket, id, text, voice):
        self.last_say = time.time()
        async with self.turn:
            self.last_say = time.time()
            name = voice if voice in VOICES else DEFAULT_VOICE
            if name not in self.loaded():
                name = await self.voice_for(name)
            async with self.using:
                if name not in self.loaded():
                    await socket.send(json.dumps({"type": "failed", "id": id, "error": "no voice is loaded"}))
                    return
                engine = self.engines[ENGINES[name][0]]
                kept = self.cached(name, text)
                if kept is not None:
                    await socket.send(frame({"type": "audio", "id": id}, kept))
                    log("spoke from the cache")
                    return
                if STREAM and hasattr(engine, "stream"):
                    try:
                        await self.stream_say(socket, id, engine, text)
                    except Exception as error:
                        log(f"stream in {name} failed: {error}")
                        await socket.send(json.dumps({"type": "failed", "id": id, "error": f"{name} could not speak"}))
                    return
                try:
                    started = time.time()
                    audio, length = await self.make(text, name)
                    log(f"spoke {length:.1f}s of audio in {time.time() - started:.2f}s")
                except Exception as error:
                    log(f"say in {name} failed: {error}")
                    await socket.send(json.dumps({"type": "failed", "id": id, "error": f"{name} could not speak"}))
                    return
            await socket.send(frame({"type": "audio", "id": id}, audio))

    async def listen(self):
        while True:
            socket, user, clip, at = await self.heard.get()
            if time.time() - self.triggered.get(user, 0) > TRIGGER_FOLLOW_S:
                try:
                    async with asyncio.timeout(CLIP_WAIT_S):
                        await self.quiet.wait()
                except TimeoutError:
                    pass
            try:
                await self.on_clip(socket, user, clip, at)
            except ConnectionClosed:
                pass
            except Exception as error:
                log(f"clip failed: {error}")

    async def gpu_free(self):
        while not self.heard.empty() or self.transcribing or self.saying or self.turn.locked() or time.time() - max(self.last_clip, self.last_say) < ALIGN_QUIET_S:
            await asyncio.sleep(0.5)

    async def time_lyrics(self, video, lines):
        lyrics = [line.strip() for line in lines]
        prompt = " ".join(line for line in lyrics if line)[:ALIGN_PROMPT_CHARS]
        with tempfile.TemporaryDirectory(prefix="align-") as folder:
            path = await asyncio.to_thread(song_audio, video, folder)
            segments, _ = await asyncio.to_thread(self.whisper.transcribe, path, language=lyrics_language(lyrics), word_timestamps=True, initial_prompt=prompt, condition_on_previous_text=False)
            heard = []
            while True:
                await self.gpu_free()
                segment = await asyncio.to_thread(next, segments, None)
                if segment is None:
                    break
                heard.extend((token(word.word), word.start) for word in segment.words or [] if token(word.word))
        return line_times(lyrics, heard)

    async def align(self):
        while True:
            socket, id, video, lines = await self.to_align.get()
            started = time.time()
            try:
                if not VIDEO_ID.match(video) or not lines:
                    raise ValueError("needs a video ID and lyrics")
                times, matched, anchored = await self.time_lyrics(video, lines)
                log(f"aligned {video} in {time.time() - started:.1f}s: {matched:.0%} of words heard, {anchored:.0%} of lines anchored")
                await socket.send(json.dumps({"type": "aligned", "id": id, "times": [None if at is None else round(at * 1000) for at in times], "matched": round(matched, 3), "anchored": round(anchored, 3), "aligner": ALIGNER}))
            except ConnectionClosed:
                pass
            except Exception as error:
                log(f"align {video} failed: {error}")
                try:
                    await socket.send(json.dumps({"type": "failed", "id": id, "error": str(error)[:200]}))
                except ConnectionClosed:
                    pass

    async def serve(self):
        asyncio.create_task(self.reconcile())
        asyncio.create_task(self.listen())
        asyncio.create_task(self.prepare())
        asyncio.create_task(self.align())
        async for socket in connect(f"{BOT_URL}/voice/connect", additional_headers={"Authorization": f"Bearer {SECRET}"}, max_size=None):
            log("connected to", BOT_URL)
            self.socket = socket
            try:
                await self.announce()
                async for message in socket:
                    if isinstance(message, bytes):
                        header, body = unframe(message)
                        if header.get("type") == "clip":
                            self.last_clip = time.time()
                            self.heard.put_nowait((socket, header["user"], body, header.get("at")))
                    else:
                        data = json.loads(message)
                        if data.get("type") == "triggers":
                            self.triggers = {entry["word"]: entry["ack"] for entry in data["words"]}
                            log("triggers", ", ".join(self.triggers) or "none")
                            asyncio.create_task(self.prepare_acks())
                        elif data.get("type") == "want":
                            await self.want(data["voices"])
                        elif data.get("type") == "prepare":
                            if data.get("voice") in VOICES:
                                self.to_prepare[data["voice"]] = [line for line in data.get("lines", []) if isinstance(line, str) and line.strip()]
                                self.prepared.set()
                        elif data.get("type") == "align":
                            self.to_align.put_nowait((socket, data.get("id"), str(data.get("video", "")), [str(line) for line in data.get("lines", [])]))
                        elif data.get("type") == "say":
                            asyncio.create_task(self.on_say(socket, data["id"], data["text"], data.get("voice")))
            except ConnectionClosed:
                log("disconnected, reconnecting")

    async def on_clip(self, socket, user, clip, spoken_at):
        started = time.time()
        self.transcribing += 1
        try:
            text, duration = await asyncio.to_thread(self.transcribe, clip)
        finally:
            self.transcribing -= 1
        await socket.send(json.dumps({"type": "transcript", "user": user, "text": text, "at": spoken_at, "ms": round(duration * 1000)}))
        if not text:
            return
        word, request = self.trigger(user, text)
        acked = self.ack(word) if word and self.triggers.get(word) else None
        if acked is not None and (request is None or request != text):
            await socket.send(frame({"type": "audio", "id": "ack"}, acked))
        if word:
            self.triggered[user] = time.time()
        if word and request is not None:
            log(f"trigger {word} {user} ({time.time() - started:.2f}s): {request}")
            await socket.send(json.dumps({"type": "trigger", "word": word, "user": user, "text": request}))


if __name__ == "__main__":
    asyncio.run(Worker().serve())
