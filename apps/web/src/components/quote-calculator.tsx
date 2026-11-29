"use client";

import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { money, type Answers, type ProductTemplate } from "@quilla/domain";
import { pricingFields, rehearsePrice } from "./price-rehearsal";
import { quoteHandoffKey } from "../content/quote";

/** The price a visitor sees before giving any personal data. It uses the same
 * rules as the contract form, and hands the trip over to it. */
export function QuoteCalculator({
  template,
  initial,
  today,
  href,
  cardPayments = false,
}: {
  cardPayments?: boolean;
  template: ProductTemplate;
  initial: Answers;
  today: string;
  /** Where contracting continues: the form, or the sign-in that leads to it. */
  href: string;
}) {
  const [answers, setAnswers] = useState<Answers>(initial);
  const fields = pricingFields(template);
  let price: ReturnType<typeof rehearsePrice> | undefined;
  let problem = "";
  try {
    price = rehearsePrice(template, answers);
  } catch (cause) {
    problem =
      cause instanceof Error ? cause.message : "Revisa los datos del viaje.";
  }
  const set = (id: string, value: string) =>
    setAnswers((current) => ({ ...current, [id]: value }));
  return (
    <form
      className="q-card"
      aria-label="Calcula tu precio"
      onSubmit={(event) => {
        event.preventDefault();
        if (!price) return;
        try {
          sessionStorage.setItem(
            quoteHandoffKey(template.id),
            JSON.stringify(answers),
          );
        } catch {}
        window.location.assign(href);
      }}
    >
      <div className="q-head">
        <p className="q-title">Calcula tu precio</p>
        <p className="q-live">
          <i aria-hidden="true" />
          Tarifa publicada
        </p>
      </div>
      <div className="q-grid">
        {fields.map((field) => (
          <label className="q-field" key={field.id}>
            <span>{field.label}</span>
            {field.type === "select" ? (
              <select
                value={String(answers[field.id] ?? "")}
                onChange={(event) => set(field.id, event.target.value)}
              >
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
                type={field.type === "date" ? "date" : "text"}
                value={String(answers[field.id] ?? "")}
                min={field.type === "date" ? today : undefined}
                required
                onChange={(event) => set(field.id, event.target.value)}
              />
            )}
          </label>
        ))}
      </div>
      <div className="q-result" aria-live="polite">
        {price && price.amountMinor !== null ? (
          <>
            <p className="q-label">Precio del viaje</p>
            <p className="q-price">{money(price.amountMinor)}</p>
            <dl className="q-cells">
              <div>
                <dt>Días</dt>
                <dd>{price.days}</dd>
              </div>
              {template.pricing.kind === "per_day" && (
                <div>
                  <dt>Por día</dt>
                  <dd>{money(price.amountMinor / price.days)}</dd>
                </div>
              )}
            </dl>
          </>
        ) : (
          <p className="q-problem">
            {problem || "Te enviaremos el precio tras revisar tu solicitud."}
          </p>
        )}
      </div>
      <button className="l-btn l-btn--white q-go" disabled={!price}>
        Contratar ahora <ArrowRight size={16} aria-hidden="true" />
      </button>
      <p className="q-fine">
        {template.term.kind === "date_range" &&
          "Cuentan el primer y el último día. "}
        {cardPayments ? "Pago con tarjeta." : "Pago simulado, sin tarjeta."}
      </p>
    </form>
  );
}
