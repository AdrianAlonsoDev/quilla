import { z } from "zod";

const identifier = z
  .string()
  .regex(/^[a-z][a-zA-Z0-9_]{0,39}$/)
  .refine(
    (x) => !["constructor", "prototype", "__proto__"].includes(x),
    "Reserved field name",
  );
const option = z
  .object({
    value: z.string().min(1).max(80),
    label: z.string().min(1).max(100),
    disabled: z.boolean().optional(),
  })
  .strict();
export const fieldSchema = z
  .object({
    id: identifier,
    label: z.string().min(1).max(100),
    type: z.enum(["text", "email", "number", "date", "select"]),
    required: z.boolean(),
    help: z.string().max(240).optional(),
    options: z.array(option).max(30).optional(),
    min: z.number().finite().optional(),
    max: z.number().finite().optional(),
  })
  .strict();
const ruleSchema = z
  .object({
    when: z.record(identifier, z.string().max(100)),
    amountMinor: z.number().int().min(0).max(100_000_000),
    minDays: z.number().int().min(1).max(730).optional(),
    maxDays: z.number().int().min(1).max(730).optional(),
  })
  .strict();
export const templateSchema = z
  .object({
    schemaVersion: z.literal(1),
    id: z.string().regex(/^[a-z][a-z0-9-]{1,49}$/),
    version: z.number().int().positive(),
    name: z.string().min(2).max(100),
    summary: z.string().min(10).max(300),
    category: z.string().max(60),
    accent: z.string().regex(/^#[0-9a-fA-F]{6}$/),
    icon: z.enum(["sailboat", "bike", "briefcase"]),
    labels: z
      .object({
        subject: z.string().max(40),
        agreement: z.string().max(40),
        case: z.string().max(40),
      })
      .strict(),
    fields: z.array(fieldSchema).min(1).max(30),
    pricing: z.discriminatedUnion("kind", [
      z
        .object({ kind: z.literal("manual"), currency: z.literal("EUR") })
        .strict(),
      z
        .object({
          kind: z.enum(["fixed", "per_day"]),
          currency: z.literal("EUR"),
          rules: z.array(ruleSchema).min(1).max(50),
        })
        .strict(),
    ]),
    term: z.discriminatedUnion("kind", [
      z
        .object({
          kind: z.literal("date_range"),
          startField: identifier,
          endField: identifier,
          maxDays: z.number().int().min(1).max(365),
        })
        .strict(),
      z
        .object({
          kind: z.literal("fixed_days"),
          startField: identifier,
          days: z.number().int().min(1).max(730),
        })
        .strict(),
    ]),
    requirements: z.array(z.string().min(1).max(180)).max(12),
    conditions: z.array(z.string().min(1).max(400)).min(1).max(15),
    scenarios: z
      .array(
        z
          .object({
            name: z.string().min(1).max(100),
            input: z.record(identifier, z.union([z.string(), z.number()])),
            expectedMinor: z.number().int().nonnegative().nullable(),
          })
          .strict(),
      )
      .min(1)
      .max(20),
  })
  .strict()
  .superRefine((value, ctx) => {
    const ids = value.fields.map((f) => f.id);
    if (new Set(ids).size !== ids.length)
      ctx.addIssue({
        code: "custom",
        message: "Field identifiers must be unique",
      });
    const dateIds = value.fields
      .filter((f) => f.type === "date" && f.required)
      .map((f) => f.id);
    for (const id of [
      value.term.startField,
      ...(value.term.kind === "date_range" ? [value.term.endField] : []),
    ]) {
      if (!dateIds.includes(id))
        ctx.addIssue({
          code: "custom",
          message: `Term references missing date field: ${id}`,
        });
    }
    for (const f of value.fields) {
      if (f.type === "select" && !f.options?.some((o) => !o.disabled))
        ctx.addIssue({
          code: "custom",
          message: `Select ${f.id} needs options`,
        });
      if (
        f.options &&
        new Set(f.options.map((o) => o.value)).size !== f.options.length
      )
        ctx.addIssue({
          code: "custom",
          message: `Duplicate option in ${f.id}`,
        });
      if (f.min !== undefined && f.max !== undefined && f.min > f.max)
        ctx.addIssue({ code: "custom", message: `Invalid bounds for ${f.id}` });
    }
    if (value.pricing.kind !== "manual") {
      for (const rule of value.pricing.rules) {
        if ((rule.minDays ?? 1) > (rule.maxDays ?? 730))
          ctx.addIssue({
            code: "custom",
            message: "Invalid pricing duration range",
          });
      }
      for (const rule of value.pricing.rules)
        for (const id of Object.keys(rule.when)) {
          const field = value.fields.find((f) => f.id === id);
          if (
            !field ||
            field.type !== "select" ||
            !field.required ||
            !field.options?.some((o) => o.value === rule.when[id])
          )
            ctx.addIssue({
              code: "custom",
              message: `Price rule must match an option of a required select: ${id}`,
            });
        }
      for (let i = 0; i < value.pricing.rules.length; i++)
        for (let j = i + 1; j < value.pricing.rules.length; j++) {
          const a = value.pricing.rules[i]!.when,
            b = value.pricing.rules[j]!.when;
          if (
            Object.keys(a).every(
              (key) => !Object.hasOwn(b, key) || a[key] === b[key],
            ) &&
            Math.max(
              value.pricing.rules[i]!.minDays ?? 1,
              value.pricing.rules[j]!.minDays ?? 1,
            ) <=
              Math.min(
                value.pricing.rules[i]!.maxDays ?? 730,
                value.pricing.rules[j]!.maxDays ?? 730,
              )
          )
            ctx.addIssue({
              code: "custom",
              message:
                "Price rules overlap; each selection must match exactly one rule",
            });
        }
      if (value.pricing.kind === "per_day" && value.term.kind !== "date_range")
        ctx.addIssue({
          code: "custom",
          message: "Daily pricing requires a date range",
        });
    }
  });
export type ProductTemplate = z.infer<typeof templateSchema>;
export type Field = ProductTemplate["fields"][number];
export type Answers = Record<string, string | number>;

export class DomainError extends Error {
  constructor(
    message: string,
    public readonly code:
      | "INVALID"
      | "NOT_FOUND"
      | "FORBIDDEN"
      | "CONFLICT" = "INVALID",
  ) {
    super(message);
    this.name = "DomainError";
  }
}
export class DuplicateSubmissionError extends DomainError {
  constructor(public readonly requestId: string) {
    super(
      "Este envío ya creó una solicitud. Revisa la enviada antes de empezar otra.",
      "CONFLICT",
    );
  }
}

export function calendarDate(value: unknown): string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value))
    throw new DomainError("Introduce una fecha válida.");
  const parsed = new Date(`${value}T00:00:00.000Z`);
  if (
    !Number.isFinite(parsed.getTime()) ||
    parsed.toISOString().slice(0, 10) !== value
  )
    throw new DomainError("Esa fecha no existe en el calendario.");
  return value;
}
export function validateAnswers(
  template: ProductTemplate,
  raw: unknown,
): Answers {
  const input = z
    .record(z.string(), z.union([z.string(), z.number()]))
    .parse(raw);
  if (
    Object.keys(input).some((id) => !template.fields.some((f) => f.id === id))
  )
    throw new DomainError("El formulario contiene un campo desconocido.");
  const output: Answers = {};
  for (const f of template.fields) {
    const value = Object.hasOwn(input, f.id) ? input[f.id] : undefined;
    if (value === undefined || value === "") {
      if (f.required) throw new DomainError(`${f.label} es obligatorio.`);
      continue;
    }
    if (f.type === "number") {
      const number =
        typeof value === "number"
          ? value
          : /^-?\d+(\.\d+)?$/.test(value.trim())
            ? Number(value)
            : NaN;
      if (
        !Number.isFinite(number) ||
        (f.min !== undefined && number < f.min) ||
        (f.max !== undefined && number > f.max)
      )
        throw new DomainError(`Revisa ${f.label.toLowerCase()}.`);
      output[f.id] = number;
    } else {
      if (typeof value !== "string" || value.length > 2000)
        throw new DomainError(`Revisa ${f.label.toLowerCase()}.`);
      const text = value.trim();
      if (!text) {
        if (f.required) throw new DomainError(`${f.label} es obligatorio.`);
        continue;
      }
      if (f.type === "date") calendarDate(text);
      if (f.type === "email" && !z.email().safeParse(text).success)
        throw new DomainError("Introduce un correo electrónico válido.");
      if (
        f.type === "select" &&
        !f.options?.some((o) => o.value === text && !o.disabled)
      )
        throw new DomainError(
          `Selecciona una opción disponible para ${f.label.toLowerCase()}.`,
        );
      output[f.id] = text;
    }
  }
  return output;
}
export function termFor(template: ProductTemplate, answers: Answers) {
  const start = calendarDate(answers[template.term.startField]);
  const startMs = Date.parse(`${start}T00:00:00Z`);
  const end =
    template.term.kind === "date_range"
      ? calendarDate(answers[template.term.endField])
      : new Date(startMs + (template.term.days - 1) * 86400000)
          .toISOString()
          .slice(0, 10);
  const days =
    Math.round((Date.parse(`${end}T00:00:00Z`) - startMs) / 86400000) + 1;
  if (
    days < 1 ||
    (template.term.kind === "date_range" && days > template.term.maxDays)
  )
    throw new DomainError(
      "La duración solicitada supera el límite del producto o termina antes de empezar.",
    );
  return { start, end, days };
}
export function calculatePrice(template: ProductTemplate, raw: unknown) {
  const answers = validateAnswers(template, raw);
  return estimatePrice(template, answers);
}
/** A preview only: commands always validate all answers again on the server. */
export function estimatePrice(template: ProductTemplate, answers: Answers) {
  const term = termFor(template, answers);
  if (template.pricing.kind === "manual")
    return { amountMinor: null, currency: "EUR" as const, ...term };
  const matching = template.pricing.rules.filter(
    (r) =>
      Object.entries(r.when).every(
        ([id, value]) => String(answers[id]) === value,
      ) &&
      term.days >= (r.minDays ?? 1) &&
      term.days <= (r.maxDays ?? 730),
  );
  if (matching.length !== 1)
    throw new DomainError(
      matching.length
        ? "Hay tarifas incompatibles. El equipo debe revisar este producto."
        : "No hay una tarifa para esta selección. Consulta al equipo.",
    );
  const amountMinor =
    matching[0]!.amountMinor *
    (template.pricing.kind === "per_day" ? term.days : 1);
  if (
    !Number.isSafeInteger(amountMinor) ||
    amountMinor < 0 ||
    amountMinor > 100_000_000
  )
    throw new DomainError(
      "El importe calculado supera el límite permitido de 1.000.000 €.",
    );
  return { amountMinor, currency: "EUR" as const, ...term };
}
/** Rules are already disjoint after schema validation. Count their covered cells
 * symbolically, rather than expanding an unbounded Cartesian product of options. */
function validatePriceCoverage(template: ProductTemplate) {
  if (template.pricing.kind === "manual") return;
  const rules = template.pricing.rules;
  const dimensions = [
    ...new Set(rules.flatMap((rule) => Object.keys(rule.when))),
  ].map((id) => ({
    id,
    options: template.fields
      .find((field) => field.id === id)!
      .options!.filter((option) => !option.disabled),
  }));
  const firstDay = template.term.kind === "fixed_days" ? template.term.days : 1;
  const lastDay =
    template.term.kind === "fixed_days"
      ? template.term.days
      : template.term.maxDays;
  const expected = dimensions.reduce(
    (count, dimension) => count * BigInt(dimension.options.length),
    BigInt(lastDay - firstDay + 1),
  );
  let covered = 0n;
  for (const rule of rules) {
    const min = Math.max(firstDay, rule.minDays ?? 1);
    const max = Math.min(lastDay, rule.maxDays ?? 730);
    const combinations = dimensions.reduce(
      (count, dimension) =>
        count *
        BigInt(
          !Object.hasOwn(rule.when, dimension.id)
            ? dimension.options.length
            : Number(
                dimension.options.some(
                  (option) => option.value === rule.when[dimension.id],
                ),
              ),
        ),
      1n,
    );
    if (min > max || combinations === 0n) continue;
    if (
      template.pricing.kind === "per_day" &&
      rule.amountMinor * max > 100_000_000
    )
      throw new DomainError(
        `Una tarifa puede superar 1.000.000 € en ${max} días. Reduce el precio diario o la duración máxima.`,
      );
    covered += combinations * BigInt(max - min + 1);
  }
  if (covered !== expected)
    throw new DomainError(
      "Faltan tarifas para algunas opciones o duraciones disponibles. Completa los precios, desactiva esas opciones o utiliza un presupuesto a medida.",
    );
}

export function validateTemplate(raw: unknown): ProductTemplate {
  const template = templateSchema.parse(raw);
  validatePriceCoverage(template);
  for (const scenario of template.scenarios) {
    if (
      calculatePrice(template, scenario.input).amountMinor !==
      scenario.expectedMinor
    )
      throw new DomainError(`Scenario failed: ${scenario.name}`);
  }
  return template;
}
export function money(minor: number | null, currency = "EUR") {
  return minor === null
    ? "Pendiente de valoración"
    : new Intl.NumberFormat("es-ES", { style: "currency", currency }).format(
        minor / 100,
      );
}

/** Calendar boundaries are deliberately fixed to the demo business timezone. */
export function businessDate(at = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Madrid",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(at);
}
