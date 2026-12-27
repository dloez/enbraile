import * as z from "zod";
import { messages } from "./i18n.js";
import { STANDINGS, type Standing } from "./mon.js";

export const FORBIDDEN = "forbidden";

export const RESTRICTED = "restricted";

export const UNTAGGED = "untagged";

export const DEFAULT_TAGS = [
  ...STANDINGS,
  "useless",
  "physical-sweeper",
  "special-sweeper",
  "physical-wall",
  "special-wall",
  "revenge-killer",
  "lead",
  "anti-lead",
  "hazard-setter",
  "hazard-removal",
  "pivot",
  "support",
] as const;

export type DefaultTag = (typeof DEFAULT_TAGS)[number];

const labels = messages({
  en: {
    forbidden: "Forbidden",
    restricted: "Restricted",
    useless: "Useless",
    "physical-sweeper": "Physical sweeper",
    "special-sweeper": "Special sweeper",
    "physical-wall": "Physical wall",
    "special-wall": "Special wall",
    "revenge-killer": "Revenge killer",
    lead: "Lead",
    "anti-lead": "Anti-lead",
    "hazard-setter": "Hazard setter",
    "hazard-removal": "Hazard removal",
    pivot: "Pivot",
    support: "Support",
  },
  es: {
    forbidden: "Prohibido",
    restricted: "Restringido",
    useless: "Inútil",
    "physical-sweeper": "Barredor físico",
    "special-sweeper": "Barredor especial",
    "physical-wall": "Muro físico",
    "special-wall": "Muro especial",
    "revenge-killer": "Rematador",
    lead: "Abridor",
    "anti-lead": "Anti-abridor",
    "hazard-setter": "Colocador de trampas",
    "hazard-removal": "Quitatrampas",
    pivot: "Pivote",
    support: "Apoyo",
  },
});

export const TAG_NAME_MAX = 30;

export const MAX_TAGS = 40;

export const tagName = z.string().trim().min(1).max(TAG_NAME_MAX);

const tagId = z.string().min(1).max(64);

export const tagList = z
  .array(tagId)
  .max(MAX_TAGS)
  .transform((ids) => [...new Set(ids)]);

export const customTag = z.object({ id: z.string(), name: z.string() });

export const tagsPage = z.object({
  custom: z.array(customTag),
  pokemon: z.record(z.string(), z.array(z.string())),
});

export const newTagInput = z.object({ name: tagName });

export const pokemonTagsInput = z.object({ key: z.string().min(1).max(200), tags: tagList });

export const tagMade = z.object({ id: z.string() });

export type CustomTag = z.infer<typeof customTag>;

export type TagsPage = z.infer<typeof tagsPage>;

export function isDefaultTag(id: string): id is DefaultTag {
  return (DEFAULT_TAGS as readonly string[]).includes(id);
}

export function tagLabel(id: string, custom: readonly CustomTag[]): string | null {
  if (isDefaultTag(id)) return labels[id];
  return custom.find((tag) => tag.id === id)?.name ?? null;
}

export function pokemonKey(player: string, snapshot: string, mon: { personalId: number | null; index: number }): string {
  return mon.personalId !== null ? `mon:${player}:${mon.personalId}` : `snap:${snapshot}:${mon.index}`;
}

export function speciesKey(species: string): string {
  return `species:${species}`;
}

export function withStanding(tags: readonly string[], standing: Standing): string[] {
  const isStanding = (tag: string) => (STANDINGS as readonly string[]).includes(tag);
  return [...STANDINGS.filter((one) => one === standing || tags.includes(one)), ...tags.filter((tag) => !isStanding(tag))];
}

export function hasAll(tags: readonly string[], wanted: readonly string[]): boolean {
  return wanted.every((tag) => tags.includes(tag));
}
