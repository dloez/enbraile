import { serve } from "@hono/node-server";
import { site } from "./app.js";
import { fillFoes } from "./battle-replays.js";
import { client } from "./db.js";
import { endStreams } from "./feed-stream.js";
import { sweepFiles } from "./sweep.js";

const port = Number(process.env.PORT ?? 8080);
const SWEEP_HOUR_UTC = 4;

function nextSweep(from: Date): Date {
  const at = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), from.getUTCDate(), SWEEP_HOUR_UTC));
  if (at.getTime() <= from.getTime()) at.setUTCDate(at.getUTCDate() + 1);
  return at;
}

let timer: ReturnType<typeof setTimeout> | undefined;

function schedule() {
  const at = nextSweep(new Date());
  timer = setTimeout(() => void sweep(), at.getTime() - Date.now());
  console.log(`file sweep scheduled for ${at.toISOString()}`);
}

async function sweep() {
  try {
    const { deleted, kept } = await sweepFiles();
    console.log(`file sweep: deleted ${deleted.length}, kept ${kept}${deleted.length > 0 ? `: ${deleted.join(", ")}` : ""}`);
  } catch (error) {
    console.error(`file sweep failed: ${error instanceof Error ? error.message : String(error)}`);
  }
  schedule();
}

const server = serve({ fetch: site.fetch, port }, (info) => console.log(`pkmn api listening on ${info.port}`));
schedule();
void fillFoes();

function stop(signal: string) {
  console.log(`${signal}: closing`);
  clearTimeout(timer);
  endStreams();
  setInterval(() => {
    if ("closeIdleConnections" in server) server.closeIdleConnections();
  }, 100).unref();
  server.close(() => {
    client.close();
    process.exit(0);
  });
  setTimeout(() => {
    client.close();
    process.exit(0);
  }, 10_000).unref();
}

process.on("SIGTERM", () => stop("SIGTERM"));
process.on("SIGINT", () => stop("SIGINT"));
