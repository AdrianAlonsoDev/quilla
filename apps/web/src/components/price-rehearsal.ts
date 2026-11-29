import {
  estimatePrice,
  validateAnswers,
  type Answers,
  type ProductTemplate,
} from "@quilla/domain";

export function pricingFields(template: ProductTemplate) {
  const ids = new Set([
    template.term.startField,
    ...(template.term.kind === "date_range" ? [template.term.endField] : []),
    ...(template.pricing.kind === "manual"
      ? []
      : template.pricing.rules.flatMap((rule) => Object.keys(rule.when))),
  ]);
  return template.fields.filter((field) => ids.has(field.id));
}

/** Validates only the explicitly shown price inputs, never creates a request. */
export function rehearsePrice(template: ProductTemplate, answers: Answers) {
  const fields = pricingFields(template);
  const input = Object.fromEntries(
    fields
      .filter((field) => answers[field.id] !== undefined)
      .map((field) => [field.id, answers[field.id]!]),
  );
  const checked = validateAnswers({ ...template, fields }, input);
  return estimatePrice(template, checked);
}
