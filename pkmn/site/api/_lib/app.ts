import { and, eq, isNull, sql } from "drizzle-orm";
import { Hono } from "hono";
import { holdGates, requireAllowed } from "./access.js";
import { adminGame } from "./admin-game.js";
import { adminReads } from "./admin-reads.js";
import { adminRoutes } from "./admin-routes.js";
import { adminSeries } from "./admin-series.js";
import { compressAnswers } from "./compress.js";
import { db } from "./db.js";
import { adminDeaths } from "./deaths.js";
import { adminKeys } from "./player-keys.js";
import { feed } from "./feed.js";
import { games } from "./games.js";
import { HomeUnavailable } from "./home.js";
import { mapItemRoutes } from "./map-items.js";
import { itemIconRoutes } from "./item-icons.js";
import { league } from "./league.js";
import { limitRequests } from "./limits.js";
import { wrapped } from "./wrapped.js";
import { mcpEndpoint } from "./mcp.js";
import { authorizationServer, oauth, protectedResource } from "./oauth.js";
import { overrides } from "./overrides.js";
import { players } from "./players.js";
import { profiles } from "./profiles.js";
import { readerOf, renewedCookies } from "./reader.js";
import { saveUploads } from "./save-uploads.js";
import { adminExams, exams } from "./exam.js";
import { adminSaveGate, saveGate } from "./save-gate.js";
import { gatesOwed } from "./series-data.js";
import { user } from "./schema.js";
import { restarts } from "./restart.js";
import { seriesRoutes } from "./series.js";
import { adminSettingsRoutes, settingsRoutes } from "./settings.js";
import { showdown } from "./showdown.js";
import { showdownAdmin } from "./showdown-admin.js";
import { signIn } from "./sign-in.js";
import { sweepRoutes } from "./sweep.js";
import { sync } from "./sync.js";
import { sets } from "./sets.js";
import { tags } from "./tags.js";
import { teams } from "./teams.js";

export const app = new Hono().basePath("/api");

app.onError((error, c) => {
  if (!(error instanceof HomeUnavailable)) throw error;
  console.error(`home unavailable: ${error.message}`);
  return c.json({ error: "Sign-in is unavailable; try again in a moment" }, 503);
});

app.use(limitRequests);
app.use(requireAllowed);
app.use("/series/:number/*", holdGates);

app.get("/health", (c) => {
  c.header("cache-control", "no-store");
  db.get(sql`select 1`);
  return c.json({ ok: true });
});

app.route("/auth", signIn);

app.get("/me", async (c) => {
  c.header("cache-control", "private, no-store");
  const reader = await readerOf(c.req.raw);
  for (const cookie of renewedCookies(c.req.raw)) c.header("set-cookie", cookie, { append: true });
  return c.json(reader ? { user: { id: reader.id, name: reader.name, image: reader.image, admin: reader.admin, allowed: reader.allowed, gates: (await gatesOwed(reader)).map(({ number, gate }) => ({ number, gate })) } } : null);
});

app.post("/join", async (c) => {
  const reader = await readerOf(c.req.raw);
  if (!reader) return c.json({ error: "signIn" }, 401);
  await db.update(user).set({ pkmnRequestedAt: new Date() }).where(and(eq(user.id, reader.id), isNull(user.pkmnRequestedAt)));
  return c.json({ ok: true });
});

app.route("/feed", feed);
app.route("/games", games);
app.route("/item-icons", itemIconRoutes);
app.route("/players", players);
app.route("/profiles", profiles);
app.route("/series", seriesRoutes);
app.route("/series", mapItemRoutes);
app.route("/series", saveUploads);
app.route("/series", overrides);
app.route("/series", league);
app.route("/series", wrapped);
app.route("/series", settingsRoutes);
app.route("/series", exams);
app.route("/series", saveGate);
app.route("/series", restarts);
app.route("/series", sync);
app.route("/admin/series", adminSeries);
app.route("/admin/series", adminSettingsRoutes);
app.route("/admin/series", adminDeaths);
app.route("/admin/series", adminGame);
app.route("/admin/series", adminKeys);
app.route("/admin/series", adminExams);
app.route("/admin/series", adminSaveGate);
app.route("/teams", teams);
app.route("/sets", sets);
app.route("/tags", tags);
app.route("/showdown/admin", showdownAdmin);
app.route("/showdown", showdown);
app.route("/admin/sweep", sweepRoutes);
app.route("/admin", adminReads);
app.route("/admin/routes", adminRoutes(() => app.routes));
app.route("/oauth", oauth);
app.on(["GET", "POST", "DELETE"], "/mcp", mcpEndpoint((request) => app.fetch(request)));

export const site = new Hono();

site.use(compressAnswers);

site.get("/.well-known/oauth-protected-resource", protectedResource);
site.get("/.well-known/oauth-protected-resource/*", protectedResource);
site.get("/.well-known/oauth-authorization-server", authorizationServer);
site.get("/.well-known/oauth-authorization-server/*", authorizationServer);
site.route("/", app);
