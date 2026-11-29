"use client";
import { BusinessRecipe } from "./business-recipe";
import { StudioRateFields } from "./studio-rate-fields";
import { money, type Answers, type ProductTemplate } from "@quilla/domain";
import { useRef, useState } from "react";
import { Bike, Briefcase, Sailboat } from "lucide-react";
import {
  canRestorePricing,
  checkedDraft,
  hasValidPrices,
  restorePricing,
} from "./studio-model";
import { pricingFields, rehearsePrice } from "./price-rehearsal";
export function ProductIcon({ icon }: { icon: ProductTemplate["icon"] }) {
  const Icon =
    icon === "bike" ? Bike : icon === "sailboat" ? Sailboat : Briefcase;
  return <Icon size={26} aria-hidden="true" />;
}
const accents = [
  "#1689eb",
  "#576be8",
  "#6f49a8",
  "#087e72",
  "#b54a1f",
  "#4b657c",
];
export function StudioIdentity({
  template: t,
  onChange,
}: {
  template: ProductTemplate;
  onChange: (next: ProductTemplate) => void;
}) {
  return (
    <div className="stack">
      <label className="field">
        Nombre del producto
        <input
          value={t.name}
          minLength={2}
          maxLength={100}
          required
          onChange={(event) => onChange({ ...t, name: event.target.value })}
        />
        <small>{t.name.length}/100 caracteres</small>
      </label>
      <label className="field">
        Resumen para tus clientes
        <textarea
          value={t.summary}
          minLength={10}
          maxLength={300}
          rows={3}
          required
          onChange={(event) => onChange({ ...t, summary: event.target.value })}
        />
        <small>{t.summary.length}/300 caracteres</small>
      </label>
    </div>
  );
}
export function StudioLanguage({
  template: t,
  onChange,
}: {
  template: ProductTemplate;
  onChange: (next: ProductTemplate) => void;
}) {
  return (
    <div className="stack">
      {" "}
      <label className="field">
        Categoría
        <input
          value={t.category}
          maxLength={50}
          onChange={(event) => onChange({ ...t, category: event.target.value })}
        />
        <small>
          Por ejemplo: seguros, mantenimiento o asistencia profesional.
        </small>
      </label>
      <div className="form-grid">
        {(
          [
            ["subject", "Sobre qué es el servicio"],
            ["agreement", "Cómo llamas al acuerdo"],
            ["case", "Cómo llamas a una incidencia"],
          ] as const
        ).map(([key, label]) => (
          <label className="field" key={key}>
            {label}
            <input
              value={t.labels[key]}
              maxLength={40}
              onChange={(event) =>
                onChange({
                  ...t,
                  labels: { ...t.labels, [key]: event.target.value },
                })
              }
            />
          </label>
        ))}
      </div>
      <p className="muted">
        Así lo leerá tu cliente: «{t.labels.agreement} en vigor» · «Abrir{" "}
        {t.labels.case.toLocaleLowerCase()}».
      </p>
      <div className="row" role="group" aria-label="Icono del producto">
        {(["sailboat", "briefcase", "bike"] as const).map((icon, i) => (
          <button
            type="button"
            className={`studio-icon${t.icon === icon ? " selected" : ""}`}
            key={icon}
            aria-label={["Barco", "Servicio", "Bicicleta"][i]}
            aria-pressed={t.icon === icon}
            onClick={() => onChange({ ...t, icon })}
          >
            <ProductIcon icon={icon} />
          </button>
        ))}
      </div>
      <div className="row" role="group" aria-label="Color del producto">
        {accents.map((accent, index) => (
          <button
            type="button"
            key={accent}
            className="studio-swatch"
            style={{ background: accent }}
            aria-label={`Color ${["azul", "índigo", "violeta", "verde", "terracota", "pizarra"][index]}`}
            aria-pressed={t.accent === accent}
            onClick={() => onChange({ ...t, accent })}
          >
            {t.accent === accent ? "✓" : ""}
          </button>
        ))}
      </div>
    </div>
  );
}
export function StudioPricing({
  template: t,
  onChange,
  published,
}: {
  template: ProductTemplate;
  onChange: (next: ProductTemplate) => void;
  published: boolean;
}) {
  const inherited = useRef(t.pricing.kind === "manual" ? undefined : t.pricing);
  if (t.pricing.kind !== "manual") inherited.current = t.pricing;
  const canRestore =
    inherited.current && canRestorePricing(t, inherited.current);
  return (
    <div className="stack">
      <fieldset className="studio-pricing-options">
        <legend className="sr-only">Cómo preparas el precio</legend>
        <label className="check-label">
          <input
            type="radio"
            name="pricingMode"
            checked={t.pricing.kind !== "manual"}
            disabled={!canRestore}
            onChange={() =>
              inherited.current &&
              onChange(restorePricing(t, inherited.current))
            }
          />
          <span>
            {(t.pricing.kind === "manual"
              ? inherited.current?.kind
              : t.pricing.kind) === "per_day"
              ? "Precio por día"
              : "Precio cerrado según la modalidad"}
            <small>
              El presupuesto se calcula con los importes de esta sección.
            </small>
          </span>
        </label>
        <label className="check-label">
          <input
            type="radio"
            name="pricingMode"
            checked={t.pricing.kind === "manual"}
            onChange={() =>
              onChange({ ...t, pricing: { kind: "manual", currency: "EUR" } })
            }
          />
          <span>
            Lo presupuesto yo en cada solicitud
            <small>Tú propones el precio de cada solicitud.</small>
          </span>
        </label>
      </fieldset>
      {!canRestore && t.pricing.kind === "manual" && (
        <p className="notice">
          {inherited.current
            ? "Para recuperar la tarifa necesitas conservar los datos que utiliza. Deshaz su eliminación o sigue con presupuesto individual."
            : "Este servicio se guardó con presupuesto individual. Para usar una tarifa, parte de un servicio con precios."}
        </p>
      )}
      {t.pricing.kind !== "manual" && (
        <StudioRateFields template={t} onChange={onChange} />
      )}
      {t.pricing.kind !== "manual" &&
        published &&
        t.pricing.rules.length > 6 && (
          <p>
            <a
              className="text-link"
              href={`/studio/prices?product=${encodeURIComponent(t.id)}`}
            >
              Ver tabla completa →
            </a>
          </p>
        )}
    </div>
  );
}
export function StudioConditions({
  template: t,
  onChange,
}: {
  template: ProductTemplate;
  onChange: (next: ProductTemplate) => void;
}) {
  return (
    <div className="stack">
      {(["requirements", "conditions"] as const).map((key) => {
        const name = key === "requirements" ? "requisito" : "condición";
        const max = key === "requirements" ? 12 : 15;
        return (
          <section className="stack" key={key}>
            <h4>
              {key === "requirements" ? "Requisitos" : "Condiciones"}{" "}
              <span className="tag">
                {t[key].length}/{max}
              </span>
            </h4>
            {t[key].map((value, index) => (
              <div className="studio-list-item" key={index}>
                <label className="field">
                  <span className="sr-only">
                    {name} {index + 1}
                  </span>
                  <textarea
                    rows={2}
                    value={value}
                    maxLength={key === "requirements" ? 180 : 400}
                    onChange={(event) =>
                      onChange({
                        ...t,
                        [key]: t[key].map((item, i) =>
                          i === index ? event.target.value : item,
                        ),
                      })
                    }
                  />
                </label>
                <button
                  type="button"
                  className="button secondary small"
                  aria-label={`Eliminar ${name} ${index + 1}`}
                  disabled={key === "conditions" && t[key].length === 1}
                  onClick={() =>
                    onChange({
                      ...t,
                      [key]: t[key].filter((_, i) => i !== index),
                    })
                  }
                >
                  ×
                </button>
              </div>
            ))}
            <button
              type="button"
              className="text-link"
              disabled={t[key].length >= max}
              onClick={() => onChange({ ...t, [key]: [...t[key], ""] })}
            >
              + Añadir {name}
            </button>
          </section>
        );
      })}
    </div>
  );
}
export function StudioPreview({ template: t }: { template: ProductTemplate }) {
  const [scenarioIndex, setScenario] = useState(0);
  const [overrides, setOverrides] = useState<Answers>({});
  const scenario = t.scenarios[scenarioIndex] ?? t.scenarios[0];
  const answers = { ...scenario?.input, ...overrides };
  const fields = pricingFields(t);
  const otherFields = t.fields.filter(
    (field) => !fields.some((priceField) => priceField.id === field.id),
  );
  let result: ReturnType<typeof rehearsePrice> | undefined;
  let error = "";
  try {
    if (!hasValidPrices(t))
      throw new Error("Completa los importes en «¿Cómo pones el precio?».");
    result = rehearsePrice(t, answers);
  } catch (cause) {
    error =
      cause instanceof Error
        ? cause.message
        : "Revisa las respuestas del ejemplo.";
  }
  return (
    <aside
      className="panel studio-preview"
      id="studio-preview"
      aria-labelledby="studio-preview-title"
      tabIndex={-1}
    >
      <p className="eyebrow">Ensayo · no crea una solicitud</p>
      <div className="row">
        <ProductIcon icon={t.icon} />
        <h2 id="studio-preview-title">Prueba tu presupuesto</h2>
      </div>
      <p className="muted">
        Cambia estas respuestas y comprueba cómo se calcula el precio antes de
        publicar.
      </p>
      <div className="rehearsal-result" aria-live="polite" aria-atomic="true">
        {result ? (
          <>
            <small>Presupuesto de ejemplo</small>
            <strong>{money(result.amountMinor)}</strong>
            <span>
              {result.days} días
              {t.pricing.kind === "per_day" && result.amountMinor !== null
                ? ` · ${money(result.amountMinor / result.days)} por día`
                : ""}
            </span>
            {result.amountMinor === null && (
              <p>
                El equipo propondrá un importe después de recibir la solicitud.
              </p>
            )}
          </>
        ) : (
          <p className="error-text">{error}</p>
        )}
      </div>
      {t.scenarios.length > 1 && (
        <label className="field">
          Ejemplo
          <select
            value={scenarioIndex}
            onChange={(e) => {
              setScenario(Number(e.target.value));
              setOverrides({});
            }}
          >
            {t.scenarios.map((s, i) => (
              <option value={i} key={i}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
      )}
      <div className="studio-preview-form stack">
        {fields.map((field) => (
          <label className="field" key={field.id}>
            {field.label}
            {field.type === "select" ? (
              <select
                value={answers[field.id] ?? ""}
                onChange={(e) =>
                  setOverrides({ ...overrides, [field.id]: e.target.value })
                }
              >
                <option value="">Selecciona una opción</option>
                {field.options
                  ?.filter((option) => !option.disabled)
                  .map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
              </select>
            ) : (
              <input
                type={field.type}
                value={answers[field.id] ?? ""}
                min={field.min}
                max={field.max}
                onChange={(e) =>
                  setOverrides({ ...overrides, [field.id]: e.target.value })
                }
              />
            )}
          </label>
        ))}
      </div>
      {otherFields.length > 0 && (
        <details>
          <summary>Otras {otherFields.length} preguntas del formulario</summary>
          <ul>
            {otherFields.map((field) => (
              <li key={field.id}>
                {field.label}
                {field.required ? " · obligatorio" : ""}
              </li>
            ))}
          </ul>
        </details>
      )}
      <details>
        <summary>Así funcionará este servicio</summary>
        <BusinessRecipe template={t} embedded />
      </details>
      <details>
        <summary>Condiciones que aceptará el cliente</summary>
        <ul>
          {t.conditions.map((condition, i) => (
            <li key={i}>{condition || "Condición pendiente"}</li>
          ))}
        </ul>
      </details>
    </aside>
  );
}

export function StudioTerm({
  template: t,
  onChange,
}: {
  template: ProductTemplate;
  onChange: (next: ProductTemplate) => void;
}) {
  const fixed = t.term.kind === "fixed_days";
  return (
    <div className="stack">
      <p>
        {fixed
          ? "La duración es la misma para todos. El cliente elige cuándo empieza."
          : "El cliente elige la fecha de inicio y fin. Tú decides el máximo permitido."}
      </p>
      <label className="field">
        {fixed ? "Duración del servicio (días)" : "Duración máxima (días)"}
        <input
          type="number"
          min={1}
          max={fixed ? 730 : 365}
          step={1}
          value={
            (t.term.kind === "fixed_days" ? t.term.days : t.term.maxDays) || ""
          }
          onChange={(event) => {
            const days = Number(event.target.value);
            onChange({
              ...t,
              term:
                t.term.kind === "fixed_days"
                  ? { ...t.term, days }
                  : { ...t.term, maxDays: days },
            });
          }}
        />
      </label>
      <p className="muted">
        Se cuentan el primer y el último día. Si cambias la duración, revisa
        también las condiciones antes de guardar. Sin renovaciones automáticas
        ni citas.
      </p>
    </div>
  );
}
