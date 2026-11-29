import {
  parseMoneyInput,
  type Draft,
  type Product,
  type ProductTemplate,
} from "@quilla/domain";
import { checkedDraft, editingCopy } from "./studio-model";

export type PriceRule = Extract<
  ProductTemplate["pricing"],
  { kind: "fixed" | "per_day" }
>["rules"][number];
export type PricingPatch = {
  amounts: Record<string, string>;
  disabled: Record<string, boolean>;
};
export const ruleKey = (rule: PriceRule) =>
  JSON.stringify([
    Object.entries(rule.when).sort(([a], [b]) => a.localeCompare(b)),
    rule.minDays ?? 1,
    rule.maxDays ?? 730,
  ]);
export const optionKey = (field: string, value: string) => `${field}:${value}`;
export function parseAmount(text: string): number | string {
  try {
    return parseMoneyInput(text);
  } catch (error) {
    return error instanceof Error ? error.message : "Revisa el importe.";
  }
}
export function pricingBase(product: Product, draft?: Draft) {
  const saved =
    draft?.productId === product.id &&
    draft.template.version === product.version + 1
      ? draft
      : undefined;
  return {
    template: saved
      ? structuredClone(saved.template)
      : editingCopy(product.template),
    draftId: saved?.id,
    revision: saved?.revision,
  };
}
export function applyPricingPatch(base: ProductTemplate, patch: PricingPatch) {
  const template = structuredClone(base);
  const errors: Record<string, string> = {};
  const orphans = new Set(Object.keys(patch.amounts));
  if (template.pricing.kind !== "manual")
    for (const rule of template.pricing.rules) {
      const key = ruleKey(rule);
      if (patch.amounts[key] === undefined) continue;
      orphans.delete(key);
      const amount = parseAmount(patch.amounts[key]!);
      if (typeof amount === "string") errors[key] = amount;
      else rule.amountMinor = amount;
    }
  const optionOrphans = new Set(Object.keys(patch.disabled));
  for (const field of template.fields)
    for (const option of field.options ?? []) {
      const key = optionKey(field.id, option.value);
      if (patch.disabled[key] !== undefined) {
        option.disabled = patch.disabled[key];
        optionOrphans.delete(key);
      }
    }
  const adjustedExamples: string[] = [];
  for (const scenario of template.scenarios)
    for (const field of template.fields) {
      if (field.type !== "select" || scenario.input[field.id] === undefined)
        continue;
      const option = field.options?.find(
        (option) => option.value === scenario.input[field.id],
      );
      if (!option?.disabled) continue;
      const replacement = field.options?.find((option) => !option.disabled);
      if (replacement) {
        scenario.input[field.id] = replacement.value;
        if (!scenario.name.startsWith("Ejemplo ajustado"))
          scenario.name = `Ejemplo ajustado ${template.scenarios.indexOf(scenario) + 1}`;
        adjustedExamples.push(
          `${scenario.name}: ${field.label} pasa a ${replacement.label}.`,
        );
      }
    }
  let checked: ProductTemplate | undefined;
  let error = "";
  if (orphans.size || optionOrphans.size)
    error =
      "Han cambiado las reglas del producto. Hay ajustes que ya no se pueden aplicar; vuelve a la versión guardada y revísalos.";
  else if (
    template.fields.some(
      (field) =>
        field.type === "select" &&
        !field.options?.some((option) => !option.disabled),
    )
  )
    error = `Deja al menos una opción activa en ${template.fields.find((field) => field.type === "select" && !field.options?.some((option) => !option.disabled))!.label}.`;
  else if (!Object.keys(errors).length)
    try {
      checked = checkedDraft(template);
    } catch (cause) {
      error =
        cause instanceof Error && cause.name !== "ZodError"
          ? cause.message
          : "Revisa las opciones disponibles y la configuración del producto.";
    }
  return { template, checked, errors, error, adjustedExamples };
}
/** A matrix is only a visual grouping. No missing cell is interpreted as zero. */
export function priceMatrix(template: ProductTemplate) {
  if (template.pricing.kind === "manual") return null;
  const rules = template.pricing.rules;
  const dims = Object.keys(rules[0]?.when ?? {}).sort();
  if (
    rules.some(
      (r) =>
        JSON.stringify(Object.keys(r.when).sort()) !== JSON.stringify(dims),
    )
  )
    return null;
  const rows = new Map<
    string,
    { when: PriceRule["when"]; cells: Map<string, number> }
  >();
  const bands = new Map<string, { min: number; max: number; label: string }>();
  const limit =
    template.term.kind === "date_range"
      ? template.term.maxDays
      : template.term.days;
  let ambiguous = false;
  rules.forEach((rule, index) => {
    const rowKey = JSON.stringify(dims.map((id) => [id, rule.when[id]]));
    const min =
      template.term.kind === "fixed_days" ? limit : (rule.minDays ?? 1);
    const max =
      template.term.kind === "fixed_days"
        ? limit
        : Math.min(rule.maxDays ?? 730, limit);
    if (
      min > max ||
      (template.term.kind === "fixed_days" &&
        (limit < (rule.minDays ?? 1) || limit > (rule.maxDays ?? 730)))
    )
      ambiguous = true;
    const bandKey = `${min}:${max}`;
    bands.set(bandKey, {
      min,
      max,
      label:
        template.term.kind === "fixed_days"
          ? `Precio · ${limit} días`
          : `${min}–${max} días`,
    });
    const row = rows.get(rowKey) ?? {
      when: rule.when,
      cells: new Map<string, number>(),
    };
    if (row.cells.has(bandKey)) ambiguous = true;
    row.cells.set(bandKey, index);
    rows.set(rowKey, row);
  });
  if (
    ambiguous ||
    [...rows.values()].some((row) => row.cells.size !== bands.size)
  )
    return null;
  return {
    dims,
    bands: [...bands].sort((a, b) => a[1].min - b[1].min),
    rows: [...rows],
  };
}

export function pricingRuleLabel(
  template: ProductTemplate,
  when: Record<string, string>,
) {
  const parts = template.fields
    .filter((field) => Object.hasOwn(when, field.id))
    .map((field) => ({
      id: field.id,
      label: field.label,
      value:
        field.options?.find((option) => option.value === when[field.id])
          ?.label ?? when[field.id],
    }));
  return parts.length === 2 &&
    parts[0]?.id === "origin" &&
    parts[1]?.id === "destination"
    ? parts.map((part) => part.value).join(" → ")
    : parts.map((part) => `${part.label}: ${part.value}`).join(" · ") ||
        "Todas las solicitudes";
}
