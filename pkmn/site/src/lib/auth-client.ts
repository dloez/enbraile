import { useSyncExternalStore } from "react";
import { apiFetch, forgetEarly, GATE_EVENT, takeEarly } from "@/lib/api";
import type { SeriesGate } from "../../shared/series";

export type SessionUser = { id: string; name: string; image: string | null; admin: boolean; allowed: boolean; gates: { number: number; gate: SeriesGate }[] };

type Session = { user: SessionUser } | null;

type State = { data: Session; isPending: boolean; error: boolean };

let state: State = { data: null, isPending: true, error: false };
let loading: Promise<void> | null = null;
const listeners = new Set<() => void>();

function set(next: State) {
  state = next;
  for (const listener of listeners) listener();
}

function load(): Promise<void> {
  loading ??= (async () => {
    try {
      const response = await (takeEarly("/me") ?? apiFetch("/me"));
      if (!response.ok) throw new Error(String(response.status));
      set({ data: (await response.json()) as Session, isPending: false, error: false });
    } catch {
      if (state.isPending) setTimeout(refresh, 3000);
      else set({ ...state, error: true });
    } finally {
      loading = null;
    }
  })();
  return loading;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1) {
    if (state.isPending) void load();
    addEventListener("focus", refresh);
    addEventListener(GATE_EVENT, refresh);
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size > 0) return;
    removeEventListener("focus", refresh);
    removeEventListener(GATE_EVENT, refresh);
  };
}

function refresh() {
  void load();
}

type Failure = { error: { status: number; message?: string } | null };

async function post(path: string, body: unknown): Promise<Response> {
  forgetEarly();
  return apiFetch(`/auth${path}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
}

async function failure(response: Response): Promise<Failure> {
  if (response.ok) return { error: null };
  const json = (await response.json().catch(() => null)) as { message?: string; error?: string } | null;
  return { error: { status: response.status, message: json?.message ?? json?.error } };
}

export const authClient = {
  useSession(): State {
    return useSyncExternalStore(subscribe, () => state);
  },
  refresh: load,
  signIn: {
    async username(credentials: { username: string; password: string }): Promise<Failure> {
      const response = await post("/sign-in/username", credentials);
      if (response.ok) await load();
      return failure(response);
    },
    async social(options: { provider: "discord"; callbackURL: string; errorCallbackURL: string }): Promise<Failure> {
      const response = await post("/sign-in/social", options);
      const json = (await response.clone().json().catch(() => null)) as { url?: string } | null;
      if (response.ok && json?.url) {
        location.href = json.url;
        return { error: null };
      }
      return failure(response.ok ? new Response(null, { status: 500 }) : response);
    },
  },
  async signOut(): Promise<void> {
    await post("/sign-out", {});
    set({ data: null, isPending: false, error: false });
  },
};
