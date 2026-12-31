import { dexFor } from "./dex.js";
import type { Foe } from "./feed.js";

const REPLAY_GEN = 7;

export const REPLAY_MOST = 600_000;

export const FIGHT_REPLAY_PREFIX = "fight-";

export const FIGHT_FORMAT = "Pokémon Z";

export const WILD_SIDE = "Salvaje";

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
  "-ability",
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

const ABILITY_AT: Record<string, number> = { "-ability": 2 };

function speciesNamed(details: string): string {
  const [id = "", ...rest] = details.split(", ");
  const species = dexFor(REPLAY_GEN).species.get(id);
  return [species.exists ? species.name : id, ...rest].join(", ");
}

function moveNamed(id: string): string {
  const move = dexFor(REPLAY_GEN).moves.get(id);
  return move.exists ? move.name : id;
}

function abilityNamed(id: string): string {
  const ability = dexFor(REPLAY_GEN).abilities.get(id);
  return ability.exists ? ability.name : id;
}

function partNamed(command: string, at: number, part: string): string {
  if (at === DETAILS_AT[command]) return speciesNamed(part);
  if (at === MOVE_AT[command]) return moveNamed(part);
  return at === ABILITY_AT[command] ? abilityNamed(part) : part;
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
      return [parts.map((part, i) => partNamed(command, i - 1, part)).join("|")];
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

type Listed = { details: string; fainted: boolean; finisher: boolean };

function foesOf(log: string): Listed[] {
  const foes: Listed[] = [];
  const out = new Map<string, number>();
  let struck = "";
  const speciesOf = (details: string) => details.split(", ")[0];
  for (const line of log.split("\n")) {
    const [, command, who = "", details = ""] = line.split("|");
    if (command === "faint" && who.startsWith("p1")) {
      const by = out.get(struck) ?? [...out.values()].find((i) => !foes[i]!.fainted);
      for (const [i, foe] of foes.entries()) foe.finisher = i === by;
    }
    if (!who.startsWith("p2")) continue;
    if (command === "poke") foes.push({ details, fainted: false, finisher: false });
    const slot = who.slice(0, 3);
    if (command === "move") struck = slot;
    if (command === "switch" || command === "replace") {
      if (struck === slot) struck = "";
      out.delete(slot);
      const taken = new Set(out.values());
      const free = foes.flatMap((foe, i) => (foe.fainted || taken.has(i) ? [] : [i]));
      const at = free.find((i) => foes[i]!.details === details) ?? free.find((i) => speciesOf(foes[i]!.details) === speciesOf(details));
      if (at !== undefined) out.set(slot, at);
    }
    const fallen = command === "faint" ? out.get(slot) : undefined;
    if (fallen !== undefined) foes[fallen]!.fainted = true;
  }
  return foes;
}

export function replayFoes(log: string): Foe[] {
  return foesOf(log).map(({ details, ...rest }) => {
    const [species = "", ...parts] = details.split(", ");
    const level = parts.find((part) => /^L\d+$/.test(part));
    return { species, level: level ? Number(level.slice(1)) : 100, shiny: parts.includes("shiny"), ...rest };
  });
}
