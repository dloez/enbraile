import { eq } from "drizzle-orm";
import { showdownBattleRoom, showdownName, toID } from "../../shared/showdown.js";
import { db } from "./db.js";
import { readyGame } from "./match.js";
import { leagueMatch, user } from "./schema.js";

const READY_TIMEOUT_MS = 10 * 1000;
const NOT_READY = 404;

export async function startWhenReady(matchId: string): Promise<void> {
  const base = process.env.SHOWDOWN_SERVER_URL?.replace(/\/+$/, "");
  const secret = process.env.SHOWDOWN_SECRET;
  if (!base || !secret) return;
  try {
    const [match] = await db.select().from(leagueMatch).where(eq(leagueMatch.id, matchId));
    if (!match) return;
    const ready = await readyGame(db, match);
    if (!ready) return;
    const [player] = await db.select({ name: user.name }).from(user).where(eq(user.id, match.playerA));
    if (!player) return;
    const room = showdownBattleRoom(match.id, ready.number, ready.format, ready.mode);
    const response = await fetch(`${base}/enbraile/battles/${room}/ready?${new URLSearchParams({ player: toID(showdownName(player.name)) })}`, {
      method: "POST",
      headers: { authorization: `Bearer ${secret}` },
      signal: AbortSignal.timeout(READY_TIMEOUT_MS),
    });
    await response.body?.cancel();
    if (!response.ok && response.status !== NOT_READY) console.warn(`Showdown game ${room}: the server answered ${response.status}`);
  } catch (error) {
    console.warn(`Showdown game of match ${matchId}: ${error instanceof Error ? error.message : String(error)}`);
  }
}
