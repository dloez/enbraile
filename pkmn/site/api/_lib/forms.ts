import { eq, inArray, sql } from "drizzle-orm";
import type { Sheet, SheetPokemon } from "../../shared/snapshot.js";
import { db } from "./db.js";
import { rolledForms, type RolledAbilities } from "./export/forms.js";
import { snapshot } from "./schema.js";

const rolled = sql<RolledAbilities | null>`json_extract(${snapshot.world}, '$.randomizer.abilities')`.mapWith((value: string | null) => (value === null ? null : (JSON.parse(value) as RolledAbilities)));

export async function rolledAbilities(ids: readonly string[]): Promise<ReadonlyMap<string, RolledAbilities>> {
  if (ids.length === 0) return new Map();
  const rows = await db.select({ id: snapshot.id, rolled }).from(snapshot).where(ids.length === 1 ? eq(snapshot.id, ids[0]!) : inArray(snapshot.id, [...ids]));
  return new Map(rows.flatMap((row) => (row.rolled ? [[row.id, row.rolled] as const] : [])));
}

export function withForms<S extends Pick<Sheet, "pokemon">>(sheet: S, table: RolledAbilities | undefined): S {
  if (!table) return sheet;
  return { ...sheet, pokemon: sheet.pokemon.map((p): SheetPokemon => ({ ...p, forms: p.forms ?? rolledForms(p, table) })) };
}
