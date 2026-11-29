import { describe, expect, it } from "vitest";
import {
  maritime,
  bicycle,
  calculatePrice,
  calendarDate,
  validateTemplate,
  validateAnswers,
} from "@quilla/domain";
const trip = maritime.scenarios[0]!.input;
describe("template contracts", () => {
  it("prices inclusive calendar days without trusting a client price", () => {
    expect(calculatePrice(maritime, trip).amountMinor).toBe(3950);
    expect(() =>
      calculatePrice(maritime, { ...trip, totalAmount: 1 }),
    ).toThrow();
  });
  it("supports a different business without a sector conditional", () => {
    expect(
      calculatePrice(bicycle, bicycle.scenarios[0]!.input).amountMinor,
    ).toBe(13900);
  });
  it("handles a one-day assignment", () => {
    expect(
      calculatePrice(maritime, { ...trip, endDate: trip.startDate })
        .amountMinor,
    ).toBe(790);
  });
  it("rejects impossible dates and reverse periods", () => {
    expect(() => calendarDate("2027-02-30")).toThrow();
    expect(() =>
      calculatePrice(maritime, { ...trip, endDate: "2027-01-09" }),
    ).toThrow();
  });
  it("ignores timezone/DST differences in calendar-day prices", () => {
    expect(
      calculatePrice(maritime, {
        ...trip,
        startDate: "2027-03-27",
        endDate: "2027-03-29",
      }).days,
    ).toBe(3);
  });
  it("rejects unknown options and oversized periods", () => {
    expect(() =>
      validateAnswers(maritime, { ...trip, destination: "unknown" }),
    ).toThrow();
    expect(() =>
      calculatePrice(maritime, { ...trip, endDate: "2027-12-31" }),
    ).toThrow();
  });
  it("rejects templates with executable or unexpected fields", () => {
    expect(() =>
      validateTemplate({ ...maritime, script: "anything" }),
    ).toThrow();
  });
  it("rejects conflicting and missing pricing rules", () => {
    const copy = structuredClone(maritime);
    if (copy.pricing.kind !== "manual")
      copy.pricing.rules.push(copy.pricing.rules[0]!);
    expect(() => validateTemplate(copy)).toThrow();
  });
  it("uses verified examples as a publication gate", () => {
    const copy = structuredClone(bicycle);
    copy.scenarios[0]!.expectedMinor = 1;
    expect(() => validateTemplate(copy)).toThrow("Scenario failed");
  });
  it("permits manual quotes without fabricating an amount", () => {
    const copy = structuredClone(maritime);
    copy.pricing = { kind: "manual", currency: "EUR" };
    copy.scenarios[0]!.expectedMinor = null;
    expect(calculatePrice(validateTemplate(copy), trip).amountMinor).toBeNull();
  });
});
