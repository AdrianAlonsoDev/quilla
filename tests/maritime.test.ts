import { describe, it, expect } from "vitest";
import {
  maritimeCover,
  automobile,
  bicycle,
  calculatePrice,
  validateTemplate,
} from "@quilla/domain";
describe("maritime route and duration quotes", () => {
  const input = maritimeCover.scenarios[0]!.input;
  it("prices domestic, regional and transatlantic routes with inclusive duration tiers", () => {
    expect(calculatePrice(maritimeCover, input).amountMinor).toBe(3950);
    expect(
      calculatePrice(maritimeCover, { ...input, destination: "fr" })
        .amountMinor,
    ).toBe(4950);
    expect(
      calculatePrice(maritimeCover, { ...input, destination: "us" })
        .amountMinor,
    ).toBe(7450);
    expect(
      calculatePrice(maritimeCover, {
        ...input,
        startDate: "2027-01-01",
        endDate: "2027-01-08",
      }).amountMinor,
    ).toBe(5520);
    expect(
      calculatePrice(maritimeCover, {
        ...input,
        startDate: "2027-01-01",
        endDate: "2027-01-31",
      }).amountMinor,
    ).toBe(18290);
  });
  it("requires professional identity and prevents overlapping pricing periods", () => {
    expect(() =>
      calculatePrice(maritimeCover, { ...input, documentNumber: "" }),
    ).toThrow();
    const template = structuredClone(maritimeCover);
    if (template.pricing.kind !== "manual")
      template.pricing.rules[0]!.maxDays = 8;
    expect(() => validateTemplate(template)).toThrow("overlap");
    expect(() =>
      calculatePrice(maritimeCover, {
        ...input,
        startDate: "2027-01-01",
        endDate: "2028-01-01",
      }),
    ).toThrow();
  });
  it("also completes a genuinely different annual vehicle quote", () => {
    const quote = calculatePrice(automobile, automobile.scenarios[0]!.input);
    expect(quote.amountMinor).toBe(28000);
    expect(quote.days).toBe(365);
  });
  it("disables new country selections without destroying tariffs or historical quotes", () => {
    const original = structuredClone(maritimeCover);
    const changed = structuredClone(original);
    changed.version++;
    for (const field of changed.fields.filter((f) =>
      ["origin", "destination"].includes(f.id),
    )) {
      field.options = field.options!.map((option) => ({
        ...option,
        disabled: option.value === "us",
      }));
    }
    validateTemplate(changed);
    const crossing = { ...input, destination: "us" };
    expect(() => calculatePrice(changed, crossing)).toThrow();
    expect(calculatePrice(original, crossing).amountMinor).toBe(7450);
    expect(changed.pricing).toEqual(original.pricing);
    for (const field of changed.fields.filter((f) =>
      ["origin", "destination"].includes(f.id),
    )) {
      field.options = field.options!.map((option) => ({
        ...option,
        disabled: false,
      }));
    }
    validateTemplate(changed);
    expect(calculatePrice(changed, crossing).amountMinor).toBe(7450);
  });
  it("rejects a country selector with no available destinations", () => {
    const changed = structuredClone(maritimeCover);
    const destination = changed.fields.find((f) => f.id === "destination")!;
    destination.options = destination.options!.map((option) => ({
      ...option,
      disabled: true,
    }));
    expect(() => validateTemplate(changed)).toThrow();
  });
});

it("blocks uncovered routes or duration gaps even when the saved example still passes", () => {
  const missing = structuredClone(maritimeCover);
  if (missing.pricing.kind === "manual") throw new Error("fixture");
  missing.pricing.rules.pop();
  expect(() => validateTemplate(missing)).toThrow("Faltan tarifas");
  const gap = structuredClone(maritimeCover);
  if (gap.pricing.kind === "manual") throw new Error("fixture");
  gap.pricing.rules[1]!.minDays = 9;
  expect(() => validateTemplate(gap)).toThrow("Faltan tarifas");
});
it("checks maximum daily totals beyond the illustrative scenario", () => {
  const expensive = structuredClone(maritimeCover);
  if (expensive.pricing.kind === "manual") throw new Error("fixture");
  expensive.pricing.rules.at(-1)!.amountMinor = 1_000_000;
  expect(() => validateTemplate(expensive)).toThrow("superar 1.000.000");
});

it("covers wildcard rules with prototype-named dimensions and a fixed period", () => {
  const t = structuredClone(bicycle);
  t.fields.push({
    id: "toString",
    label: "Service area",
    type: "select",
    required: true,
    options: [
      { value: "local", label: "Local" },
      { value: "remote", label: "Remote", disabled: true },
    ],
  });
  if (t.pricing.kind === "manual") throw new Error("fixture");
  Object.assign(t.pricing.rules[0]!.when, { toString: "local" });
  for (const scenario of t.scenarios)
    Object.assign(scenario.input, { toString: "local" });
  expect(() => validateTemplate(t)).not.toThrow();
  const gap = structuredClone(t);
  gap.fields.at(-1)!.options![1]!.disabled = false;
  expect(() => validateTemplate(gap)).toThrow("Faltan tarifas");
});
