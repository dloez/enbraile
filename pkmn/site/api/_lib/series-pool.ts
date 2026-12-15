import { desc, eq } from "drizzle-orm";
import { buildGen } from "../../shared/games.js";
import { DEFAULT_POOL, seriesPoolOf, type TeamPool } from "../../shared/pool.js";
import type { Reader } from "./db.js";
import { game, series, seriesSettings } from "./schema.js";

export function seriesPool(tx: Reader, seriesId: string): TeamPool {
  const row = tx
    .select({ showdown: series.showdown, baseBuild: game.baseBuild })
    .from(series)
    .leftJoin(game, eq(game.id, series.gameId))
    .where(eq(series.id, seriesId))
    .get();
  if (!row) return DEFAULT_POOL;
  const held = tx
    .select({ settings: seriesSettings.settings })
    .from(seriesSettings)
    .where(eq(seriesSettings.seriesId, seriesId))
    .orderBy(desc(seriesSettings.version))
    .limit(1)
    .get();
  return seriesPoolOf({ gen: row.showdown.gen, gameGen: buildGen(row.baseBuild ?? null), catchMax: held?.settings.catchMax ?? null, capped: held?.settings.learnableMoves === "cap" });
}
