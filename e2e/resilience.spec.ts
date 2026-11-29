import { test, expect } from "@playwright/test";
import { login } from "./login";
import {
  demoNotice,
  productCaptures,
  productOrigin,
  productPromise,
  siteHeadline,
} from "../apps/web/src/content/product";
for (const theme of ["light", "dark"] as const)
  test(`the cover is the insurer's website and its controls fit at seven sizes in ${theme}`, async ({
    page,
    context,
  }) => {
    await context.addCookies([
      { name: "quilla-theme", value: theme, url: "http://localhost:3320" },
    ]);
    for (const [width, height] of [
      [1440, 900],
      [390, 844],
      [320, 640],
      [361, 740],
      [375, 667],
      [768, 1024],
      [720, 450],
    ]) {
      await page.setViewportSize({ width: width!, height: height! });
      await page.goto("/");
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(
        siteHeadline,
      );
      const cropped = await page
        .locator("a,button,select,input")
        .evaluateAll((els) =>
          els
            .filter((el) => {
              const r = el.getBoundingClientRect();
              return (
                r.width > 0 &&
                getComputedStyle(el).visibility !== "hidden" &&
                (r.right > innerWidth + 1 || r.left < -1)
              );
            })
            .map((el) => el.textContent),
        );
      expect(cropped).toEqual([]);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
      // The price is on the first screen of a phone, not below the fold.
      if (height! >= 740)
        expect(
          await page
            .locator(".q-price")
            .evaluate((el) => el.getBoundingClientRect().bottom <= innerHeight),
        ).toBe(true);
      await page.screenshot({
        path: `output/browser-results/landing-${theme}-${width}.png`,
        fullPage: true,
      });
    }
    // Two doors, three captures, the example notice and the single stated origin.
    for (const [name, href] of [
      ["Entrar como cliente", "/login?demo=customer"],
      ["Entrar como administrador", "/login?demo=team"],
    ])
      await expect(
        page.getByRole("link", { name: name!, exact: true }).first(),
      ).toHaveAttribute("href", href!);
    await expect(page.locator(".l-screens .l-index__title")).toHaveText(
      productCaptures.map((capture) => capture.title),
    );
    const shots = page.locator(".l-shot img");
    await expect(shots).toHaveCount(productCaptures.length);
    await expect
      .poll(() =>
        shots.evaluateAll(
          (images) =>
            images.filter((image) => (image as HTMLImageElement).naturalWidth)
              .length,
        ),
      )
      .toBe(productCaptures.length);
    await expect(page.locator(".l-demo")).toContainText(demoNotice);
    await expect(page.locator("#codigo")).toContainText(productOrigin);
    await expect(page.locator("#codigo")).toContainText(productPromise);
    // The table and the calculator read the same published rates.
    await expect(page.locator("#tarifas tbody tr").first()).toContainText(
      /7,90\s€.*6,90\s€.*5,90\s€/,
    );
  });

test("a visitor sees the price on the cover and the trip arrives in the contract form", async ({
  page,
}) => {
  await login(page, "customer");
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const calculator = page.getByRole("form", { name: "Calcula tu precio" });
  // Five inclusive days inside Spain, before giving any personal data.
  await expect(calculator.locator(".q-price")).toHaveText(/39,50\s€/);
  await calculator
    .getByRole("combobox", { name: "País de destino", exact: true })
    .selectOption("fr");
  await expect(calculator.locator(".q-price")).toHaveText(/49,50\s€/);
  const start = await calculator
    .getByLabel("Inicio del viaje", { exact: true })
    .inputValue();
  const end = calculator.getByLabel("Fin del viaje", { exact: true });
  const previous = await end.inputValue();
  // A trip that ends before it starts has no price and cannot be contracted.
  await end.fill("2020-01-01");
  await expect(calculator.locator(".q-problem")).toBeVisible();
  await expect(
    calculator.getByRole("button", { name: /Contratar ahora/ }),
  ).toBeDisabled();
  await end.fill(previous);
  await calculator.getByRole("button", { name: /Contratar ahora/ }).click();
  await page.waitForURL("**/portal/new?product=maritime");
  await expect(
    page.getByRole("combobox", { name: "País de destino", exact: true }),
  ).toHaveValue("fr");
  await expect(
    page.getByLabel("Inicio del viaje", { exact: true }),
  ).toHaveValue(start);
  await expect(page.getByText(/49,50\s€/).first()).toBeVisible();
  // The hand-over happens once: a later visit starts from the saved draft.
  expect(
    await page.evaluate(() => sessionStorage.getItem("quilla.quote.maritime")),
  ).toBeNull();
});

test("the team's home opens on the business at a glance, above the pending work", async ({
  page,
}) => {
  await login(page, "team");
  await page.goto("/desk");
  const figures = page.locator(".desk-figure");
  await expect(figures.locator("span")).toHaveText([
    /en vigor$/,
    "Cobrado",
    /en curso$/,
  ]);
  await expect(figures.nth(1).locator("strong")).toHaveText(/\d,\d{2}\s€/);
  expect(
    await page.evaluate(() => {
      const top = (selector: string) =>
        document.querySelector(selector)!.getBoundingClientRect().top;
      return top(".desk-figures") < top(".work-board");
    }),
  ).toBe(true);
  for (const width of [320, 390, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
});

test("the three captures are served and nothing else can be requested", async ({
  page,
}) => {
  for (const capture of productCaptures) {
    const response = await page.request.get(`/capturas/${capture.file}`);
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toBe("image/png");
  }
  for (const name of ["README.md", "..%2F..%2F..%2Fpackage.json", "x.png"])
    expect((await page.request.get(`/capturas/${name}`)).ok()).toBe(false);
});

test("editor keeps changes on network failure and protects navigation", async ({
  page,
}) => {
  await login(page, "team");
  await page.goto("/studio?product=maritime");
  const name =
    "Seguro marítimo para profesionales con atención personalizada y seguimiento de cada viaje";
  await page.getByRole("textbox", { name: /^Nombre del producto/ }).fill(name);
  await page.route("**/studio?product=maritime", (route) =>
    route.request().method() === "POST"
      ? route.abort("failed")
      : route.continue(),
  );
  await page
    .getByRole("button", { name: "Guardar borrador", exact: true })
    .click();
  await expect(
    page.getByRole("alert").filter({ hasText: "Tus cambios siguen aquí" }),
  ).toContainText("Tus cambios siguen aquí");
  await expect(
    page.getByRole("textbox", { name: /^Nombre del producto/ }),
  ).toHaveValue(name);
  await page
    .getByRole("link", { name: "← Volver al trabajo", exact: true })
    .first()
    .click();
  await expect(page.getByRole("dialog")).toContainText(
    "Tienes cambios sin guardar",
  );
  await page
    .getByRole("button", { name: "Seguir editando", exact: true })
    .click();
  await page.unroute("**/studio?product=maritime");
  for (const [width, height] of [
    [390, 664],
    [720, 450],
  ]) {
    await page.setViewportSize({ width: width!, height: height! });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page
      .getByRole("button", { name: "Guardar borrador", exact: true })
      .scrollIntoViewIfNeeded();
    await expect(
      page.getByRole("button", { name: "Guardar borrador", exact: true }),
    ).toBeInViewport();
  }
  // CSS zoom exercises layout scaling; browser-native zoom remains a separate manual check.
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.evaluate(() => (document.documentElement.style.zoom = "2"));
  await page
    .getByRole("button", { name: "Guardar borrador", exact: true })
    .scrollIntoViewIfNeeded();
  await expect(
    page.getByRole("button", { name: "Guardar borrador", exact: true }),
  ).toBeInViewport();
});

test("new account gets an actionable empty state and no staff access", async ({
  page,
}) => {
  await page.goto("/register");
  await page
    .getByLabel("Tu nombre", { exact: true })
    .fill("Nueva persona de prueba");
  await page
    .getByLabel("Correo electrónico")
    .fill(`empty-${Date.now()}@quilla.test`);
  await page.getByLabel("Contraseña").fill("EmptyTest2026!");
  await page.getByRole("button", { name: "Crear cuenta", exact: true }).click();
  await page.waitForURL("**/portal");
  await page.goto("/portal/agreements");
  await expect(
    page.getByRole("link", { name: /Solicitar/ }).first(),
  ).toBeVisible();
  await page.goto("/studio");
  await expect(page).toHaveURL(/\/portal$/);
});

test("pending save prevents conflicting edits and allows saving again after transport failure", async ({
  page,
}) => {
  await login(page, "team");
  await page.goto("/studio?product=maritime");
  const name = page.getByRole("textbox", { name: /^Nombre del producto/ });
  await name.fill("Primer cambio pendiente");
  let release!: () => void;
  await page.route("**/studio?product=maritime", async (route) => {
    if (route.request().method() !== "POST") return route.continue();
    await new Promise<void>((resolve) => {
      release = resolve;
    });
    await route.abort("failed");
  });
  await page
    .getByRole("button", { name: "Guardar borrador", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Guardando…", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", {
      name: "Deshacer cambios sin guardar",
      exact: true,
    }),
  ).toBeDisabled();
  release();
  await expect(
    page.getByRole("alert").filter({ hasText: "Tus cambios siguen aquí" }),
  ).toBeVisible();
  await page.unroute("**/studio?product=maritime");
  await name.fill("Segundo cambio guardable");
  const save = page.getByRole("button", {
    name: "Guardar borrador",
    exact: true,
  });
  await expect(save).toBeEnabled();
  await save.click();
  await expect(page.getByText(/Todo guardado/)).toBeVisible();
  await expect(name).toHaveValue("Segundo cambio guardable");
});

test("try to break it starts unverified, runs on POST and can retry a transport failure", async ({
  page,
}) => {
  await page.goto("/prueba");
  await expect(page.getByText("Sin ejecutar", { exact: true })).toHaveCount(5);
  expect((await page.request.get("/api/proof")).status()).toBe(405);
  expect(
    (
      await page.request.post("/api/proof", {
        headers: { Origin: "https://foreign.test" },
      })
    ).status(),
  ).toBe(403);
  await page.route("**/api/proof", (route) => route.abort("failed"));
  await page
    .getByRole("button", { name: "Ejecutar los cinco intentos" })
    .click();
  await expect(
    page.getByRole("alert").filter({ hasText: "Sin comprobar" }),
  ).toBeVisible();
  await expect(page.getByText("✓ Resistió", { exact: true })).toHaveCount(0);
  await page.unroute("**/api/proof");
  await page
    .getByRole("button", { name: "Ejecutar los cinco intentos" })
    .click();
  await expect(page.getByText("✓ Resistió", { exact: true })).toHaveCount(5);
  await expect(page.getByRole("status")).toContainText(
    "Datos temporales borrados",
  );
  for (const [width, height] of [
    [390, 664],
    [720, 450],
    [1440, 900],
  ]) {
    await page.setViewportSize({ width: width!, height: height! });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({
      path: `output/browser-results/proof-${width}.png`,
      fullPage: true,
    });
  }
});
