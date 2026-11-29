import { createAuth, authOrigins } from "./factory";
import { Database, dataDirectory } from "@quilla/database";
import { randomBytes } from "node:crypto";
import {
  existsSync,
  readFileSync,
  writeFileSync,
  mkdirSync,
  linkSync,
  rmSync,
} from "node:fs";
import { join } from "node:path";

function localSecret() {
  if (process.env.BETTER_AUTH_SECRET) {
    if (process.env.BETTER_AUTH_SECRET.length < 32)
      throw new Error("BETTER_AUTH_SECRET needs at least 32 characters.");
    return process.env.BETTER_AUTH_SECRET;
  }
  const dir = dataDirectory();
  mkdirSync(dir, { recursive: true });
  const path = join(dir, "auth-secret");
  if (!existsSync(path)) {
    const temporary = `${path}.${process.pid}.${randomBytes(6).toString("hex")}.tmp`;
    writeFileSync(temporary, randomBytes(48).toString("hex"), {
      mode: 0o600,
      flag: "wx",
    });
    try {
      linkSync(temporary, path);
    } catch (error) {
      if (!existsSync(path)) throw error;
    } finally {
      rmSync(temporary, { force: true });
    }
  }
  const secret = readFileSync(path, "utf8").trim();
  if (secret.length < 64)
    throw new Error("Quilla auth secret is missing or truncated.");
  return secret;
}
mkdirSync(dataDirectory(), { recursive: true });
const shared = globalThis as typeof globalThis & {
  quillaAuthDatabase?: Database;
};
export const authDatabase = (shared.quillaAuthDatabase ??= new Database(
  join(dataDirectory(), "auth.sqlite"),
));
export const trustedOrigins = authOrigins(
  process.env.BETTER_AUTH_URL || "http://localhost:3210",
);
export const auth = createAuth({
  database: authDatabase,
  baseURL: process.env.BETTER_AUTH_URL || "http://localhost:3210",
  secret: localSecret(),
});
