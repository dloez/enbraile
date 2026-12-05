import { and, eq, inArray, isNotNull, lt, ne, sql } from "drizzle-orm";
import { DEFAULT_COSTS } from "../../shared/games.js";
import { MINI_SETA } from "../../shared/items.js";
import type { Snapshot } from "../../shared/snapshot.js";
import { ledgerSpends, spentAt } from "../../shared/spends.js";
import { db } from "./db.js";
import { game, milestone, save, series, snapshot, team, teamSource } from "./schema.js";
import { itemsMatching, pokemonFields } from "./snapshot-parts.js";

type Source = { id: string; seriesId: string; playerId: string; data: Snapshot };

const spendable = itemsMatching(`$[*] ? (@.item == ${JSON.stringify(MINI_SETA)} || @.item like_regex "^[a-z]+mint$" flag "i")`);

export async function spentSnapshots(sources: readonly Source[], asOf: Date | null, except: string): Promise<Map<string, Snapshot>> {
  const seriesIds = [...new Set(sources.map((s) => s.seriesId))];
  if (seriesIds.length === 0) return new Map();
  const kept = await db
    .select({ id: series.id, abilitySetas: game.abilitySetas, mintPrice: game.mintPrice })
    .from(series)
    .leftJoin(game, eq(game.id, series.gameId))
    .where(and(inArray(series.id, seriesIds), eq(series.siteSpends, true), eq(series.ingestion, "manual")));
  const out = new Map<string, Snapshot>();
  const pairs = new Map<string, Source[]>();
  for (const source of sources.filter((s) => kept.some((k) => k.id === s.seriesId))) {
    const key = `${source.seriesId} ${source.playerId}`;
    pairs.set(key, [...(pairs.get(key) ?? []), source]);
  }
  for (const held of pairs.values()) {
    const { seriesId, playerId } = held[0]!;
    const costs = kept.find((k) => k.id === seriesId)!;
    const ledger = await db
      .select({
        id: snapshot.id,
        position: milestone.position,
        items: spendable,
        money: sql<number | null>`(${snapshot.data}->'trainer'->>'money')::int`,
        pokemon: pokemonFields("species", "ability", "nature", "personalId"),
      })
      .from(snapshot)
      .innerJoin(save, eq(save.id, snapshot.saveId))
      .innerJoin(milestone, eq(milestone.id, snapshot.milestoneId))
      .where(and(eq(save.seriesId, seriesId), eq(save.userId, playerId)));
    if (ledger.length === 0) continue;
    const locked = await db
      .selectDistinct({ id: team.id, lockedAt: team.lockedAt, slots: team.slots })
      .from(team)
      .innerJoin(teamSource, eq(teamSource.teamId, team.id))
      .where(
        and(
          eq(team.ownerId, playerId),
          isNotNull(team.lockedAt),
          ne(team.id, except),
          inArray(teamSource.snapshotId, ledger.map((s) => s.id)),
          asOf ? lt(team.lockedAt, asOf) : undefined,
        ),
      );
    if (locked.length === 0) continue;
    const spends = ledgerSpends(
      ledger.map(({ id, position, items, money, pokemon }) => ({ id, position, data: { items, money, pokemon } })),
      locked.map((one) => ({ id: one.id, lockedAt: one.lockedAt!, slots: one.slots })),
      costs.abilitySetas === null || costs.mintPrice === null ? DEFAULT_COSTS : { abilitySetas: costs.abilitySetas, mintPrice: costs.mintPrice },
    );
    for (const source of held) {
      const position = ledger.find((s) => s.id === source.id)?.position;
      if (position !== undefined) out.set(source.id, spentAt(source.data, position, spends));
    }
  }
  return out;
}
