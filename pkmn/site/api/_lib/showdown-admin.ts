import { eq } from "drizzle-orm";
import { type Context, Hono } from "hono";
import { showdownName, toID } from "../../shared/showdown.js";
import { requireAdmin } from "./admin.js";
import { db } from "./db.js";
import { says } from "./i18n.js";
import { showdownBattle, user } from "./schema.js";
import { battleId, gameOfRoom } from "./showdown.js";

const SERVER_TIMEOUT_MS = 35 * 1000;
const ROOM_ID = /^battle-[a-z0-9-]+$/;

const t = says({
  en: {
    noServer: "The site has no Showdown server URL (SHOWDOWN_SERVER_URL).",
    noSecret: "The site has no Showdown secret (SHOWDOWN_SECRET).",
    unreachable: (why: string) => `The Showdown server did not answer: ${why}`,
    badRoom: "That is not a battle room id.",
    noGame: "No league game has this battle.",
    stored: "This game's battle is already stored. Record the game through Edit on its match page.",
  },
  es: {
    noServer: "La web no tiene la URL del servidor de Showdown (SHOWDOWN_SERVER_URL).",
    noSecret: "La web no tiene el secreto de Showdown (SHOWDOWN_SECRET).",
    unreachable: (why: string) => `El servidor de Showdown no respondió: ${why}`,
    badRoom: "Eso no es el id de una sala de batalla.",
    noGame: "Ninguna partida de la liga tiene esta batalla.",
    stored: "La batalla de esta partida ya está guardada. Registra la partida con Editar en su página.",
  },
});

async function askServer(c: Context, method: "GET" | "POST", path: string, query?: Record<string, string>): Promise<Response> {
  const base = process.env.SHOWDOWN_SERVER_URL?.replace(/\/+$/, "");
  if (!base) return c.json({ error: t(c).noServer }, 503);
  const secret = process.env.SHOWDOWN_SECRET;
  if (!secret) return c.json({ error: t(c).noSecret }, 503);
  const search = query ? `?${new URLSearchParams(query)}` : "";
  let response: Response;
  try {
    response = await fetch(`${base}/enbraile/${path}${search}`, {
      method,
      headers: { authorization: `Bearer ${secret}` },
      signal: AbortSignal.timeout(SERVER_TIMEOUT_MS),
    });
  } catch (error) {
    return c.json({ error: t(c).unreachable(error instanceof Error ? error.message : String(error)) }, 502);
  }
  const body = await response.json().catch(() => null);
  if (body === null) return c.json({ error: t(c).unreachable(`${response.status}`) }, 502);
  return c.json(body, response.status as 200);
}

const roomOf = (c: Context) => {
  const room = c.req.param("room") ?? "";
  return ROOM_ID.test(room) ? room : null;
};

export const showdownAdmin = new Hono();

showdownAdmin.use(requireAdmin);

showdownAdmin.get("/users", (c) => askServer(c, "GET", "users"));

showdownAdmin.get("/rooms", (c) => askServer(c, "GET", "rooms"));

showdownAdmin.get("/battles/:room", async (c) => {
  const room = roomOf(c);
  return room ? askServer(c, "GET", `battles/${room}`) : c.json({ error: t(c).badRoom }, 400);
});

showdownAdmin.post("/battles/:room/end", async (c) => {
  const room = roomOf(c);
  return room ? askServer(c, "POST", `battles/${room}/end`) : c.json({ error: t(c).badRoom }, 400);
});

showdownAdmin.post("/battles/:room/start", async (c) => {
  const room = roomOf(c);
  if (!room) return c.json({ error: t(c).badRoom }, 400);
  const found = await gameOfRoom(room);
  if (!found) return c.json({ error: t(c).noGame }, 404);
  const [stored] = await db.select({ id: showdownBattle.id }).from(showdownBattle).where(eq(showdownBattle.id, battleId(room)));
  if (stored) return c.json({ error: t(c).stored }, 409);
  const [player] = await db.select({ name: user.name }).from(user).where(eq(user.id, found.match.playerA));
  if (!player) return c.json({ error: t(c).noGame }, 404);
  return askServer(c, "POST", `battles/${room}/start`, { player: toID(showdownName(player.name)) });
});

showdownAdmin.post("/battles/:room/resend", async (c) => {
  const room = roomOf(c);
  return room ? askServer(c, "POST", `battles/${room}/resend`) : c.json({ error: t(c).badRoom }, 400);
});
