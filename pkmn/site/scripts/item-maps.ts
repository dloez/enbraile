import { isNotNull } from "drizzle-orm";
import { client, db } from "../api/_lib/db.js";
import { refreshItemMaps } from "../api/_lib/map-items.js";
import { game } from "../api/_lib/schema.js";
import { spotCount } from "../shared/map-items.js";

const games = await db.select().from(game).where(isNotNull(game.fileKey));
for (const row of games) {
  const maps = await refreshItemMaps(row.id, row.fileKey as string, row.baseBuild);
  console.log(`${row.name}: ${maps ? `${spotCount(maps)} items on ${maps.length} maps` : row.baseBuild ? "no maps read from its zip" : "no known base build"}`);
}
client.close();
