import { test, expect } from "@playwright/test";
import { login } from "./login";
test("owner chooses a duration and manual price; team sends a quote the customer can accept", async ({
  page,
  browser,
}) => {
  await login(page, "team");
  await page.goto("/studio?new=1");
  await page
    .getByRole("button", { name: /Plan anual de mantenimiento de bicicleta/ })
    .click();
  await page
    .getByRole("textbox", { name: /^Nombre del producto/ })
    .fill("Revisión Costa — presupuesto individual");
  await page.getByRole("button", { name: /¿Cómo pones el precio/ }).click();
  const amount = page.getByLabel("Esencial (€)", { exact: true });
  await amount.fill("");
  await amount.pressSequentially("149,50");
  await expect(amount).toHaveValue("149,50");
  await page.getByRole("radio", { name: /Lo presupuesto yo/ }).check();
  await page.getByRole("button", { name: /¿Cuánto dura/ }).click();
  await page
    .getByLabel("Duración del servicio (días)", { exact: true })
    .fill("30");
  await page.getByRole("button", { name: /¿Qué acepta el cliente/ }).click();
  await page
    .getByRole("button", { name: "He revisado esta sección", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Guardar borrador", exact: true })
    .click();
  await expect(page.getByText(/Todo guardado/)).toBeVisible();
  await page.goto("/studio?view=publish");
  const card = page
    .locator("article.publish-card")
    .filter({ hasText: "Revisión Costa" });
  await expect(card).toContainText("30 días");
  await card.getByRole("checkbox").check();
  await card.getByRole("button", { name: "Publicar estos cambios" }).click();
  const ctx = await browser.newContext();
  const customer = await ctx.newPage();
  try {
    await login(customer, "customer");
    await customer.goto("/portal/new");
    await customer
      .getByRole("heading", {
        name: "Revisión Costa — presupuesto individual",
        exact: true,
      })
      .click();
    await customer
      .getByLabel("Marca de la bicicleta", { exact: true })
      .fill("Brisa");
    await customer.getByLabel("Modelo", { exact: true }).fill("Urbana");
    await customer
      .getByRole("combobox", { name: "Modalidad", exact: true })
      .selectOption("essential");
    const start = new Date(Date.now() + 2 * 86400000)
      .toISOString()
      .slice(0, 10);
    await customer.getByLabel("Fecha de inicio", { exact: true }).fill(start);
    await customer.getByRole("button", { name: /Continuar/ }).click();
    await customer.getByRole("checkbox").check();
    await customer
      .getByRole("button", { name: /Solicitar presupuesto/ })
      .click();
    await customer.waitForURL(/\/portal\/requests\/[a-f0-9-]+$/);
    await expect(
      customer.getByRole("heading", { name: "Presupuesto en preparación" }),
    ).toBeVisible();
    await page.goto(customer.url().replace("/portal/", "/desk/"));
    await page.getByLabel("Importe (€)", { exact: true }).fill("87.50");
    await page
      .getByRole("button", { name: "Preparar presupuesto", exact: true })
      .click();
    await customer.reload();
    await expect(
      customer.getByText("87,50 €", { exact: true }).first(),
    ).toBeVisible();
    await customer.getByRole("checkbox").check();
    await customer
      .getByRole("button", { name: "Aceptar y simular pago", exact: true })
      .click();
    await customer.waitForURL(/\/portal\/agreements\/[a-f0-9-]+$/);
    await expect(
      customer.getByText("87,50 € · simulado", { exact: true }),
    ).toBeVisible();
  } finally {
    await ctx.close();
  }
});
test("PDF import says what it extracted, retains inherited rules, and requires four reviews", async ({
  page,
}) => {
  await login(page, "team");
  await page.goto("/studio?tab=import");
  await expect(
    page.getByText(/solo extraemos el nombre y el resumen/i),
  ).toBeVisible();
  await page.locator('input[type="file"]').setInputFiles({
    name: "broken.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from("not a PDF"),
  });
  await page
    .getByRole("button", { name: "Leer documento", exact: true })
    .click();
  await expect(
    page.getByRole("alert").filter({ hasText: /documento|PDF|archivo/i }),
  ).toBeVisible();
  await page
    .locator('input[type="file"]')
    .setInputFiles("e2e/fixtures/service.pdf");
  await page
    .getByRole("button", { name: "Leer documento", exact: true })
    .click();
  await expect(
    page.getByRole("textbox", { name: /^Nombre del producto/ }),
  ).toHaveValue("Cuidado Costa");
  await expect(
    page.getByText("Solo hemos leído el nombre y el resumen", { exact: false }),
  ).toBeVisible();
  const save = page.getByRole("button", {
    name: "Guardar borrador",
    exact: true,
  });
  await expect(save).toBeDisabled();
  await expect(
    page.getByText("Faltan 4 secciones por revisar", { exact: true }),
  ).toBeVisible();
  for (const name of [
    /¿Qué te cuenta el cliente/,
    /¿Cómo pones el precio/,
    /¿Cuánto dura/,
    /¿Qué acepta el cliente/,
  ]) {
    await page.getByRole("button", { name }).click();
    await page.getByRole("button", { name: /He revisado/ }).click();
  }
  await expect(save).toBeEnabled();
  await save.click();
  await expect(page.getByText(/Todo guardado/)).toBeVisible();
});

test("unpublished per-day service can price a route without JSON and retain it after reload", async ({
  page,
}) => {
  await login(page, "team");
  await page.goto("/studio?new=1");
  await page
    .getByRole("button", { name: /Seguro marítimo para viajes profesionales/ })
    .click();
  await page
    .getByRole("textbox", { name: /^Nombre del producto/ })
    .fill("Cobertura Costa — nueva tarifa");
  await page.getByRole("button", { name: /¿Cómo pones el precio/ }).click();
  const daily = page.getByLabel("1–7 días (€/día)", { exact: true });
  await daily.fill("9,50");
  await expect(page.locator(".rehearsal-result")).toContainText("47,50 €");
  await page
    .getByRole("button", { name: "Guardar borrador", exact: true })
    .click();
  await expect(page.getByText(/Todo guardado/)).toBeVisible();
  await page.goto("/studio?view=publish");
  const card = page.locator("article.publish-card").filter({
    has: page.getByRole("heading", {
      name: "Cobertura Costa — nueva tarifa",
      exact: true,
    }),
  });
  await card
    .getByRole("link", { name: "Seguir editando", exact: true })
    .click();
  await page.getByRole("button", { name: /¿Cómo pones el precio/ }).click();
  await expect(daily).toHaveValue("9,50");
  await expect(page.locator(".rehearsal-result")).toContainText("47,50 €");
});
