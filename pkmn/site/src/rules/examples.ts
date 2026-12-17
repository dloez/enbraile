import type { BstWindow, SeriesSettings } from "../../shared/series-settings";
import { fightTotals, GYMS } from "../../shared/series-settings";

export type ExampleMon = { name: string; total: number; top: number };

export const MONS: readonly ExampleMon[] = [
  { name: "Pidgey", total: 251, top: 479 },
  { name: "Slakoth", total: 280, top: 670 },
  { name: "Growlithe", total: 350, top: 555 },
  { name: "Haunter", total: 405, top: 500 },
  { name: "Metang", total: 420, top: 600 },
  { name: "Raichu", total: 485, top: 485 },
  { name: "Gengar", total: 500, top: 500 },
  { name: "Lucario", total: 525, top: 525 },
  { name: "Milotic", total: 540, top: 540 },
  { name: "Arcanine", total: 555, top: 555 },
  { name: "Zapdos", total: 580, top: 580 },
  { name: "Dragonite", total: 600, top: 600 },
  { name: "Slaking", total: 670, top: 670 },
];

const EVOLUTIONS: readonly { from: ExampleMon; to: ExampleMon }[] = [
  { from: { name: "Growlithe", total: 350, top: 555 }, to: { name: "Arcanine", total: 555, top: 555 } },
  { from: { name: "Metang", total: 420, top: 600 }, to: { name: "Metagross", total: 600, top: 600 } },
  { from: { name: "Haunter", total: 405, top: 500 }, to: { name: "Gengar", total: 500, top: 500 } },
];

const STRONG: readonly ExampleMon[] = [
  { name: "Zapdos", total: 580, top: 580 },
  { name: "Dragonite", total: 600, top: 600 },
  { name: "Suicune", total: 580, top: 580 },
  { name: "Salamence", total: 600, top: 600 },
  { name: "Volcarona", total: 550, top: 550 },
  { name: "Cresselia", total: 600, top: 600 },
];

export function windowAt(windows: readonly BstWindow[], badges: number): BstWindow {
  return windows.findLast((window) => window.badges <= badges) ?? windows[0]!;
}

export type OutReason = "banned" | "family" | "low" | "high";

export function outReason(settings: SeriesSettings, badges: number, mon: ExampleMon): OutReason | null {
  if (mon.total > settings.catchMax) return "banned";
  if (mon.top > settings.catchMax) return "family";
  const window = windowAt(settings.windows, badges);
  if (mon.total < window.min) return "low";
  return mon.total > window.max ? "high" : null;
}

export function familyOut(settings: SeriesSettings): { small: ExampleMon; last: ExampleMon } | null {
  const pairs = [
    { small: { name: "Slakoth", total: 280, top: 670 }, last: { name: "Slaking", total: 670, top: 670 } },
    { small: { name: "Larvitar", total: 300, top: 600 }, last: { name: "Tyranitar", total: 600, top: 600 } },
  ];
  return pairs.find((pair) => pair.small.total <= settings.catchMax && pair.last.total > settings.catchMax) ?? null;
}

const isStrong = (settings: SeriesSettings, mon: ExampleMon) => mon.total >= settings.strongFrom && mon.total <= settings.catchMax;

export type StrongExample = { held: ExampleMon[]; from: ExampleMon; to: ExampleMon; plain: ExampleMon | null };

export function strongExample(settings: SeriesSettings): StrongExample | null {
  const evolution = EVOLUTIONS.find((pair) => !isStrong(settings, pair.from) && isStrong(settings, pair.to));
  if (!evolution || settings.strongPerTeam < 1) return null;
  const held = STRONG.filter((mon) => isStrong(settings, mon) && mon.name !== evolution.to.name).slice(0, settings.strongPerTeam);
  if (held.length < settings.strongPerTeam) return null;
  return { held, ...evolution, plain: MONS.findLast((mon) => mon.total < settings.strongFrom && mon.top === mon.total) ?? null };
}

export type Kind = "wild" | "egg";

export function shinyRaw(settings: SeriesSettings, kind: Kind, steps: number): number {
  const [base, rise, best, on] =
    kind === "wild"
      ? [settings.wildShinyBase, settings.wildShinyRise, settings.wildShinyMax, settings.wildShinyRiseOn]
      : [settings.eggShinyBase, settings.eggShinyRise, settings.eggShinyMax, settings.eggShinyRiseOn];
  return on ? Math.min(base + rise * steps, Math.max(best, base)) : base;
}

export const STRETCH = { deaths: 2, trainers: 20, miniBosses: 1 } as const;

const cents = (value: number) => Math.round(value * 100) / 100;

export function stretchScore(settings: SeriesSettings): { lost: number; won: number; boss: number; score: number } {
  const lost = cents(Math.min(STRETCH.deaths, settings.stretchDeathsMax) * settings.stretchDeath);
  const won = cents(STRETCH.trainers * settings.storyTrainer);
  const boss = cents(STRETCH.miniBosses * settings.miniBoss);
  return { lost, won, boss, score: cents(settings.stretchPoints - lost + won + boss) };
}

export const FINALE = { deaths: 4, more: 2 } as const;

export function finaleScore(settings: SeriesSettings): { won: number; lost: number; score: number } {
  const won = fightTotals(settings.leagueFights).at(-1) ?? 0;
  const lost = Math.min(FINALE.deaths + FINALE.more, settings.leagueDeathsMax) * settings.leagueDeath;
  return { won, lost, score: won - lost };
}

export function finaleTries(settings: SeriesSettings): { four: number; five: number; two: number; all: number } {
  const totals = fightTotals(settings.leagueFights);
  const [four, five, seven] = [totals[3]!, totals[4]!, totals[6]!];
  return { four, five, two: cents(seven - five), all: seven };
}

export const BADGES = Array.from({ length: GYMS + 1 }, (_, badges) => badges);
