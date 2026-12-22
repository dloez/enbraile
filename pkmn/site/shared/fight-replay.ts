import { dexFor } from "./dex.js";

const REPLAY_GEN = 7;

export const REPLAY_MOST = 600_000;

export const FIGHT_REPLAY_PREFIX = "fight-";

export const FIGHT_FORMAT = "Pokémon Z";

const DRAWN = new Set([
  "gametype",
  "player",
  "teamsize",
  "gen",
  "clearpoke",
  "poke",
  "start",
  "turn",
  "switch",
  "replace",
  "move",
  "faint",
  "detailschange",
  "win",
  "tie",
  "-message",
  "-anim",
  "-damage",
  "-heal",
  "-status",
  "-curestatus",
  "-boost",
  "-unboost",
  "-start",
  "-end",
  "-weather",
  "-fieldstart",
  "-fieldend",
  "-sidestart",
  "-sideend",
]);

const DETAILS_AT: Record<string, number> = { poke: 2, switch: 2, replace: 2, detailschange: 2 };

const MOVE_AT: Record<string, number> = { move: 2, "-anim": 2 };

function speciesNamed(details: string): string {
  const [id = "", ...rest] = details.split(", ");
  const species = dexFor(REPLAY_GEN).species.get(id);
  return [species.exists ? species.name : id, ...rest].join(", ");
}

function moveNamed(id: string): string {
  const move = dexFor(REPLAY_GEN).moves.get(id);
  return move.exists ? move.name : id;
}

export function fightReplay(data: unknown): string | null {
  const sent = typeof data === "object" && data !== null && "replay" in data ? data.replay : null;
  if (typeof sent !== "string" || sent.length > REPLAY_MOST) return null;
  const lines = sent
    .replace(/</g, "")
    .split("\n")
    .flatMap((line) => {
      const parts = line.split("|");
      const command = parts[1] ?? "";
      if (parts[0] !== "" || !DRAWN.has(command)) return [];
      const details = DETAILS_AT[command];
      const move = MOVE_AT[command];
      return [parts.map((part, i) => (i - 1 === details ? speciesNamed(part) : i - 1 === move ? moveNamed(part) : part)).join("|")];
    });
  return lines.length ? lines.join("\n") : null;
}

export function sharedReplay(data: unknown): string | null {
  const of = typeof data === "object" && data !== null && "replayOf" in data ? data.replayOf : null;
  return typeof of === "string" ? of : null;
}

export function replaySides(log: string): string[] {
  return ["p1", "p2"].map((side) => new RegExp(`^\\|player\\|${side}\\|([^|\\n]*)`, "m").exec(log)?.[1] ?? "");
}
