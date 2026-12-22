import { and, eq, isNull, like } from "drizzle-orm";
import { FIGHT_FORMAT, FIGHT_REPLAY_PREFIX, replayFoes, replaySides } from "../../shared/fight-replay.js";
import { db } from "./db.js";
import { putObject, readObject } from "./files.js";
import { showdownBattle } from "./schema.js";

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

type KeptFight = typeof showdownBattle.$inferInsert;

const fightId = (eventId: string) => `${FIGHT_REPLAY_PREFIX}${eventId}`;

export function shareFight(eventId: string, { logKey, players, format, foes }: KeptFight): KeptFight {
  return { id: fightId(eventId), eventId, logKey, players, format, foes };
}

export async function keepFight(eventId: string, log: string): Promise<KeptFight> {
  const id = fightId(eventId);
  return { id, eventId, logKey: await keepBattleLog(id, log), players: replaySides(log), format: FIGHT_FORMAT, foes: replayFoes(log) };
}

export async function fillFoes(): Promise<void> {
  const bare = await db
    .select({ id: showdownBattle.id, logKey: showdownBattle.logKey })
    .from(showdownBattle)
    .where(and(isNull(showdownBattle.foes), like(showdownBattle.id, `${FIGHT_REPLAY_PREFIX}%`)));
  let filled = 0;
  for (const { id, logKey } of bare) {
    try {
      const foes = replayFoes(Buffer.from(await readObject(logKey)).toString("utf8"));
      await db.update(showdownBattle).set({ foes }).where(eq(showdownBattle.id, id));
      filled += 1;
    } catch (error) {
      console.error(`rival of ${id} not read: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  if (bare.length) console.log(`rivals read from stored fights: ${filled} of ${bare.length}`);
}
