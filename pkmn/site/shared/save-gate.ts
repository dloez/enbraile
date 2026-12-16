import * as z from "zod";
import { MID_SERIES_ENTRIES, seriesBanner, trainerSnapshot } from "./series.js";

export const saveGatePage = seriesBanner.omit({ game: true }).extend({
  owed: z.boolean(),
  trainer: z.object({ id: z.string(), name: z.string(), snapshots: z.array(trainerSnapshot.pick({ milestone: true, pokemon: true })) }),
  milestones: z.array(z.string()),
});

export type SaveGatePage = z.infer<typeof saveGatePage>;

export const saveGateReset = z.object({ player: z.string().min(1) });

export const adminSaveGate = z.object({
  players: z.array(z.object({ id: z.string(), name: z.string(), addedAt: z.string(), entered: z.object({ with: z.enum(MID_SERIES_ENTRIES), at: z.string() }).nullable() })),
});

export type AdminSaveGate = z.infer<typeof adminSaveGate>;
