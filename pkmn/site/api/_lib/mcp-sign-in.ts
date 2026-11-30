import { createHash, randomBytes } from "node:crypto";
import type { BetterAuthPlugin, User } from "better-auth";
import { APIError, createAuthEndpoint, sessionMiddleware } from "better-auth/api";
import { setSessionCookie } from "better-auth/cookies";
import * as z from "zod";

const CODE_TTL_MS = 2 * 60 * 1000;
const MCP_AGENT = "pkmn-site MCP";
const pkceValue = z.string().regex(/^[A-Za-z0-9_-]{43,128}$/);

function challengeOf(verifier: string): string {
  return createHash("sha256").update(verifier).digest("base64url");
}

export function mcpSignIn() {
  return {
    id: "mcp-sign-in",
    endpoints: {
      mcpGrant: createAuthEndpoint(
        "/mcp/grant",
        { method: "POST", body: z.object({ challenge: pkceValue }), use: [sessionMiddleware] },
        async (ctx) => {
          const user = ctx.context.session.user as User & { admin?: boolean };
          if (!user.admin) throw new APIError("FORBIDDEN", { message: "Admins only" });
          const code = randomBytes(32).toString("base64url");
          await ctx.context.internalAdapter.createVerificationValue({
            identifier: `mcp-code:${code}`,
            value: JSON.stringify({ userId: user.id, challenge: ctx.body.challenge }),
            expiresAt: new Date(Date.now() + CODE_TTL_MS),
          });
          return ctx.json({ code });
        },
      ),
      mcpToken: createAuthEndpoint(
        "/mcp/token",
        { method: "POST", body: z.object({ code: z.string().min(1).max(200), verifier: pkceValue }) },
        async (ctx) => {
          const row = await ctx.context.internalAdapter.consumeVerificationValue(`mcp-code:${ctx.body.code}`);
          if (!row) throw new APIError("UNAUTHORIZED", { message: "The sign-in code is used, expired or unknown" });
          const grant = z.object({ userId: z.string(), challenge: z.string() }).safeParse(JSON.parse(row.value));
          if (!grant.success || challengeOf(ctx.body.verifier) !== grant.data.challenge) throw new APIError("UNAUTHORIZED", { message: "The sign-in code does not match" });
          const user = await ctx.context.internalAdapter.findUserById(grant.data.userId);
          if (!user || !(user as User & { admin?: boolean }).admin) throw new APIError("FORBIDDEN", { message: "Admins only" });
          const session = await ctx.context.internalAdapter.createSession(user.id, false, { userAgent: MCP_AGENT });
          await setSessionCookie(ctx, { session, user });
          return ctx.json({ user: { id: user.id, name: user.name } });
        },
      ),
    },
  } satisfies BetterAuthPlugin;
}
