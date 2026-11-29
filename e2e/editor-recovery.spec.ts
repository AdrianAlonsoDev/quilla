import { test, expect } from "@playwright/test";
import { login } from "./login";
test("navigation during an in-flight save remains cancellable and continues only after commit", async ({
  page,
}) => {
  await login(page, "team");
  await page.goto("/studio?new=1");
  await page
    .getByRole("button", { name: /Plan anual de mantenimiento de bicicleta/ })
    .click();
  await page
    .getByRole("textbox", { name: /^Nombre del producto/ })
    .fill("Taller Navegación");
  let release!: () => void;
  await page.route("**/studio?new=1", async (route) => {
    if (route.request().method() !== "POST") return route.continue();
    await new Promise<void>((r) => {
      release = r;
    });
    await route.continue();
  });
  await page
    .getByRole("button", { name: "Guardar borrador", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Guardando…", exact: true }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Marca", exact: true }).click();
  try {
    await expect(
      page.getByRole("dialog").getByRole("button").first(),
    ).toBeEnabled();
  } finally {
    release();
  }
  await expect(page).toHaveURL(/\/studio\?view=brand$/);
});
test("a committed save with a lost acknowledgement adopts the equal remote draft without discarding work", async ({
  page,
}) => {
  await login(page, "team");
  await page.goto("/studio?new=1");
  await page
    .getByRole("button", { name: /Plan anual de mantenimiento de bicicleta/ })
    .click();
  const name = page.getByRole("textbox", { name: /^Nombre del producto/ });
  await name.fill("Taller Respuesta Perdida");
  await page.route("**/studio?new=1", async (route) => {
    if (route.request().method() !== "POST") return route.continue();
    await route.fetch();
    await route.abort("failed");
  });
  await page
    .getByRole("button", { name: "Guardar borrador", exact: true })
    .click();
  await expect(page.getByText(/Todo guardado/)).toBeVisible();
  await expect(name).toHaveValue("Taller Respuesta Perdida");
  await expect(
    page.getByText(/El borrador ha cambiado en otra pantalla/),
  ).toHaveCount(0);
  await page.unroute("**/studio?new=1");
  await name.fill("Taller Respuesta Recuperada");
  await page
    .getByRole("button", { name: "Guardar borrador", exact: true })
    .click();
  await expect(page.getByText(/Todo guardado/)).toBeVisible();
  await page.goto("/studio?view=publish");
  await expect(
    page
      .locator("article.publish-card")
      .filter({ hasText: "Taller Respuesta Recuperada" }),
  ).toHaveCount(1);
  await expect(
    page
      .locator("article.publish-card")
      .filter({ hasText: "Taller Respuesta Perdida" }),
  ).toHaveCount(0);
});

test("two tabs editing a never-published service preserve the winner and offer explicit recovery", async ({
  page,
}) => {
  await login(page, "team");
  await page.goto("/studio?new=1");
  await page
    .getByRole("button", { name: /Plan anual de mantenimiento de bicicleta/ })
    .click();
  await page
    .getByRole("textbox", { name: /^Nombre del producto/ })
    .fill("Taller Dos Pestañas");
  await page
    .getByRole("button", { name: "Guardar borrador", exact: true })
    .click();
  await expect(page.getByText(/Todo guardado/)).toBeVisible();
  await page.goto("/studio?view=publish");
  await page
    .locator("article.publish-card")
    .filter({
      has: page.getByRole("heading", {
        name: "Taller Dos Pestañas",
        exact: true,
      }),
    })
    .getByRole("link", { name: "Seguir editando", exact: true })
    .click();
  // Client navigation can still be pending when click resolves. Copy only the
  // editor URL, never the preceding publication page.
  await expect(page).toHaveURL(/\/studio\?draft=[^&]+$/);
  const other = await page.context().newPage();
  try {
    await other.goto(page.url());
    const firstName = page.getByRole("textbox", {
        name: /^Nombre del producto/,
      }),
      secondName = other.getByRole("textbox", { name: /^Nombre del producto/ });
    await expect(firstName).toHaveValue("Taller Dos Pestañas");
    await expect(secondName).toHaveValue("Taller Dos Pestañas");
    await firstName.fill("Taller Primera Edición");
    await secondName.fill("Taller Segunda Edición");
    await page
      .getByRole("button", { name: "Guardar borrador", exact: true })
      .click();
    await expect(page.getByText(/Todo guardado/)).toBeVisible();
    await other
      .getByRole("button", { name: "Guardar borrador", exact: true })
      .click();
    await expect(secondName).toHaveValue("Taller Segunda Edición");
    await expect(
      other.getByRole("button", {
        name: "Cargar la última revisión",
        exact: true,
      }),
    ).toBeVisible();
    await other
      .getByRole("button", { name: "Cargar la última revisión", exact: true })
      .click();
    await other
      .getByRole("dialog")
      .getByRole("button", { name: "Descartar y continuar", exact: true })
      .click();
    await expect(secondName).toHaveValue("Taller Primera Edición");
    await expect(other.getByText(/Cambios sin guardar/)).toHaveCount(0);
    // A tab that saved earlier must not prefer its old acknowledgement over a newer revision.
    await secondName.fill("Taller Tercera Edición");
    await other
      .getByRole("button", { name: "Guardar borrador", exact: true })
      .click();
    await expect(other.getByText(/Todo guardado/)).toBeVisible();
    await firstName.fill("Taller Cuarta Edición");
    await page
      .getByRole("button", { name: "Guardar borrador", exact: true })
      .click();
    await expect(
      page.getByRole("button", {
        name: "Cargar la última revisión",
        exact: true,
      }),
    ).toBeVisible();
    await expect(firstName).toHaveValue("Taller Cuarta Edición");
    await page
      .getByRole("button", { name: "Cargar la última revisión", exact: true })
      .click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Descartar y continuar", exact: true })
      .click();
    await expect(firstName).toHaveValue("Taller Tercera Edición");
  } finally {
    await other.close();
  }
});

for (const outcome of ["cancel", "failure"] as const) {
  test(`navigation during save: ${outcome} keeps the owner in the editor`, async ({
    page,
  }) => {
    await login(page, "team");
    await page.goto("/studio?new=1");
    await page
      .getByRole("button", { name: /Plan anual de mantenimiento de bicicleta/ })
      .click();
    const name = page.getByRole("textbox", { name: /^Nombre del producto/ });
    await name.fill(`Taller Espera ${outcome}`);
    let release!: () => void;
    await page.route("**/studio?new=1", async (route) => {
      if (route.request().method() !== "POST") return route.continue();
      await new Promise<void>((r) => {
        release = r;
      });
      if (outcome === "failure") await route.abort("failed");
      else await route.continue();
    });
    await page
      .getByRole("button", { name: "Guardar borrador", exact: true })
      .click();
    await expect(
      page.getByRole("button", { name: "Guardando…", exact: true }),
    ).toBeVisible();
    await page.getByRole("link", { name: "Marca", exact: true }).click();
    if (outcome === "cancel")
      await page
        .getByRole("dialog")
        .getByRole("button", { name: "Seguir aquí", exact: true })
        .click();
    release();
    await expect(page.getByRole("dialog")).not.toBeVisible();
    if (outcome === "cancel")
      await expect(page.getByText(/Todo guardado/)).toBeVisible();
    else {
      await expect(
        page.locator("#studio-save").getByRole("alert"),
      ).toContainText("No se pudo guardar");
      await expect(
        page.getByRole("button", { name: "Guardar borrador", exact: true }),
      ).toBeEnabled();
    }
    await expect(page).toHaveURL(/\/studio\?new=1$/);
    await expect(name).toHaveValue(`Taller Espera ${outcome}`);
  });
}

test("a second save before a lost-ack refresh completes creates exactly one draft", async ({
  page,
}) => {
  await login(page, "team");
  await page.goto("/studio?new=1");
  await page
    .getByRole("button", { name: /Plan anual de mantenimiento de bicicleta/ })
    .click();
  await page
    .getByRole("textbox", { name: /^Nombre del producto/ })
    .fill("Taller Reintento Inmediato");
  let posts = 0,
    held = false,
    release!: () => void;
  const gate = new Promise<void>((r) => {
    release = r;
  });
  await page.route("**/studio?new=1*", async (route) => {
    if (route.request().method() === "POST") {
      posts++;
      if (posts === 1) {
        await route.fetch();
        await route.abort("failed");
      } else await route.continue();
      return;
    }
    if (posts === 1 && route.request().headers().rsc === "1") {
      held = true;
      await gate;
    }
    await route.continue().catch(() => {});
  });
  try {
    await page
      .getByRole("button", { name: "Guardar borrador", exact: true })
      .click();
    await expect(page.locator("#studio-save").getByRole("alert")).toContainText(
      "Inténtalo de nuevo",
    );
    await expect.poll(() => held).toBe(true);
    await page
      .getByRole("button", { name: "Guardar borrador", exact: true })
      .click();
    await expect.poll(() => posts).toBe(2);
    await expect(page.getByText(/Todo guardado/)).toBeVisible();
  } finally {
    release();
  }
  await page.unroute("**/studio?new=1*");
  await page.goto("/studio?view=publish");
  await expect(
    page.locator("article.publish-card").filter({
      has: page.getByRole("heading", {
        name: "Taller Reintento Inmediato",
        exact: true,
      }),
    }),
  ).toHaveCount(1);
});
