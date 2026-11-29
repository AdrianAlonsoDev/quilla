import { money, type ProductTemplate } from "./template";

/** A readable recipe from the published definition, never a separate set of prices. */
export function describeTemplate(template: ProductTemplate) {
  const pricing = template.pricing;
  const amounts =
    pricing.kind === "manual"
      ? []
      : [...new Set(pricing.rules.map((rule) => rule.amountMinor))].sort(
          (a, b) => a - b,
        );
  return {
    request: template.fields
      .filter((field) => field.required)
      .map((field) => field.label)
      .join(", "),
    price:
      pricing.kind === "manual"
        ? "El equipo prepara cada presupuesto"
        : `${pricing.kind === "per_day" ? "Por día" : "Precio cerrado"}: ${amounts.length > 2 ? `desde ${money(amounts[0]!)}` : amounts.map((amount) => money(amount)).join(" o ")}`,
    duration:
      template.term.kind === "fixed_days"
        ? `${template.term.days} días desde la fecha que elija el cliente`
        : `El cliente elige inicio y fin, hasta ${template.term.maxDays} días`,
    agreement: `${template.labels.agreement}: el cliente acepta y el equipo activa`,
    followup: `${template.labels.case} y mensajes con el equipo`,
  };
}
