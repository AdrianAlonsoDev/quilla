import { expect, it } from "vitest";
import {
  maritimeCover,
  bicycleCare,
  type Draft,
  type Product,
} from "@quilla/domain";
import {
  applyPricingPatch,
  parseAmount,
  priceMatrix,
  pricingBase,
  ruleKey,
} from "../apps/web/src/components/pricing-model";
it("accepts Spanish decimals without rounding, coercing empty values, or accepting exponents", () => {
  expect(parseAmount(" 12,35 ")).toBe(1235);
  expect(parseAmount("12.3")).toBe(1230);
  expect(parseAmount("0")).toBe(0);
  for (const value of ["", "-1", "1e3", "12,345", "1000000.01"])
    expect(typeof parseAmount(value)).toBe("string");
});
it("shares the saved draft and preserves name, conditions and field changes when changing prices", () => {
  const template = structuredClone(maritimeCover);
  template.version++;
  template.name = "Nombre revisado";
  template.conditions.push("Nueva condición");
  const base = pricingBase(
    {
      id: template.id,
      version: maritimeCover.version,
      template: maritimeCover,
    } as Product,
    { id: "draft-1", productId: template.id, revision: 4, template } as Draft,
  );
  if (base.template.pricing.kind === "manual") throw new Error("fixture");
  const key = ruleKey(base.template.pricing.rules[0]!);
  const result = applyPricingPatch(base.template, {
    amounts: { [key]: "8,40" },
    disabled: { "destination:fr": true },
  });
  expect(base).toMatchObject({ draftId: "draft-1", revision: 4 });
  expect(result.error).toBe("");
  expect(result.checked?.name).toBe("Nombre revisado");
  expect(result.checked?.conditions.at(-1)).toBe("Nueva condición");
  expect(
    result.template.fields
      .find((f) => f.id === "destination")
      ?.options?.find((o) => o.value === "fr")?.disabled,
  ).toBe(true);
  expect(
    result.template.fields
      .find((f) => f.id === "origin")
      ?.options?.find((o) => o.value === "fr")?.disabled,
  ).not.toBe(true);
  expect(
    template.fields
      .find((f) => f.id === "destination")
      ?.options?.find((o) => o.value === "fr")?.disabled,
  ).not.toBe(true);
});
it("groups all 48 maritime rules faithfully and refuses incomplete matrices and orphaned rebase edits", () => {
  const matrix = priceMatrix(maritimeCover)!;
  expect(matrix.rows).toHaveLength(16);
  expect(matrix.bands).toHaveLength(3);
  expect(
    new Set(matrix.rows.flatMap(([, r]) => [...r.cells.values()])).size,
  ).toBe(48);
  expect(priceMatrix(bicycleCare)?.rows).toHaveLength(2);
  const template = structuredClone(maritimeCover);
  if (template.pricing.kind === "manual") throw new Error("fixture");
  template.pricing.rules.pop();
  expect(priceMatrix(template)).toBeNull();
  expect(
    applyPricingPatch(template, { amounts: { deleted: "1" }, disabled: {} })
      .error,
  ).toContain("Han cambiado");
});
it("does not hide inactive fixed-term rules behind the same matrix cell", () => {
  const template = structuredClone(bicycleCare);
  if (template.pricing.kind === "manual") throw new Error("fixture");
  const first = template.pricing.rules[0]!;
  first.minDays = 365;
  template.pricing.rules.push({
    ...first,
    minDays: 1,
    maxDays: 30,
    amountMinor: 100,
  });
  expect(priceMatrix(template)).toBeNull();
});
