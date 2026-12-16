import * as z from "zod";

export const QUESTION_SECONDS = 20;

export const MAX_QUESTIONS = 12;

const HIGH_LEVEL = 50;

export const AWARD_KEYS = ["reaper", "untouchable", "grinder", "speedrun", "collector", "tycoon", "warlord", "blackout"] as const;

export type AwardKey = (typeof AWARD_KEYS)[number];

export const CHAPTERS = ["journey", "round", "fallen", "awards", "lightning", "final", "next"] as const;

export const POLLS = {
  generations: 3,
  abilities: 3,
  natures: 3,
  moves: 3,
  legendaries: 3,
  shinies: 3,
  fainted: 3,
  gymRewards: 2,
  terastal: 2,
  mega: 2,
  league: 2,
  tournament: 2,
  format: 2,
  sheets: 2,
  rivalPc: 3,
} as const;

export type PollKey = keyof typeof POLLS;

export const POLL_KEYS = Object.keys(POLLS) as PollKey[];

export const SURVEY_SECONDS = 90;

export type Chapter = (typeof CHAPTERS)[number];

const named = z.object({ name: z.string(), value: z.number() });

export const wrappedSlide = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("intro"), trainers: z.int() }),
  z.object({ kind: z.literal("hours"), seconds: z.number(), best: named }),
  z.object({ kind: z.literal("battles"), won: z.int(), lost: z.int(), blackouts: z.int() }),
  z.object({ kind: z.literal("grave"), count: z.int(), names: z.array(z.string()), sprites: z.array(z.string()), worst: named }),
  z.object({
    kind: z.literal("memorial"),
    trainers: z.array(
      z.object({
        name: z.string(),
        count: z.int(),
        fallen: z.array(z.object({ name: z.string(), sprite: z.string().nullable(), nickname: z.string().nullable(), level: z.int().nullable() })),
      }),
    ),
  }),
  z.object({
    kind: z.literal("race"),
    metric: z.enum(["owned", "badges", "fainted"]),
    milestones: z.array(z.string()),
    rows: z.array(z.object({ name: z.string(), values: z.array(z.number()) })),
  }),
  z.object({ kind: z.literal("award"), key: z.enum(AWARD_KEYS), ranked: z.array(named) }),
  z.object({ kind: z.literal("awards"), awards: z.array(z.object({ key: z.enum(AWARD_KEYS), ranked: z.array(named) })) }),
  z.object({
    kind: z.literal("league"),
    podium: z.array(z.object({ name: z.string(), wins: z.int(), losses: z.int(), points: z.number() })),
    champion: z.string().nullable(),
    final: z.object({ a: z.string(), b: z.string() }).nullable(),
  }),
  z.object({ kind: z.literal("chapter"), chapter: z.enum(CHAPTERS), number: z.int() }),
  z.object({ kind: z.literal("standings") }),
  z.object({ kind: z.literal("outro"), trainers: z.int() }),
]);

export type WrappedSlide = z.infer<typeof wrappedSlide>;

export type SlideKind = WrappedSlide["kind"];

export const wrappedPage = z.object({ slides: z.array(wrappedSlide) });

export type WrappedPage = z.infer<typeof wrappedPage>;

export const QUESTION_TYPES = [
  "firstFallen",
  "deadliestStretch",
  "grindStretch",
  "wildWins",
  "favouriteBall",
  "oldestCatch",
  "biggestGrowth",
  "happiest",
  "mints",
  "popularMove",
  "fallenType",
  "fallenHigh",
] as const;

export type QuestionType = (typeof QUESTION_TYPES)[number];

export const quizOption = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("trainer"), name: z.string() }),
  z.object({ kind: z.literal("mon"), name: z.string(), sprite: z.string().nullable(), trainer: z.string() }),
  z.object({ kind: z.literal("text"), text: z.string() }),
  z.object({ kind: z.literal("type"), type: z.string() }),
]);

export type QuizOption = z.infer<typeof quizOption>;

export const quizQuestion = z.object({
  type: z.enum(QUESTION_TYPES),
  params: z.record(z.string(), z.string()),
  options: z.array(quizOption).min(2).max(4),
});

export type QuizQuestion = z.infer<typeof quizQuestion>;

export type Finalist = { id: string; name: string };

export type QuizStep = { kind: "slide"; slide: WrappedSlide } | { kind: "question"; question: QuizQuestion; answer: number } | { kind: "bet"; a: Finalist; b: Finalist } | { kind: "survey" };



export const QUIZ_PHASES = ["lobby", "live", "final"] as const;

export const quizPhase = z.enum(QUIZ_PHASES);

export const BET_SECONDS = 30;

export const BET_SCORES = [
  [2, 0],
  [2, 1],
  [1, 2],
  [0, 2],
] as const;

const finalist = z.object({ id: z.string(), name: z.string() });

export const quizBet = z.object({
  a: finalist,
  b: finalist,
  live: z.boolean(),
  closed: z.boolean(),
  closesIn: z.number(),
  canBet: z.boolean(),
  mine: z.int().nullable(),
  placed: z.int(),
  counts: z.array(z.int()).nullable(),
  voters: z.array(z.array(z.string())).nullable(),
  result: z.object({ a: z.int(), b: z.int() }).nullable(),
  called: z.array(z.string()).nullable(),
});

export type QuizBet = z.infer<typeof quizBet>;

export const quizSurvey = z.object({
  closed: z.boolean(),
  closesIn: z.number(),
  canVote: z.boolean(),
  mine: z.record(z.string(), z.int()),
  done: z.int(),
});

export type QuizSurvey = z.infer<typeof quizSurvey>;

export const quizState = z.object({
  unlocked: z.boolean(),
  canHost: z.boolean(),
  lastRank: z.array(z.object({ name: z.string(), points: z.int() })).nullable(),
  lastBet: quizBet.nullable(),
  session: z
    .object({
      id: z.string(),
      host: z.boolean(),
      hostName: z.string(),
      phase: quizPhase,
      step: z.int(),
      closed: z.boolean(),
      steps: z.int(),
      questions: z.int(),
      asked: z.int(),
      joined: z.boolean(),
      you: z.string().nullable(),
      canJoin: z.boolean(),
      players: z.array(z.object({ id: z.string(), name: z.string(), points: z.int(), gained: z.int().nullable() })),
      question: z
        .object({
          question: quizQuestion,
          closesIn: z.number(),
          closed: z.boolean(),
          answered: z.int(),
          mine: z.int().nullable(),
          answer: z.int().nullable(),
          counts: z.array(z.int()).nullable(),
          gained: z.int().nullable(),
        })
        .nullable(),
      slide: wrappedSlide.nullable(),
      bet: quizBet.nullable(),
      survey: quizSurvey.nullable(),
      polls: z.array(z.object({ poll: z.enum(POLL_KEYS as [PollKey, ...PollKey[]]), counts: z.array(z.int()) })).nullable(),
    })
    .nullable(),
});

export type QuizState = z.infer<typeof quizState>;

export const quizClock = z.object({ clock: z.string() });

export type QuizClock = z.infer<typeof quizClock>;

export const answerInput = z.object({ step: z.int().min(0), choice: z.int().min(0).max(3) });

export const voteInput = z.object({ step: z.int().min(0), poll: z.enum(POLL_KEYS as [PollKey, ...PollKey[]]), choice: z.int().min(0).max(2) });

export const betInput = z.object({ step: z.int().min(0), choice: z.int().min(0).max(BET_SCORES.length - 1) });



export const advanceInput = z.object({ step: z.int().min(-1), closed: z.boolean() });

export type RunStats = {
  playTime: number | null;
  money: number | null;
  owned: number | null;
  badges: number;
  trainerBattlesWon: number | null;
  trainerBattlesLost: number | null;
  wildBattlesWon: number | null;
  blackouts: number | null;
  fainted: number;
};

export type FactMon = {
  name: string;
  sprite: string | null;
  nickname: string | null;
  level: number | null;
  caughtLevel: number | null;
  caughtAt: number | null;
  ball: string | null;
  happiness: number | null;
  minted: boolean;
  moves: string[];
};

export type Fallen = { name: string; sprite: string | null; nickname: string | null; level: number | null; to: string; types: string[] };

export type TrainerFacts = {
  id: string;
  name: string;
  columns: (RunStats | null)[];
  fallen: Fallen[];
  mons: FactMon[];
  bag: Record<string, number>;
};

export type Facts = {
  milestones: string[];
  road: string[];
  trainers: TrainerFacts[];
  league: { podium: { name: string; wins: number; losses: number; points: number }[]; champion: string | null; final: { a: string; b: string } | null } | null;
  final: { a: Finalist; b: Finalist } | null;
};

export function scoreOf(correct: boolean, elapsedMs: number): number {
  if (!correct) return 0;
  return Math.round(500 + 500 * Math.max(0, 1 - elapsedMs / (QUESTION_SECONDS * 1000)));
}

function rngOf(seed: string): () => number {
  let h = 1779033703;
  for (const char of seed) h = Math.imul(h ^ char.charCodeAt(0), 3432918353);
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

function shuffle<T>(items: readonly T[], rng: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

const lastOf = (trainer: TrainerFacts) => trainer.columns.findLast((c) => c !== null) ?? null;

const reach = (trainer: TrainerFacts) => trainer.columns.findLastIndex((c) => c !== null);

type Scored<T> = { item: T; value: number };

function pickWinner<T>(scored: Scored<T>[], rng: () => number, key: (item: T) => string): { options: T[]; answer: number } | null {
  const sorted = [...scored].sort((a, b) => b.value - a.value);
  if (sorted.length < 2 || sorted[0]!.value === sorted[1]!.value) return null;
  const seen = new Set<string>([key(sorted[0]!.item)]);
  const rest = shuffle(sorted.slice(1), rng).filter((s) => !seen.has(key(s.item)) && seen.add(key(s.item)));
  const options = shuffle([sorted[0]!.item, ...rest.slice(0, 3).map((s) => s.item)], rng);
  return { options, answer: options.indexOf(sorted[0]!.item) };
}

type Made = { topic: SlideKind; question: QuizQuestion; answer: number };

function trainerQuestion(type: QuestionType, topic: SlideKind, facts: Facts, value: (t: TrainerFacts) => number | null, rng: () => number, params: Record<string, string> = {}): Made | null {
  const scored = facts.trainers.flatMap((t) => {
    const v = value(t);
    return v === null ? [] : [{ item: t, value: v }];
  });
  if (scored.length < 2 || scored.every((s) => s.value === 0)) return null;
  const won = pickWinner(scored, rng, (t) => t.id);
  if (!won) return null;
  return { topic, question: { type, params, options: won.options.map((t) => ({ kind: "trainer", name: t.name })) }, answer: won.answer };
}

function monQuestion(type: QuestionType, topic: SlideKind, scored: Scored<{ mon: { name: string; sprite: string | null; nickname: string | null }; trainer: string }>[], rng: () => number): Made | null {
  const won = pickWinner(scored, rng, (m) => `${m.trainer}:${m.mon.nickname ?? m.mon.name}`);
  if (!won || won.options.length < 3) return null;
  return {
    topic,
    question: { type, params: {}, options: won.options.map((m) => ({ kind: "mon", name: m.mon.nickname ?? m.mon.name, sprite: m.mon.sprite, trainer: m.trainer })) },
    answer: won.answer,
  };
}

function textQuestion(type: QuestionType, topic: SlideKind, counts: Map<string, number>, rng: () => number): Made | null {
  const won = pickWinner(
    [...counts].map(([text, value]) => ({ item: text, value })),
    rng,
    (text) => text,
  );
  if (!won || won.options.length < 3) return null;
  return { topic, question: { type, params: {}, options: won.options.map((text) => ({ kind: "text", text })) }, answer: won.answer };
}

function tally<T>(items: Iterable<T>): Map<T, number> {
  const counts = new Map<T, number>();
  for (const item of items) counts.set(item, (counts.get(item) ?? 0) + 1);
  return counts;
}

export function questionsOf(facts: Facts, seed: string, label: { ball: (id: string) => string; item: (id: string) => string }): Made[] {
  const rng = rngOf(seed);
  const { trainers, milestones } = facts;
  const made: (Made | null)[] = [];

  const firsts = trainers.flatMap((t) => (t.fallen[0] && t.fallen.filter((f) => f.to === t.fallen[0]!.to).length === 1 ? [{ trainer: t, mon: t.fallen[0] }] : []));
  const firstNames = tally(firsts.map((f) => f.mon.nickname ?? f.mon.name));
  const unique = shuffle(
    firsts.filter((f) => firstNames.get(f.mon.nickname ?? f.mon.name) === 1),
    rng,
  )[0];
  if (unique && firsts.length >= 2) {
    const others = shuffle(
      trainers.filter((t) => t.id !== unique.trainer.id),
      rng,
    ).slice(0, 3);
    const options = shuffle([unique.trainer, ...others], rng);
    made.push({
      topic: "grave",
      question: { type: "firstFallen", params: { mon: unique.mon.nickname ?? unique.mon.name }, options: options.map((t) => ({ kind: "trainer", name: t.name })) },
      answer: options.indexOf(unique.trainer),
    });
  }

  const road = new Set(facts.road);
  const saved = milestones.filter((name, index) => road.has(name) && trainers.some((t) => t.columns[index]));
  const deaths = new Map(saved.map((name) => [name, 0]));
  for (const t of trainers) for (const f of t.fallen) if (deaths.has(f.to)) deaths.set(f.to, deaths.get(f.to)! + 1);
  made.push(textQuestion("deadliestStretch", "grave", deaths, rng));

  const types = tally(trainers.flatMap((t) => t.fallen.flatMap((f) => f.types)));
  const typeWon = pickWinner(
    [...types].map(([type, value]) => ({ item: type, value })),
    rng,
    (type) => type,
  );
  if (typeWon && typeWon.options.length >= 3) {
    made.push({ topic: "grave", question: { type: "fallenType", params: {}, options: typeWon.options.map((type) => ({ kind: "type", type })) }, answer: typeWon.answer });
  }

  made.push(trainerQuestion("fallenHigh", "grave", facts, (t) => t.fallen.filter((f) => (f.level ?? 0) >= HIGH_LEVEL).length, rng, { level: String(HIGH_LEVEL) }));

  const pairs: [number, number][] = [];
  for (let a = 0; a < milestones.length; a++)
    for (let b = a + 1; b < milestones.length; b++) if (trainers.filter((t) => t.columns[a]?.playTime != null && t.columns[b]?.playTime != null).length >= 2) pairs.push([a, b]);
  for (const [a, b] of shuffle(pairs, rng)) {
    const asked = trainerQuestion(
      "grindStretch",
      "hours",
      facts,
      (t) => {
        const from = t.columns[a]?.playTime;
        const to = t.columns[b]?.playTime;
        return from == null || to == null ? null : to - from;
      },
      rng,
      { from: milestones[a]!, to: milestones[b]! },
    );
    if (asked) {
      made.push(asked);
      break;
    }
  }

  made.push(trainerQuestion("wildWins", "battles", facts, (t) => lastOf(t)?.wildBattlesWon ?? null, rng));

  const allMons = trainers.flatMap((t) => t.mons.map((mon) => ({ mon, trainer: t.name })));
  made.push(textQuestion("favouriteBall", "race", tally(allMons.flatMap((m) => (m.mon.ball ? [label.ball(m.mon.ball)] : []))), rng));

  made.push(
    monQuestion(
      "oldestCatch",
      "race",
      allMons.flatMap((m) => (m.mon.caughtAt === null ? [] : [{ item: m, value: -m.mon.caughtAt }])),
      rng,
    ),
  );

  made.push(
    monQuestion(
      "biggestGrowth",
      "award",
      allMons.flatMap((m) => (m.mon.level === null || m.mon.caughtLevel === null ? [] : [{ item: m, value: m.mon.level - m.mon.caughtLevel }])),
      rng,
    ),
  );

  made.push(trainerQuestion("happiest", "award", facts, (t) => t.mons.filter((m) => (m.happiness ?? 0) >= 255).length, rng));

  made.push(trainerQuestion("mints", "award", facts, (t) => t.mons.filter((m) => m.minted).length, rng));

  made.push(textQuestion("popularMove", "league", tally(allMons.flatMap((m) => m.mon.moves)), rng));

  return made.filter((m): m is Made => m !== null).slice(0, MAX_QUESTIONS);
}

const AWARDS: { key: AwardKey; value: (r: RunStats) => number | null; low?: boolean }[] = [
  { key: "reaper", value: (r) => r.fainted },
  { key: "untouchable", value: (r) => r.fainted, low: true },
  { key: "grinder", value: (r) => r.playTime },
  { key: "speedrun", value: (r) => r.playTime, low: true },
  { key: "collector", value: (r) => r.owned },
  { key: "tycoon", value: (r) => r.money },
  { key: "warlord", value: (r) => r.trainerBattlesWon },
  { key: "blackout", value: (r) => r.blackouts },
];

function ranked(trainers: TrainerFacts[], of: (r: RunStats) => number | null) {
  return trainers
    .flatMap((t) => {
      const last = lastOf(t);
      const value = last ? of(last) : null;
      return value === null ? [] : [{ name: t.name, value }];
    })
    .sort((a, b) => b.value - a.value);
}

const total = (trainers: TrainerFacts[], of: (r: RunStats) => number | null) => trainers.reduce((all, t) => all + (lastOf(t) ? (of(lastOf(t)!) ?? 0) : 0), 0);

export function slidesOf(facts: Facts, seed: string): WrappedSlide[] {
  const rng = rngOf(`${seed}:slides`);
  const { trainers, milestones } = facts;
  const slides: WrappedSlide[] = [{ kind: "intro", trainers: trainers.length }];
  const hours = total(trainers, (r) => r.playTime);
  if (hours > 0) slides.push({ kind: "hours", seconds: hours, best: ranked(trainers, (r) => r.playTime)[0]! });
  const won = total(trainers, (r) => r.trainerBattlesWon);
  if (won > 0) slides.push({ kind: "battles", won, lost: total(trainers, (r) => r.trainerBattlesLost), blackouts: total(trainers, (r) => r.blackouts) });
  const fallen = trainers.flatMap((t) => t.fallen);
  if (fallen.length > 0) {
    const worst = [...trainers].sort((a, b) => b.fallen.length - a.fallen.length)[0]!;
    slides.push({
      kind: "grave",
      count: fallen.length,
      names: shuffle(
        fallen.map((f) => f.nickname ?? f.name),
        rng,
      ),
      sprites: shuffle(
        fallen.flatMap((f) => (f.sprite ? [f.sprite] : [])),
        rng,
      ).slice(0, 48),
      worst: { name: worst.name, value: worst.fallen.length },
    });
    slides.push({
      kind: "memorial",
      trainers: trainers
        .filter((t) => t.fallen.length > 0)
        .map((t) => ({
          name: t.name,
          count: t.fallen.length,
          fallen: t.fallen
            .slice(1)
            .sort((a, b) => (b.level ?? 0) - (a.level ?? 0))
            .slice(0, MEMORIAL_PER_TRAINER)
            .map(({ name, sprite, nickname, level }) => ({ name, sprite, nickname, level })),
        })),
    });
  }
  const first = milestones.findIndex((_, index) => trainers.some((t) => t.columns[index]));
  const filled = milestones.filter((_, index) => trainers.some((t) => t.columns[index])).length;
  if (trainers.length > 1 && filled > 1) {
    const has = (metric: "owned" | "badges") => trainers.some((t) => t.columns.some((c) => (c?.[metric] ?? 0) > 0));
    const metric = has("owned") ? "owned" : has("badges") ? "badges" : "fainted";
    const valueAt = (t: TrainerFacts, index: number) => {
      for (let i = index; i >= 0; i--) {
        const record = t.columns[i];
        if (record) return record[metric] ?? 0;
      }
      return 0;
    };
    const stops = milestones.flatMap((_, index) => (index >= first && trainers.some((t) => t.columns[index]) ? [index] : []));
    slides.push({
      kind: "race",
      metric,
      milestones: stops.map((index) => milestones[index]!),
      rows: trainers.map((t) => ({ name: t.name, values: stops.map((index) => valueAt(t, index)) })),
    });
  }
  const furthest = Math.max(...trainers.map(reach));
  const finishers = trainers.filter((t) => reach(t) === furthest);
  for (const award of AWARDS) {
    if (award.low && finishers.length < 3) continue;
    const list = award.low ? ranked(finishers, award.value).reverse() : ranked(trainers, award.value);
    if (list.length < 2 || list[0]!.value === list[1]!.value || (!award.low && list[0]!.value === 0)) continue;
    slides.push({ kind: "award", key: award.key, ranked: list.slice(0, 3) });
  }
  if (facts.league) slides.push({ kind: "league", ...facts.league });
  slides.push({ kind: "outro", trainers: trainers.length });
  return slides;
}

const MEMORIAL_PER_TRAINER = 3;

const ROUND_TOPICS: SlideKind[] = ["hours", "battles", "race"];

const MAX_AWARDS = 4;

export function scriptOf(facts: Facts, seed: string, label: { ball: (id: string) => string; item: (id: string) => string }, live = true): QuizStep[] {
  const slides = slidesOf(facts, seed);
  const questions = live ? questionsOf(facts, seed, label) : [];
  const steps: QuizStep[] = [];
  let chapter = 0;
  const slide = (one: WrappedSlide) => steps.push({ kind: "slide", slide: one });
  const open = (name: Chapter) => slide({ kind: "chapter", chapter: name, number: ++chapter });
  const ask = (made: Made[]) => {
    for (const q of made) steps.push({ kind: "question", question: q.question, answer: q.answer });
  };
  const of = (kinds: SlideKind[]) => slides.filter((one) => kinds.includes(one.kind));
  const asked = new Set<Made>();
  const take = (pick: (q: Made) => boolean) => {
    const got = questions.filter((q) => !asked.has(q) && pick(q));
    for (const q of got) asked.add(q);
    return got;
  };

  slide(slides.find((one) => one.kind === "intro")!);
  const journey = of(ROUND_TOPICS);
  if (journey.length) {
    open("journey");
    journey.forEach(slide);
  }
  const round = take((q) => ROUND_TOPICS.includes(q.topic)).slice(0, 3);
  if (round.length) {
    open("round");
    ask(round);
  }
  const grave = of(["grave", "memorial"]);
  if (grave.length) {
    open("fallen");
    grave.forEach(slide);
    ask(take((q) => q.topic === "grave"));
  }
  const awards = slides.flatMap((one) => (one.kind === "award" ? [{ key: one.key, ranked: one.ranked }] : [])).slice(0, MAX_AWARDS);
  if (awards.length) {
    open("awards");
    slide({ kind: "awards", awards });
  }
  const lightning = take(() => true);
  if (lightning.length) {
    open("lightning");
    ask(lightning);
  }
  const league = of(["league"]);
  if (league.length) {
    open("final");
    league.forEach(slide);
    if (live && facts.final) steps.push({ kind: "bet", a: facts.final.a, b: facts.final.b });
  }
  if (live) {
    open("next");
    steps.push({ kind: "survey" });
  }
  slide(slides.find((one) => one.kind === "outro")!);
  return steps;
}
