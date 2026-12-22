import { FIGHT_FORMAT, FIGHT_REPLAY_PREFIX, replaySides } from "../../shared/fight-replay.js";
import { putObject } from "./files.js";
import type { showdownBattle } from "./schema.js";

export function replayUrl(id: string | null): string | null {
  const client = process.env.SHOWDOWN_CLIENT_URL?.replace(/\/+$/, "");
  return client && id !== null ? `${client}/replays/${id}` : null;
}

export const battleLogKey = (id: string) => `showdown/battles/${id}.log`;

export async function keepBattleLog(id: string, log: string): Promise<string> {
  const key = battleLogKey(id);
  await putObject(key, Buffer.from(log), "text/plain; charset=utf-8");
  return key;
}

export async function keepFight(eventId: string, log: string): Promise<typeof showdownBattle.$inferInsert> {
  const id = `${FIGHT_REPLAY_PREFIX}${eventId}`;
  return { id, eventId, logKey: await keepBattleLog(id, log), players: replaySides(log), format: FIGHT_FORMAT };
}
