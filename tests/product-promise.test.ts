import { existsSync, readFileSync } from "node:fs";
import { expect, it, vi } from "vitest";
import {
  bicycleCare,
  maritimeCover,
  calculatePrice,
  describeTemplate,
} from "@quilla/domain";
import {
  productCaptures,
  productOrigin,
  productPromise,
  quickStart,
} from "../apps/web/src/content/product";
import { landingExamples } from "../apps/web/src/content/examples";

it("keeps the public promise identical in the landing, the README and the product guide", () => {
  for (const file of ["README.md", "docs/product.md"])
    expect(readFileSync(file, "utf8")).toContain(productPromise);
});

it("shows the same three captures and the same three commands in the README and the landing", () => {
  const readme = readFileSync("README.md", "utf8");
  const shown = [...readme.matchAll(/docs\/screenshots\/[\w/.-]+\.png/g)].map(
    ([path]) => path,
  );
  expect(shown).toEqual(
    productCaptures.map(
      (capture) => `docs/screenshots/maritime/${capture.file}`,
    ),
  );
  // A README that points at a capture nobody has taken shows a broken image.
  for (const path of shown) expect(existsSync(path), path).toBe(true);
  expect(readme).toContain(["```sh", ...quickStart, "```"].join("\n"));
  expect(readme).toContain(productOrigin);
});

it("presents the maritime product first and computes both illustrations from actual rules", () => {
  const examples = landingExamples(new Date("2030-06-01T12:00:00Z"));
  expect(examples.map((example) => example.id)).toEqual([
    "maritime",
    "bicycle",
  ]);
  expect(examples[0]).toMatchObject({
    amountMinor: 3950,
    days: 5,
    name: maritimeCover.name,
    menu: "Presupuestos · Pólizas · Siniestros",
  });
  expect(examples[1]).toMatchObject({
    amountMinor: 13900,
    days: 365,
    name: bicycleCare.name,
    menu: "Presupuestos · Planes de mantenimiento · Solicitudes de reparación",
  });
  expect(
    examples.every((example) => example.period.startsWith("2 jun 2030")),
  ).toBe(true);
  expect(describeTemplate(bicycleCare).duration).toContain("365 días");
});

it("calculates maintenance without purchase value or frame number", () => {
  expect(bicycleCare.fields.some((field) => field.id === "purchaseValue")).toBe(
    false,
  );
  expect(
    bicycleCare.fields.find((field) => field.id === "serial")?.required,
  ).toBe(false);
  const { serial: _serial, ...answers } = bicycleCare.scenarios[0]!.input;
  expect(calculatePrice(bicycleCare, answers).amountMinor).toBe(13900);
});

it("validates the supplied examples after their scenario dates have passed", async () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2027-02-01"));
  try {
    const { validateTemplate } = await import("@quilla/domain");
    expect(validateTemplate(bicycleCare).id).toBe("bicycle");
    expect(validateTemplate(maritimeCover).id).toBe("maritime");
  } finally {
    vi.useRealTimers();
  }
});

it("adds calendar days across the Madrid autumn clock change", () => {
  expect(landingExamples(new Date("2026-10-24T22:30:00Z"))[0]?.days).toBe(5);
});
