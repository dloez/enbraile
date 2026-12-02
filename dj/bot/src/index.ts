import type { Module } from "../../../home/bot/src/sdk.ts";
import { commands } from "./commands.ts";
import { watchVoice } from "./discord.ts";
import { watchLyrics } from "./lyrics.ts";
import { route } from "./routes.ts";
import * as session from "./session.ts";
import { accept } from "./timer.ts";

export const dj: Module = {
  name: "dj",
  commands,
  route,
  connect: accept,
  live: (userId, send) => {
    const unwatch = session.watch((view) => send({ type: "view", view }));
    const unvoice = watchVoice(userId, (voice) => send({ type: "voice", voice }));
    const unlyrics = watchLyrics((query, lyrics) => send({ type: "lyrics", query, lyrics }));
    send({ type: "view", view: session.view() });
    return () => {
      unwatch();
      unvoice();
      unlyrics();
    };
  },
  start: session.resumeAfterRestart,
  stop: session.snapshot,
};
