const KEY = "wrapped-sound";

const VOLUME = 0.7;

let context: AudioContext | null = null;

let out: GainNode | null = null;

let pulse: PeriodicWave | null = null;

let touched = false;

const touch = () => {
  touched = true;
  window.removeEventListener("pointerdown", touch);
  window.removeEventListener("keydown", touch);
};

window.addEventListener("pointerdown", touch);
window.addEventListener("keydown", touch);

export function soundOn(): boolean {
  return localStorage.getItem(KEY) !== "off";
}

export function setSoundOn(on: boolean) {
  localStorage.setItem(KEY, on ? "on" : "off");
  if (!on) void context?.suspend();
  else void audio()?.resume();
}

function audio(): AudioContext | null {
  if (!soundOn() || !touched) return null;
  if (!context) {
    context = new AudioContext();
    out = context.createGain();
    out.gain.value = VOLUME;
    out.connect(context.destination);
    const size = 32;
    const real = new Float32Array(size);
    for (let n = 1; n < size; n++) real[n] = (2 / (n * Math.PI)) * Math.sin(Math.PI * n * 0.25);
    pulse = context.createPeriodicWave(real, new Float32Array(size));
  }
  if (context.state === "suspended") void context.resume();
  return context;
}

type Wave = OscillatorType | "pulse";

function tone(freq: number, at: number, length: number, type: Wave = "pulse", gain = 0.1, slide?: number) {
  const ctx = audio();
  if (!ctx || !out) return;
  const start = ctx.currentTime + at;
  const osc = ctx.createOscillator();
  if (type === "pulse") osc.setPeriodicWave(pulse!);
  else osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (slide) osc.frequency.exponentialRampToValueAtTime(slide, start + length);
  const amp = ctx.createGain();
  amp.gain.setValueAtTime(0.0001, start);
  amp.gain.linearRampToValueAtTime(gain, start + 0.006);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + length);
  osc.connect(amp).connect(out);
  osc.start(start);
  osc.stop(start + length + 0.02);
}

function noise(at: number, length: number, from: number, to: number, gain = 0.18) {
  const ctx = audio();
  if (!ctx || !out) return;
  const start = ctx.currentTime + at;
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * length), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.setValueAtTime(from, start);
  filter.frequency.exponentialRampToValueAtTime(to, start + length);
  const amp = ctx.createGain();
  amp.gain.setValueAtTime(0.0001, start);
  amp.gain.exponentialRampToValueAtTime(gain, start + length * 0.4);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + length);
  source.connect(filter).connect(amp).connect(out);
  source.start(start);
}

const DOUBLE_MS = 40;

const played = new Map<string, number>();

function once<A extends unknown[]>(name: string, play: (...args: A) => void): (...args: A) => void {
  return (...args: A) => {
    const key = `${name}:${args.join(",")}`;
    const now = performance.now();
    if (now - (played.get(key) ?? -Infinity) < DOUBLE_MS) return;
    played.set(key, now);
    play(...args);
  };
}

const raw = {
  whoosh: () => noise(0, 0.4, 400, 3200, 0.14),
  slam: (at = 0) => {
    tone(140, at, 0.35, "sine", 0.45, 40);
    noise(at, 0.18, 2000, 200, 0.2);
  },
  tick: (progress = 0) => tone(880 + 880 * progress, 0, 0.03, "pulse", 0.03),
  pop: (at = 0) => tone(520, at, 0.14, "pulse", 0.08, 1040),
  toll: (at = 0) => {
    tone(110, at, 2.6, "sine", 0.3);
    tone(220.5, at, 2, "sine", 0.1);
    tone(331, at, 1.4, "triangle", 0.04);
  },
  fanfare: (at = 0) => {
    [523.25, 659.25, 783.99].forEach((f, i) => tone(f, at + i * 0.12, 0.16, "pulse", 0.07));
    tone(1046.5, at + 0.38, 0.8, "pulse", 0.07);
    tone(783.99, at + 0.38, 0.8, "pulse", 0.04);
  },
  drumroll: (at = 0, length = 1) => {
    for (let t = 0; t < length; t += 0.05) noise(at + t, 0.06, 900, 600, 0.05 + (t / length) * 0.1);
  },
  step: () => tone(330, 0, 0.12, "pulse", 0.06, 495),
  sting: (at = 0) => {
    noise(at, 1, 6000, 2500, 0.08);
    [392, 523.25, 659.25, 783.99].forEach((f, i) => tone(f, at + i * 0.08, 0.3, "pulse", 0.06));
  },
  heartbeat: () => {
    tone(70, 0, 0.18, "sine", 0.45, 45);
    tone(62, 0.22, 0.2, "sine", 0.35, 40);
  },
  chime: (at = 0) => [1046.5, 1318.5, 1568].forEach((f, i) => tone(f, at + i * 0.08, 0.6, "sine", 0.08)),
  shuffle: (at = 0) => {
    for (let i = 0; i < 8; i++) tone(400 + i * 90, at + i * 0.05, 0.08, "pulse", 0.04);
    tone(1046.5, at + 0.45, 0.5, "pulse", 0.07);
  },
  lightning: (at = 0) => {
    noise(at, 0.5, 9000, 300, 0.25);
    tone(55, at + 0.05, 1.1, "sawtooth", 0.12, 30);
  },
  flip: (step = 0) => {
    noise(0, 0.12, 3000, 800, 0.12);
    const base = 392 * 2 ** (step * 2 / 12);
    [1, 1.25, 1.5].forEach((ratio, i) => tone(base * ratio, 0.05 + i * 0.06, 0.25, "pulse", 0.06));
  },
  versus: (at = 0) => {
    tone(98, at, 0.45, "pulse", 0.14, 49);
    tone(98, at + 0.6, 0.45, "pulse", 0.14, 49);
    noise(at + 1.1, 0.6, 500, 4000, 0.2);
    tone(130.81, at + 1.2, 1.3, "pulse", 0.08);
  },
};

export const sfx = Object.fromEntries(Object.entries(raw).map(([name, play]) => [name, once(name, play as (...args: unknown[]) => void)])) as typeof raw;
