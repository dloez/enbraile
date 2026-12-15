import * as z from "zod";
import { pcView } from "./mon.js";
import { exportReport } from "./snapshot.js";
import { levelCap } from "./series-settings.js";

export const pcMilestone = z.object({ name: z.string(), taken: z.boolean() });

export const pcPage = z.object({
  player: z.object({ id: z.string(), name: z.string() }),
  series: z.object({ number: z.number().int(), name: z.string(), gameId: z.string().nullable() }),
  milestones: z.array(pcMilestone),
  milestone: z.string().nullable(),
  live: z.object({ syncedAt: z.string(), shown: z.boolean() }).nullable(),
  snapshotId: z.string().nullable(),
  pc: pcView.nullable(),
  missing: exportReport.nullable(),
  levelCap: levelCap.nullable(),
});

export type PcPage = z.infer<typeof pcPage>;
