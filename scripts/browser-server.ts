/** Each invocation owns a disposable fixture. Never reset the normal installation. */
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { spawn, spawnSync } from "node:child_process";
rmSync("output/browser-auth", { recursive: true, force: true });
const fixture = mkdtempSync(join(tmpdir(), "quilla-browser-"));
const env = {
  ...process.env,
  QUILLA_DATA_DIR: fixture,
  BETTER_AUTH_URL: "http://localhost:3320",
};
const seeded = spawnSync(
  process.execPath,
  ["--import", "tsx", "scripts/setup.ts"],
  { env, stdio: "inherit" },
);
if (seeded.status !== 0) {
  rmSync(fixture, { recursive: true, force: true });
  process.exit(seeded.status ?? 1);
}
const child = spawn(
  process.execPath,
  [
    resolve("apps/web/node_modules/next/dist/bin/next"),
    "start",
    "--hostname",
    "127.0.0.1",
    "--port",
    "3320",
  ],
  { cwd: resolve("apps/web"), env, stdio: "inherit" },
);
let stopping = false;
function stop() {
  if (stopping) return;
  stopping = true;
  child.kill("SIGTERM");
}
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
child.on("exit", (code) => {
  rmSync(fixture, { recursive: true, force: true });
  process.exit(stopping ? 0 : (code ?? 1));
});
child.on("error", (error) => {
  console.error(error);
  rmSync(fixture, { recursive: true, force: true });
  process.exit(1);
});
