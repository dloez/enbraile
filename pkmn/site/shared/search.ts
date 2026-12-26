import * as z from "zod";
import { named } from "./mon.js";
import { levelCap } from "./series-settings.js";

export const searchHolder = z.object({
  index: z.int(),
  species: named,
  nickname: z.string().nullable(),
  level: z.number().nullable(),
  shiny: z.boolean(),
  personalId: z.int().nullable(),
  forbidden: z.boolean(),
  filterTypes: z.array(z.string()),
  sprite: z.string().nullable(),
  abilities: z.array(z.object({ id: z.string(), name: z.string(), hidden: z.boolean(), current: z.boolean() })),
  moves: z.object({ current: z.array(z.string()), relearner: z.array(z.string()), tms: z.array(z.string()), levels: z.record(z.string(), z.number()).nullable() }).nullable(),
});

export type SearchHolder = z.infer<typeof searchHolder>;

export const searchTrainer = z.object({
  player: z.object({ id: z.string(), name: z.string() }),
  milestone: z.string().nullable(),
  source: z.string(),
  levelCap: levelCap.nullable(),
  mons: z.array(searchHolder),
});

export type SearchTrainer = z.infer<typeof searchTrainer>;

export const searchPage = z.object({
  series: z.object({ number: z.int(), name: z.string(), gameId: z.string().nullable() }),
  moves: z.record(z.string(), z.string()),
  trainers: z.array(searchTrainer),
});

export type SearchPage = z.infer<typeof searchPage>;
