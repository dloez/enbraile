export const SHOWDOWN_FORMATS = ["gen9", "gen7Doubles"] as const;

export type ShowdownFormat = (typeof SHOWDOWN_FORMATS)[number];

export type ShowdownMode = "open" | "closed";

export const SHOWDOWN_MODES: readonly ShowdownMode[] = ["closed", "open"];

export type LeagueFormat = {
  base: string;
  mod: string;
  gameType: "singles" | "doubles";
  clauses: Readonly<Record<string, string>>;
  rules: readonly string[];
  brought: number | null;
  presets: Readonly<Record<ShowdownMode, string>>;
};

export const LEAGUE_FORMATS: Readonly<Record<ShowdownFormat, LeagueFormat>> = {
  gen9: {
    base: "[Gen 9] Custom Game",
    mod: "gen9",
    gameType: "singles",
    clauses: {
      Species: "Species Clause",
      Sleep: "Sleep Clause Mod",
      OHKO: "OHKO Clause",
      "Evasion Moves": "Evasion Moves Clause",
      Terastal: "Terastal Clause",
    },
    rules: [],
    brought: null,
    presets: { closed: "[Gen 9] League Custom Game", open: "[Gen 9] League Open Custom Game" },
  },
  gen7Doubles: {
    base: "[Gen 7] Doubles Custom Game",
    mod: "gen7",
    gameType: "doubles",
    clauses: {
      Species: "Species Clause",
      Sleep: "Sleep Clause Mod",
      OHKO: "OHKO Clause",
      "Evasion Moves": "Evasion Moves Clause",
      "Z-Crystals": "Z-Move Clause",
    },
    rules: ["Picked Team Size = 4"],
    brought: 4,
    presets: { closed: "[Gen 7] League Doubles Custom Game", open: "[Gen 7] League Open Doubles Custom Game" },
  },
};

export function leagueRules(format: ShowdownFormat): string[] {
  const held = LEAGUE_FORMATS[format];
  return [held.base, ...Object.values(held.clauses), ...held.rules];
}

export const SHOWDOWN_OPEN_RULE = "Force Open Team Sheets";

export const SHOWDOWN_FRIENDLY_PRESET = "[Gen 9] League Friendly";

export const SHOWDOWN_FRIENDLY_FORMAT: ShowdownFormat = "gen9";

export const SHOWDOWN_FRIENDLY_RULES = ["!! Max Team Size = 8", "Picked Team Size = 6"] as const;

export function showdownPreset(format: ShowdownFormat, mode: ShowdownMode): string {
  return LEAGUE_FORMATS[format].presets[mode];
}

export const SHOWDOWN_PRESETS: readonly { format: ShowdownFormat; mode: ShowdownMode; name: string }[] = SHOWDOWN_FORMATS.flatMap((format) =>
  SHOWDOWN_MODES.map((mode) => ({ format, mode, name: showdownPreset(format, mode) })),
);

export function broughtOf(format: ShowdownFormat, six: number): number {
  const most = LEAGUE_FORMATS[format].brought;
  return most === null ? six : Math.min(six, most);
}

export const SHOWDOWN_SERVER_ID = "enbraile";

export const SHOWDOWN_KEY_ALGORITHM = "RSA-SHA256";

export const SHOWDOWN_KEY_ID = "1";

const NAME_LENGTH = 18;

export function toID(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, "");
}

export function showdownName(name: string): string {
  return name.replace(/[|,;]+/g, "").trim().slice(0, NAME_LENGTH).trim();
}

export function showdownBattleRoom(matchId: string, game: number, format: ShowdownFormat, mode: ShowdownMode): string {
  return `battle-${toID(showdownPreset(format, mode))}-${matchId.toLowerCase().replace(/[^a-z0-9]+/g, "")}g${game}`;
}

export const SHOWDOWN_SETTINGS = {
  modchat: /^(off|autoconfirmed|trusted|[+%@*#~])$/,
  slowchat: /^(off|[0-9]{1,2})$/,
  capsfilter: /^(on|off)$/,
  stretchfilter: /^(on|off)$/,
  emojifilter: /^(on|off)$/,
  linkfilter: /^(on|off)$/,
} as const;

export type ShowdownSetting = keyof typeof SHOWDOWN_SETTINGS;

export const SHOWDOWN_REASON_MOST = 600;

export const SHOWDOWN_ANNOUNCE_MOST = 1000;
