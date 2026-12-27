import { useEffect, useSyncExternalStore } from "react";
import { api } from "@/lib/api";
import { teamDone } from "../../shared/team";
import { hasAll, UNTAGGED, tagMade, tagsPage, withStanding, type CustomTag, type TagsPage } from "../../shared/tags";
import type { Standing } from "../../shared/mon";
import type { SavedSet } from "../../shared/set";

type State = TagsPage & { loaded: boolean; error: string | null };

let state: State = { custom: [], pokemon: {}, loaded: false, error: null };
let loading: Promise<void> | null = null;
const listeners = new Set<() => void>();

function set(next: Partial<State>) {
  state = { ...state, ...next };
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function failed(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export function loadTags(force = false): Promise<void> {
  if (loading && !force) return loading;
  loading = api("/tags", tagsPage).then(
    (page) => set({ ...page, loaded: true, error: null }),
    (error: unknown) => set({ error: failed(error) }),
  );
  return loading;
}

export interface Tags {
  custom: readonly CustomTag[];
  loaded: boolean;
  error: string | null;
  of: (key: string, standing: Standing) => string[];
  stored: (key: string) => string[];
  put: (key: string, tags: readonly string[]) => Promise<void>;
  create: (name: string) => Promise<string>;
  rename: (id: string, name: string) => Promise<void>;
  remove: (id: string) => Promise<void>;
}

export function useTags(enabled = true): Tags {
  const now = useSyncExternalStore(subscribe, () => state);
  useEffect(() => {
    if (enabled && !now.loaded) void loadTags();
  }, [enabled, now.loaded]);
  return {
    custom: now.custom,
    loaded: now.loaded,
    error: now.error,
    stored: (key) => now.pokemon[key] ?? [],
    of: (key, standing) => withStanding(now.pokemon[key] ?? [], standing),
    put: async (key, tags) => {
      const before = state.pokemon;
      const next = { ...before };
      if (tags.length === 0) delete next[key];
      else next[key] = [...tags];
      set({ pokemon: next, error: null });
      try {
        await api("/tags/pokemon", teamDone, { method: "PUT", body: { key, tags } });
      } catch (error) {
        set({ pokemon: before, error: failed(error) });
        throw error;
      }
    },
    create: async (name) => {
      const made = await api("/tags", tagMade, { body: { name } });
      set({ custom: [...state.custom, { id: made.id, name }].sort((a, b) => a.name.localeCompare(b.name)) });
      return made.id;
    },
    rename: async (id, name) => {
      await api(`/tags/${encodeURIComponent(id)}`, teamDone, { method: "PUT", body: { name } });
      set({ custom: state.custom.map((tag) => (tag.id === id ? { ...tag, name } : tag)) });
    },
    remove: async (id) => {
      await api(`/tags/${encodeURIComponent(id)}`, teamDone, { method: "DELETE" });
      set({
        custom: state.custom.filter((tag) => tag.id !== id),
        pokemon: Object.fromEntries(Object.entries(state.pokemon).map(([key, tags]) => [key, tags.filter((tag) => tag !== id)])),
      });
    },
  };
}

export function setTags(set: SavedSet | null | undefined, pokemonTags: readonly string[], standing: Standing): string[] {
  return withStanding(set?.tags ?? pokemonTags, standing);
}

export type TagMatch = { set: SavedSet | null } | null;

export function tagMatch(wanted: readonly string[], species: string, pokemonTags: readonly string[], standing: Standing, sets: readonly SavedSet[]): TagMatch {
  if (wanted.includes(UNTAGGED)) return standing === null && pokemonTags.length === 0 && !sets.some((one) => one.species === species && (one.tags?.length ?? 0) > 0) ? { set: null } : null;
  if (wanted.length === 0 || hasAll(withStanding(pokemonTags, standing), wanted)) return { set: null };
  const set = sets.find((one) => one.species === species && hasAll(withStanding(one.tags ?? pokemonTags, standing), wanted));
  return set ? { set } : null;
}
