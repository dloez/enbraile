import { and, asc, eq, isNotNull } from "drizzle-orm";
import { Hono } from "hono";
import { isDefaultTag, newTagInput, pokemonTagsInput, type TagsPage } from "../../shared/tags.js";
import { body } from "./body.js";
import { db, write, folded } from "./db.js";
import { playerTag, pokemonSet, pokemonTag } from "./schema.js";
import { viewer } from "./series-data.js";
import { says } from "./i18n.js";

const t = says({
  en: {
    signIn: "Sign in first",
    notTag: "Not a tag",
    noTag: "No such tag",
    taken: "You already have a tag by that name",
  },
  es: {
    signIn: "Inicia sesión primero",
    notTag: "No es una etiqueta",
    noTag: "Esa etiqueta no existe",
    taken: "Ya tienes una etiqueta con ese nombre",
  },
});

export const tags = new Hono();

export async function ownTags(ownerId: string, ids: readonly string[]): Promise<boolean> {
  const custom = ids.filter((id) => !isDefaultTag(id));
  if (custom.length === 0) return true;
  const rows = await db.select({ id: playerTag.id }).from(playerTag).where(eq(playerTag.ownerId, ownerId));
  const mine = new Set(rows.map((row) => row.id));
  return custom.every((id) => mine.has(id));
}

async function nameTaken(ownerId: string, name: string, except?: string): Promise<boolean> {
  const rows = await db.select({ id: playerTag.id, name: playerTag.name }).from(playerTag).where(eq(playerTag.ownerId, ownerId));
  return rows.some((row) => row.id !== except && row.name.toLowerCase() === name.toLowerCase());
}

tags.get("/", async (c) => {
  const reader = await viewer(c.req.raw);
  if (!reader) return c.json({ error: t(c).signIn }, 401);
  const custom = await db.select({ id: playerTag.id, name: playerTag.name }).from(playerTag).where(eq(playerTag.ownerId, reader.id)).orderBy(asc(folded(playerTag.name)));
  const rows = await db.select({ key: pokemonTag.key, tags: pokemonTag.tags }).from(pokemonTag).where(eq(pokemonTag.ownerId, reader.id));
  const page: TagsPage = { custom, pokemon: Object.fromEntries(rows.map((row) => [row.key, row.tags])) };
  return c.json(page);
});

tags.post("/", async (c) => {
  const reader = await viewer(c.req.raw);
  if (!reader) return c.json({ error: t(c).signIn }, 401);
  const input = await body(c.req.raw, newTagInput);
  if (!input) return c.json({ error: t(c).notTag }, 400);
  if (await nameTaken(reader.id, input.name)) return c.json({ error: t(c).taken }, 409);
  const id = crypto.randomUUID();
  await db.insert(playerTag).values({ id, ownerId: reader.id, name: input.name });
  return c.json({ id });
});

tags.put("/pokemon", async (c) => {
  const reader = await viewer(c.req.raw);
  if (!reader) return c.json({ error: t(c).signIn }, 401);
  const input = await body(c.req.raw, pokemonTagsInput);
  if (!input || !(await ownTags(reader.id, input.tags))) return c.json({ error: t(c).notTag }, 400);
  if (input.tags.length === 0) {
    await db.delete(pokemonTag).where(and(eq(pokemonTag.ownerId, reader.id), eq(pokemonTag.key, input.key)));
  } else {
    await db
      .insert(pokemonTag)
      .values({ ownerId: reader.id, key: input.key, tags: input.tags })
      .onConflictDoUpdate({ target: [pokemonTag.ownerId, pokemonTag.key], set: { tags: input.tags, updatedAt: new Date() } });
  }
  return c.json({});
});

tags.put("/:id", async (c) => {
  const reader = await viewer(c.req.raw);
  if (!reader) return c.json({ error: t(c).signIn }, 401);
  const input = await body(c.req.raw, newTagInput);
  if (!input) return c.json({ error: t(c).notTag }, 400);
  const id = c.req.param("id");
  if (await nameTaken(reader.id, input.name, id)) return c.json({ error: t(c).taken }, 409);
  const [changed] = await db
    .update(playerTag)
    .set({ name: input.name })
    .where(and(eq(playerTag.id, id), eq(playerTag.ownerId, reader.id)))
    .returning({ id: playerTag.id });
  if (!changed) return c.json({ error: t(c).noTag }, 404);
  return c.json({});
});

tags.delete("/:id", async (c) => {
  const reader = await viewer(c.req.raw);
  if (!reader) return c.json({ error: t(c).signIn }, 401);
  const id = c.req.param("id");
  const gone = write((tx) => {
    const deleted = tx
      .delete(playerTag)
      .where(and(eq(playerTag.id, id), eq(playerTag.ownerId, reader.id)))
      .returning({ id: playerTag.id })
      .get();
    if (!deleted) return false;
    const tagged = tx.select({ key: pokemonTag.key, tags: pokemonTag.tags }).from(pokemonTag).where(eq(pokemonTag.ownerId, reader.id)).all();
    for (const row of tagged.filter((one) => one.tags.includes(id))) {
      const rest = row.tags.filter((tag) => tag !== id);
      const mine = and(eq(pokemonTag.ownerId, reader.id), eq(pokemonTag.key, row.key));
      if (rest.length === 0) tx.delete(pokemonTag).where(mine).run();
      else tx.update(pokemonTag).set({ tags: rest }).where(mine).run();
    }
    const sets = tx
      .select({ id: pokemonSet.id, tags: pokemonSet.tags })
      .from(pokemonSet)
      .where(and(eq(pokemonSet.ownerId, reader.id), isNotNull(pokemonSet.tags)))
      .all();
    for (const set of sets.filter((one) => one.tags?.includes(id))) {
      tx.update(pokemonSet)
        .set({ tags: (set.tags ?? []).filter((tag) => tag !== id) })
        .where(eq(pokemonSet.id, set.id))
        .run();
    }
    return true;
  });
  if (!gone) return c.json({ error: t(c).noTag }, 404);
  return c.json({});
});
