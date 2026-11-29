"use client";
import { useState } from "react";
import type { ProductTemplate } from "@quilla/domain";
import { MoneyField } from "./money-field";
/** All rates of a new service are editable before publication, including large route tables. */
export function StudioRateFields({
  template: t,
  onChange,
}: {
  template: ProductTemplate;
  onChange: (next: ProductTemplate) => void;
}) {
  const pricing = t.pricing;
  const [selection, setSelection] = useState<Record<string, string>>({});
  if (pricing.kind === "manual") return null;
  const filters =
    pricing.rules.length > 6
      ? t.fields.filter((f) =>
          pricing.rules.some((r) => Object.hasOwn(r.when, f.id)),
        )
      : [];
  const chosen = Object.fromEntries(
    filters.map((f) => [
      f.id,
      selection[f.id] ?? f.options?.find((o) => !o.disabled)?.value ?? "",
    ]),
  );
  const label = (id: string, value: string) =>
    t.fields.find((f) => f.id === id)?.options?.find((o) => o.value === value)
      ?.label ?? value;
  const visible = pricing.rules
    .map((rule, index) => ({ rule, index }))
    .filter(({ rule }) =>
      Object.entries(chosen).every(
        ([id, value]) => rule.when[id] === undefined || rule.when[id] === value,
      ),
    );
  return (
    <div className="stack">
      {filters.length > 0 && (
        <>
          <p>
            Elige una combinación para ajustar sus precios. Puedes revisar las
            demás cambiando estos filtros.
          </p>
          <fieldset className="form-grid">
            <legend>Tarifas que editas</legend>
            {filters.map((field) => (
              <label className="field" key={field.id}>
                {field.label}
                <select
                  value={chosen[field.id]}
                  onChange={(e) =>
                    setSelection({ ...selection, [field.id]: e.target.value })
                  }
                >
                  {field.options?.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                      {o.disabled ? " (no disponible para clientes)" : ""}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </fieldset>
        </>
      )}
      <div className="form-grid">
        {visible.length === 0 && (
          <p>
            No hay una tarifa para esta combinación. Prueba otra combinación.
          </p>
        )}
        {visible.map(({ rule, index }) => (
          <MoneyField
            key={index}
            label={[
              filters.length
                ? ""
                : Object.entries(rule.when)
                    .map(([id, value]) => label(id, value))
                    .join(" · "),
              rule.minDays || rule.maxDays
                ? `${rule.minDays ?? 1}–${rule.maxDays ?? (t.term.kind === "date_range" ? t.term.maxDays : t.term.days)} días`
                : "",
              pricing.kind === "per_day" ? "(€/día)" : "(€)",
            ]
              .filter(Boolean)
              .join(" ")}
            amountMinor={rule.amountMinor}
            onChange={(amountMinor) =>
              onChange({
                ...t,
                pricing: {
                  ...pricing,
                  rules: pricing.rules.map((r, i) =>
                    i === index ? { ...r, amountMinor } : r,
                  ),
                },
              })
            }
          />
        ))}
      </div>
    </div>
  );
}
