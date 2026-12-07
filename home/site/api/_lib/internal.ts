import { createHash, timingSafeEqual } from "node:crypto";
import { and, eq, inArray, or, type SQL } from "drizzle-orm";
import { Hono } from "hono";
import { createMiddleware } from "hono/factory";
import * as z from "zod";
import { auth } from "./auth.js";
import { db, write } from "./conn.js";
import { account, user } from "./schema.js";

export type Identity = { id: string; name: string; image: string | null; admin: boolean; username: string | null; discordId: string | null; invited: boolean };

const columns = { id: user.id, name: user.name, image: user.image, admin: user.admin, username: user.username, discordId: account.accountId, accessToken: account.accessToken };

function identities(where: SQL | undefined): Identity[] {
  return db
    .select(columns)
    .from(user)
    .leftJoin(account, and(eq(account.userId, user.id), eq(account.providerId, "discord")))
    .where(where)
    .all()
    .map(({ accessToken, ...row }) => ({ ...row, invited: row.discordId !== null && accessToken === null }));
}

function digest(value: string): Buffer {
  return createHash("sha256").update(value).digest();
}

function guard(secret: string) {
  const expected = digest(`Bearer ${secret}`);
  return createMiddleware(async (c, next) => {
    if (!timingSafeEqual(digest(c.req.header("authorization") ?? ""), expected)) return c.json({ error: "Unauthorized" }, 401);
    await next();
  });
}

const ids = z.array(z.string().min(1).max(200)).max(1000);

const lookup = z.object({ ids: ids.optional(), discordIds: ids.optional(), usernames: ids.optional() });

const inviteShape = z.object({ id: z.string().min(1).max(200), name: z.string().trim().min(1).max(100), discordId: z.string().regex(/^\d{17,20}$/) });

const testUserShape = z.object({
  name: z.string().regex(/^[a-zA-Z0-9_.]{3,30}$/),
  admin: z.boolean().default(false),
  password: z.string().min(8).max(200).optional(),
});

async function body<T extends z.ZodType>(request: Request, shape: T): Promise<z.infer<T> | null> {
  const parsed = shape.safeParse(await request.json().catch(() => undefined));
  return parsed.success ? parsed.data : null;
}

export function internalApp(secret: string) {
  const app = new Hono().basePath("/internal");

  app.use(guard(secret));

  app.post("/identities", async (c) => {
    const asked = await body(c.req.raw, lookup);
    if (!asked) return c.json({ error: "Give ids, discordIds or usernames" }, 400);
    const where = [
      ...(asked.ids?.length ? [inArray(user.id, asked.ids)] : []),
      ...(asked.usernames?.length ? [inArray(user.username, asked.usernames.map((name) => name.toLowerCase()))] : []),
      ...(asked.discordIds?.length ? [inArray(account.accountId, asked.discordIds)] : []),
    ];
    return c.json({ identities: where.length === 0 ? [] : identities(or(...where)) });
  });

  app.post("/invites", async (c) => {
    const asked = await body(c.req.raw, inviteShape);
    if (!asked) return c.json({ error: "Give an id, a name and a Discord user ID" }, 400);
    const outcome = write((tx): { id: string; taken: boolean } | null => {
      const owner = tx
        .select({ userId: account.userId })
        .from(account)
        .where(and(eq(account.providerId, "discord"), eq(account.accountId, asked.discordId)))
        .get();
      if (owner) return { id: owner.userId, taken: true };
      if (tx.select({ id: user.id }).from(user).where(eq(user.id, asked.id)).get()) return null;
      tx.insert(user).values({ id: asked.id, name: asked.name, email: `${asked.discordId}@discord.invalid` }).run();
      tx.insert(account).values({ id: crypto.randomUUID(), userId: asked.id, providerId: "discord", accountId: asked.discordId }).run();
      return { id: asked.id, taken: false };
    });
    if (!outcome) return c.json({ error: "That user ID is taken" }, 409);
    const [identity] = identities(eq(user.id, outcome.id));
    return c.json({ identity, taken: outcome.taken }, outcome.taken ? 409 : 201);
  });

  app.delete("/users/:id", (c) => {
    const id = c.req.param("id");
    const [identity] = identities(eq(user.id, id));
    if (!identity) return c.json({ error: "No such user" }, 404);
    if (identity.admin) return c.json({ error: "Admins are not deleted here" }, 409);
    db.delete(user).where(and(eq(user.id, id), eq(user.admin, false))).run();
    return c.json({ id });
  });

  if (process.env.DEV_SIGN_IN === "1") {
    app.post("/test-users", async (c) => {
      const asked = await body(c.req.raw, testUserShape);
      if (!asked) return c.json({ error: "Give a name of 3 to 30 letters, digits, _ or ." }, 400);
      const username = asked.name.toLowerCase();
      const hash = asked.password ? await (await auth.$context).password.hash(asked.password) : null;
      write((tx) => {
        if (tx.select({ id: user.id }).from(user).where(eq(user.username, username)).get()) return;
        const id = crypto.randomUUID();
        tx.insert(user)
          .values({ id, name: asked.name, email: `${username}@${asked.admin ? "admin" : "test"}.invalid`, username, displayUsername: asked.name, admin: asked.admin })
          .run();
        if (hash) tx.insert(account).values({ id: crypto.randomUUID(), accountId: id, providerId: "credential", userId: id, password: hash }).run();
      });
      const [identity] = identities(eq(user.username, username));
      return c.json({ identity });
    });
  }

  return app;
}
