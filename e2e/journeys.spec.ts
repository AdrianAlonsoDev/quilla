import { test, expect, type Page } from "@playwright/test";
import { login } from "./login";
// The fixture starts as the maritime example. playwright.config.ts runs this file
// before every other spec, and its tests run in order: the first two read the
// example's menu and pending work before the third publishes a second business.
const inDays = (days: number) =>
  new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);
const fits = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
async function voyage(page: Page, destination: string, port: string) {
  await page.goto("/portal/new");
  await expect(page.locator(".journey [aria-current='step']")).toHaveText(
    /Viaje/,
  );
  await page
    .getByRole("combobox", { name: "País de origen", exact: true })
    .selectOption("es");
  await page
    .getByRole("combobox", { name: "País de destino", exact: true })
    .selectOption(destination);
  await page
    .getByRole("textbox", { name: "Puerto de destino", exact: true })
    .fill(port);
  await page.getByLabel("Inicio del viaje", { exact: true }).fill(inDays(2));
  await page.getByLabel("Fin del viaje", { exact: true }).fill(inDays(6));
  await page.getByRole("button", { name: /Continuar/ }).click();
  await expect(page.locator(".journey [aria-current='step']")).toHaveText(
    /Profesional/,
  );
  await page
    .getByRole("combobox", { name: "Tipo de documento", exact: true })
    .selectOption("passport");
  await page
    .getByLabel("Número de documento", { exact: false })
    .fill("DEMO-101");
  await page
    .getByLabel("Teléfono de contacto", { exact: true })
    .fill("600000000");
  await page
    .getByRole("combobox", { name: "Actividad profesional", exact: true })
    .selectOption("inspection");
  await page.getByRole("button", { name: /Continuar/ }).click();
  await expect(page.locator(".journey [aria-current='step']")).toHaveText(
    /Resumen/,
  );
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: /Solicitar presupuesto/ }).click();
  await page.waitForURL(/\/portal\/requests\/[a-f0-9-]+$/);
}
async function bike(page: Page, productId: string) {
  await page.goto(`/portal/new?product=${productId}`);
  await page
    .getByLabel("Marca de la bicicleta", { exact: true })
    .fill("Brisa de prueba");
  await page.getByLabel("Modelo", { exact: true }).fill("Urbana");
  await page
    .getByRole("combobox", { name: "Modalidad", exact: true })
    .selectOption("essential");
  await page.getByLabel("Fecha de inicio", { exact: true }).fill(inDays(2));
  await page.getByRole("button", { name: /Continuar/ }).click();
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: /Solicitar presupuesto/ }).click();
  await page.waitForURL(/\/portal\/requests\/[a-f0-9-]+$/);
}
test("the example opens as a maritime business; a customer contracts in five stages and the team activates, replies and keeps its notes private", async ({
  browser,
}) => {
  const customerContext = await browser.newContext();
  const staffContext = await browser.newContext();
  const customer = await customerContext.newPage(),
    staff = await staffContext.newPage();
  try {
    await login(customer, "customer");
    await login(staff, "team");
    // The daily menu, in its order, with the words of the published product.
    await expect(staff.locator(".rail-nav .nav-text")).toHaveText([
      "Pendientes",
      "Presupuestos",
      "Pólizas",
      "Siniestros",
      "Mensajes",
      "Clientes",
    ]);
    await expect(customer.locator(".topbar .nav-text")).toHaveText([
      "Inicio",
      "Presupuestos",
      "Pólizas",
      "Siniestros",
      "Mensajes",
    ]);
    await expect(
      customer
        .locator(".topbar")
        .getByRole("link", { name: "Contratar seguro", exact: true }),
    ).toBeVisible();
    await expect(
      staff.getByRole("link", { name: /Adáptalo a tu negocio/ }),
    ).toBeVisible();
    await expect(
      customer.getByRole("link", { name: /Adáptalo a tu negocio/ }),
    ).toHaveCount(0);
    // A business already at work: a claim, an activation and a question are waiting.
    await expect(
      staff.locator(".work-item .work-meta > span:first-child"),
    ).toHaveText(["Siniestro", "Activación", "Consulta"]);
    await expect(
      staff.locator(".rail").getByText("Negocio de ejemplo"),
    ).toBeVisible();

    await voyage(customer, "fr", "Marsella");
    // Five inclusive days between two European countries, from the published rates.
    await expect(
      customer.getByText("49,50 €", { exact: true }).first(),
    ).toBeVisible();
    await expect(customer.locator(".journey [aria-current='step']")).toHaveText(
      /Presupuesto/,
    );
    await expect(customer.locator(".journey li")).toHaveText([
      /Viaje/,
      /Profesional/,
      /Resumen/,
      /Presupuesto/,
      /Pago simulado/,
    ]);
    await expect(customer.getByText("Le toca al cliente")).toBeVisible();
    await customer.getByRole("checkbox").check();
    await customer
      .getByRole("button", { name: "Aceptar y simular pago", exact: true })
      .click();
    await customer.waitForURL(/\/portal\/agreements\/[a-f0-9-]+$/);
    await expect(customer.locator(".journey li.done")).toHaveCount(5);
    await expect(customer.getByText("Le toca al equipo")).toBeVisible();
    await expect(
      customer.getByText("49,50 € · simulado", { exact: true }),
    ).toBeVisible();
    await expect(customer.getByText(/sin validez/)).toBeVisible();
    const agreementPath = new URL(customer.url()).pathname;
    // The new policy is in the customer's list and in the team's pending work.
    await customer
      .locator(".topbar")
      .getByRole("link", { name: "Pólizas", exact: true })
      .click();
    await expect(
      customer.getByRole("heading", { level: 1, name: "Pólizas" }),
    ).toBeVisible();
    await expect(customer.locator(`a[href="${agreementPath}"]`)).toBeVisible();
    await staff.goto("/desk?view=activation");
    await staff
      .locator(`a[href="${agreementPath.replace("/portal/", "/desk/")}"]`)
      .click();
    await staff
      .getByRole("button", { name: "Activar póliza", exact: true })
      .click();
    await expect(
      staff.getByText("Programado", { exact: true }).first(),
    ).toBeVisible();
    await customer.goto(agreementPath);
    await customer
      .getByRole("link", { name: "Hacer una consulta", exact: true })
      .click();
    await customer
      .getByLabel("Asunto", { exact: true })
      .fill("Documentación para el puerto");
    await customer
      .getByLabel("Tu mensaje", { exact: true })
      .fill("¿Necesito llevar la póliza impresa?");
    await customer
      .getByRole("button", { name: "Enviar consulta", exact: true })
      .click();
    await customer.waitForURL(/\/portal\/messages\/[a-f0-9-]+$/);
    const conversationPath = new URL(customer.url()).pathname;
    await staff.goto(conversationPath.replace("/portal/", "/desk/"));
    await staff
      .getByLabel("Tu respuesta", { exact: true })
      .fill("Basta con la referencia de la póliza.");
    await staff
      .getByRole("button", { name: "Enviar mensaje", exact: true })
      .click();
    await expect(
      staff.getByText("Basta con la referencia de la póliza.", { exact: true }),
    ).toBeVisible();
    await customer
      .getByRole("button", { name: "Buscar mensajes nuevos", exact: true })
      .click();
    await expect(
      customer.getByText("Basta con la referencia de la póliza.", {
        exact: true,
      }),
    ).toBeVisible();
    await staff
      .getByRole("button", { name: "Nota interna", exact: true })
      .click();
    await staff
      .getByLabel("Nota para el equipo", { exact: true })
      .fill("Nota privada: revisar la escala prevista.");
    await staff
      .getByRole("button", { name: "Guardar nota interna", exact: true })
      .click();
    await expect(
      staff.getByText("Nota privada: revisar la escala prevista.", {
        exact: true,
      }),
    ).toBeVisible();
    await customer.reload();
    await expect(
      customer.getByText("Nota privada: revisar la escala prevista.", {
        exact: true,
      }),
    ).toHaveCount(0);
    await customer.locator('input[type="file"]').setInputFiles({
      name: "consulta.txt",
      mimeType: "text/plain",
      buffer: Buffer.from("Documento de ejemplo"),
    });
    await customer
      .getByRole("button", { name: "Adjuntar documento", exact: true })
      .click();
    await expect(
      customer.getByRole("link", { name: /consulta.txt/ }),
    ).toBeVisible();
    const documentUrl = await customer
      .getByRole("link", { name: /consulta.txt/ })
      .getAttribute("href");
    const otherContext = await browser.newContext();
    const other = await otherContext.newPage();
    await other.goto("/login");
    await other.getByLabel("Correo electrónico").fill("elio@quilla.test");
    await other.getByLabel("Contraseña").fill("SetSail2026!");
    await other.getByRole("button", { name: "Entrar", exact: true }).click();
    await other.waitForURL("**/portal");
    // Elio has his own claim; he reaches it, and nothing of Mira's.
    await other
      .locator(".topbar")
      .getByRole("link", { name: "Siniestros", exact: true })
      .click();
    await expect(
      other.getByRole("link", { name: /Caída en la escala de acceso/ }),
    ).toBeVisible();
    await other.goto(agreementPath);
    await expect(
      other.getByText(/no encontramos|no existe|404/i).first(),
    ).toBeVisible();
    expect((await other.request.get(documentUrl!)).status()).toBe(404);
    await otherContext.close();
  } finally {
    await customerContext.close();
    await staffContext.close();
  }
});

test("on a narrow screen both sides reach claims from the menu and the quote counts both days", async ({
  page,
  browser,
}) => {
  await login(page, "customer");
  await page.setViewportSize({ width: 390, height: 664 });
  await page.goto("/portal");
  const tabs = page.locator(".mobile-tabs > .nav-list .nav-text");
  await expect(tabs).toHaveText([
    "Inicio",
    "Presupuestos",
    "Pólizas",
    "Siniestros",
    "Mensajes",
  ]);
  await expect(
    page.locator(".mobile-head").getByRole("link", { name: "Contratar" }),
  ).toBeVisible();
  // The five words stay whole and inside the bar on the narrowest phones.
  await page.setViewportSize({ width: 320, height: 640 });
  expect(
    await tabs.evaluateAll(
      (labels) =>
        labels.filter((label) => {
          const box = label.getBoundingClientRect();
          return (
            label.scrollWidth > label.clientWidth + 1 ||
            box.left < 0 ||
            box.right > innerWidth
          );
        }).length,
    ),
  ).toBe(0);
  await page.setViewportSize({ width: 390, height: 664 });
  await page
    .locator(".mobile-tabs")
    .getByRole("link", { name: "Siniestros" })
    .click();
  await expect(page).toHaveURL(/\/portal\/cases$/);
  await expect(
    page.getByRole("heading", { level: 1, name: "Siniestros" }),
  ).toBeVisible();
  expect(await fits(page)).toBe(true);
  await voyage(page, "es", "Valencia");
  await expect(
    page.getByText("39,50 €", { exact: true }).first(),
  ).toBeVisible();
  expect(await fits(page)).toBe(true);
  const context = await browser.newContext({
    viewport: { width: 390, height: 664 },
  });
  const staff = await context.newPage();
  try {
    await login(staff, "team");
    await expect(
      staff.locator(".mobile-tabs > .nav-list .nav-text"),
    ).toHaveText(["Pendientes", "Presupuestos", "Pólizas", "Mensajes"]);
    await staff.getByRole("button", { name: "Más", exact: true }).click();
    const more = staff.getByRole("dialog");
    await expect(
      more.getByRole("link", { name: /Adáptalo a tu negocio/ }),
    ).toBeVisible();
    await expect(more.getByText("Para desarrolladores")).toBeVisible();
    await more.getByRole("link", { name: "Siniestros", exact: true }).click();
    await expect(staff).toHaveURL(/\/desk\/cases$/);
    await expect(
      staff.getByRole("link", { name: /Caída en la escala de acceso/ }),
    ).toBeVisible();
    expect(await fits(staff)).toBe(true);
  } finally {
    await context.close();
  }
});

test("a second business keeps its own words, the menu turns neutral and an accepted price survives a new tariff", async ({
  page,
  browser,
}) => {
  const name = "Taller Brisa — plan anual";
  await login(page, "team");
  await page.goto("/studio?new=1");
  await page
    .getByRole("button", { name: /Plan anual de mantenimiento de bicicleta/ })
    .click();
  await page.getByRole("textbox", { name: /^Nombre del producto/ }).fill(name);
  await page
    .getByRole("button", { name: "Guardar borrador", exact: true })
    .click();
  await expect(page.getByText(/Todo guardado/)).toBeVisible();
  // A draft changes nothing yet: the menu still speaks insurance.
  await page.goto("/desk");
  await expect(page.locator(".rail-nav .nav-text").nth(2)).toHaveText(
    "Pólizas",
  );
  await page.goto("/studio?view=publish");
  const card = page.locator("article.publish-card").filter({
    has: page.getByRole("heading", { name, exact: true }),
  });
  await card.getByRole("checkbox").check();
  await card
    .getByRole("button", { name: "Publicar estos cambios", exact: true })
    .click();
  await expect(card).toHaveCount(0);
  // Two different vocabularies published: the shared menu goes back to neutral nouns.
  await page.goto("/desk");
  await expect(page.locator(".rail-nav .nav-text")).toHaveText([
    "Pendientes",
    "Solicitudes",
    "Acuerdos",
    "Incidencias",
    "Mensajes",
    "Clientes",
  ]);
  const ctx = await browser.newContext();
  const customer = await ctx.newPage();
  try {
    await login(customer, "customer");
    await expect(customer.locator(".topbar .nav-text")).toHaveText([
      "Inicio",
      "Solicitudes",
      "Acuerdos",
      "Incidencias",
      "Mensajes",
    ]);
    await customer.goto("/portal/new");
    await customer.getByRole("heading", { name, exact: true }).click();
    await customer.waitForURL(/\/portal\/new\?product=/);
    const productId = new URL(customer.url()).searchParams.get("product")!;
    await bike(customer, productId);
    await expect(
      customer.getByText("139,00 €", { exact: true }).first(),
    ).toBeVisible();
    await customer.getByRole("checkbox").check();
    await customer
      .getByRole("button", { name: "Aceptar y simular pago", exact: true })
      .click();
    await customer.waitForURL(/\/portal\/agreements\/[a-f0-9-]+$/);
    const oldAgreement = customer.url();
    // Each record keeps the words of its own product.
    await page.goto(
      new URL(oldAgreement).pathname.replace("/portal/", "/desk/"),
    );
    await page
      .getByRole("button", {
        name: "Activar plan de mantenimiento",
        exact: true,
      })
      .click();
    await expect(
      page.getByText("Programado", { exact: true }).first(),
    ).toBeVisible();
    await page.goto(`/studio?product=${productId}`);
    await page.getByRole("button", { name: /¿Cómo pones el precio/ }).click();
    await page.getByLabel("Esencial (€)", { exact: true }).fill("159");
    await page
      .getByRole("button", { name: "Guardar borrador", exact: true })
      .click();
    await expect(page.getByText(/Todo guardado/)).toBeVisible();
    await page.goto("/studio?view=publish");
    await card.getByRole("checkbox").check();
    await card
      .getByRole("button", { name: "Publicar estos cambios", exact: true })
      .click();
    await expect(card).toHaveCount(0);
    await bike(customer, productId);
    await expect(
      customer.getByText("159,00 €", { exact: true }).first(),
    ).toBeVisible();
    await customer.goto(oldAgreement);
    await expect(
      customer.getByText("139,00 € · simulado", { exact: true }),
    ).toBeVisible();
  } finally {
    await ctx.close();
  }
});

test("owner creates a service from recognizable choices without JSON", async ({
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
    .fill("Taller Brisa — mantenimiento anual");
  await page
    .getByRole("textbox", { name: /^Resumen para tus clientes/ })
    .fill(
      "Un plan anual de cuidado para bicicletas urbanas y atención en el taller.",
    );
  await page
    .getByRole("button", { name: "Guardar borrador", exact: true })
    .click();
  await expect(page.getByText(/Todo guardado/)).toBeVisible();
  await page.goto("/studio?view=publish");
  const card = page
    .locator("article.publish-card")
    .filter({ hasText: "Taller Brisa — mantenimiento anual" });
  await card.getByRole("checkbox").check();
  await card
    .getByRole("button", { name: "Publicar estos cambios", exact: true })
    .click();
  await expect(card).toHaveCount(0);
  const ctx = await browser.newContext();
  const customer = await ctx.newPage();
  await login(customer, "customer");
  await customer.goto("/portal/new");
  await expect(
    customer.getByRole("heading", {
      name: "Taller Brisa — mantenimiento anual",
      exact: true,
    }),
  ).toBeVisible();
  await ctx.close();
});
