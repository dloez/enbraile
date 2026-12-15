import * as z from "zod";
import { messages, type Messages } from "./i18n.js";

export const SETTING_APPLIES = ["live", "newGame"] as const;

export type SettingApplies = (typeof SETTING_APPLIES)[number];

export const SETTING_GROUPS = ["nuzlocke", "randomizer", "levelCaps", "shinies", "megas", "gymRewards", "shops", "league", "points"] as const;

export type SettingGroup = (typeof SETTING_GROUPS)[number];

export const GYMS = 12;

export const SHINY_SCALE = 65_536;

export const TRAINER_TYPE = /^[A-Z0-9_]{1,40}$/;

export const GYM_REWARDS = ["eggPlus", "megaStone", "setaAndMint"] as const;

export const MART_BANS = ["healing", "battleItems", "vitamins", "mints", "megaStones"] as const;

export const CRAFTING_BANS = ["shinyPotion", "ivEvItems", "outsideRules", "mints", "megaStones"] as const;

type NumberMeta = { kind: "number"; min: number; max: number; step: number; of?: number; odds?: boolean };
type CheckMeta = { kind: "check" };
type GymsMeta = { kind: "gyms" };
type CapsMeta = { kind: "caps"; max: number };
type WindowsMeta = { kind: "windows"; max: number };
type ChoicesMeta = { kind: "choices"; options: readonly string[] };
type TrainersMeta = { kind: "trainers"; max: number };

export type SettingMeta = { group: SettingGroup; applies: SettingApplies } & (NumberMeta | CheckMeta | GymsMeta | CapsMeta | WindowsMeta | ChoicesMeta | TrainersMeta);

const count = (max: number): NumberMeta => ({ kind: "number", min: 0, max, step: 1 });
const shiny: NumberMeta = { kind: "number", min: 0, max: SHINY_SCALE, step: 1, of: SHINY_SCALE };
const odds: NumberMeta = { ...shiny, odds: true };
const weight = (step = 1): NumberMeta => ({ kind: "number", min: 0, max: 1000, step });
const check: CheckMeta = { kind: "check" };

export const SETTING_META = {
  deathThreshold: { group: "nuzlocke", applies: "live", ...count(999) },
  windows: { group: "randomizer", applies: "live", kind: "windows", max: 800 },
  catchMax: { group: "randomizer", applies: "live", ...count(800) },
  strongFrom: { group: "randomizer", applies: "live", ...count(800) },
  strongPerTeam: { group: "randomizer", applies: "live", ...count(6) },
  levelCaps: { group: "levelCaps", applies: "live", kind: "caps", max: 100 },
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
  gymRewards: { group: "gymRewards", applies: "live", kind: "choices", options: GYM_REWARDS },
  megaRewardFrom: { group: "gymRewards", applies: "live", kind: "number", min: 1, max: GYMS, step: 1 },
  martBans: { group: "shops", applies: "live", kind: "choices", options: MART_BANS },
  craftingBans: { group: "shops", applies: "live", kind: "choices", options: CRAFTING_BANS },
  oneCompetitiveEach: { group: "shops", applies: "live", ...check },
  roundGyms: { group: "league", applies: "live", kind: "gyms" },
  battleLevel: { group: "league", applies: "live", kind: "number", min: 1, max: 100, step: 1 },
  noRivalCalc: { group: "league", applies: "live", ...check },
  stretchPoints: { group: "points", applies: "live", ...weight() },
  stretchDeath: { group: "points", applies: "live", ...weight() },
  stretchDeathsMax: { group: "points", applies: "live", ...count(99) },
  storyTrainer: { group: "points", applies: "live", ...weight(0.01) },
  miniBoss: { group: "points", applies: "live", ...weight() },
  miniBosses: { group: "points", applies: "live", kind: "trainers", max: 100 },
  blackout: { group: "points", applies: "live", ...weight() },
  leagueBestTry: { group: "points", applies: "live", ...weight() },
  leagueDeath: { group: "points", applies: "live", ...weight() },
  leagueDeathsMax: { group: "points", applies: "live", ...count(99) },
  deathThresholdPenalty: { group: "points", applies: "live", ...weight() },
  deathAfterThreshold: { group: "points", applies: "live", ...weight() },
  matchWin: { group: "points", applies: "live", ...weight() },
  gameWin: { group: "points", applies: "live", ...weight() },
  cupChampion: { group: "points", applies: "live", ...weight() },
  cupFinalist: { group: "points", applies: "live", ...weight() },
  cupSemifinal: { group: "points", applies: "live", ...weight() },
} as const satisfies Record<string, SettingMeta>;

export type SettingKey = keyof typeof SETTING_META;

export const SETTING_KEYS = Object.keys(SETTING_META) as SettingKey[];

export const bstWindow = z.object({ badges: z.number().int().min(0).max(GYMS), min: z.number().int().min(0).max(800), max: z.number().int().min(0).max(800) });

export type BstWindow = z.infer<typeof bstWindow>;

type ValueOf<M> = M extends NumberMeta
  ? number
  : M extends CheckMeta
    ? boolean
    : M extends GymsMeta
      ? number[]
      : M extends CapsMeta
        ? (number | null)[]
        : M extends WindowsMeta
          ? BstWindow[]
          : M extends { kind: "choices"; options: readonly (infer O)[] }
            ? O[]
            : M extends TrainersMeta
              ? string[]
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
    case "gyms":
      return z
        .array(z.number().int().min(1).max(GYMS))
        .max(GYMS)
        .refine((gyms) => gyms.every((gym, index) => index === 0 || gym > gyms[index - 1]!));
    case "caps":
      return z.array(z.number().int().min(1).max(meta.max).nullable()).length(GYMS);
    case "windows":
      return z
        .array(bstWindow)
        .min(1)
        .max(GYMS + 1)
        .refine((windows) => windows[0]!.badges === 0 && windows.every((w, index) => w.min <= w.max && (index === 0 || w.badges > windows[index - 1]!.badges)));
    case "choices":
      return z.array(z.enum(meta.options as [string, ...string[]])).refine((picked) => new Set(picked).size === picked.length);
    case "trainers":
      return z
        .array(z.string().regex(TRAINER_TYPE))
        .max(meta.max)
        .refine((names) => new Set(names).size === names.length);
  }
}

export const seriesSettings = z
  .object(Object.fromEntries(SETTING_KEYS.map((key) => [key, schemaOf(SETTING_META[key])])))
  .refine((s) => (s.wildShinyBase as number) <= (s.wildShinyMax as number) && (s.eggShinyBase as number) <= (s.eggShinyMax as number))
  .refine((s) => (s.strongFrom as number) <= (s.catchMax as number)) as unknown as z.ZodType<SeriesSettings>;

export const DEFAULT_SETTINGS: SeriesSettings = {
  deathThreshold: 30,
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
  strongFrom: 550,
  strongPerTeam: 2,
  levelCaps: [15, 24, 34, 41, 46, 54, 67, 72, 78, 82, 90, 90],
  wildShinyBase: 164,
  wildShinyRiseOn: true,
  wildShinyRise: 55,
  wildShinyMax: 328,
  eggShinyBase: 655,
  eggShinyRiseOn: true,
  eggShinyRise: 219,
  eggShinyMax: 1310,
  shinyEggChain: true,
  shinyCap: 6,
  megaEvolution: true,
  megasPerBattle: 1,
  leagueStone: true,
  rollPlacedStones: true,
  gymRewards: [...GYM_REWARDS],
  megaRewardFrom: 7,
  martBans: [...MART_BANS],
  craftingBans: [...CRAFTING_BANS],
  oneCompetitiveEach: true,
  roundGyms: [4, 6, 8, 10, 12],
  battleLevel: 50,
  noRivalCalc: true,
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
    "CINTIA",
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
  leagueBestTry: 20,
  leagueDeath: 1,
  leagueDeathsMax: 8,
  deathThresholdPenalty: 35,
  deathAfterThreshold: 2,
  matchWin: 10,
  gameWin: 2,
  cupChampion: 30,
  cupFinalist: 20,
  cupSemifinal: 10,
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

export type SettingText = {
  groups: Record<SettingGroup, string>;
  labels: Record<SettingKey, string>;
  options: Record<(typeof GYM_REWARDS)[number] | (typeof MART_BANS)[number] | (typeof CRAFTING_BANS)[number], string>;
  applies: Record<SettingApplies, string>;
  gym: (n: number) => string;
  fromBadges: (n: number) => string;
  inScale: (n: number) => string;
  version: (n: number) => string;
};

export const SETTING_TEXT: Messages<SettingText> = {
  en: {
    groups: {
      nuzlocke: "Nuzlocke",
      randomizer: "Randomizer and strong Pokémon",
      levelCaps: "Level caps",
      shinies: "Shinies",
      megas: "Mega Evolution",
      gymRewards: "Gym rewards",
      shops: "Shops, crafting and items",
      league: "The league",
      points: "Points",
    },
    labels: {
      deathThreshold: "Death threshold",
      windows: "Base stat total windows",
      catchMax: "Highest base stat total",
      strongFrom: "Strong from",
      strongPerTeam: "Strong Pokémon per team",
      levelCaps: "Cap per gym",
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
      leagueStone: "One stone bought at the Pokémon League",
      rollPlacedStones: "Placed stones rolled",
      gymRewards: "Rewards on offer",
      megaRewardFrom: "Mega Stone reward from gym",
      martBans: "Marts sell no",
      craftingBans: "Recipes and prizes removed",
      oneCompetitiveEach: "One of each competitive item",
      roundGyms: "Gyms that open a round",
      battleLevel: "Battle level",
      noRivalCalc: "No damage calc or matchups on a rival's team or PC",
      stretchPoints: "Per stretch",
      stretchDeath: "Per death in a stretch",
      stretchDeathsMax: "Deaths counted per stretch",
      storyTrainer: "Per story trainer",
      miniBoss: "Per mini-boss",
      miniBosses: "Mini-bosses",
      blackout: "Per blackout",
      leagueBestTry: "Pokémon League best try",
      leagueDeath: "Per death in the Pokémon League",
      leagueDeathsMax: "Pokémon League deaths counted",
      deathThresholdPenalty: "Reaching the death threshold",
      deathAfterThreshold: "Per death past the threshold",
      matchWin: "Per match won",
      gameWin: "Per game won",
      cupChampion: "Cup champion",
      cupFinalist: "Cup finalist",
      cupSemifinal: "Cup semifinal loser",
    },
    options: {
      eggPlus: "Egg+",
      megaStone: "Mega Stone",
      setaAndMint: "Mini Seta and a mint",
      healing: "Healing items",
      battleItems: "Battle items",
      vitamins: "Vitamins",
      mints: "Mints",
      megaStones: "Mega Stones",
      shinyPotion: "Poción Brillante",
      ivEvItems: "IV and EV items",
      outsideRules: "Pokémon outside the rules",
    },
    applies: { live: "Live", newGame: "New games" },
    gym: (n) => `Gym ${n}`,
    fromBadges: (n) => (n === 0 ? "From the start" : `From ${n} badges`),
    inScale: (n) => `1 in ${n === 0 ? "∞" : Math.round(SHINY_SCALE / n)}`,
    version: (n) => `Version ${n}`,
  },
  es: {
    groups: {
      nuzlocke: "Nuzlocke",
      randomizer: "Aleatorio y Pokémon fuertes",
      levelCaps: "Límites de nivel",
      shinies: "Shinies",
      megas: "Megaevolución",
      gymRewards: "Premios de gimnasio",
      shops: "Tiendas, crafteo y objetos",
      league: "La liga",
      points: "Puntos",
    },
    labels: {
      deathThreshold: "Umbral de muertes",
      windows: "Ventanas de estadísticas base",
      catchMax: "Total de estadísticas base máximo",
      strongFrom: "Fuerte desde",
      strongPerTeam: "Pokémon fuertes por equipo",
      levelCaps: "Límite por gimnasio",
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
      leagueStone: "Una piedra comprada en la Liga Pokémon",
      rollPlacedStones: "Piedras del mapa aleatorias",
      gymRewards: "Premios disponibles",
      megaRewardFrom: "Premio de megapiedra desde el gimnasio",
      martBans: "Las tiendas no venden",
      craftingBans: "Recetas y premios quitados",
      oneCompetitiveEach: "Uno de cada objeto competitivo",
      roundGyms: "Gimnasios que abren ronda",
      battleLevel: "Nivel de combate",
      noRivalCalc: "Sin calculadora de daño ni enfrentamientos contra el equipo o el PC de un rival",
      stretchPoints: "Por tramo",
      stretchDeath: "Por muerte en un tramo",
      stretchDeathsMax: "Muertes contadas por tramo",
      storyTrainer: "Por entrenador de la historia",
      miniBoss: "Por minijefe",
      miniBosses: "Minijefes",
      blackout: "Por derrota total",
      leagueBestTry: "Mejor intento de la Liga Pokémon",
      leagueDeath: "Por muerte en la Liga Pokémon",
      leagueDeathsMax: "Muertes contadas en la Liga Pokémon",
      deathThresholdPenalty: "Llegar al umbral de muertes",
      deathAfterThreshold: "Por muerte pasado el umbral",
      matchWin: "Por enfrentamiento ganado",
      gameWin: "Por partida ganada",
      cupChampion: "Campeón de la copa",
      cupFinalist: "Finalista de la copa",
      cupSemifinal: "Semifinalista de la copa",
    },
    options: {
      eggPlus: "Huevo+",
      megaStone: "Megapiedra",
      setaAndMint: "Mini Seta y una menta",
      healing: "Objetos de curación",
      battleItems: "Objetos de combate",
      vitamins: "Vitaminas",
      mints: "Mentas",
      megaStones: "Megapiedras",
      shinyPotion: "Poción Brillante",
      ivEvItems: "Objetos de IV y EV",
      outsideRules: "Pokémon fuera de las reglas",
    },
    applies: { live: "Al momento", newGame: "Partidas nuevas" },
    gym: (n) => `Gimnasio ${n}`,
    fromBadges: (n) => (n === 0 ? "Desde el inicio" : `Desde ${n} medallas`),
    inScale: (n) => `1 entre ${n === 0 ? "∞" : Math.round(SHINY_SCALE / n)}`,
    version: (n) => `Versión ${n}`,
  },
};

export const settingText = messages(SETTING_TEXT);
