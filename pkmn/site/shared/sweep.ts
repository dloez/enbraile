import * as z from "zod";

export const sweepResult = z.object({ deleted: z.array(z.string()), kept: z.int() });

export type SweepResult = z.infer<typeof sweepResult>;
