import {
  calculatePrice,
  DomainError,
  validateTemplate,
  type Field,
  type ProductTemplate,
} from "@quilla/domain";

export function editingCopy(template: ProductTemplate): ProductTemplate {
  return { ...structuredClone(template), version: template.version + 1 };
}

export function newBusiness(
  template: ProductTemplate,
  suffix: string,
): ProductTemplate {
  return { ...structuredClone(template), id: `negocio-${suffix}`, version: 1 };
}

export function protectedFields(template: ProductTemplate): Set<string> {
  return new Set([
    template.term.startField,
    ...(template.term.kind === "date_range" ? [template.term.endField] : []),
    ...(template.pricing.kind === "manual"
      ? []
      : template.pricing.rules.flatMap((rule) => Object.keys(rule.when))),
  ]);
}

export function updateField(
  template: ProductTemplate,
  id: string,
  patch: Partial<
    Pick<Field, "label" | "help" | "required" | "min" | "max" | "options">
  >,
): ProductTemplate {
  if (patch.required === false && protectedFields(template).has(id)) {
    throw new DomainError(
      "Este dato es necesario para calcular el precio o la duración.",
    );
  }
  if (
    patch.options &&
    template.pricing.kind !== "manual" &&
    template.pricing.rules.some(
      (rule) =>
        rule.when[id] !== undefined &&
        !patch.options!.some((option) => option.value === rule.when[id]),
    )
  )
    throw new DomainError(
      "Conserva las opciones utilizadas por las tarifas publicadas.",
    );
  return {
    ...template,
    fields: template.fields.map((field) =>
      field.id === id ? { ...field, ...patch } : field,
    ),
  };
}

export function removeField(
  template: ProductTemplate,
  id: string,
): ProductTemplate {
  if (protectedFields(template).has(id))
    throw new DomainError(
      "Este dato se utiliza para calcular el precio o la duración y debe conservarse.",
    );
  if (template.fields.length <= 1)
    throw new DomainError("Conserva al menos un dato en el formulario.");
  return {
    ...template,
    fields: template.fields.filter((field) => field.id !== id),
    scenarios: template.scenarios.map((scenario) => ({
      ...scenario,
      input: Object.fromEntries(
        Object.entries(scenario.input).filter(([key]) => key !== id),
      ),
    })),
  };
}

export function withExample(
  template: ProductTemplate,
  id: string,
  value: string | number,
): ProductTemplate {
  return {
    ...template,
    scenarios: template.scenarios.map((scenario) => ({
      ...scenario,
      input: { ...scenario.input, [id]: value },
    })),
  };
}

export function checkedDraft(template: ProductTemplate): ProductTemplate {
  if (!hasValidPrices(template))
    throw new DomainError(
      "Completa los importes: entre 0 y 1.000.000 €, con un máximo de dos decimales.",
    );
  // Recalculate illustrative checks only; published/accepted prices are never changed here.
  const recalculated = {
    ...template,
    scenarios: template.scenarios.map((scenario) => ({
      ...scenario,
      expectedMinor: calculatePrice(template, scenario.input).amountMinor,
    })),
  };
  return validateTemplate(recalculated);
}

export function hasValidPrices(template: ProductTemplate): boolean {
  return (
    template.pricing.kind === "manual" ||
    template.pricing.rules.every(
      (rule) =>
        Number.isInteger(rule.amountMinor) &&
        rule.amountMinor >= 0 &&
        rule.amountMinor <= 100000000,
    )
  );
}

export function canRestorePricing(
  template: ProductTemplate,
  pricing: ProductTemplate["pricing"],
): boolean {
  return (
    pricing.kind === "manual" ||
    pricing.rules.every((rule) =>
      Object.entries(rule.when).every(([id, value]) =>
        template.fields.some(
          (field) =>
            field.id === id &&
            field.type === "select" &&
            field.options?.some((option) => option.value === value),
        ),
      ),
    )
  );
}

export function restorePricing(
  template: ProductTemplate,
  pricing: ProductTemplate["pricing"],
): ProductTemplate {
  if (!canRestorePricing(template, pricing))
    throw new DomainError(
      "Falta un dato utilizado por la tarifa. Deshaz su eliminación o conserva el presupuesto individual.",
    );
  const ids = new Set(
    pricing.kind === "manual"
      ? []
      : pricing.rules.flatMap((rule) => Object.keys(rule.when)),
  );
  return {
    ...template,
    pricing,
    fields: template.fields.map((field) =>
      ids.has(field.id) ? { ...field, required: true } : field,
    ),
  };
}

export function editorError(error: unknown): string {
  if (error instanceof DomainError)
    return error.message.startsWith("Scenario failed")
      ? "Un ejemplo de precio no coincide. Revisa sus datos y el importe esperado."
      : error.message;
  if (error instanceof SyntaxError)
    return "La definición avanzada no tiene un formato válido. Revisa comas, comillas y corchetes.";
  return "Revisa el nombre, la descripción, las condiciones y los ejemplos de los datos obligatorios.";
}

export const fieldTypeLabels: Record<Field["type"], string> = {
  text: "Texto",
  email: "Correo electrónico",
  number: "Número",
  date: "Fecha",
  select: "Lista de opciones",
};
