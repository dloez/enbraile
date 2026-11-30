import { handle } from "hono/vercel";
import { site } from "./_lib/app.js";

export const GET = handle(site);
export const POST = handle(site);
export const PUT = handle(site);
export const DELETE = handle(site);
