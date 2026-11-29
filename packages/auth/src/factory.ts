import { betterAuth, type BetterAuthOptions } from "better-auth";
import { APIError } from "better-auth/api";
import { getMigrations } from "better-auth/db/migration";
import type { Database } from "@quilla/database";
function validatedName(name: string) {
  const trimmed = name.trim();
  if (!trimmed || trimmed.length > 80)
    throw new APIError("BAD_REQUEST", {
      message: "Use a name of 1 to 80 characters.",
    });
  return trimmed;
}
type AuthInput = { database: Database; baseURL: string; secret: string };
export function authOrigins(baseURL: string) {
  const url = new URL(baseURL);
  const origins = [url.origin];
  if (["localhost", "127.0.0.1"].includes(url.hostname)) {
    url.hostname = url.hostname === "localhost" ? "127.0.0.1" : "localhost";
    origins.push(url.origin);
  }
  return origins;
}
function authOptions({
  database,
  baseURL,
  secret,
}: AuthInput): BetterAuthOptions {
  const origins = authOrigins(baseURL);
  return {
    appName: "Quilla",
    database: database.raw,
    baseURL,
    secret,
    trustedOrigins: origins,
    databaseHooks: {
      user: {
        create: {
          before: async (user) => ({
            data: { ...user, name: validatedName(user.name) },
          }),
        },
        update: {
          before: async (user) => ({
            data: {
              ...user,
              ...(user.name !== undefined
                ? { name: validatedName(user.name) }
                : {}),
            },
          }),
        },
      },
    },
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 10,
      maxPasswordLength: 128,
      requireEmailVerification: false,
    },
    session: { expiresIn: 60 * 60 * 24 * 7 },
    rateLimit: { enabled: true, window: 60, max: 100 },
    advanced: { defaultCookieAttributes: { sameSite: "lax", httpOnly: true } },
  };
}
export function createAuth(input: AuthInput) {
  return betterAuth(authOptions(input));
}
export type QuillaAuth = ReturnType<typeof createAuth>;
export async function migrateAuthDatabase(input: AuthInput) {
  const migration = await getMigrations(authOptions(input));
  await migration.runMigrations();
}
