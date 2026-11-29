import type { Answers, ProductTemplate } from "@quilla/domain";

/** Retain quote choices only, never identity or arbitrary custom text fields. */
export function rememberedAnswers(
  template: ProductTemplate,
  raw: unknown,
): Answers {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const ids = new Set([
    template.term.startField,
    ...(template.term.kind === "date_range" ? [template.term.endField] : []),
    ...(template.pricing.kind === "manual"
      ? []
      : template.pricing.rules.flatMap((rule) => Object.keys(rule.when))),
  ]);
  return Object.fromEntries(
    Object.entries(raw).filter(
      ([id, value]) =>
        ids.has(id) &&
        (template.fields.find((f) => f.id === id)?.type !== "select" ||
          template.fields
            .find((f) => f.id === id)
            ?.options?.some(
              (option) => option.value === value && !option.disabled,
            )) &&
        (typeof value === "string" ||
          (typeof value === "number" && Number.isFinite(value))),
    ),
  );
}

/** Keep compatible in-memory answers when the published form changes. Never persisted wholesale. */
export function compatibleAnswers(
  template: ProductTemplate,
  answers: Answers,
): Answers {
  return Object.fromEntries(
    template.fields.flatMap((field) => {
      const value = answers[field.id];
      if (
        value === undefined ||
        (field.type === "select" &&
          !field.options?.some(
            (option) => option.value === value && !option.disabled,
          ))
      )
        return [];
      if (
        field.type === "number"
          ? typeof value !== "number"
          : typeof value !== "string"
      )
        return [];
      return [[field.id, value]];
    }),
  );
}
