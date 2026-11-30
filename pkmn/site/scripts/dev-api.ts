import { serve } from "@hono/node-server";
import { site } from "../api/_lib/app.js";

serve({ fetch: site.fetch, port: Number(process.env.API_PORT || 8787) }, (info) => {
  console.log(`API on http://localhost:${info.port}`);
});
