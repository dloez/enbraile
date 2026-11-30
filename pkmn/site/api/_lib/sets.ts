import { and, asc, eq, isNull } from "drizzle-orm";
import { Hono } from "hono";
import { newSetInput, type SavedSet, setInput, setsIn, type SetTeam } from "../../shared/set.js";
import { body } from "./body.js";
import { db } from "./db.js";
import { pokemonSet, team } from "./schema.js";
import { viewer } from "./series-data.js";
import { says } from "./i18n.js";
import { ownTags } from "./tags.js";

const t = says({
  en: {
    signIn: "Sign in first",
    notSet: "Not a set",
    noSet: "No such set",
  },
  es: {
    signIn: "Inicia sesión primero",
    notSet: "No es un set",
    noSet: "Ese set no existe",
  },
});

export const sets = new Hono();

async function teamsWithSets(ownerId: string): Promise<Map<string, SetTeam[]>> {
  const rows = await db
    .select({ id: team.id, name: team.name, slots: team.slots })
    .from(team)
    .where(and(eq(team.ownerId, ownerId), isNull(team.lockedAt)))
    .orderBy(asc(team.name));
  const held = new Map<string, SetTeam[]>();
  for (const row of rows) for (const set of setsIn(row.slots)) held.set(set, [...(held.get(set) ?? []), { id: row.id, name: row.name }]);
  return held;
}

sets.get("/", async (c) => {
  const reader = await viewer(c.req.raw);
  if (!reader) return c.json({ error: t(c).signIn }, 401);
  const species = c.req.query("species");
  const rows = await db
    .select()
    .from(pokemonSet)
    .where(and(eq(pokemonSet.ownerId, reader.id), species ? eq(pokemonSet.species, species) : undefined))
    .orderBy(asc(pokemonSet.species), asc(pokemonSet.name));
  const held = await teamsWithSets(reader.id);
  const list: SavedSet[] = rows.map((row) => ({
    id: row.id,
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
  const id = crypto.randomUUID();
  await db.insert(pokemonSet).values({ id, ownerId: reader.id, ...input });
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
