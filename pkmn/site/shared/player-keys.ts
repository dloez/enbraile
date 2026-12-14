import * as z from "zod";

export const PLAYER_FILE = "z_player.json";

export const SETTINGS_FILE = "z_settings.json";

export const playerFile = z.object({ site: z.string(), series: z.int().positive(), id: z.string(), key: z.string() });

export const adminKey = z.object({
  userId: z.string(),
  name: z.string(),
  heldSince: z.string().nullable(),
  revoked: z.int(),
  lastRevokedAt: z.string().nullable(),
});

export const adminKeys = z.object({ builds: z.boolean(), players: z.array(adminKey) });

export const keyRevoked = z.object({});

export const packageMinimum = z.object({ release: z.int().nullable(), minimum: z.int().nullable() });

export const packageMinimumInput = z.object({ minimum: z.int().positive().nullable() });

export type PlayerFile = z.infer<typeof playerFile>;

export type AdminKey = z.infer<typeof adminKey>;

export type AdminKeys = z.infer<typeof adminKeys>;

export type PackageMinimum = z.infer<typeof packageMinimum>;
