export const SHOWDOWN_FORMAT = "[Gen 9] Custom Game";

export const SHOWDOWN_CLAUSES = {
  Species: "Species Clause",
  Sleep: "Sleep Clause Mod",
  OHKO: "OHKO Clause",
  "Evasion Moves": "Evasion Moves Clause",
  Terastal: "Terastal Clause",
} as const;

export const SHOWDOWN_PRESET = "[Gen 9] League Custom Game";

export const SHOWDOWN_OPEN_PRESET = "[Gen 9] League Open Custom Game";

export const SHOWDOWN_OPEN_RULE = "Force Open Team Sheets";

export const SHOWDOWN_FRIENDLY_PRESET = "[Gen 9] League Friendly";

export const SHOWDOWN_FRIENDLY_RULES = ["!! Max Team Size = 8", "Picked Team Size = 6"] as const;

export type ShowdownMode = "open" | "closed";

export const SHOWDOWN_MODES: readonly ShowdownMode[] = ["closed", "open"];

export function showdownPreset(mode: ShowdownMode): string {
  return mode === "open" ? SHOWDOWN_OPEN_PRESET : SHOWDOWN_PRESET;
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

export function showdownBattleRoom(matchId: string, game: number, mode: ShowdownMode): string {
  const format = toID(showdownPreset(mode));
  return `battle-${format}-${matchId.toLowerCase().replace(/[^a-z0-9]+/g, "")}g${game}`;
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
