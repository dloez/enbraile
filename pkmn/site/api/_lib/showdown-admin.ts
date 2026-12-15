import { and, eq } from "drizzle-orm";
import { type Context, Hono } from "hono";
import { showdownName, toID } from "../../shared/showdown.js";
import { announceInput, kickInput, lockInput, SHOWDOWN_ROOM_ID, settingInput } from "../../shared/showdown-moderation.js";
import { requireAdmin } from "./admin.js";
import { readerOf } from "./reader.js";
import { body } from "./body.js";
import { db } from "./db.js";
import { says } from "./i18n.js";
import { showdownBattle, user } from "./schema.js";
import { gameOfRoom } from "./showdown.js";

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
    badChatRoom: "That is not a room id.",
    badUser: "That is not a Showdown user.",
    badBody: "The body does not fit this route.",
    noName: "Your site name has nothing Showdown can use as a name.",
  },
  es: {
    noServer: "La web no tiene la URL del servidor de Showdown (SHOWDOWN_SERVER_URL).",
    noSecret: "La web no tiene el secreto de Showdown (SHOWDOWN_SECRET).",
    unreachable: (why: string) => `El servidor de Showdown no respondió: ${why}`,
    badRoom: "Eso no es el id de una sala de batalla.",
    noGame: "Ninguna partida de la liga tiene esta batalla.",
    stored: "La batalla de esta partida ya está guardada. Registra la partida con Editar en su página.",
    badChatRoom: "Eso no es el id de una sala.",
    badUser: "Eso no es un usuario de Showdown.",
    badBody: "El cuerpo no encaja con esta ruta.",
    noName: "Tu nombre en la web no tiene nada que Showdown pueda usar como nombre.",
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
  const [stored] = await db.select({ id: showdownBattle.id }).from(showdownBattle).where(and(eq(showdownBattle.matchId, found.match.id), eq(showdownBattle.number, found.number)));
  if (stored) return c.json({ error: t(c).stored }, 409);
  const [player] = await db.select({ name: user.name }).from(user).where(eq(user.id, found.match.playerA));
  if (!player) return c.json({ error: t(c).noGame }, 404);
  return askServer(c, "POST", `battles/${room}/start`, { player: toID(showdownName(player.name)) });
});

showdownAdmin.post("/formats/reload", (c) => askServer(c, "POST", "formats/reload"));

showdownAdmin.post("/battles/:room/resend", async (c) => {
  const room = roomOf(c);
  return room ? askServer(c, "POST", `battles/${room}/resend`) : c.json({ error: t(c).badRoom }, 400);
});

async function adminName(c: Context): Promise<string | null> {
  const reader = await readerOf(c.req.raw);
  const name = reader ? showdownName(reader.name) : "";
  return toID(name) ? name : null;
}

async function moderate(c: Context, kind: "users" | "rooms", id: string, action: string, query: Record<string, string>): Promise<Response> {
  const as = await adminName(c);
  if (!as) return c.json({ error: t(c).noName }, 400);
  return askServer(c, "POST", `${kind}/${id}/${action}`, { as, ...query });
}

const targetOf = (c: Context) => toID(c.req.param("user") ?? "") || null;

const chatRoomOf = (c: Context) => {
  const room = c.req.param("room") ?? "";
  return SHOWDOWN_ROOM_ID.test(room) ? room : null;
};

showdownAdmin.post("/users/:user/kick", async (c) => {
  const target = targetOf(c);
  if (!target) return c.json({ error: t(c).badUser }, 400);
  const input = await body(c.req.raw, kickInput);
  if (!input) return c.json({ error: t(c).badBody }, 400);
  return moderate(c, "users", target, "kick", { ...(input.room ? { room: input.room } : {}), ...(input.reason ? { reason: input.reason } : {}) });
});

showdownAdmin.post("/users/:user/lock", async (c) => {
  const target = targetOf(c);
  if (!target) return c.json({ error: t(c).badUser }, 400);
  const input = await body(c.req.raw, lockInput);
  if (!input) return c.json({ error: t(c).badBody }, 400);
  return moderate(c, "users", target, "lock", { ...(input.reason ? { reason: input.reason } : {}), ...(input.week ? { week: "1" } : {}) });
});

showdownAdmin.post("/users/:user/unlock", async (c) => {
  const target = targetOf(c);
  if (!target) return c.json({ error: t(c).badUser }, 400);
  return moderate(c, "users", target, "unlock", {});
});

showdownAdmin.post("/rooms/:room/settings", async (c) => {
  const room = chatRoomOf(c);
  if (!room) return c.json({ error: t(c).badChatRoom }, 400);
  const input = await body(c.req.raw, settingInput);
  if (!input) return c.json({ error: t(c).badBody }, 400);
  return moderate(c, "rooms", room, "settings", { setting: input.setting, value: input.value });
});

showdownAdmin.post("/rooms/:room/announce", async (c) => {
  const room = chatRoomOf(c);
  if (!room) return c.json({ error: t(c).badChatRoom }, 400);
  const input = await body(c.req.raw, announceInput);
  if (!input) return c.json({ error: t(c).badBody }, 400);
  return moderate(c, "rooms", room, "announce", { message: input.message });
});
