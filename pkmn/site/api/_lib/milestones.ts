import { and, asc, eq, isNotNull, isNull, notExists } from "drizzle-orm";
import { type MilestoneMark, roundPcName } from "../../shared/series.js";
import type { Reader, Tx } from "./db.js";
import { cupMilestoneOf } from "../../shared/save-upload.js";
import { milestone, seriesSettings, snapshot } from "./schema.js";

export type ListedMilestone = { id: string; name: string; mark: MilestoneMark };

export type RoundPcMilestone = { id: string; roundGymId: string };

export function listedMilestones(tx: Reader, seriesId: string): ListedMilestone[] {
  return tx
    .select({ id: milestone.id, name: milestone.name, mark: milestone.mark })
    .from(milestone)
    .where(and(eq(milestone.seriesId, seriesId), isNull(milestone.roundGymId)))
    .orderBy(asc(milestone.position))
    .all();
}

export type CupMilestone = { id: string; name: string; scored: boolean };

export function cupMilestone(tx: Reader, seriesId: string): CupMilestone | null {
  const scored = tx.select({ version: seriesSettings.version }).from(seriesSettings).where(eq(seriesSettings.seriesId, seriesId)).limit(1).get() !== undefined;
  const found = cupMilestoneOf(listedMilestones(tx, seriesId), scored);
  return found ? { id: found.id, name: found.name, scored } : null;
}

export function roundPcMilestones(tx: Reader, seriesId: string): RoundPcMilestone[] {
  return tx
    .select({ id: milestone.id, roundGymId: milestone.roundGymId })
    .from(milestone)
    .where(and(eq(milestone.seriesId, seriesId), isNotNull(milestone.roundGymId)))
    .all()
    .flatMap((one) => (one.roundGymId === null ? [] : [{ id: one.id, roundGymId: one.roundGymId }]));
}

export function dropEmptyRoundPcs(tx: Tx, seriesId: string): void {
  tx.delete(milestone)
    .where(
      and(
        eq(milestone.seriesId, seriesId),
        isNotNull(milestone.roundGymId),
        notExists(tx.select({ id: snapshot.id }).from(snapshot).where(eq(snapshot.milestoneId, milestone.id))),
      ),
    )
    .run();
}

export function placeMilestones(tx: Tx, seriesId: string, listed: readonly ListedMilestone[], roundPcs: readonly RoundPcMilestone[]): void {
  let round = 0;
  const rows = listed.flatMap((at) => {
    if (at.mark === "round") round += 1;
    const pc = roundPcs.find((one) => one.roundGymId === at.id);
    return [{ ...at, roundGymId: null }, ...(pc ? [{ id: pc.id, name: roundPcName(round), mark: "none" as const, roundGymId: at.id }] : [])];
  });
  const stored = tx.select({ id: milestone.id }).from(milestone).where(eq(milestone.seriesId, seriesId)).all();
  for (const [index, { id }] of stored.entries()) tx.update(milestone).set({ position: -1 - index, name: id }).where(eq(milestone.id, id)).run();
  for (const [position, row] of rows.entries()) {
    const { id, ...values } = { ...row, position };
    tx.insert(milestone).values({ id, seriesId, ...values }).onConflictDoUpdate({ target: milestone.id, set: values }).run();
  }
}

export function roundPcMilestone(tx: Tx, seriesId: string, gymId: string): string {
  const held = roundPcMilestones(tx, seriesId);
  const found = held.find((one) => one.roundGymId === gymId);
  if (found) return found.id;
  const id = crypto.randomUUID();
  placeMilestones(tx, seriesId, listedMilestones(tx, seriesId), [...held, { id, roundGymId: gymId }]);
  return id;
}
