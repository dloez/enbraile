import { and, asc, eq, isNull, notInArray } from "drizzle-orm";
import { Hono } from "hono";
import { newSetInput, type SavedSet, setInput, setsIn, type SetTeam } from "../../shared/set.js";
import { body } from "./body.js";
import { db, folded } from "./db.js";
import { pokemonSet, series, team } from "./schema.js";
import { examsOwed, seriesShown, viewer } from "./series-data.js";
import { says } from "./i18n.js";
import { ownTags } from "./tags.js";

const t = says({
  en: {
    signIn: "Sign in first",
    notSet: "Not a set",
    noSet: "No such set",
    noSeries: "No such series",
  },
  es: {
    signIn: "Inicia sesión primero",
    notSet: "No es un set",
    noSet: "Ese set no existe",
    noSeries: "Esa serie no existe",
  },
});

export const sets = new Hono();

async function teamsWithSets(ownerId: string): Promise<Map<string, SetTeam[]>> {
  const rows = await db
    .select({ id: team.id, name: team.name, slots: team.slots })
    .from(team)
    .where(and(eq(team.ownerId, ownerId), isNull(team.lockedAt)))
    .orderBy(asc(folded(team.name)));
  const held = new Map<string, SetTeam[]>();
  for (const row of rows) for (const set of setsIn(row.slots)) held.set(set, [...(held.get(set) ?? []), { id: row.id, name: row.name }]);
  return held;
}

sets.get("/", async (c) => {
  const reader = await viewer(c.req.raw);
  if (!reader) return c.json({ error: t(c).signIn }, 401);
  const species = c.req.query("species");
  const number = Number(c.req.query("series"));
  const owed = await examsOwed(reader);
  const rows = await db
    .select({ set: pokemonSet, series: series.number })
    .from(pokemonSet)
    .innerJoin(series, eq(series.id, pokemonSet.seriesId))
    .where(and(eq(pokemonSet.ownerId, reader.id), owed.length ? notInArray(pokemonSet.seriesId, owed.map((one) => one.id)) : undefined, species ? eq(pokemonSet.species, species) : undefined, Number.isInteger(number) && number > 0 ? eq(series.number, number) : undefined))
    .orderBy(asc(series.number), asc(folded(pokemonSet.species)), asc(folded(pokemonSet.name)));
  const held = await teamsWithSets(reader.id);
  const list: SavedSet[] = rows.map(({ set: row, series: number }) => ({
    id: row.id,
    series: number,
    species: row.species,
    name: row.name,
    notes: row.notes,
    item: row.item,
    ability: row.ability,
    nature: row.nature,
    moves: row.moves,
    tags: row.tags,
    teams: held.get(row.id) ?? [],
    updatedAt: row.updatedAt.toISOString(),
  }));
  return c.json(list);
});

sets.post("/", async (c) => {
  const reader = await viewer(c.req.raw);
  if (!reader) return c.json({ error: t(c).signIn }, 401);
  const input = await body(c.req.raw, newSetInput);
  if (!input || !(await ownTags(reader.id, input.tags ?? []))) return c.json({ error: t(c).notSet }, 400);
  const { series: number, ...set } = input;
  const [home] = await db.select({ id: series.id }).from(series).where(and(eq(series.number, number), seriesShown(reader)));
  if (!home) return c.json({ error: t(c).noSeries }, 400);
  const id = crypto.randomUUID();
  await db.insert(pokemonSet).values({ id, ownerId: reader.id, seriesId: home.id, ...set });
  return c.json({ id });
});

sets.put("/:id", async (c) => {
  const reader = await viewer(c.req.raw);
  if (!reader) return c.json({ error: t(c).signIn }, 401);
  const input = await body(c.req.raw, setInput);
  if (!input || !(await ownTags(reader.id, input.tags ?? []))) return c.json({ error: t(c).notSet }, 400);
  const [changed] = await db
    .update(pokemonSet)
    .set({ ...input, updatedAt: new Date() })
    .where(and(eq(pokemonSet.id, c.req.param("id")), eq(pokemonSet.ownerId, reader.id)))
    .returning({ id: pokemonSet.id });
  if (!changed) return c.json({ error: t(c).noSet }, 404);
  return c.json({});
});

sets.delete("/:id", async (c) => {
  const reader = await viewer(c.req.raw);
  if (!reader) return c.json({ error: t(c).signIn }, 401);
  const [gone] = await db
    .delete(pokemonSet)
    .where(and(eq(pokemonSet.id, c.req.param("id")), eq(pokemonSet.ownerId, reader.id)))
    .returning({ id: pokemonSet.id });
  if (!gone) return c.json({ error: t(c).noSet }, 404);
  return c.json({});
});
