import * as z from "zod";
import { heldSettings, levelsInForce } from "./series-settings.js";
import { gameItem } from "./items.js";
import { seriesBanner, milestone, seriesShowdown } from "./series.js";
import { POOL_GENS } from "./pool.js";
import type { Lang } from "./i18n.js";

export const CARD_IDS = ["run", "nuzlocke", "captures", "random", "moves", "nests", "evolutions", "strong", "levels", "shinies", "eggs", "rewards", "megas", "shops", "crafting", "saving", "rounds", "credits", "tournament", "points"] as const;

export type CardId = (typeof CARD_IDS)[number];

export const cardAnchor = (card: CardId) => `rule-${card}`;

export function rulesIn(lang: Lang, { rules, rulesEs }: { rules: string; rulesEs: string }): string {
  return lang === "es" ? rulesEs || rules : rules || rulesEs;
}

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
  levelCaps: levelsInForce,
  milestones: z.array(milestone),
  showdown: seriesShowdown,
  battleLevel: z.int(),
});

export type SeriesRulesPage = z.infer<typeof seriesRulesPage>;
