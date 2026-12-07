import { readFileSync } from "node:fs";
import { serve } from "@hono/node-server";
import { Hono } from "hono";
import { app } from "./app.js";
import { client } from "./conn.js";
import { internalApp } from "./internal.js";

const port = Number(process.env.PORT ?? 8080);
const internalPort = Number(process.env.INTERNAL_PORT ?? 8081);
const secret = process.env.INTERNAL_SECRET;
const page = readFileSync("public/index.html", "utf8");

const site = new Hono();
site.get("/", (c) => c.body(page, 200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-cache" }));
site.route("/", app);

const servers = [serve({ fetch: site.fetch, port }, (info) => console.log(`home api listening on ${info.port}`))];

if (secret) servers.push(serve({ fetch: internalApp(secret).fetch, port: internalPort }, (info) => console.log(`home internal api listening on ${info.port}`)));
else console.log("INTERNAL_SECRET is not set: the internal api is off");

function stop(signal: string) {
  console.log(`${signal}: closing`);
  let open = servers.length;
  for (const server of servers)
    server.close(() => {
      open -= 1;
      if (open > 0) return;
      client.close();
      process.exit(0);
    });
}

process.on("SIGTERM", () => stop("SIGTERM"));
process.on("SIGINT", () => stop("SIGINT"));
