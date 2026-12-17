import * as z from "zod";
import { type RunEvent, runOrder } from "./run-points.js";

export const LATE_GYMS = [11, 12] as const;

export const lateGym = z.literal(LATE_GYMS);

export type LateGym = z.infer<typeof lateGym>;

const BEFORE_GYM_11 = "ANGELINE";

const GYM_12_LEADER = "LIDER12";

export function firstLateGym(events: readonly RunEvent[]): LateGym | null {
  const beaten = new Set<string>();
  for (const { event } of events.toSorted(runOrder)) {
    if (event.kind === "trainer") beaten.add(event.data.type);
    if (event.kind !== "gym" || event.data.badge !== LATE_GYMS[0]) continue;
    if (beaten.has(BEFORE_GYM_11)) return LATE_GYMS[0];
    return beaten.has(GYM_12_LEADER) ? LATE_GYMS[1] : null;
  }
  return null;
}
