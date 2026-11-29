import { expect, it } from "vitest";
import { maritimeCover, bicycleCare } from "@quilla/domain";
import {
  rehearsePrice,
  pricingFields,
} from "../apps/web/src/components/price-rehearsal";
import { productChanges } from "../apps/web/src/components/product-changes";

it("rehearses real route prices without requesting personal identity data", () => {
  const answers = {
    origin: "es",
    destination: "es",
    startDate: "2030-01-01",
    endDate: "2030-01-05",
  };
  expect(rehearsePrice(maritimeCover, answers).amountMinor).toBe(3950);
  expect(
    rehearsePrice(maritimeCover, { ...answers, destination: "fr" }).amountMinor,
  ).toBe(4950);
  expect(() =>
    rehearsePrice(maritimeCover, { ...answers, endDate: "2029-12-30" }),
  ).toThrow();
});
it("validates disabled options and uses the second business's actual price inputs", () => {
  const template = structuredClone(maritimeCover);
  template.fields
    .find((f) => f.id === "destination")!
    .options!.find((o) => o.value === "fr")!.disabled = true;
  expect(() =>
    rehearsePrice(template, {
      ...template.scenarios[0]!.input,
      destination: "fr",
    }),
  ).toThrow("disponible");
  expect(pricingFields(bicycleCare).map((f) => f.id)).toEqual(
    expect.arrayContaining(["plan", "startDate"]),
  );
  expect(pricingFields(bicycleCare).map((f) => f.id)).not.toContain("origin");
  expect(
    rehearsePrice(bicycleCare, { plan: "complete", startDate: "2030-01-01" })
      .amountMinor,
  ).toBe(22900);
});
it("publication compares actual changes while keeping the published version untouched", () => {
  const draft = structuredClone(maritimeCover);
  draft.name = "Nueva presentación";
  if (draft.pricing.kind !== "manual")
    draft.pricing.rules[0]!.amountMinor = 840;
  const changes = productChanges(maritimeCover, draft);
  expect(changes.some((change) => change.includes("Nueva presentación"))).toBe(
    true,
  );
  expect(
    changes.some(
      (change) => change.includes("7,90") && change.includes("8,40"),
    ),
  ).toBe(true);
  expect(maritimeCover.name).not.toBe(draft.name);
});
