import type Database from "better-sqlite3";
import { eq } from "drizzle-orm";
import type { Reader } from "./db.js";
import { leagueClock } from "./schema.js";

const TICKING = [
  "series",
  "series_player",
  "milestone",
  "save",
  "snapshot",
  "team_source",
  "league_round",
  "league_tournament",
  "league_tournament_entrant",
  "league_match",
  "league_game",
  "league_game_side",
  "league_try",
] as const;

const OPS = ["insert", "update", "delete"] as const;

const TICK = "UPDATE league_clock SET value = value + 1 WHERE id = 1;";

const inLeague = (row: "NEW" | "OLD") => `(${row}.match_id IS NOT NULL OR ${row}.tournament_id IS NOT NULL)`;

const teamWhen: Record<(typeof OPS)[number], string> = {
  insert: inLeague("NEW"),
  update: `${inLeague("OLD")} OR ${inLeague("NEW")}`,
  delete: inLeague("OLD"),
};

export function clockTriggers(): string[] {
  const plain = TICKING.flatMap((table) =>
    OPS.map((op) => `CREATE TRIGGER IF NOT EXISTS "${table}_league_clock_${op}" AFTER ${op.toUpperCase()} ON "${table}" BEGIN ${TICK} END`),
  );
  const team = OPS.map((op) => `CREATE TRIGGER IF NOT EXISTS "team_league_clock_${op}" AFTER ${op.toUpperCase()} ON "team" WHEN ${teamWhen[op]} BEGIN ${TICK} END`);
  return [...plain, ...team];
}

export const CLOCK_TRIGGERS = (TICKING.length + 1) * OPS.length;

export function ensureClock(client: Database.Database): void {
  client.transaction(() => {
    client.prepare("INSERT INTO league_clock (id, value) VALUES (1, 1) ON CONFLICT (id) DO UPDATE SET value = value + 1").run();
    for (const statement of clockTriggers()) client.prepare(statement).run();
  }).immediate();
  const { held } = client.prepare("SELECT count(*) AS held FROM sqlite_master WHERE type = 'trigger' AND name LIKE '%\\_league\\_clock\\_%' ESCAPE '\\'").get() as { held: number };
  if (held !== CLOCK_TRIGGERS) throw new Error(`League clock has ${held} triggers, expected ${CLOCK_TRIGGERS}`);
}

export function readClock(db: Reader): string {
  const row = db.select({ value: leagueClock.value }).from(leagueClock).where(eq(leagueClock.id, 1)).get();
  return String(row?.value ?? "");
}
