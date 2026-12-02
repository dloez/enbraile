import type { WebSocket } from "ws";

export type Alignment = { times: (number | null)[]; matched: number; anchored: number; timer: number };

const ALIGN_TIMEOUT_MS = 30 * 60_000;
const BEAT_MS = 10_000;

const waiting = new Map<number, { resolve: (alignment: Alignment) => void; reject: (error: Error) => void; timer: ReturnType<typeof setTimeout> }>();
let socket: WebSocket | null = null;
let version: number | null = null;
let sent = 0;
const onReady = new Set<() => void>();

export const timerVersion = () => version;

export function whenReady(listener: () => void): () => void {
  onReady.add(listener);
  return () => onReady.delete(listener);
}

export function align(video: string, lines: string[]): Promise<Alignment> {
  if (!socket || version === null) return Promise.reject(new Error("the lyrics timer is not connected"));
  const id = ++sent;
  socket.send(JSON.stringify({ type: "align", id, video, lines }));
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      waiting.delete(id);
      reject(new Error("the lyrics timer did not answer"));
    }, ALIGN_TIMEOUT_MS);
    waiting.set(id, { resolve, reject, timer });
  });
}

function settle(id: number, outcome: { alignment: Alignment } | { error: string }): void {
  const entry = waiting.get(id);
  if (!entry) return;
  clearTimeout(entry.timer);
  waiting.delete(id);
  if ("alignment" in outcome) entry.resolve(outcome.alignment);
  else entry.reject(new Error(outcome.error));
}

export function accept(next: WebSocket): void {
  socket?.close();
  socket = next;
  console.log("lyrics timer connected");
  let alive = true;
  next.on("pong", () => (alive = true));
  const beat = setInterval(() => {
    if (!alive) return next.terminate();
    alive = false;
    next.ping();
  }, BEAT_MS);
  const gone = () => {
    clearInterval(beat);
    if (socket !== next) return;
    socket = null;
    version = null;
    for (const id of [...waiting.keys()]) settle(id, { error: "the lyrics timer disconnected" });
    console.log("lyrics timer disconnected");
  };
  next.on("close", gone);
  next.on("error", gone);
  next.on("message", (data) => {
    try {
      const message = JSON.parse(String(data)) as { type: string; id?: number; version?: number; error?: string; times?: (number | null)[]; matched?: number; anchored?: number; timer?: number };
      if (message.type === "timer" && typeof message.version === "number") {
        version = message.version;
        for (const listener of onReady) listener();
      } else if (message.type === "aligned" && typeof message.id === "number") {
        settle(message.id, { alignment: { times: message.times ?? [], matched: message.matched ?? 0, anchored: message.anchored ?? 0, timer: message.timer ?? 0 } });
      } else if (message.type === "failed" && typeof message.id === "number") {
        settle(message.id, { error: message.error ?? "the lyrics timer failed" });
      }
    } catch (error) {
      console.error("lyrics timer", (error as Error).message);
    }
  });
}
