import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError } from "better-auth/api";
import { username } from "better-auth/plugins/username";
import { eq } from "drizzle-orm";
import { db } from "./conn.js";
import { devSignIn } from "./dev-sign-in.js";
import { list, required } from "./env.js";
import * as schema from "./schema.js";

const cookieDomain = process.env.AUTH_COOKIE_DOMAIN;

export const auth = betterAuth({
  basePath: "/api/auth",
  baseURL: required("BETTER_AUTH_URL"),
  secret: required("BETTER_AUTH_SECRET"),
  database: drizzleAdapter(db, { provider: "sqlite", schema }),
  trustedOrigins: list("TRUSTED_ORIGINS"),
  emailAndPassword: { enabled: true, disableSignUp: true },
  rateLimit: { customRules: { "/sign-in/social": { window: 10, max: 30 } } },
  socialProviders: { discord: { clientId: required("DISCORD_CLIENT_ID"), clientSecret: required("DISCORD_CLIENT_SECRET"), overrideUserInfoOnSignIn: true } },
  account: { accountLinking: { enabled: false } },
  advanced: {
    cookiePrefix: required("AUTH_COOKIE_PREFIX"),
    ...(cookieDomain ? { crossSubDomainCookies: { enabled: true, domain: cookieDomain } } : {}),
  },
  user: {
    additionalFields: {
      admin: { type: "boolean", required: false, defaultValue: false, input: false },
    },
  },
  databaseHooks: {
    account: {
      create: {
        before: async (account) => {
          if (account.providerId === "credential") return;
          const owner = db.select({ admin: schema.user.admin }).from(schema.user).where(eq(schema.user.id, account.userId)).get();
          if (owner?.admin) throw new APIError("FORBIDDEN", { message: "Admins sign in with their password" });
        },
      },
    },
  },
  plugins: [username(), ...(process.env.DEV_SIGN_IN === "1" ? [devSignIn()] : [])],
});
