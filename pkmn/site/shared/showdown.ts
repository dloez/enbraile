export const SHOWDOWN_FORMAT = "[Gen 9] Custom Game";

export const SHOWDOWN_CLAUSES = {
  Species: "Species Clause",
  Sleep: "Sleep Clause Mod",
  OHKO: "OHKO Clause",
  "Evasion Moves": "Evasion Moves Clause",
} as const;

export const SHOWDOWN_PRESET = "[Gen 9] League Custom Game";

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

export function showdownBattleRoom(matchId: string, game: number): string {
  const format = SHOWDOWN_PRESET.toLowerCase().replace(/[^a-z0-9]+/g, "");
  return `battle-${format}-${matchId.toLowerCase().replace(/[^a-z0-9]+/g, "")}g${game}`;
}
