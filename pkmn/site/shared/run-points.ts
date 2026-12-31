import * as z from "zod";
import { TOURNAMENT_PC_KIND, type FeedEvent, type SeriesEventOf } from "./feed.js";
import { gameMarkOf } from "./older-save.js";
import { FIRST_BLOCK_FIGHTS, GYMS, LEAGUE_FIGHTS, type SeriesSettings } from "./series-settings.js";
import { evTrainer, gymTrainer, outsideLocke, trainerExpired, trainerKey } from "./trainer-stretches.js";

export const STRETCHES = GYMS + 1;

export const LEAGUE_TRAINERS = ["ALTOMANDOF1", "ALTOMANDOF2", "ALTOMANDOF3", "ALTOMANDOF4", "MALVOFINAL", "ALCAFINAL1", "ALCAFINAL2", "ALCAFINAL3"] as const;

export const RUN_EVENT_KINDS = ["death", "blackout", "gym", "trainer", "arma", "league", "credits", TOURNAMENT_PC_KIND] as const;

const LEADER = /^LIDER\d+R?$/;

export const runStretch = z.object({ points: z.number(), deaths: z.int(), trainers: z.int(), miniBosses: z.int(), blackouts: z.int() });

export const runPoints = z.object({
  total: z.number(),
  deaths: z.int(),
  thresholdReached: z.boolean(),
  stretches: z.array(runStretch),
  league: z.object({ points: z.number(), firstBlock: z.int(), secondBlock: z.int(), fell: z.boolean(), deaths: z.int() }).nullable(),
});

export type RunPoints = z.infer<typeof runPoints>;

export type RunEvent = { id: string; at: Date; event: SeriesEventOf | FeedEvent; uncounted: boolean };

export function storyTrainer(type: string): boolean {
  return !LEADER.test(type) && !(LEAGUE_TRAINERS as readonly string[]).includes(type);
}

export function runOrder(a: RunEvent, b: RunEvent): number {
  const byTime = a.at.getTime() - b.at.getTime();
  if (byTime !== 0) return byTime;
  const sa = gameMarkOf(a.id)?.count ?? null;
  const sb = gameMarkOf(b.id)?.count ?? null;
  if (sa !== null && sb !== null && sa !== sb) return sa - sb;
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}

const hundredths = (weight: number) => Math.round(weight * 100);

const points = (h: number) => h / 100;

type Stretch = { deaths: number; counted: number; cost: number; trainers: number; miniBosses: number; blackouts: number };

export function runPointsOf(events: readonly RunEvent[], settings: SeriesSettings): RunPoints {
  const ordered = events.toSorted(runOrder);
  const stretches: Stretch[] = Array.from({ length: STRETCHES }, () => ({ deaths: 0, counted: 0, cost: 0, trainers: 0, miniBosses: 0, blackouts: 0 }));
  const bosses = new Set(settings.miniBosses);
  const beaten = new Set<string>();
  const bossesBeaten = new Set<string>();
  const threshold = settings.deathThreshold;
  let open = 0;
  let inLeague = false;
  let deaths = 0;
  let league = { deaths: 0, counted: 0, cost: 0, firstBlock: 0, secondBlock: 0 };
  let firstTry = new Set<number>();
  let secondTry = new Set<number>();
  const lost = new Set<number>();

  const deathCost = (under: number) => (threshold === 0 || deaths <= threshold ? under : hundredths(settings.deathAfterThreshold));
  const closeTo = (stretches: number) => {
    open = Math.max(open, Math.min(stretches, STRETCHES));
  };

  for (const { event, uncounted } of ordered) {
    if (event.kind === "credits" || event.kind === TOURNAMENT_PC_KIND) break;
    switch (event.kind) {
      case "death": {
        if (uncounted) break;
        deaths++;
        if (!inLeague) {
          const stretch = stretches[open]!;
          stretch.deaths++;
          if (stretch.counted < settings.stretchDeathsMax) {
            stretch.counted++;
            stretch.cost += deathCost(hundredths(settings.stretchDeath));
          }
        } else {
          league.deaths++;
          if (league.counted < settings.leagueDeathsMax) {
            league.counted++;
            league.cost += deathCost(hundredths(settings.leagueDeath));
          }
        }
        break;
      }
      case "blackout":
        if (!inLeague && !event.data.league) stretches[open]!.blackouts++;
        break;
      case "gym":
        if (!inLeague) closeTo(Math.min(event.data.badge, GYMS));
        break;
      case "trainer": {
        if (inLeague) break;
        const { type, name, party } = event.data;
        if (outsideLocke(type, name, party) || evTrainer(type, name, party) || gymTrainer(type, name, party) || trainerExpired(type, name, party, open)) break;
        const key = trainerKey(type, name, party);
        if (!beaten.has(key)) {
          beaten.add(key);
          if (storyTrainer(type)) stretches[open]!.trainers++;
        }
        if (bosses.has(type) && !bossesBeaten.has(type)) {
          bossesBeaten.add(type);
          stretches[open]!.miniBosses++;
        }
        break;
      }
      case "arma":
        closeTo(STRETCHES);
        inLeague = true;
        firstTry = new Set();
        break;
      case "league": {
        if (!inLeague) break;
        const { fight, block, won } = event.data;
        if (!won) lost.add(fight);
        if (block === 1) {
          if (won) {
            firstTry.add(fight);
            league = { ...league, firstBlock: Math.max(league.firstBlock, Math.min(firstTry.size, FIRST_BLOCK_FIGHTS)) };
          } else firstTry = new Set();
        } else if (won) {
          secondTry.add(fight);
          league = { ...league, secondBlock: Math.max(league.secondBlock, Math.min(secondTry.size, LEAGUE_FIGHTS - FIRST_BLOCK_FIGHTS)) };
        } else secondTry = new Set();
        break;
      }
    }
  }

  const closed = stretches.slice(0, open).map((stretch) => {
    const h =
      hundredths(settings.stretchPoints) -
      stretch.cost +
      stretch.trainers * hundredths(settings.storyTrainer) +
      stretch.miniBosses * hundredths(settings.miniBoss) -
      stretch.blackouts * hundredths(settings.blackout);
    return { h, stretch };
  });
  const won = league.firstBlock + (league.firstBlock === FIRST_BLOCK_FIGHTS ? league.secondBlock : 0);
  const leagueH = inLeague ? settings.leagueFights.slice(0, won).reduce((sum, weight) => sum + hundredths(weight), 0) - league.cost : 0;
  const thresholdReached = threshold > 0 && deaths >= threshold;
  const total = closed.reduce((sum, { h }) => sum + h, 0) + leagueH - (thresholdReached ? hundredths(settings.deathThresholdPenalty) : 0);
  return {
    total: points(total),
    deaths,
    thresholdReached,
    stretches: closed.map(({ h, stretch }) => ({ points: points(h), deaths: stretch.deaths, trainers: stretch.trainers, miniBosses: stretch.miniBosses, blackouts: stretch.blackouts })),
    league: inLeague ? { points: points(leagueH), firstBlock: league.firstBlock, secondBlock: league.firstBlock === FIRST_BLOCK_FIGHTS ? league.secondBlock : 0, fell: lost.has(won + 1), deaths: league.deaths } : null,
  };
}
