import { createPrivateKey, type KeyObject, sign } from "node:crypto";
import { or, eq } from "drizzle-orm";
import { type Context, Hono } from "hono";
import { SHOWDOWN_KEY_ALGORITHM, SHOWDOWN_KEY_ID, SHOWDOWN_SERVER_ID } from "../../shared/showdown.js";
import { auth } from "./auth.js";
import { db } from "./db.js";
import { says } from "./i18n.js";
import { user } from "./schema.js";

const NAME_LENGTH = 18;
const PLAYER = "2";
const ADMIN = "3";

const t = says({
  en: {
    signIn: "Sign in on the site first, then reload Showdown.",
    waiting: "An admin has not let you in on the site yet.",
    onlyYours: (name: string) => `You can only use your site name, ${name}.`,
    noName: "Your site name needs a letter Showdown can use. Change it on Discord and sign in again.",
    guestName: "Showdown keeps names starting with \"guest\" for guests. Change your name on Discord and sign in again.",
    taken: (id: string) => `Another player's site name is also "${id}" on Showdown. One of you must change it on Discord.`,
    badChallenge: "The Showdown server sent a broken challenge. Reload the page.",
    noKey: "The site has no Showdown login key.",
    unknown: "The site does not answer this Showdown request.",
  },
  es: {
    signIn: "Inicia sesión primero en la web y vuelve a cargar Showdown.",
    waiting: "Un administrador aún no te ha dado acceso en la web.",
    onlyYours: (name: string) => `Solo puedes usar tu nombre de la web, ${name}.`,
    noName: "Tu nombre en la web necesita una letra que Showdown pueda usar. Cámbialo en Discord y vuelve a iniciar sesión.",
    guestName: "Showdown reserva los nombres que empiezan por \"guest\" para los invitados. Cambia tu nombre en Discord y vuelve a iniciar sesión.",
    taken: (id: string) => `El nombre de otro jugador también es "${id}" en Showdown. Uno de los dos debe cambiarlo en Discord.`,
    badChallenge: "El servidor de Showdown envió un reto roto. Vuelve a cargar la página.",
    noKey: "La web no tiene clave de inicio de sesión de Showdown.",
    unknown: "La web no responde a esta petición de Showdown.",
  },
});

let loginKey: KeyObject | undefined;

function key(): KeyObject | undefined {
  const pem = process.env.SHOWDOWN_LOGIN_KEY;
  if (!pem) return undefined;
  loginKey ??= createPrivateKey(pem.replace(/\\n/g, "\n"));
  return loginKey;
}

function toID(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, "");
}

export function showdownName(name: string): string {
  return name.replace(/[|,;]+/g, "").trim().slice(0, NAME_LENGTH).trim();
}

function challengeOf(challstr: string): string | undefined {
  for (const delim of ["|", "%7C", ";"]) {
    const parts = challstr.split(delim);
    if (parts.length > 1) return parts[0] === SHOWDOWN_KEY_ID && parts[1] && toID(parts[1]) === parts[1] ? parts[1] : undefined;
  }
  return undefined;
}

type Reader = { id: string; name: string; admin: boolean; allowed: boolean };

async function reader(c: Context): Promise<Reader | undefined> {
  const session = await auth.api.getSession({ headers: c.req.raw.headers });
  if (!session) return undefined;
  const { id, name, admin, allowed } = session.user;
  return { id, name, admin: Boolean(admin), allowed: Boolean(allowed) };
}

async function nameRefusal(c: Context, who: Reader, userid: string): Promise<string | undefined> {
  if (!who.admin && !who.allowed) return t(c).waiting;
  if (!/[a-z]/.test(userid)) return t(c).noName;
  if (userid.startsWith("guest")) return t(c).guestName;
  const others = await db
    .select({ id: user.id, name: user.name })
    .from(user)
    .where(or(eq(user.admin, true), eq(user.allowed, true)));
  if (others.some((other) => other.id !== who.id && toID(showdownName(other.name)) === userid)) return t(c).taken(userid);
  return undefined;
}

async function assertion(c: Context, who: Reader | undefined, challstr: string, asked?: string): Promise<string> {
  if (!who) return `;;${t(c).signIn}`;
  const name = showdownName(who.name);
  const userid = toID(name);
  if (asked && asked !== userid) return `;;${t(c).onlyYours(name)}`;
  const refusal = await nameRefusal(c, who, userid);
  if (refusal) return `;;${refusal}`;
  const challenge = challengeOf(challstr);
  if (!challenge) return `;;${t(c).badChallenge}`;
  const signer = key();
  if (!signer) return `;;${t(c).noKey}`;
  const data = `${challenge},${userid},${who.admin ? ADMIN : PLAYER},${Math.floor(Date.now() / 1000)},${SHOWDOWN_SERVER_ID}`;
  return `${data};${sign(SHOWDOWN_KEY_ALGORITHM, Buffer.from(data), signer).toString("hex")}`;
}

async function params(c: Context): Promise<Record<string, string>> {
  const body = c.req.method === "POST" ? await c.req.parseBody() : {};
  const all: Record<string, string> = { ...c.req.query() };
  for (const [name, value] of Object.entries(body)) if (typeof value === "string") all[name] = value;
  return all;
}

const dispatch = (response: object) => `]${JSON.stringify(response)}`;

export const showdown = new Hono();

showdown.on(["GET", "POST"], "/action.php", async (c) => {
  const query = await params(c);
  const who = await reader(c);
  if (query.act === "upkeep") {
    if (!who) return c.text(dispatch({ loggedin: false, username: "", assertion: "" }));
    const text = await assertion(c, who, query.challstr ?? query.challenge ?? "");
    return c.text(dispatch({ loggedin: !text.startsWith(";"), username: showdownName(who.name), assertion: text }));
  }
  if (query.act === "getassertion") {
    return c.text(await assertion(c, who, query.challstr ?? query.challenge ?? "", toID(query.userid ?? "")));
  }
  if (query.act === "getteams") return c.text(dispatch({ teams: [] }));
  return c.text(dispatch({ actionerror: t(c).unknown }));
});
