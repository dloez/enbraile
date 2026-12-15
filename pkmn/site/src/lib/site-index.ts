import { api } from "@/lib/api";
import { fold } from "@/lib/search-rank";
import { lang, messages } from "../../shared/i18n";
import { seriesBannerList, seriesPage } from "../../shared/series";
import { teamList } from "../../shared/team";

export type SiteKind = "series" | "page" | "trainer" | "team" | "who" | "learns";

export type SiteHit = { key: string; kind: SiteKind; name: string; alt: string | null; href: string; keys: string[] };

export type SiteIndex = { hits: SiteHit[]; running: number | null };

const t = messages({
  en: { series: (n: number) => `Series ${n}`, league: "League", search: "Abilities & moves", items: "Items", pc: "Your PC", teamOf: (name: string) => `${name}'s team`, trainerIn: (n: number) => `Trainer · Series ${n}` },
  es: { series: (n: number) => `Serie ${n}`, league: "Liga", search: "Habilidades y movimientos", items: "Objetos", pc: "Tu PC", teamOf: (name: string) => `Equipo de ${name}`, trainerIn: (n: number) => `Entrenador · Serie ${n}` },
});

const PAGE_WORDS = {
  league: ["league", "liga", "standings", "clasificacion", "matchday", "jornada", "cup", "copa"],
  items: ["items", "objetos", "item balls", "hidden items", "objetos ocultos", "where items are", "donde estan los objetos", "atlas"],
  search: ["abilities", "habilidades", "ability search", "buscar habilidades", "moves", "movimientos", "move search", "buscar movimientos", "who learns", "quien aprende"],
  pc: ["pc", "your pc", "tu pc", "boxes", "cajas"],
};

const hit = (key: string, kind: SiteKind, name: string, alt: string | null, href: string, words: readonly string[] = []): SiteHit => ({
  key,
  kind,
  name,
  alt,
  href,
  keys: [...new Set([name, ...words].map(fold))],
});

export async function loadSiteIndex(me: string | null): Promise<SiteIndex> {
  const [series, teams] = await Promise.all([api("/series", seriesBannerList).catch(() => []), api("/teams", teamList).catch(() => [])]);
  const running = series.find((s) => s.state === "running")?.number ?? null;
  const hits: SiteHit[] = [];
  for (const s of series) {
    hits.push(hit(`series:${s.number}`, "series", s.name, s.game, `/series/${s.number}`, [t.series(s.number), `series ${s.number}`, `serie ${s.number}`]));
  }
  if (running !== null) {
    const page = await api(`/series/${running}`, seriesPage).catch(() => null);
    hits.push(hit("page:league", "page", t.league, t.series(running), `/series/${running}/league`, PAGE_WORDS.league));
    hits.push(hit("page:search", "page", t.search, t.series(running), `/series/${running}/search`, PAGE_WORDS.search));
    if (page?.itemMaps) hits.push(hit("page:items", "page", t.items, t.series(running), `/series/${running}/items`, PAGE_WORDS.items));
    if (me) hits.push(hit("page:pc", "page", t.pc, t.series(running), `/players/${me}/series/${running}/pc`, PAGE_WORDS.pc));
    for (const trainer of page?.trainers ?? []) {
      hits.push(hit(`trainer:${trainer.id}`, "trainer", trainer.name, t.trainerIn(running), `/players/${trainer.id}`));
    }
  }
  for (const team of teams) {
    hits.push(hit(`team:${team.id}`, "team", team.name, team.owner.id === me ? null : t.teamOf(team.owner.name), `/teams/${team.id}`, [team.owner.name]));
  }
  return { hits, running };
}

export const whoLabel = (ability: string, series: number) =>
  lang === "es" ? `Quién tiene ${ability} · Serie ${series}` : `Who has ${ability} · Series ${series}`;

export const learnsLabel = (move: string, series: number) =>
  lang === "es" ? `Quién aprende ${move} · Serie ${series}` : `Who learns ${move} · Series ${series}`;
