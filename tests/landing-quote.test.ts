import { expect, it } from "vitest";
import { bicycleCare, maritimeCover } from "@quilla/domain";
import { quoteDefaults, rateTable } from "../apps/web/src/content/quote";
import { rehearsePrice } from "../apps/web/src/components/price-rehearsal";

it("opens the cover calculator on a five-day trip that starts tomorrow", () => {
  const { today, startDate, endDate } = quoteDefaults(
    new Date("2030-06-01T12:00:00Z"),
  );
  expect([today, startDate, endDate]).toEqual([
    "2030-06-01",
    "2030-06-02",
    "2030-06-06",
  ]);
  expect(
    rehearsePrice(maritimeCover, {
      origin: "es",
      destination: "es",
      startDate,
      endDate,
    }),
  ).toMatchObject({ amountMinor: 3950, days: 5 });
});

it("reads the published rates into the table instead of repeating them by hand", () => {
  const rates = rateTable(maritimeCover)!;
  expect(rates.tiers).toEqual([
    "De 1 a 7 días",
    "De 8 a 30 días",
    "Más de 30 días",
  ]);
  expect(rates.rows.map((row) => row.label)).toEqual([
    "Dentro de España",
    "Dentro de otro país",
    "Entre países de Europa",
    "Europa y Estados Unidos",
  ]);
  const plain = (text: string) => text.replace(/\s/g, " ");
  expect(rates.rows[0]!.amounts.map(plain)).toEqual([
    "7,90 €",
    "6,90 €",
    "5,90 €",
  ]);
  expect(rates.rows[3]!.amounts.map(plain)[0]).toBe("14,90 €");
  expect(plain(rates.from)).toBe("5,90 €");
  const changed = structuredClone(maritimeCover);
  if (changed.pricing.kind === "per_day")
    for (const rule of changed.pricing.rules) rule.amountMinor += 100;
  expect(plain(rateTable(changed)!.from)).toBe("6,90 €");
});

it("shows no rate table for a business that is not priced per day and route", () => {
  expect(rateTable(bicycleCare)).toBeUndefined();
});
