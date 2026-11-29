import type { ProductTemplate } from "@quilla/domain";

/** Answers about the person rather than about what is being contracted. */
export const personalFields = new Set([
  "fullName",
  "documentType",
  "documentNumber",
  "email",
  "phone",
  "company",
  "position",
  "activity",
  "activities",
]);

/** The stages a customer goes through, named from the product's own form.
 * The form covers the first ones; the quote and the simulated payment are the
 * request and agreement screens that already exist. */
export function journeyStages(
  template: ProductTemplate,
  paymentLabel = "Pago simulado",
) {
  const has = (id: string) => template.fields.some((field) => field.id === id);
  const voyage =
    template.term.kind === "date_range" && has("origin") && has("port");
  const personal = template.fields.some((field) =>
    personalFields.has(field.id),
  );
  const form = personal
    ? [
        voyage
          ? { label: "Viaje", heading: "Tu viaje" }
          : { label: "Servicio", heading: "Lo que necesitas" },
        voyage
          ? { label: "Profesional", heading: "El profesional" }
          : { label: "Tus datos", heading: "Tus datos" },
        { label: "Resumen", heading: "Resumen" },
      ]
    : [
        { label: "Datos", heading: "Datos de la solicitud" },
        { label: "Resumen", heading: "Resumen" },
      ];
  return {
    voyage,
    personal,
    form,
    labels: [...form.map((step) => step.label), "Presupuesto", paymentLabel],
  };
}

/** `current` past the last stage means every stage is complete. */
export function Journey({
  stages,
  current,
}: {
  stages: string[];
  current: number;
}) {
  return (
    <ol className="journey" aria-label="Pasos de la contratación">
      {stages.map((label, index) => (
        <li
          key={label}
          className={
            index < current ? "done" : index === current ? "current" : undefined
          }
          aria-current={index === current ? "step" : undefined}
        >
          <span className="journey-mark" aria-hidden="true">
            {index < current ? "✓" : index + 1}
          </span>
          <span className="journey-label">
            {index < current && <span className="sr-only">Completado: </span>}
            {label}
          </span>
        </li>
      ))}
    </ol>
  );
}
