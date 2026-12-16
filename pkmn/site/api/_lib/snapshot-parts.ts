import { eq, type SQL, sql } from "drizzle-orm";
import { MINI_SETA } from "../../shared/items.js";
import type { FaintedPokemon, SheetItem, SheetPokemon } from "../../shared/snapshot.js";
import { snapshot } from "./schema.js";

export const takenSnapshot = (): SQL => eq(snapshot.standIn, false);

const FIELD = /^[A-Za-z]+$/;

function keys(fields: readonly string[]): SQL {
  for (const field of fields) if (!FIELD.test(field)) throw new Error(`Bad snapshot field: ${field}`);
  return sql.raw(fields.map((field) => `'${field}'`).join(", "));
}

const parsed = <T>(inner: SQL): SQL<T> => sql<T>`${inner}`.mapWith((value: string) => JSON.parse(value) as T);

type Lists = { pokemon: SheetPokemon; fainted: FaintedPokemon };

export function listFields<L extends keyof Lists, K extends keyof Lists[L]>(list: L, ...fields: K[]): SQL<Pick<Lists[L], K>[]> {
  return parsed(sql`coalesce((
    select json_group_array(json((select json_group_object(field.key, field.value) from json_each(mon.value) as field where field.key in (${keys(fields.map(String))}))) order by mon.key)
    from json_each(${snapshot.data}, ${sql.raw(`'$.${list}'`)}) as mon
  ), '[]')`);
}

export function pokemonFields<K extends keyof SheetPokemon>(...fields: K[]): SQL<Pick<SheetPokemon, K>[]> {
  return listFields("pokemon", ...fields);
}

export function spendableItems(): SQL<SheetItem[]> {
  return parsed(sql`coalesce((
    select json_group_array(json(item.value) order by item.key)
    from json_each(${snapshot.data}, '$.items') as item
    where item.value ->> 'item' = ${MINI_SETA}
      or (lower(item.value ->> 'item') glob '?*mint' and lower(item.value ->> 'item') not glob '*[^a-z]*')
  ), '[]')`);
}

export function speciesList(): SQL<string[]> {
  return parsed(sql`coalesce((
    select json_group_array(json(mon.value -> '$.species') order by mon.key)
    from json_each(${snapshot.data}, '$.pokemon') as mon
    where json_type(mon.value, '$.species') is not null
  ), '[]')`);
}

export function hatchedIn(list: "pokemon" | "fainted"): SQL<number> {
  return sql<number>`(select count(*) from json_each(${snapshot.data}, ${sql.raw(`'$.${list}'`)}) as mon where json_type(mon.value, '$.details.obtained.hatchedAt') in ('integer', 'real'))`;
}

export function money(): SQL<number | null> {
  return sql<number | null>`cast(${snapshot.data} ->> '$.trainer.money' as integer)`;
}

export function documentPart<T>(path: string): SQL<T> {
  if (!/^\$(\.[A-Za-z]+)+$/.test(path)) throw new Error(`Bad snapshot path: ${path}`);
  return parsed(sql`${snapshot.data} -> ${sql.raw(`'${path}'`)}`);
}
