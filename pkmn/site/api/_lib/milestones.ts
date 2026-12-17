import { asc, eq } from "drizzle-orm";
import type { MilestoneMark } from "../../shared/series.js";
import type { Reader, Tx } from "./db.js";
import { tournamentMilestoneOf } from "../../shared/save-upload.js";
import { milestone, seriesSettings } from "./schema.js";

export type ListedMilestone = { id: string; name: string; mark: MilestoneMark };

export function listedMilestones(tx: Reader, seriesId: string): ListedMilestone[] {
  return tx
    .select({ id: milestone.id, name: milestone.name, mark: milestone.mark })
    .from(milestone)
    .where(eq(milestone.seriesId, seriesId))
    .orderBy(asc(milestone.position))
    .all();
}

export type TournamentMilestone = { id: string; name: string; scored: boolean };

export function tournamentMilestone(tx: Reader, seriesId: string): TournamentMilestone | null {
  const scored = tx.select({ version: seriesSettings.version }).from(seriesSettings).where(eq(seriesSettings.seriesId, seriesId)).limit(1).get() !== undefined;
  const found = tournamentMilestoneOf(listedMilestones(tx, seriesId), scored);
  return found ? { id: found.id, name: found.name, scored } : null;
}

export function placeMilestones(tx: Tx, seriesId: string, listed: readonly ListedMilestone[]): void {
  const stored = tx.select({ id: milestone.id }).from(milestone).where(eq(milestone.seriesId, seriesId)).all();
  for (const [index, { id }] of stored.entries()) tx.update(milestone).set({ position: -1 - index, name: id }).where(eq(milestone.id, id)).run();
  for (const [position, { id, ...row }] of listed.entries()) {
    const values = { ...row, position };
    tx.insert(milestone).values({ id, seriesId, ...values }).onConflictDoUpdate({ target: milestone.id, set: values }).run();
  }
}
