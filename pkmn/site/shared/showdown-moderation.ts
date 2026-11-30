import * as z from "zod";
import { SHOWDOWN_ANNOUNCE_MOST, SHOWDOWN_REASON_MOST, SHOWDOWN_SETTINGS, type ShowdownSetting } from "./showdown.js";

const oneLine = (most: number) =>
  z
    .string()
    .trim()
    .max(most)
    .refine((text) => !/[\r\n]/.test(text), "One line only");

export const SHOWDOWN_ROOM_ID = /^[a-z0-9-]+$/;

export const kickInput = z.object({
  room: z.string().regex(SHOWDOWN_ROOM_ID).optional(),
  reason: oneLine(SHOWDOWN_REASON_MOST).optional(),
});

export const lockInput = z.object({
  reason: oneLine(SHOWDOWN_REASON_MOST).optional(),
  week: z.boolean().optional(),
});

const settingNames = Object.keys(SHOWDOWN_SETTINGS) as [ShowdownSetting, ...ShowdownSetting[]];

export const settingInput = z
  .object({ setting: z.enum(settingNames), value: z.string().trim().toLowerCase() })
  .refine((input) => SHOWDOWN_SETTINGS[input.setting].test(input.value), { message: "Not a value this setting takes", path: ["value"] });

export const announceInput = z.object({ message: oneLine(SHOWDOWN_ANNOUNCE_MOST).min(1) });
