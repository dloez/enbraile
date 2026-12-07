import { and, asc, eq, isNotNull, or } from "drizzle-orm";
import { Hono } from "hono";
import { allowedChange, invite, type Player } from "../../shared/players.js";
import { requireAdmin } from "./admin.js";
import { db, violates } from "./db.js";
import { deleteAtHome, forgetUser, identitiesBy, inviteAtHome } from "./home.js";
import { abortUploadsUnder, deleteObject, objectsUnder } from "./files.js";
import { savePrefix } from "./ingest.js";
import { save, seriesPlayer, user } from "./schema.js";
import { says } from "./i18n.js";

const t = says({
  en: {
    discordId: "Give a Discord user ID (17 to 20 digits) and a name",
    alreadyPlayer: "That Discord user is already a player",
    sayAllowed: "Say whether they are allowed",
    noPlayer: "No such player",
    changedByHand: "They changed other players' snapshots by hand; those changes name them",
    homeKept: "Deleted here, but their sign-in could not be removed; they would start over, waiting",
  },
  es: {
    discordId: "Indica un ID de usuario de Discord (de 17 a 20 dígitos) y un nombre",
    alreadyPlayer: "Ese usuario de Discord ya es jugador",
    sayAllowed: "Indica si está admitido",
    noPlayer: "Ese jugador no existe",
    changedByHand: "Cambió a mano capturas de otros jugadores; esos cambios los nombran a ellos",
    homeKept: "Borrado aquí, pero no se pudo quitar su inicio de sesión; empezaría de nuevo, a la espera",
  },
});

const columns = { id: user.id, name: user.name, allowed: user.allowed, createdAt: user.createdAt };

type Row = { id: string; name: string; allowed: boolean; createdAt: Date };

async function views(rows: Row[]): Promise<Player[]> {
  const invited = new Set((await identitiesBy({ ids: rows.map((row) => row.id) })).filter((identity) => identity.invited).map((identity) => identity.id));
  return rows.map((row) => ({ id: row.id, name: row.name, allowed: row.allowed, invited: invited.has(row.id), joinedAt: row.createdAt.toISOString() }));
}

function one(id: string): Row | undefined {
  return db
    .select(columns)
    .from(user)
    .where(and(eq(user.id, id), eq(user.admin, false)))
    .get();
}

export const players = new Hono();

players.use(requireAdmin);

players.get("/", async (c) => {
  const rows = db
    .select(columns)
    .from(user)
    .where(and(eq(user.admin, false), or(eq(user.allowed, true), isNotNull(user.pkmnRequestedAt))))
    .orderBy(asc(user.allowed), asc(user.createdAt))
    .all();
  return c.json(await views(rows));
});

players.post("/", async (c) => {
  const parsed = invite.safeParse(await c.req.json().catch(() => undefined));
  if (!parsed.success) return c.json({ error: t(c).discordId }, 400);
  const { discordId, name } = parsed.data;
  const { identity, taken } = await inviteAtHome(crypto.randomUUID(), name, discordId);
  if (taken && one(identity.id)?.allowed) return c.json({ error: t(c).alreadyPlayer }, 409);
  db.insert(user)
    .values({ id: identity.id, name: identity.name, image: identity.image, allowed: true })
    .onConflictDoUpdate({ target: user.id, set: { allowed: true } })
    .run();
  const [view] = await views([one(identity.id)!]);
  return c.json(view, 201);
});

players.post("/:id/allowed", async (c) => {
  const parsed = allowedChange.safeParse(await c.req.json().catch(() => undefined));
  if (!parsed.success) return c.json({ error: t(c).sayAllowed }, 400);
  const updated = db
    .update(user)
    .set({ allowed: parsed.data.allowed })
    .where(and(eq(user.id, c.req.param("id")), eq(user.admin, false)))
    .returning({ id: user.id })
    .get();
  if (!updated) return c.json({ error: t(c).noPlayer }, 404);
  const [view] = await views([one(updated.id)!]);
  return c.json(view);
});

players.delete("/:id", async (c) => {
  const row = one(c.req.param("id"));
  if (!row) return c.json({ error: t(c).noPlayer }, 404);
  const played = db.selectDistinct({ seriesId: save.seriesId }).from(save).where(eq(save.userId, row.id)).all();
  const placed = db.select({ seriesId: seriesPlayer.seriesId }).from(seriesPlayer).where(eq(seriesPlayer.userId, row.id)).all();
  const prefixes = [...new Set([...played, ...placed].map((p) => savePrefix(p.seriesId, row.id)))];
  try {
    db.delete(user).where(and(eq(user.id, row.id), eq(user.admin, false))).run();
  } catch (error) {
    if (violates(error, "foreignKey")) return c.json({ error: t(c).changedByHand }, 409);
    throw error;
  }
  for (const prefix of prefixes) {
    await abortUploadsUnder(prefix).catch(() => undefined);
    for (const object of await objectsUnder(prefix).catch(() => [])) await deleteObject(object.key).catch(() => undefined);
  }
  forgetUser(row.id);
  try {
    await deleteAtHome(row.id);
    forgetUser(row.id);
  } catch (error) {
    console.error(`player ${row.id} deleted here, but home kept their sign-in: ${error instanceof Error ? error.message : error}`);
    return c.json({ error: t(c).homeKept, id: row.id }, 502);
  }
  return c.json({ id: row.id });
});
