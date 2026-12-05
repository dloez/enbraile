import { type SQL, sql } from "drizzle-orm";
import type { FaintedPokemon, SheetItem, SheetPokemon } from "../../shared/snapshot.js";
import { snapshot } from "./schema.js";

const FIELD = /^[A-Za-z]+$/;

function keys(fields: readonly string[]): SQL {
  for (const field of fields) if (!FIELD.test(field)) throw new Error(`Bad snapshot field: ${field}`);
  return sql.raw(`array[${fields.map((field) => `'${field}'`).join(", ")}]::text[]`);
}

type Lists = { pokemon: SheetPokemon; fainted: FaintedPokemon };

export function listFields<L extends keyof Lists, K extends keyof Lists[L]>(list: L, ...fields: K[]): SQL<Pick<Lists[L], K>[]> {
  return sql<Pick<Lists[L], K>[]>`coalesce((
    select jsonb_agg((select coalesce(jsonb_object_agg(field.key, field.value), '{}'::jsonb) from jsonb_each(mon.value) as field where field.key = any(${keys(fields.map(String))})) order by mon.ordinality)
    from jsonb_array_elements(${snapshot.data}->${sql.raw(`'${list}'`)}) with ordinality as mon
  ), '[]'::jsonb)`;
}

export function pokemonFields<K extends keyof SheetPokemon>(...fields: K[]): SQL<Pick<SheetPokemon, K>[]> {
  return listFields("pokemon", ...fields);
}

export function itemsMatching(path: string): SQL<SheetItem[]> {
  return sql<SheetItem[]>`coalesce(jsonb_path_query_array(${snapshot.data}->'items', ${path}::jsonpath), '[]'::jsonb)`;
}
