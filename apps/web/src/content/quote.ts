import { businessDate, money, type ProductTemplate } from "@quilla/domain";

/** The key under which the landing hands a calculated trip to the contract form. */
export const quoteHandoffKey = (productId: string) =>
  `quilla.quote.${productId}`;

/** The trip the calculator opens with: tomorrow, five days, inside Spain. */
export function quoteDefaults(now = new Date()) {
  const today = businessDate(now);
  const day = (offset: number) => {
    const date = new Date(`${today}T12:00:00Z`);
    date.setUTCDate(date.getUTCDate() + offset);
    return date.toISOString().slice(0, 10);
  };
  return { today, startDate: day(1), endDate: day(5) };
}

const routeGroups = [
  { label: "Dentro de España", origin: "es", destination: "es" },
  { label: "Dentro de otro país", origin: "fr", destination: "fr" },
  { label: "Entre países de Europa", origin: "es", destination: "fr" },
  { label: "Europa y Estados Unidos", origin: "es", destination: "us" },
];

/** The published daily rates, read from the product's own rules. A product that
 * is not priced per day and route has no table to show. */
export function rateTable(template: ProductTemplate) {
  if (template.pricing.kind !== "per_day") return undefined;
  const rules = template.pricing.rules;
  const tiers = [
    ...new Map(
      rules.map((rule) => [
        `${rule.minDays ?? 1}-${rule.maxDays ?? 730}`,
        { min: rule.minDays ?? 1, max: rule.maxDays ?? 730 },
      ]),
    ).values(),
  ].sort((a, b) => a.min - b.min);
  const rows = routeGroups.map((group) => ({
    label: group.label,
    amounts: tiers.map(
      (tier) =>
        rules.find(
          (rule) =>
            rule.when.origin === group.origin &&
            rule.when.destination === group.destination &&
            (rule.minDays ?? 1) === tier.min,
        )?.amountMinor,
    ),
  }));
  if (rows.some((row) => row.amounts.some((amount) => amount === undefined)))
    return undefined;
  return {
    tiers: tiers.map((tier, index) =>
      index === tiers.length - 1 && tiers.length > 1
        ? `Más de ${tier.min - 1} días`
        : `De ${tier.min} a ${tier.max} días`,
    ),
    rows: rows.map((row) => ({
      label: row.label,
      amounts: row.amounts.map((amount) => money(amount!)),
    })),
    from: money(Math.min(...rules.map((rule) => rule.amountMinor))),
  };
}
export type RateTable = NonNullable<ReturnType<typeof rateTable>>;
