import { and, eq, sql } from "drizzle-orm";
import { Hono } from "hono";
import { auth } from "./auth.js";
import { db } from "./conn.js";
import { account } from "./schema.js";

export const app = new Hono().basePath("/api");

app.on(["GET", "POST"], "/auth/*", (c) => auth.handler(c.req.raw));

app.get("/health", (c) => {
  c.header("cache-control", "no-store");
  db.get(sql`select 1`);
  return c.json({ ok: true });
});

app.get("/me", async (c) => {
  c.header("cache-control", "private, no-store");
  const session = await auth.api.getSession({ headers: c.req.raw.headers });
  if (!session) return c.json({ user: null }, 401);
  const discord = db
    .select({ accountId: account.accountId })
    .from(account)
    .where(and(eq(account.userId, session.user.id), eq(account.providerId, "discord")))
    .get();
  return c.json({
    user: { id: session.user.id, name: session.user.name, image: session.user.image ?? null, discordId: discord?.accountId ?? null, admin: session.user.admin === true },
  });
});
