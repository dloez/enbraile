import * as z from "zod";
import { uploadDone } from "./games.js";
import { isGym, type MilestoneMark } from "./series.js";
import { exportReport } from "./snapshot.js";

export const largestSaveZip = 100 * 1024 * 1024;

export const largestExport = 10 * 1024 * 1024;

export function isExportName(name: string): boolean {
  return name.toLowerCase().endsWith(".json");
}

export const saveFileName = z
  .string()
  .trim()
  .min(1)
  .max(255)
  .refine((name) => name.toLowerCase().endsWith(".zip") || isExportName(name), "Not a zip or an export");

export const saveUploadRequest = z.object({ fileName: saveFileName, size: z.number().int().positive() });

export const saveUploadDone = uploadDone.extend({ fileName: saveFileName });

export const saveSlot = z.object({
  entry: z.string(),
  name: z.string(),
  savedAt: z.string(),
  badges: z.number().int().nullable(),
  hallOfFame: z.number().int().nullable(),
  suggested: z.string().nullable(),
});

export const uploadedSave = z.object({
  key: z.string(),
  fileName: z.string(),
  size: z.number().int(),
  slots: z.array(saveSlot),
  export: z.object({ pokemon: z.number().int(), report: exportReport }).nullable(),
});

export const snapshotRequest = z.object({
  key: z.string().min(1),
  fileName: saveFileName,
  slot: z.string().min(1).nullable(),
  milestone: z.string().min(1),
});

export const savedSnapshot = z.object({
  milestone: z.string(),
  pokemon: z.number().int(),
  fainted: z.number().int(),
  replaced: z.boolean(),
  rolled: z.number().int().nullable(),
  sideFile: z.string().nullable(),
  missing: exportReport.nullable(),
});

export function epilogueOf<M extends { mark: MilestoneMark }>(milestones: readonly M[]): M | undefined {
  const door = milestones.findIndex((m) => m.mark === "league");
  return door === -1 ? undefined : milestones[door + 1];
}

export function tournamentMilestoneOf<M extends { mark: MilestoneMark }>(milestones: readonly M[], scored: boolean): M | undefined {
  return (scored ? epilogueOf(milestones) : undefined) ?? milestones.findLast((m) => m.mark === "tournament");
}

export function suggestMilestone(
  milestones: readonly { name: string; mark: MilestoneMark }[],
  progress: { badges: number | null; hallOfFame: number | null },
): string | null {
  if (progress.hallOfFame && progress.hallOfFame > 0) {
    const after = epilogueOf(milestones);
    if (after) return after.name;
    const league = milestones.find((m) => /league/i.test(m.name));
    if (league) return league.name;
  }
  if (progress.badges && progress.badges > 0) {
    const badges = progress.badges;
    const gym = milestones.find((m) => isGym(m.name, badges));
    if (gym) return gym.name;
  }
  return null;
}

export type SaveSlot = z.infer<typeof saveSlot>;

export type UploadedSave = z.infer<typeof uploadedSave>;

export type SavedSnapshot = z.infer<typeof savedSnapshot>;
