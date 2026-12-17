import * as z from "zod";
import type { SpeciesLook } from "./species.js";

const count = z.int().nullable();

export const journeyRecord = z.object({
  playTime: z.number().nullable(),
  badges: z.int(),
  badgeSlots: z.int(),
  money: count,
  seen: count,
  owned: count,
  trainerBattlesWon: count,
  trainerBattlesLost: count,
  blackouts: count,
  fainted: z.int(),
});

export const journeyColumn = z.object({ milestone: z.string(), record: journeyRecord.nullable() });

export const fallenMon = z.object({
  name: z.string(),
  sprite: z.string().nullable(),
  nickname: z.string().nullable(),
  level: z.int().nullable(),
  from: z.string().nullable(),
  to: z.string(),
});

export const journeyPage = z.object({
  player: z.object({ id: z.string(), name: z.string() }),
  series: z.object({ number: z.number().int(), name: z.string() }),
  columns: z.array(journeyColumn),
  latest: z.string().nullable(),
  fallen: z.array(fallenMon),
  until: z.string().nullable(),
});

export type JourneyRecord = z.infer<typeof journeyRecord>;
export type FallenMon = z.infer<typeof fallenMon>;
export type JourneyPage = z.infer<typeof journeyPage>;

type Member = { species: string | null; gameSpecies: string; nickname: string | null; level: number | null; personalId: number | null };

export function fallenAcross(snapshots: { milestone: string; fainted: Member[] }[], look: (species: string | null, gameSpecies: string) => SpeciesLook): FallenMon[] {
  const fallen: FallenMon[] = [];
  const seen = new Set<number>();
  snapshots.forEach((snapshot, index) => {
    const before = index > 0 ? snapshots[index - 1]!.milestone : null;
    const last = index === snapshots.length - 1;
    for (const member of snapshot.fainted) {
      if (member.personalId === null) {
        if (last) fallen.push(fall(member, look, null, snapshot.milestone));
        continue;
      }
      if (seen.has(member.personalId)) continue;
      seen.add(member.personalId);
      fallen.push(fall(member, look, before, snapshot.milestone));
    }
  });
  return fallen;
}

function fall(member: Member, look: (species: string | null, gameSpecies: string) => SpeciesLook, from: string | null, to: string): FallenMon {
  return { ...look(member.species, member.gameSpecies), nickname: member.nickname, level: member.level, from, to };
}
