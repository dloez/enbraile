import * as z from "zod";

export const restartPage = z.object({
  offered: z.boolean(),
  tournamentPc: z.boolean(),
  kept: z.array(z.string()),
  last: z.string().nullable(),
});

export type RestartPage = z.infer<typeof restartPage>;

export const restartDone = z.object({ kept: z.array(z.string()), at: z.string() });

export type RestartDone = z.infer<typeof restartDone>;
