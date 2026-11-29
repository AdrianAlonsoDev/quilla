import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";
function files(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory()
      ? files(join(dir, entry.name))
      : /\.tsx?$/.test(entry.name)
        ? [join(dir, entry.name)]
        : [],
  );
}
it("client components cannot import persistence, server containers or auth secrets", () => {
  for (const file of files("apps/web/src")) {
    const source = readFileSync(file, "utf8");
    if (!source.startsWith('"use client"')) continue;
    expect(source, file).not.toMatch(
      /from\s+["'][^"']*(?:@quilla\/database|@quilla\/auth|server\/container|\/stores\/)/,
    );
  }
});
it("the domain and use cases stay independent of SQL, authentication and Next", () => {
  for (const file of [
    ...files("packages/domain/src"),
    ...files("packages/application/src"),
  ])
    expect(readFileSync(file, "utf8"), file).not.toMatch(
      /from\s+["'](?:next|react|better-auth|@quilla\/(?:database|auth)|node:sqlite)/,
    );
});
it("SQL stores are private implementation modules behind the package facade", () => {
  const manifest = JSON.parse(
    readFileSync("packages/database/package.json", "utf8"),
  );
  expect(Object.keys(manifest.exports)).toEqual(["."]);
  for (const file of files("apps/web/src"))
    expect(readFileSync(file, "utf8"), file).not.toMatch(
      /from\s+["'][^"']*(?:database\/src|database\/.*stores)/,
    );
});
