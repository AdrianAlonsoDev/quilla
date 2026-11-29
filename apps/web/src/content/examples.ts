import {
  bicycleCare,
  maritimeCover,
  businessDate,
  businessVocabulary,
  calculatePrice,
  describeTemplate,
  money,
} from "@quilla/domain";

/** The illustrations use the same definitions and price engine as the application:
 * the published maritime product first, then the same system as a bicycle workshop. */
export function landingExamples(now = new Date()) {
  const day = businessDate(now);
  const addDays = (count: number) => {
    const date = new Date(day + "T12:00:00Z");
    date.setUTCDate(date.getUTCDate() + count);
    return date.toISOString().slice(0, 10);
  };
  const start = addDays(1);
  const end = addDays(5);
  return [maritimeCover, bicycleCare].map((template) => {
    const answers: Record<string, string | number> = {
      ...template.scenarios[0]!.input,
      [template.term.startField]: start,
      ...(template.term.kind === "date_range"
        ? { [template.term.endField]: end }
        : {}),
    };
    const price = calculatePrice(template, answers);
    if (price.amountMinor === null)
      throw new Error("Landing examples require automatic pricing");
    const date = (value: string) =>
      new Intl.DateTimeFormat("es-ES", {
        dateStyle: "medium",
        timeZone: "UTC",
      }).format(new Date(value));
    const nouns = businessVocabulary([template]);
    return {
      id: template.id,
      name: template.name,
      tab:
        template.id === "bicycle" ? "Taller de bicicletas" : "Seguro marítimo",
      fields: template.fields
        .filter((field) => field.required)
        .slice(0, 5)
        .map((field) => ({
          label: field.label,
          value: String(
            field.type === "date"
              ? date(String(answers[field.id]))
              : (field.options?.find(
                  (option) => option.value === answers[field.id],
                )?.label ??
                  answers[field.id] ??
                  "—"),
          ),
        })),
      price: money(price.amountMinor),
      amountMinor: price.amountMinor,
      period: `${date(price.start)} → ${date(price.end)}`,
      calculation:
        template.pricing.kind === "per_day"
          ? `${money(price.amountMinor / price.days)} × ${price.days} días`
          : describeTemplate(template).price,
      days: price.days,
      /** What the daily menu would be called with only this product published. */
      menu: [nouns.requests, nouns.agreements, nouns.cases].join(" · "),
      recipe: describeTemplate(template),
    };
  });
}
export type LandingExample = ReturnType<typeof landingExamples>[number];
