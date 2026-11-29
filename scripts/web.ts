/** One loopback-only launcher for documented development and production-preview ports. */
import { spawn } from "node:child_process";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL("../", import.meta.url));
const mode = process.argv[2];
const port = Number(process.env.PORT || 3210);
if (
  !["dev", "start"].includes(mode || "") ||
  !Number.isInteger(port) ||
  port < 1024 ||
  port > 65535
) {
  throw new Error("Use dev or start and a PORT between 1024 and 65535.");
}
const child = spawn(
  process.execPath,
  [
    resolve(root, "apps/web/node_modules/next/dist/bin/next"),
    mode!,
    "--hostname",
    "127.0.0.1",
    "--port",
    String(port),
  ],
  {
    cwd: resolve(root, "apps/web"),
    stdio: "inherit",
    env: {
      ...process.env,
      BETTER_AUTH_URL:
        process.env.BETTER_AUTH_URL || `http://localhost:${port}`,
    },
  },
);
for (const signal of ["SIGINT", "SIGTERM"] as const)
  process.on(signal, () => child.kill(signal));
child.on("error", (error) => {
  console.error(error);
  process.exitCode = 1;
});
child.on("exit", (code) => process.exit(code ?? 0));
