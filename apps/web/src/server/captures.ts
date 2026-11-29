import "server-only";
import { existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { productCaptures } from "../content/product";

/** The README and the landing show the same three files, kept once under docs/. */
function directory() {
  const cwd = process.cwd();
  return resolve(
    cwd.endsWith(join("apps", "web")) ? resolve(cwd, "../..") : cwd,
    "docs/screenshots/maritime",
  );
}
/** Only the three named captures can be read; anything else has no path. */
export function capturePath(file: string) {
  return productCaptures.some((capture) => capture.file === file)
    ? join(directory(), file)
    : undefined;
}
/** A capture that has not been generated yet is shown as its caption only. */
export function landingCaptures() {
  return productCaptures.map((capture) => ({
    ...capture,
    src: existsSync(join(directory(), capture.file))
      ? `/capturas/${capture.file}`
      : null,
  }));
}
export type LandingCapture = ReturnType<typeof landingCaptures>[number];
