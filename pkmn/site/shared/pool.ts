import * as z from "zod";
import { messages } from "./i18n.js";
import { type ShowdownGen } from "./showdown.js";

const t = messages({
  en: {
    rules: { known: "Known", level: "Its level", fifty: "Lv 50", cap: "Gym cap", any: "Any level" },
    gen: (n: number) => `Gen ${n}`,
    species: (n: number) => `species ≤ Gen ${n}`,
    moves: (n: number) => `moves ≤ Gen ${n}`,
    fullyEvolved: "fully evolved",
    noLegendary: "no legendaries",
    noMythical: "no mythicals",
    bst: (n: number) => `BST ≤ ${n}`,
    everything: "every generation",
    tms: (gens: string) => `level-up + Gen ${gens} TMs`,
    levelUpOnly: "level-up moves only",
  },
  es: {
    rules: { known: "Conocidos", level: "Su nivel", fifty: "Nv. 50", cap: "Límite del gimnasio", any: "Cualquier nivel" },
    gen: (n: number) => `Gen ${n}`,
    species: (n: number) => `especies ≤ Gen ${n}`,
    moves: (n: number) => `movimientos ≤ Gen ${n}`,
    fullyEvolved: "evolución final",
    noLegendary: "sin legendarios",
    noMythical: "sin singulares",
    bst: (n: number) => `BST ≤ ${n}`,
    everything: "todas las generaciones",
    tms: (gens: string) => `por nivel + MT de la Gen ${gens}`,
    levelUpOnly: "solo movimientos por nivel",
  },
});

export const POOL_GENS = [1, 2, 3, 4, 5, 6, 7, 8, 9] as const;

export const MIN_BST = 150;

export const MAX_BST = 800;

const poolGen = z.literal(POOL_GENS);

export type PoolGen = (typeof POOL_GENS)[number];

export const MOVE_RULES = ["known", "level", "fifty", "cap", "any"] as const;

export type MoveRule = (typeof MOVE_RULES)[number];

export const BOX_RULES = ["known", "level", "fifty", "any"] as const satisfies readonly MoveRule[];

export type BoxRule = (typeof BOX_RULES)[number];

export const MOVE_RULE_LABELS: Record<MoveRule, string> = t.rules;

export const teamPool = z.object({
  gen: poolGen,
  speciesGen: poolGen,
  movesGen: poolGen,
  noLegendary: z.boolean(),
  noMythical: z.boolean(),
  fullyEvolved: z.boolean(),
  maxBst: z.int().min(MIN_BST).max(MAX_BST),
  moves: z.enum(MOVE_RULES),
});

export type TeamPool = z.infer<typeof teamPool>;

export const DEFAULT_POOL: TeamPool = { gen: 9, speciesGen: 5, movesGen: 5, noLegendary: false, noMythical: false, fullyEvolved: true, maxBst: MAX_BST, moves: "any" };

export type PoolSources = { gen: ShowdownGen; gameGen: PoolGen | null; catchMax: number | null; capped: boolean };

export function seriesPoolOf({ gen, gameGen, catchMax, capped }: PoolSources): TeamPool {
  const upTo = Math.min(gameGen ?? gen, gen) as PoolGen;
  const maxBst = Math.min(Math.max(catchMax ?? MAX_BST, MIN_BST), MAX_BST);
  return { gen, speciesGen: upTo, movesGen: upTo, noLegendary: false, noMythical: false, fullyEvolved: true, maxBst, moves: capped ? "cap" : "any" };
}

export const freePool = z.object({
  speciesGen: poolGen,
  noLegendary: z.boolean(),
  noMythical: z.boolean(),
  fullyEvolved: z.boolean(),
  maxBst: z.int().min(MIN_BST).max(MAX_BST),
  tms: z.union([z.literal("any"), z.array(poolGen)]),
});

export type FreePool = z.infer<typeof freePool>;

export const DEFAULT_FREE_POOL: FreePool = { speciesGen: 9, noLegendary: false, noMythical: false, fullyEvolved: false, maxBst: MAX_BST, tms: "any" };

export function freePoolLabel(pool: FreePool): string {
  const last = POOL_GENS[POOL_GENS.length - 1];
  const tms = pool.tms === "any" ? false : pool.tms.length ? t.tms(pool.tms.join(", ")) : t.levelUpOnly;
  const parts = [pool.speciesGen < last && t.species(pool.speciesGen), pool.fullyEvolved && t.fullyEvolved, pool.noLegendary && t.noLegendary, pool.noMythical && t.noMythical, pool.maxBst < MAX_BST && t.bst(pool.maxBst), tms].filter(Boolean);
  return parts.length ? parts.join(" · ") : t.everything;
}

export function poolLabel(pool: TeamPool): string {
  return [t.gen(pool.gen), t.species(Math.min(pool.gen, pool.speciesGen)), t.moves(Math.min(pool.gen, pool.movesGen)), pool.fullyEvolved && t.fullyEvolved, pool.noLegendary && t.noLegendary, pool.noMythical && t.noMythical, pool.maxBst < MAX_BST && t.bst(pool.maxBst)]
    .filter(Boolean)
    .join(" · ");
}
