import { test, expect } from "@playwright/test";
import type { ProofResult } from "../apps/web/src/server/proof/types";
test("proof is compact, exposes actual checks and makes broken/unverified outcomes explicit", async ({
  page,
}) => {
  for (const width of [1440, 390, 320]) {
    await page.setViewportSize({ width, height: 740 });
    await page.goto("/prueba");
    await expect(page.getByText("Sin ejecutar", { exact: true })).toHaveCount(
      5,
    );
    await expect(page.locator('[data-verdict="resisted"]')).toHaveCount(0);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    const height = await page
      .locator(".proof-page")
      .evaluate((e) => e.getBoundingClientRect().height);
    if (width === 1440) expect(height).toBeLessThanOrEqual(1100);
    if (width === 390) expect(height).toBeLessThanOrEqual(1700);
    await expect(
      page.getByRole("button", { name: "Ejecutar los cinco intentos" }),
    ).toBeInViewport({ ratio: 1 });
    await page.screenshot({
      path: `output/browser-results/proof-before-${width}.png`,
      fullPage: true,
    });
  }
  const responsePromise = page.waitForResponse(
    (r) => r.url().endsWith("/api/proof") && r.request().method() === "POST",
  );
  let release!: () => void;
  await page.route("**/api/proof", async (route) => {
    await new Promise<void>((r) => {
      release = r;
    });
    await route.continue();
  });
  await page
    .getByRole("button", { name: "Ejecutar los cinco intentos" })
    .click();
  await expect(page.getByText("Comprobando…", { exact: true })).toHaveCount(6);
  await expect(page.locator(".proof-attempt[data-verdict]")).toHaveCount(0);
  await expect.poll(() => typeof release).toBe("function");
  release();
  const payload = (await (await responsePromise).json()) as {
    results: ProofResult[];
    at: string;
    elapsedMs: number;
    cleaned: boolean;
  };
  await expect(page.getByText("✓ Resistió", { exact: true })).toHaveCount(5);
  await page.unroute("**/api/proof");
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 740 });
    const before = await page
      .locator(".proof-page")
      .evaluate((e) => e.getBoundingClientRect().height);
    expect(before).toBeLessThanOrEqual(width === 1440 ? 1300 : 2000);
    await page.screenshot({
      path: `output/browser-results/proof-passed-${width}.png`,
      fullPage: true,
    });
    for (let index = 0; index < 5; index++) {
      const attempt = page.locator(".proof-attempt").nth(index);
      await attempt.locator("summary").first().click();
      const after = await page
        .locator(".proof-page")
        .evaluate((e) => e.getBoundingClientRect().height);
      expect(after - before).toBeLessThanOrEqual(width === 1440 ? 420 : 640);
      await expect(
        attempt.getByText("Qué se observó", { exact: true }),
      ).toBeVisible();
      if (index === 0)
        await page.screenshot({
          path: `output/browser-results/proof-expanded-${width}.png`,
          fullPage: true,
        });
      {
        await attempt.getByText("Datos técnicos", { exact: true }).click();
        if (index === 2)
          await expect(attempt.getByRole("columnheader")).toHaveText([
            "Dato",
            "Antes",
            "Tras el fallo",
            "Tras el reintento",
            "Tras repetir",
          ]);
        await attempt
          .locator("thead")
          .evaluate((element) => element.scrollIntoView({ block: "center" }));
        await expect(attempt.getByRole("columnheader").first()).toBeInViewport({
          ratio: 1,
        });
        await expect(attempt.getByRole("columnheader").last()).toBeInViewport({
          ratio: 1,
        });
        expect(
          await attempt
            .locator(".proof-table-wrap")
            .evaluate((e) => e.scrollWidth <= e.clientWidth),
        ).toBe(true);
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        ).toBe(true);
        await page.screenshot({
          path: `output/browser-results/proof-technical-${index}-${width}.png`,
          fullPage: true,
        });
        await attempt.getByText("Datos técnicos", { exact: true }).click();
      }
      await attempt.locator("summary").first().click();
    }
    expect(await page.locator("body").innerText()).not.toMatch(
      /SQLite|UNIQUE|FOREIGN KEY|[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}/,
    );
  }
  const mixed = structuredClone(payload);
  mixed.at = new Date().toISOString();
  mixed.cleaned = false;
  mixed.results[0]!.verdict = "broken";
  const last = mixed.results[0]!.checks.at(-1)!;
  last.ok = false;
  last.observed = "Permitido";
  mixed.results[1]!.verdict = "broken";
  const denied = mixed.results[1]!.checks.find(
    (c) => c.id === "customer-read",
  )!;
  denied.ok = false;
  denied.observed = "Permitido";
  mixed.results[2]!.verdict = "unverified";
  mixed.results[2]!.checks = [];
  mixed.results[2]!.before = "No disponible";
  mixed.results[2]!.after = "No disponible";
  mixed.results[2]!.response =
    "No se pudo completar. Vuelve a ejecutar la comprobación.";
  await page.route("**/api/proof", (route) => route.fulfill({ json: mixed }));
  await page
    .getByRole("button", { name: "Ejecutar los cinco intentos" })
    .click();
  await expect(
    page.locator('.proof-attempt[data-verdict="broken"]').first(),
  ).toHaveAttribute("open", "");
  await expect(
    page.locator('.proof-attempt[data-verdict="unverified"]'),
  ).toHaveAttribute("open", "");
  await expect(page.getByRole("status")).toContainText(
    "2 resistieron · 2 se rompieron · 1 sin comprobar",
  );
  await expect(page.getByRole("status")).toContainText(
    "No se pudo comprobar la limpieza",
  );
  await expect(
    page.locator(".proof-attempt").nth(1).locator(".proof-outcome"),
  ).toHaveText(`${denied.label}: Permitido.`);
  await expect(
    page.locator(".proof-attempt").first().locator(".proof-checks li").first(),
  ).toHaveAttribute("data-ok", "false");
  await expect(
    page.locator(".proof-attempt").first().locator(".proof-checks li").first(),
  ).toContainText(last.label);
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 740 });
    await page.screenshot({
      path: `output/browser-results/proof-mocked-failure-${width}.png`,
      fullPage: true,
    });
  }
  mixed.results[0]!.verdict = "resisted";
  mixed.results[0]!.checks = [];
  await page
    .getByRole("button", { name: "Ejecutar los cinco intentos" })
    .click();
  await expect(
    page.locator(".proof-workbench").getByRole("alert"),
  ).toContainText("La respuesta no permite comprobar");
  await expect(page.locator('[data-verdict="resisted"]')).toHaveCount(0);
});
