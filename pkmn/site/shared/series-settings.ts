import * as z from "zod";
import { DRAW_ROWS, type DrawRow, STARTER_ROWS } from "./draw-totals.js";
import { GAME_ITEM, gameItem } from "./items.js";
import { messages, type Messages } from "./i18n.js";

export const SETTING_APPLIES = ["live", "newGame"] as const;

export type SettingApplies = (typeof SETTING_APPLIES)[number];

export const SETTING_GROUPS = ["nuzlocke", "randomizer", "trainers", "levelCaps", "shinies", "megas", "gymRewards", "shops", "tournament", "points"] as const;

export type SettingGroup = (typeof SETTING_GROUPS)[number];

export const GYMS = 12;

export const LEAGUE_FIGHTS = 8;

export const FIRST_BLOCK_FIGHTS = 5;

export const SHINY_SCALE = 65_536;

export const TRAINER_TYPE = /^[A-Z0-9_]{1,40}$/;

export const REWARD_DRAWS = ["egg", "megaStone", "mint", "tm"] as const;

export type RewardDraw = (typeof REWARD_DRAWS)[number];

export const REWARD_PARTS_MAX = 4;

export const REWARD_COUNT_MAX = 99;

export const GYM_REWARDS_MAX = 12;

export const rewardPart = z.union([z.strictObject({ item: z.string().regex(GAME_ITEM), count: z.int().min(1).max(REWARD_COUNT_MAX) }), z.strictObject({ draw: z.enum(REWARD_DRAWS) })]);

export type RewardPart = z.infer<typeof rewardPart>;

export type GymReward = { parts: RewardPart[]; from: number; until: number };

export function partKey(part: RewardPart): string {
  return "draw" in part ? `draw:${part.draw}` : `item:${part.item}`;
}

export function rewardInRange(reward: GymReward): boolean {
  return Number.isInteger(reward.from) && Number.isInteger(reward.until) && reward.from >= 1 && reward.from <= reward.until && reward.until <= GYMS;
}

const rewardParts = z
  .array(rewardPart)
  .max(REWARD_PARTS_MAX)
  .refine((parts) => new Set(parts.map(partKey)).size === parts.length);

const gymReward = z
  .strictObject({ parts: rewardParts.refine((parts) => parts.length > 0), from: z.int().min(1).max(GYMS), until: z.int().min(1).max(GYMS) })
  .refine((reward) => reward.from <= reward.until);

export const MART_BANS = ["healing", "battleItems", "vitamins", "mints", "megaStones"] as const;

export const CRAFTING_BANS = ["shinyPotion", "ivEvItems", "outsideRules", "mints", "megaStones"] as const;

type NumberMeta = { kind: "number"; min: number; max: number; step: number; of?: number; odds?: boolean };
type CheckMeta = { kind: "check" };
type CapsMeta = { kind: "caps"; max: number };
type FightsMeta = { kind: "fights"; max: number };
type WindowsMeta = { kind: "windows"; max: number };
type ChoicesMeta = { kind: "choices"; options: readonly string[] };

type ChoiceMeta = { kind: "choice"; options: readonly string[] };
type TrainersMeta = { kind: "trainers"; max: number };
type RewardsMeta = { kind: "rewards"; max: number };
type FightRewardsMeta = { kind: "fightRewards" };

export type SettingMeta = { group: SettingGroup; applies: SettingApplies } & (NumberMeta | CheckMeta | CapsMeta | WindowsMeta | ChoicesMeta | ChoiceMeta | TrainersMeta | RewardsMeta | FightRewardsMeta | FightsMeta);

const count = (max: number): NumberMeta => ({ kind: "number", min: 0, max, step: 1 });
const shiny: NumberMeta = { kind: "number", min: 0, max: SHINY_SCALE, step: 1, of: SHINY_SCALE };
const odds: NumberMeta = { ...shiny, odds: true };
const weight = (step = 1): NumberMeta => ({ kind: "number", min: 0, max: 1000, step });
const check: CheckMeta = { kind: "check" };

export const LEARNABLE_MOVES = ["any", "cap"] as const;

export type LearnableMoves = (typeof LEARNABLE_MOVES)[number];

export const LEVEL_CAP_RULES = ["official", "leader", "custom"] as const;

export type LevelCapRule = (typeof LEVEL_CAP_RULES)[number];

export const SETTING_META = {
  deathThreshold: { group: "nuzlocke", applies: "live", ...count(999) },
  noCapturesAfterCredits: { group: "nuzlocke", applies: "live", ...check },
  windows: { group: "randomizer", applies: "live", kind: "windows", max: 800 },
  catchMax: { group: "randomizer", applies: "live", ...count(800) },
  strongFrom: { group: "randomizer", applies: "live", ...count(800) },
  strongPerTeam: { group: "randomizer", applies: "live", ...count(6) },
  trainersFrom: { group: "trainers", applies: "live", ...count(GYMS) },
  trainerRandomMoves: { group: "trainers", applies: "live", ...check },
  trainerOwnTypeOdds: { group: "trainers", applies: "live", ...count(100) },
  trainerLowPower: { group: "trainers", applies: "live", ...count(250) },
  trainerLowPowerUntil: { group: "trainers", applies: "live", ...count(100) },
  trainerNoWeakFrom: { group: "trainers", applies: "live", ...count(100) },
  trainerOwnType: { group: "trainers", applies: "live", ...count(4) },
  bossOwnType: { group: "trainers", applies: "live", ...count(4) },
  finaleOwnType: { group: "trainers", applies: "live", ...count(4) },
  trainerSmart: { group: "trainers", applies: "live", ...check },
  trainerCut: { group: "trainers", applies: "live", ...count(99) },
  bossCut: { group: "trainers", applies: "live", ...count(99) },
  finaleCut: { group: "trainers", applies: "live", ...count(99) },
  levelCapRule: { group: "levelCaps", applies: "live", kind: "choice", options: LEVEL_CAP_RULES },
  levelCaps: { group: "levelCaps", applies: "live", kind: "caps", max: 100 },
  learnableMoves: { group: "levelCaps", applies: "live", kind: "choice", options: LEARNABLE_MOVES },
  wildShinyBase: { group: "shinies", applies: "live", ...odds },
  wildShinyRiseOn: { group: "shinies", applies: "live", ...check },
  wildShinyRise: { group: "shinies", applies: "live", ...shiny },
  wildShinyMax: { group: "shinies", applies: "live", ...odds },
  eggShinyBase: { group: "shinies", applies: "live", ...odds },
  eggShinyRiseOn: { group: "shinies", applies: "live", ...check },
  eggShinyRise: { group: "shinies", applies: "live", ...shiny },
  eggShinyMax: { group: "shinies", applies: "live", ...odds },
  shinyEggChain: { group: "shinies", applies: "live", ...check },
  shinyCap: { group: "shinies", applies: "live", ...count(30) },
  megaEvolution: { group: "megas", applies: "live", ...check },
  megasPerBattle: { group: "megas", applies: "live", ...count(6) },
  leagueStone: { group: "megas", applies: "live", ...check },
  rollPlacedStones: { group: "megas", applies: "newGame", ...check },
  gymRewards: { group: "gymRewards", applies: "live", kind: "rewards", max: GYM_REWARDS_MAX },
  leagueRewards: { group: "gymRewards", applies: "live", kind: "fightRewards" },
  eggSteps: { group: "gymRewards", applies: "live", ...count(9999) },
  martBans: { group: "shops", applies: "live", kind: "choices", options: MART_BANS },
  craftingBans: { group: "shops", applies: "live", kind: "choices", options: CRAFTING_BANS },
  oneCompetitiveEach: { group: "shops", applies: "live", ...check },
  tournamentTeam: { group: "tournament", applies: "live", kind: "number", min: 6, max: 8, step: 1 },
  tournamentBrought: { group: "tournament", applies: "live", kind: "number", min: 1, max: 6, step: 1 },
  stretchPoints: { group: "points", applies: "live", ...weight() },
  stretchDeath: { group: "points", applies: "live", ...weight() },
  stretchDeathsMax: { group: "points", applies: "live", ...count(99) },
  storyTrainer: { group: "points", applies: "live", ...weight(0.01) },
  miniBoss: { group: "points", applies: "live", ...weight() },
  miniBosses: { group: "points", applies: "live", kind: "trainers", max: 100 },
  blackout: { group: "points", applies: "live", ...weight() },
  leagueFights: { group: "points", applies: "live", kind: "fights", max: 1000 },
  leagueDeath: { group: "points", applies: "live", ...weight() },
  leagueDeathsMax: { group: "points", applies: "live", ...count(99) },
  deathThresholdPenalty: { group: "points", applies: "live", ...weight() },
  deathAfterThreshold: { group: "points", applies: "live", ...weight() },
  matchWin: { group: "points", applies: "live", ...weight() },
  gameWin: { group: "points", applies: "live", ...weight() },
  tournamentChampion: { group: "points", applies: "live", ...weight() },
  tournamentFinalist: { group: "points", applies: "live", ...weight() },
  tournamentSemifinal: { group: "points", applies: "live", ...weight() },
} as const satisfies Record<string, SettingMeta>;

export type SettingKey = keyof typeof SETTING_META;

export const SETTING_KEYS = Object.keys(SETTING_META) as SettingKey[];

export const SITE_SETTINGS: ReadonlySet<SettingKey> = new Set<SettingKey>([...SETTING_KEYS.filter((key) => SETTING_META[key].group === "points" || SETTING_META[key].group === "tournament"), "deathThreshold", "megasPerBattle", "learnableMoves"]);

export const bstWindow = z.object({ badges: z.number().int().min(0).max(GYMS), min: z.number().int().min(0).max(800), max: z.number().int().min(0).max(800) });

export type BstWindow = z.infer<typeof bstWindow>;

type ValueOf<M> = M extends NumberMeta
  ? number
  : M extends CheckMeta
    ? boolean
    : M extends CapsMeta
      ? (number | null)[]
      : M extends WindowsMeta
        ? BstWindow[]
        : M extends { kind: "choices"; options: readonly (infer O)[] }
          ? O[]
          : M extends { kind: "choice"; options: readonly (infer O)[] }
            ? O
          : M extends TrainersMeta
            ? string[]
            : M extends RewardsMeta
              ? GymReward[]
              : M extends FightRewardsMeta
                ? RewardPart[][]
                : M extends FightsMeta
                  ? number[]
                  : never;

export type SeriesSettings = { -readonly [K in SettingKey]: ValueOf<(typeof SETTING_META)[K]> };

function schemaOf(meta: SettingMeta): z.ZodType {
  switch (meta.kind) {
    case "number": {
      const bounded = z.number().min(meta.min).max(meta.max);
      return meta.step === 1 ? bounded.int() : bounded.refine((value) => Math.abs(Math.round(value / meta.step) * meta.step - value) < 1e-9);
    }
    case "check":
      return z.boolean();
    case "caps":
      return z.array(z.number().int().min(1).max(meta.max).nullable()).length(GYMS);
    case "fights":
      return z.array(z.number().int().min(0).max(meta.max)).length(LEAGUE_FIGHTS);
    case "windows":
      return z
        .array(bstWindow)
        .min(1)
        .max(GYMS + 1)
        .refine((windows) => windows[0]!.badges === 0 && windows.every((w, index) => w.min <= w.max && (index === 0 || w.badges > windows[index - 1]!.badges)));
    case "choices":
      return z.array(z.enum(meta.options as [string, ...string[]])).refine((picked) => new Set(picked).size === picked.length);
    case "choice":
      return z.enum(meta.options as [string, ...string[]]);
    case "trainers":
      return z
        .array(z.string().regex(TRAINER_TYPE))
        .max(meta.max)
        .refine((names) => new Set(names).size === names.length);
    case "rewards":
      return z.array(gymReward).max(meta.max);
    case "fightRewards":
      return z.array(rewardParts).length(LEAGUE_FIGHTS);
  }
}

export const seriesSettings = z
  .object(Object.fromEntries(SETTING_KEYS.map((key) => [key, schemaOf(SETTING_META[key])])))
  .refine((s) => (s.wildShinyBase as number) <= (s.wildShinyMax as number) && (s.eggShinyBase as number) <= (s.eggShinyMax as number))
  .refine((s) => (s.strongFrom as number) <= (s.catchMax as number))
  .refine((s) => s.levelCapRule !== "custom" || (s.levelCaps as (number | null)[]).every((cap) => cap !== null))
  .refine((s) => windowsUnderCap(s.windows as BstWindow[], s.catchMax as number)) as unknown as z.ZodType<SeriesSettings>;

export function windowsUnderCap(windows: BstWindow[], catchMax: number): boolean {
  return !windows.some((window) => window.min > catchMax);
}

export const STARTERS = 3;

export const WINDOW_SPECIES = 2;

export type SettingsProblem =
  | { kind: "thinWindow"; badges: number; min: number; max: number; catchMax: number }
  | { kind: "starters"; min: number; max: number; catchMax: number }
  | { kind: "strongStarters"; strongFrom: number }
  | { kind: "reviveReward"; key: "gymRewards" | "leagueRewards"; place: number };

export const REVIVE_ITEMS: readonly string[] = ["REVIVE", "MAXREVIVE", "REVIVALHERB", "SACREDASH", "Cenizas"];

const revives = (parts: readonly RewardPart[]) => parts.some((part) => "item" in part && REVIVE_ITEMS.includes(part.item));

function reviveReward({ gymRewards, leagueRewards }: Pick<SeriesSettings, "gymRewards" | "leagueRewards">): SettingsProblem | null {
  const gym = gymRewards.findIndex((reward) => revives(reward.parts));
  if (gym >= 0) return { kind: "reviveReward", key: "gymRewards", place: gym + 1 };
  const fight = leagueRewards.findIndex(revives);
  return fight >= 0 ? { kind: "reviveReward", key: "leagueRewards", place: fight + 1 } : null;
}

export function settingsProblem(settings: Pick<SeriesSettings, "windows" | "catchMax" | "strongFrom" | "strongPerTeam" | "gymRewards" | "leagueRewards">): SettingsProblem | null {
  return drawProblem(settings) ?? reviveReward(settings);
}

function drawProblem({ windows, catchMax, strongFrom, strongPerTeam }: Pick<SeriesSettings, "windows" | "catchMax" | "strongFrom" | "strongPerTeam">): SettingsProblem | null {
  if ([catchMax, strongFrom, strongPerTeam, ...windows.flatMap((window) => [window.badges, window.min, window.max])].some(Number.isNaN)) return null;
  const fits =
    ({ min, max }: BstWindow) =>
    ([total, last]: DrawRow) =>
      total >= min && total <= max && last <= catchMax;
  const thin = windows.find((window) => new Set(DRAW_ROWS.filter(fits(window)).map(([, , species]) => species)).size < WINDOW_SPECIES);
  if (thin) return { kind: "thinWindow", badges: thin.badges, min: thin.min, max: thin.max, catchMax };
  const first = windows[0];
  if (!first) return null;
  const starters = STARTER_ROWS.filter(fits(first));
  if (starters.length < STARTERS) return { kind: "starters", min: first.min, max: first.max, catchMax };
  if (strongPerTeam === 0 && starters.some(([total]) => total >= strongFrom)) return { kind: "strongStarters", strongFrom };
  return null;
}

const gymLevels = z.array(z.int().min(1)).length(GYMS);

export const gameLevels = z.object({ official: gymLevels, leader: gymLevels });

export type GameLevels = z.infer<typeof gameLevels>;

export const seriesItems = z.object({ game: z.string().nullable(), items: z.array(gameItem), levels: gameLevels.nullable() });

export type SeriesItems = z.infer<typeof seriesItems>;

export const levelsInForce = z.array(z.int().min(1).nullable());

export type LevelCapSettings = Pick<SeriesSettings, "levelCapRule" | "levelCaps">;

export function capsInForce({ levelCapRule, levelCaps }: LevelCapSettings, levels: GameLevels | null): (number | null)[] {
  return levelCapRule === "custom" ? levelCaps : (levels?.[levelCapRule] ?? Array.from({ length: GYMS }, () => null));
}

export const levelCap = z.object({ gym: z.int().min(1).max(GYMS), level: z.int().min(1) });

export type LevelCap = z.infer<typeof levelCap>;

export function levelCapOf(caps: readonly (number | null)[], badges: readonly boolean[]): LevelCap | null {
  return badges.length === 0 ? null : gymCapOf(caps, badges.filter(Boolean).length + 1);
}

export function gymCapOf(caps: readonly (number | null)[], gym: number): LevelCap | null {
  const level = caps[gym - 1] ?? null;
  return level === null ? null : { gym, level };
}

export const DEFAULT_SETTINGS: SeriesSettings = {
  deathThreshold: 30,
  noCapturesAfterCredits: true,
  windows: [
    { badges: 0, min: 0, max: 420 },
    { badges: 2, min: 0, max: 460 },
    { badges: 3, min: 360, max: 500 },
    { badges: 4, min: 380, max: 520 },
    { badges: 5, min: 400, max: 560 },
    { badges: 6, min: 420, max: 600 },
    { badges: 7, min: 440, max: 600 },
  ],
  catchMax: 600,
  strongFrom: 570,
  strongPerTeam: 2,
  trainersFrom: 6,
  trainerRandomMoves: true,
  trainerOwnTypeOdds: 30,
  trainerLowPower: 70,
  trainerLowPowerUntil: 30,
  trainerNoWeakFrom: 50,
  trainerOwnType: 0,
  bossOwnType: 0,
  finaleOwnType: 2,
  trainerSmart: true,
  trainerCut: 75,
  bossCut: 85,
  finaleCut: 85,
  levelCapRule: "official",
  levelCaps: Array.from({ length: GYMS }, () => null),
  learnableMoves: "cap",
  wildShinyBase: 164,
  wildShinyRiseOn: true,
  wildShinyRise: 55,
  wildShinyMax: 328,
  eggShinyBase: 655,
  eggShinyRiseOn: true,
  eggShinyRise: 110,
  eggShinyMax: 1310,
  shinyEggChain: true,
  shinyCap: 6,
  megaEvolution: true,
  megasPerBattle: 1,
  leagueStone: true,
  rollPlacedStones: true,
  gymRewards: [
    { parts: [{ draw: "egg" }], from: 1, until: GYMS },
    { parts: [{ draw: "megaStone" }], from: 7, until: GYMS },
    { parts: [{ item: "TINYMUSHROOM", count: 1 }, { draw: "mint" }], from: 1, until: GYMS },
  ],
  leagueRewards: Array.from({ length: LEAGUE_FIGHTS }, () => [{ draw: "egg" as const }]),
  eggSteps: 100,
  martBans: [...MART_BANS],
  craftingBans: [...CRAFTING_BANS],
  oneCompetitiveEach: true,
  tournamentTeam: 6,
  tournamentBrought: 4,
  stretchPoints: 10,
  stretchDeath: 1,
  stretchDeathsMax: 4,
  storyTrainer: 0.05,
  miniBoss: 1,
  miniBosses: [
    "CRISANTO2",
    "CRISANTO3",
    "CRISANTO4",
    "CRISANTO5",
    "MELIA2",
    "MELIA3",
    "MELIA4",
    "MELIA5",
    "NUBILA1",
    "NUBILA2",
    "WOLFRAM1",
    "WOLFRAM2",
    "GENOS1",
    "MIRRA1",
    "MIRRA2",
    "MIRRA3",
    "MIRRA4",
    "MERLOT",
    "LANTO1",
    "LANTO2",
    "AZ1",
    "AZ2",
    "AZ3",
    "ALTOMANDO1",
    "ALTOMANDO2",
    "ALTOMANDO3",
    "ALTOMANDO4",
    "OLIVIER",
    "ALCACADUCA",
    "PRIMULATORNASOLA",
    "LYSSON",
    "ANGELINE",
    "GRANMONJE",
    "MALVO1",
    "PINOT",
    "REYACERTIJOS",
    "ESPINO",
    "PLUMANEGRA",
    "LOTOFINAL",
    "GINIA",
    "URANO",
  ],
  blackout: 3,
  leagueFights: [2, 2, 2, 2, 3, 2, 2, 5],
  leagueDeath: 1,
  leagueDeathsMax: 8,
  deathThresholdPenalty: 35,
  deathAfterThreshold: 2,
  matchWin: 10,
  gameWin: 2,
  tournamentChampion: 30,
  tournamentFinalist: 20,
  tournamentSemifinal: 10,
};

export function orderedSettings(settings: SeriesSettings): SeriesSettings {
  return Object.fromEntries(SETTING_KEYS.map((key) => [key, settings[key]])) as SeriesSettings;
}

export function changedKeys(before: SeriesSettings | null, after: SeriesSettings): SettingKey[] {
  return SETTING_KEYS.filter((key) => !before || JSON.stringify(before[key]) !== JSON.stringify(after[key]));
}

export const settingsFile = z.object({ version: z.number().int().min(0), applies: z.record(z.string(), z.enum(SETTING_APPLIES)), settings: seriesSettings });

export type SettingsFile = z.infer<typeof settingsFile>;

export function settingsFileOf(version: number, settings: SeriesSettings): SettingsFile {
  return { version, applies: Object.fromEntries(SETTING_KEYS.map((key) => [key, SETTING_META[key].applies])), settings: orderedSettings(settings) };
}

export const settingsChange = z.object({ version: z.number().int(), changedAt: z.string(), changedBy: z.string().nullable(), keys: z.array(z.string()) });

export const heldSettings = z.object({ version: z.number().int(), settings: seriesSettings });

export type HeldSettings = z.infer<typeof heldSettings>;

export const adminSettings = z.object({ held: heldSettings.nullable(), history: z.array(settingsChange) });

export type AdminSettings = z.infer<typeof adminSettings>;

export const settingsInput = z.object({ settings: seriesSettings });

export function fightTotals(points: readonly number[]): number[] {
  return points.map((_, index) => points.slice(0, index + 1).reduce((sum, value) => sum + value, 0));
}

export type SettingText = {
  groups: Record<SettingGroup, string>;
  labels: Record<SettingKey, string>;
  options: Record<(typeof MART_BANS)[number] | (typeof CRAFTING_BANS)[number] | LearnableMoves | LevelCapRule, string>;
  draws: Record<RewardDraw, string>;
  drawsShort: Record<RewardDraw, string>;
  gyms: (from: number, until: number) => string;
  applies: Record<SettingApplies, string>;
  gym: (n: number) => string;
  fights: readonly string[];
  fromBadges: (n: number) => string;
  inScale: (n: number) => string;
  version: (n: number) => string;
  problem: (problem: SettingsProblem) => string;
};

export const SETTING_TEXT: Messages<SettingText> = {
  en: {
    groups: {
      nuzlocke: "Nuzlocke",
      randomizer: "Randomizer and strong Pokémon",
      trainers: "Trainers",
      levelCaps: "Level caps",
      shinies: "Shinies",
      megas: "Mega Evolution",
      gymRewards: "Gym rewards",
      shops: "Shops, crafting and items",
      tournament: "The tournament",
      points: "Points",
    },
    labels: {
      deathThreshold: "Death threshold",
      noCapturesAfterCredits: "No captures after the credits",
      windows: "Base stat total windows",
      catchMax: "Highest base stat total",
      strongFrom: "Strong from",
      strongPerTeam: "Strong Pokémon per team",
      trainersFrom: "Trainers change from",
      trainerRandomMoves: "Trainers' random moves",
      trainerOwnTypeOdds: "Own-type odds per move",
      trainerLowPower: "Highest power at low levels",
      trainerLowPowerUntil: "Low levels end at",
      trainerNoWeakFrom: "No weak moves from level",
      trainerOwnType: "Own-type attacks, trainers",
      bossOwnType: "Own-type attacks, rivals and leaders",
      finaleOwnType: "Own-type attacks, El Arma Definitiva",
      trainerSmart: "Trainers choose better",
      trainerCut: "Strictness, trainers",
      bossCut: "Strictness, rivals and leaders",
      finaleCut: "Strictness, El Arma Definitiva",
      levelCapRule: "Level caps",
      levelCaps: "Custom cap per gym",
      learnableMoves: "Level-up moves",
      wildShinyBase: "Wild base",
      wildShinyRiseOn: "Wild odds rise",
      wildShinyRise: "Wild rise per gym",
      wildShinyMax: "Wild highest",
      eggShinyBase: "Egg base",
      eggShinyRiseOn: "Egg odds rise",
      eggShinyRise: "Egg rise per egg",
      eggShinyMax: "Egg highest",
      shinyEggChain: "A shiny egg gives another egg",
      shinyCap: "Shinies per player",
      megaEvolution: "Mega Evolution",
      megasPerBattle: "Megas per battle",
      leagueStone: "One Mega Stone sold in the end game",
      rollPlacedStones: "Placed stones rolled",
      gymRewards: "Rewards on offer",
      eggSteps: "Steps to hatch the package's eggs",
      leagueRewards: "Reward for each fight of El Arma Definitiva",
      martBans: "Marts sell no",
      craftingBans: "Recipes and prizes removed",
      oneCompetitiveEach: "One of each competitive item",
      tournamentTeam: "Pokémon in a tournament team",
      tournamentBrought: "Pokémon brought to each tournament game",
      stretchPoints: "Per stretch",
      stretchDeath: "Per death in a stretch",
      stretchDeathsMax: "Deaths counted per stretch",
      storyTrainer: "Per story trainer",
      miniBoss: "Per mini-boss",
      miniBosses: "Mini-bosses",
      blackout: "Per blackout",
      leagueFights: "Per fight won at El Arma Definitiva",
      leagueDeath: "Per death from entering El Arma Definitiva until the run ends",
      leagueDeathsMax: "Deaths counted from entering El Arma Definitiva until the run ends",
      deathThresholdPenalty: "Reaching the death threshold",
      deathAfterThreshold: "Per death past the threshold",
      matchWin: "Per match won",
      gameWin: "Per game won",
      tournamentChampion: "Tournament champion",
      tournamentFinalist: "Tournament finalist",
      tournamentSemifinal: "Tournament semifinal loser",
    },
    options: {
      any: "Any level",
      cap: "Up to the gym's cap",
      official: "The game's official caps",
      leader: "The leader's highest level",
      custom: "Custom",
      healing: "Healing items",
      battleItems: "Battle items",
      vitamins: "Vitamins",
      mints: "Mints",
      megaStones: "Mega Stones",
      shinyPotion: "Shiny Potion",
      ivEvItems: "IV and EV items",
      outsideRules: "Pokémon outside the rules",
    },
    draws: { egg: "Random egg", megaStone: "Random Mega Stone", mint: "A mint of the player's choice", tm: "Random TM" },
    drawsShort: { egg: "Random egg", megaStone: "Random Mega Stone", mint: "mint of choice", tm: "Random TM" },
    gyms: (from, until) => (from === until ? `gym ${from}` : `gyms ${from}–${until}`),
    applies: { live: "Live", newGame: "New games" },
    gym: (n) => `Gym ${n}`,
    fights: ["Tornasola", "Aure", "Primula", "Malvo", "Malvo, of the Red line", "Alca", "The weapon", "Alca, last fight"],
    fromBadges: (n) => (n === 0 ? "From the start" : `From ${n} badges`),
    inScale: (n) => `1 in ${n === 0 ? "∞" : Math.round(SHINY_SCALE / n)}`,
    version: (n) => `Version ${n}`,
    problem: (problem) => {
      switch (problem.kind) {
        case "thinWindow":
          return `Fewer than ${WINDOW_SPECIES} Pokémon to catch fit the window from ${problem.badges} ${problem.badges === 1 ? "badge" : "badges"}, ${problem.min} to ${problem.max}, with none above ${problem.catchMax}: the game would stop at a wild Pokémon or a trainer.`;
        case "starters":
          return `The first window, ${problem.min} to ${problem.max} with none above ${problem.catchMax}, holds fewer than ${STARTERS} of the game's starters: no new game could begin.`;
        case "strongStarters":
          return `With no strong Pokémon allowed in a team, strong from ${problem.strongFrom} leaves out starters of the first window: a player could begin with nobody to fight with.`;
        case "reviveReward":
          return `${problem.key === "gymRewards" ? `Gym reward ${problem.place}` : `El Arma Definitiva's fight ${problem.place}`} gives an item that revives: fainted means dead in this series, so nothing gives one and the game leaves it out.`;
      }
    },
  },
  es: {
    groups: {
      nuzlocke: "Nuzlocke",
      randomizer: "Aleatorio y Pokémon fuertes",
      trainers: "Entrenadores",
      levelCaps: "Límites de nivel",
      shinies: "Shinies",
      megas: "Megaevolución",
      gymRewards: "Premios de gimnasio",
      shops: "Tiendas, crafteo y objetos",
      tournament: "El torneo",
      points: "Puntos",
    },
    labels: {
      deathThreshold: "Umbral de muertes",
      noCapturesAfterCredits: "Sin capturas tras los créditos",
      windows: "Ventanas de estadísticas base",
      catchMax: "Total de estadísticas base máximo",
      strongFrom: "Fuerte desde",
      strongPerTeam: "Pokémon fuertes por equipo",
      trainersFrom: "Los entrenadores cambian desde",
      trainerRandomMoves: "Movimientos aleatorios de los entrenadores",
      trainerOwnTypeOdds: "Probabilidad de su tipo por movimiento",
      trainerLowPower: "Potencia máxima a niveles bajos",
      trainerLowPowerUntil: "Los niveles bajos acaban en",
      trainerNoWeakFrom: "Sin movimientos débiles desde el nivel",
      trainerOwnType: "Ataques de su tipo, entrenadores",
      bossOwnType: "Ataques de su tipo, rivales y líderes",
      finaleOwnType: "Ataques de su tipo, El Arma Definitiva",
      trainerSmart: "Los entrenadores eligen mejor",
      trainerCut: "Exigencia, entrenadores",
      bossCut: "Exigencia, rivales y líderes",
      finaleCut: "Exigencia, El Arma Definitiva",
      levelCapRule: "Límites de nivel",
      levelCaps: "Límite propio por gimnasio",
      learnableMoves: "Movimientos por nivel",
      wildShinyBase: "Base salvaje",
      wildShinyRiseOn: "Suben las probabilidades salvajes",
      wildShinyRise: "Subida salvaje por gimnasio",
      wildShinyMax: "Máximo salvaje",
      eggShinyBase: "Base de huevo",
      eggShinyRiseOn: "Suben las probabilidades de huevo",
      eggShinyRise: "Subida por huevo",
      eggShinyMax: "Máximo de huevo",
      shinyEggChain: "Un huevo shiny da otro huevo",
      shinyCap: "Shinies por jugador",
      megaEvolution: "Megaevolución",
      megasPerBattle: "Megas por combate",
      leagueStone: "Una megapiedra a la venta en el final del juego",
      rollPlacedStones: "Piedras del mapa aleatorias",
      gymRewards: "Premios disponibles",
      eggSteps: "Pasos para abrir los huevos del paquete",
      leagueRewards: "Premio por cada combate de El Arma Definitiva",
      martBans: "Las tiendas no venden",
      craftingBans: "Recetas y premios quitados",
      oneCompetitiveEach: "Uno de cada objeto competitivo",
      tournamentTeam: "Pokémon en un equipo del torneo",
      tournamentBrought: "Pokémon por partida del torneo",
      stretchPoints: "Por tramo",
      stretchDeath: "Por muerte en un tramo",
      stretchDeathsMax: "Muertes contadas por tramo",
      storyTrainer: "Por entrenador de la historia",
      miniBoss: "Por minijefe",
      miniBosses: "Minijefes",
      blackout: "Por derrota total",
      leagueFights: "Por combate ganado en El Arma Definitiva",
      leagueDeath: "Por muerte desde que entras en El Arma Definitiva hasta que termina la partida",
      leagueDeathsMax: "Muertes contadas desde que entras en El Arma Definitiva hasta que termina la partida",
      deathThresholdPenalty: "Llegar al umbral de muertes",
      deathAfterThreshold: "Por muerte pasado el umbral",
      matchWin: "Por enfrentamiento ganado",
      gameWin: "Por partida ganada",
      tournamentChampion: "Campeón del torneo",
      tournamentFinalist: "Finalista del torneo",
      tournamentSemifinal: "Semifinalista del torneo",
    },
    options: {
      any: "Cualquier nivel",
      cap: "Hasta el límite del gimnasio",
      official: "Los oficiales del juego",
      leader: "El nivel más alto del líder",
      custom: "Personalizados",
      healing: "Objetos de curación",
      battleItems: "Objetos de combate",
      vitamins: "Vitaminas",
      mints: "Mentas",
      megaStones: "Megapiedras",
      shinyPotion: "Poción Brillante",
      ivEvItems: "Objetos de IV y EV",
      outsideRules: "Pokémon fuera de las reglas",
    },
    draws: { egg: "Huevo aleatorio", megaStone: "Megapiedra aleatoria", mint: "Una menta a elegir", tm: "MT aleatoria" },
    drawsShort: { egg: "Huevo aleatorio", megaStone: "Megapiedra aleatoria", mint: "menta a elegir", tm: "MT aleatoria" },
    gyms: (from, until) => (from === until ? `gimnasio ${from}` : `gimnasios ${from}–${until}`),
    applies: { live: "Al momento", newGame: "Partidas nuevas" },
    gym: (n) => `Gimnasio ${n}`,
    fights: ["Tornasola", "Aure", "Primula", "Malvo", "Malvo, del linaje Rojo", "Alca", "El arma", "Alca, último combate"],
    fromBadges: (n) => (n === 0 ? "Desde el inicio" : `Desde ${n} medallas`),
    inScale: (n) => `1 entre ${n === 0 ? "∞" : Math.round(SHINY_SCALE / n)}`,
    version: (n) => `Versión ${n}`,
    problem: (problem) => {
      switch (problem.kind) {
        case "thinWindow":
          return `Caben menos de ${WINDOW_SPECIES} Pokémon capturables en la ventana desde ${problem.badges} ${problem.badges === 1 ? "medalla" : "medallas"}, de ${problem.min} a ${problem.max}, sin pasar de ${problem.catchMax}: el juego se pararía en un Pokémon salvaje o en un entrenador.`;
        case "starters":
          return `En la primera ventana, de ${problem.min} a ${problem.max} sin pasar de ${problem.catchMax}, caben menos de ${STARTERS} iniciales del juego: no podría empezar ninguna partida nueva.`;
        case "strongStarters":
          return `Sin Pokémon fuertes en el equipo, que sean fuertes desde ${problem.strongFrom} deja fuera a iniciales de la primera ventana: un jugador podría empezar sin nadie con quien combatir.`;
        case "reviveReward":
          return `${problem.key === "gymRewards" ? `La recompensa de gimnasio ${problem.place}` : `El combate ${problem.place} de El Arma Definitiva`} da un objeto que revive: en esta serie, debilitado es muerto, así que nada da uno y el juego lo deja fuera.`;
      }
    },
  },
};

export const settingText = messages(SETTING_TEXT);

export function rewardText(parts: RewardPart[], nameOf: (item: string) => string): string {
  return parts.map((part) => ("draw" in part ? settingText.drawsShort[part.draw] : `${nameOf(part.item)} ×${part.count}`)).join(" + ");
}
