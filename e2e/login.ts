import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { type Page, type Cookie } from "@playwright/test";
/** Real login once per role, then reuse its session instead of bypassing rate limits. */
export async function login(page: Page, role: "team" | "customer") {
  page.setDefaultTimeout(10_000);
  const path = `output/browser-auth/${role}.json`;
  if (existsSync(path)) {
    await page
      .context()
      .addCookies(JSON.parse(readFileSync(path, "utf8")) as Cookie[]);
    await page.goto(role === "team" ? "/desk" : "/portal");
    if (!page.url().includes("/login")) return;
  }
  await page.goto(`/login?demo=${role}`);
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await page.waitForURL(role === "team" ? "**/desk" : "**/portal", {
    timeout: 10_000,
  });
  mkdirSync("output/browser-auth", { recursive: true });
  writeFileSync(path, JSON.stringify(await page.context().cookies()), {
    mode: 0o600,
  });
}
