import { isNotNull } from "drizzle-orm";
import { client, db } from "../api/_lib/db.js";
import { refreshGameDex } from "../api/_lib/game-dex.js";
import { refreshItemIcons } from "../api/_lib/item-icons.js";
import { game } from "../api/_lib/schema.js";

const games = await db.select().from(game).where(isNotNull(game.fileKey));
for (const row of games) {
  const icons = await refreshItemIcons(row.id, row.fileKey as string, row.itemIcons);
  await refreshGameDex(row.id, row.fileKey as string);
  console.log(`${row.name}: ${icons ? `${Object.keys(icons.at).length} item icons` : "no item icons in its zip"}`);
}
client.close();
