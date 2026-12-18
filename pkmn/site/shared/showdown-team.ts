import { Dex, type StatID, type StatsTable } from "@pkmn/dex";
import { describeItem } from "./describe.js";
import { LEAGUE_LEVEL } from "./league.js";
import { memberMon, type Stocks } from "./member-mon.js";
import { currentAbility, STATS, type Mon } from "./mon.js";
import { megaAbilityLine } from "./showdown.js";
import { isFree, MAX_IV, MAX_LEVEL, type ShownMember, type ShownSlots } from "./team.js";

const gen = Dex.forGen(9);

const STAT_LABELS: Record<StatID, string> = { hp: "HP", atk: "Atk", def: "Def", spa: "SpA", spd: "SpD", spe: "Spe" };

function english(entry: { exists: boolean; name: string }, id: string): string {
  return entry.exists ? entry.name : id;
}

export const LEAGUE_EVS = "EVs: 1 HP / 1 Atk / 1 Def / 1 SpA / 1 SpD / 1 Spe";

function ivLine(ivs: StatsTable | null): string | null {
  if (!ivs) return null;
  const below = STATS.filter((stat) => ivs[stat] < MAX_IV).map((stat) => `${ivs[stat]} ${STAT_LABELS[stat]}`);
  return below.length ? `IVs: ${below.join(" / ")}` : null;
}

function evLine(evs: StatsTable | null): string | null {
  if (!evs) return null;
  const some = STATS.filter((stat) => evs[stat] > 0).map((stat) => `${evs[stat]} ${STAT_LABELS[stat]}`);
  return some.length ? `EVs: ${some.join(" / ")}` : null;
}

export function showdownNickname(nickname: string): string {
  return nickname
    .replace(/[|\s[\],\u202e]+/g, " ")
    .replace(/\s*@\s*/g, "@")
    .trim();
}

function nameLine(member: ShownMember, mon: Mon): string {
  const species = mon.species.name;
  const nick = mon.nickname ? showdownNickname(mon.nickname) : "";
  let line = nick && nick !== species ? `${nick} (${species})` : species;
  if (mon.gender === "M" || mon.gender === "F") line += ` (${mon.gender})`;
  if (member.item) line += ` @ ${english(gen.items.get(member.item), describeItem({ item: member.item, quantity: 1 }).name)}`;
  return line;
}

export function showdownMember(member: ShownMember, mon: Mon, level: number = LEAGUE_LEVEL): string {
  const lines = [nameLine(member, mon)];
  const abilityId = member.ability ?? currentAbility(mon);
  if (abilityId) {
    lines.push(`Ability: ${english(gen.abilities.get(abilityId), abilityId)}`);
  }
  const drawn = member.item === null ? undefined : mon.others.find((one) => one.stone === member.item)?.abilities[0]?.id;
  if (drawn) lines.push(megaAbilityLine(english(gen.abilities.get(drawn), drawn)));
  if (isFree(member)) {
    if (member.level !== MAX_LEVEL) lines.push(`Level: ${member.level}`);
    const evs = evLine(member.evs);
    if (evs) lines.push(evs);
  } else {
    lines.push(`Level: ${level}`);
    if (mon.shiny) lines.push("Shiny: Yes");
    lines.push(LEAGUE_EVS);
  }
  if (mon.nature) lines.push(`${english(gen.natures.get(mon.nature.id), mon.nature.name)} Nature`);
  const ivs = ivLine(mon.ivs);
  if (ivs) lines.push(ivs);
  for (const move of member.moves) if (move) lines.push(`- ${english(gen.moves.get(move), move)}`);
  return lines.join("\n");
}

export function showdownTeam(slots: ShownSlots, stocks: Stocks, level: number = LEAGUE_LEVEL): string {
  return slots
    .flatMap((member) => {
      const mon = memberMon(member, stocks);
      return member && mon && mon.species.known ? [showdownMember(member, mon, level)] : [];
    })
    .join("\n\n");
}
