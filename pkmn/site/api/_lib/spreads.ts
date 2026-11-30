import type { Snapshot } from "../../shared/snapshot.js";
import { isFree, type ShownSlots, type TeamSlots } from "../../shared/team.js";
import type { Viewer } from "./series-data.js";

export function seesSpreads(reader: Viewer, ownerId: string): boolean {
  return !!reader.admin || reader.id === ownerId;
}

const unspread = <P extends { ivs: unknown; evs: unknown; stats: unknown }>(p: P): P => ({ ...p, ivs: null, evs: null, stats: null });

export function withoutSpreads(data: Snapshot): Snapshot {
  return { ...data, pokemon: data.pokemon.map(unspread), fainted: data.fainted.map(unspread) };
}

export function slotsWithoutSpreads(slots: TeamSlots): ShownSlots {
  return slots.map((member) => (member && isFree(member) ? { ...member, evs: null, ivs: null } : member));
}

type Built = { ability?: string | null; nature?: string | null; moves?: { current: string[]; relearner: string[]; tms: string[]; levels?: Record<string, number> | null } | null | undefined; details?: unknown };

export function unbuilt<P extends Built>(p: P): P {
  return {
    ...p,
    ability: null,
    nature: null,
    details: undefined,
    ...(p.moves ? { moves: { ...p.moves, current: [], relearner: [...new Set([...p.moves.relearner, ...p.moves.current])] } } : {}),
  };
}

export function withoutBuild(data: Snapshot, keep: ReadonlySet<number> = new Set()): Snapshot {
  return { ...data, pokemon: data.pokemon.map((p, index) => (keep.has(index) ? p : unbuilt(p))), fainted: data.fainted.map(unbuilt) };
}
