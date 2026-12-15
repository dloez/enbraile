import * as z from "zod";
import { heldSettings } from "./series-settings.js";
import { gameItem } from "./items.js";
import { milestone, seriesBanner, seriesShowdown } from "./series.js";
import { POOL_GENS } from "./pool.js";

export const rulesGame = z.object({
  name: z.string(),
  build: z.string().nullable(),
  gen: z.literal(POOL_GENS).nullable(),
  packageVersion: z.int().nullable(),
  fileSize: z.number().nullable(),
});

export type RulesGame = z.infer<typeof rulesGame>;

export const seriesRulesPage = seriesBanner.omit({ game: true }).extend({
  game: rulesGame.nullable(),
  rules: z.string(),
  rulesEs: z.string(),
  settings: heldSettings.nullable(),
  rewardItems: z.record(z.string(), gameItem),
  milestones: z.array(milestone),
  showdown: seriesShowdown,
  battleLevel: z.int(),
});

export type SeriesRulesPage = z.infer<typeof seriesRulesPage>;
