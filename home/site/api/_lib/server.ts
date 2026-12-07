import { serve } from "@hono/node-server";
import { app } from "./app.js";
import { client } from "./conn.js";

const port = Number(process.env.PORT ?? 8080);

const server = serve({ fetch: app.fetch, port }, (info) => console.log(`home api listening on ${info.port}`));

function stop(signal: string) {
  console.log(`${signal}: closing`);
  server.close(() => {
    client.close();
    process.exit(0);
  });
}

process.on("SIGTERM", () => stop("SIGTERM"));
process.on("SIGINT", () => stop("SIGINT"));
