"use client";
import { useEffect, useState, useActionState, useRef } from "react";
import {
  estimatePrice,
  termFor,
  validateAnswers,
  businessDate,
  money,
  type Product,
  type Answers,
  type Actor,
} from "@quilla/domain";
import { useRouter } from "next/navigation";
import { rehearsePrice } from "./price-rehearsal";
import { dateLabel } from "./format";
import { mutate, type ActionState } from "../server/actions";
import { rememberedAnswers, compatibleAnswers } from "./booking-draft";
import { quoteHandoffKey } from "../content/quote";
import { Journey, journeyStages, personalFields } from "./journey";
export function RequestForm({
  product,
  user,
  payment = "demo",
}: {
  product: Product;
  user: Pick<Actor, "userId" | "name" | "email">;
  /** "stripe" when the accepted offer is paid by card; the default simulates it. */
  payment?: "demo" | "stripe";
}) {
  const router = useRouter();
  const [answers, setAnswers] = useState<Answers>({});
  const [loaded, setLoaded] = useState(false);
  const [submissionId, setSubmissionId] = useState("");
  const initialized = useRef("");
  const seenVersion = useRef(product.version);
  const handledError = useRef<ActionState | null>(null);
  const [versionNotice, setVersionNotice] = useState("");
  const [step, setStep] = useState(0);
  const [error, setError] = useState("");
  const [state, action, pending] = useActionState<ActionState, FormData>(
    async (previous, data) => {
      try {
        return await mutate(previous, data);
      } catch {
        return {
          error:
            "No hemos podido confirmar el envío. Tus respuestas siguen aquí; puedes reintentarlo sin duplicar la solicitud.",
        };
      }
    },
    {},
  );
  const form = useRef<HTMLFormElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const template = product.template;
  const journey = journeyStages(
    template,
    payment === "stripe" ? "Pago" : undefined,
  );
  const { voyage: maritime, personal: hasPersonal, form: steps } = journey;
  const last = steps.length - 1;
  const fields =
    step === last
      ? []
      : template.fields.filter(
          (f) =>
            !hasPersonal ||
            (step === 1 ? personalFields.has(f.id) : !personalFields.has(f.id)),
        );
  const key = `quilla.request.${user.userId}.${product.id}`;
  useEffect(() => {
    if (initialized.current === key) {
      if (seenVersion.current !== product.version) {
        seenVersion.current = product.version;
        setAnswers((current) => compatibleAnswers(template, current));
        setStep(0);
        setVersionNotice(
          "El producto ha cambiado. Hemos conservado los datos compatibles; revisa las opciones y el nuevo precio antes de continuar.",
        );
      }
      return;
    }
    initialized.current = key;
    seenVersion.current = product.version;
    let token = crypto.randomUUID();
    try {
      token = sessionStorage.getItem(`${key}.submission`) || token;
      sessionStorage.setItem(`${key}.submission`, token);
    } catch {}
    setSubmissionId(token);
    let initial: Answers = {};
    if (template.fields.some((f) => f.id === "fullName"))
      initial.fullName = user.name;
    if (template.fields.some((f) => f.id === "email"))
      initial.email = user.email;
    try {
      const raw = sessionStorage.getItem(key);
      if (raw)
        initial = {
          ...initial,
          ...rememberedAnswers(template, JSON.parse(raw)),
        };
      // A trip calculated on the cover arrives once and replaces older choices.
      const quoted = sessionStorage.getItem(quoteHandoffKey(product.id));
      if (quoted) {
        sessionStorage.removeItem(quoteHandoffKey(product.id));
        initial = {
          ...initial,
          ...rememberedAnswers(template, JSON.parse(quoted)),
        };
      }
    } catch {}
    setAnswers(initial);
    setLoaded(true);
  }, [key, template, product.id, product.version, user.name, user.email]);
  useEffect(() => {
    if (loaded && !state.target)
      try {
        sessionStorage.setItem(
          key,
          JSON.stringify(rememberedAnswers(template, answers)),
        );
      } catch {}
  }, [answers, key, loaded, template, state.target]);
  useEffect(() => {
    if (state.target) {
      try {
        sessionStorage.removeItem(key);
        sessionStorage.removeItem(`${key}.submission`);
      } catch {}
      router.replace(state.target);
    }
  }, [state.target, key, router]);
  useEffect(() => {
    if (state.existingRequestTarget && handledError.current !== state) {
      handledError.current = state;
      const token = crypto.randomUUID();
      setSubmissionId(token);
      try {
        sessionStorage.setItem(`${key}.submission`, token);
      } catch {}
      return;
    }
    if (
      state.code === "CONFLICT" &&
      !state.existingRequestTarget &&
      handledError.current !== state
    ) {
      handledError.current = state;
      router.refresh();
    }
  }, [state, router, key]);
  const submissionError =
    state.code === "CONFLICT" && versionNotice && !state.existingRequestTarget
      ? ""
      : state.error;
  let lastDate: string | undefined;
  if (template.term.kind === "date_range") {
    const time = Date.parse(
      String(answers[template.term.startField] ?? "") + "T12:00:00Z",
    );
    if (Number.isFinite(time))
      lastDate = new Date(time + (template.term.maxDays - 1) * 86400000)
        .toISOString()
        .slice(0, 10);
  }
  let price: ReturnType<typeof estimatePrice> | undefined;
  try {
    price = estimatePrice(template, answers);
  } catch {}
  function go(next: number) {
    setStep(next);
    setError("");
    requestAnimationFrame(() => heading.current?.focus());
  }
  function next() {
    if (!form.current?.reportValidity()) return;
    if (step === 0) {
      try {
        termFor(template, answers);
        rehearsePrice(template, answers);
      } catch (cause) {
        setError(
          cause instanceof Error
            ? cause.message
            : "Revisa las fechas y las opciones del presupuesto.",
        );
        return;
      }
    }
    if (step === last - 1) {
      try {
        validateAnswers(template, answers);
        estimatePrice(template, answers);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Revisa los datos.");
        return;
      }
    }
    go(step + 1);
  }
  return (
    <div className="stack">
      {versionNotice && (
        <p className="notice" role="status">
          {versionNotice}
        </p>
      )}
      {state.target && (
        <p className="notice success" role="status">
          Solicitud creada. <a href={state.target}>Ver mi solicitud →</a>
        </p>
      )}
      <Journey stages={journey.labels} current={step} />
      <form
        ref={form}
        action={action}
        className="split"
        onSubmit={(e) => {
          if (step !== last) {
            e.preventDefault();
            next();
          }
        }}
      >
        <section className="sheet stack">
          <input type="hidden" name="intent" value="request" />
          <input type="hidden" name="submissionId" value={submissionId} />
          <input type="hidden" name="productId" value={product.id} />
          <input type="hidden" name="version" value={product.version} />
          {Object.entries(answers).map(([id, value]) => (
            <input key={id} type="hidden" name={`answer.${id}`} value={value} />
          ))}
          <div>
            <p className="eyebrow">
              Paso {step + 1} de {journey.labels.length}
            </p>
            <h2 tabIndex={-1} ref={heading}>
              {steps[step]!.heading}
            </h2>
            <p className="muted">
              {step === last
                ? "Comprueba los datos antes de pedir el presupuesto. Después podrás revisarlo y simular el pago."
                : step === 0 && maritime
                  ? "Indica el trayecto y los días de trabajo en el puerto o buque."
                  : "Solo usamos estos datos para preparar tu presupuesto de ejemplo."}
            </p>
          </div>
          {step !== last ? (
            <div className="form-grid">
              {fields.map((field) => (
                <label className="field" key={field.id}>
                  {field.label}
                  {!field.required && <small>Opcional</small>}
                  {field.type === "select" ? (
                    <select
                      required={field.required}
                      value={answers[field.id] ?? ""}
                      onChange={(e) =>
                        setAnswers({ ...answers, [field.id]: e.target.value })
                      }
                    >
                      <option value="">Selecciona una opción</option>
                      {field.options
                        ?.filter((o) => !o.disabled)
                        .map((o) => (
                          <option key={o.value} value={o.value}>
                            {o.label}
                          </option>
                        ))}
                    </select>
                  ) : (
                    <input
                      type={field.type}
                      required={field.required}
                      value={answers[field.id] ?? ""}
                      min={
                        field.type === "date"
                          ? field.id === template.term.startField
                            ? businessDate()
                            : template.term.kind === "date_range" &&
                                field.id === template.term.endField
                              ? String(
                                  answers[template.term.startField] ||
                                    businessDate(),
                                )
                              : undefined
                          : field.min
                      }
                      max={
                        field.type === "date" &&
                        template.term.kind === "date_range" &&
                        field.id === template.term.endField &&
                        answers[template.term.startField]
                          ? lastDate
                          : field.max
                      }
                      maxLength={2000}
                      step={field.type === "number" ? "any" : undefined}
                      onChange={(e) =>
                        setAnswers({
                          ...answers,
                          [field.id]:
                            field.type === "number" && e.target.value !== ""
                              ? Number(e.target.value)
                              : e.target.value,
                        })
                      }
                    />
                  )}
                  {field.help && <small>{field.help}</small>}
                </label>
              ))}
            </div>
          ) : (
            <>
              <dl className="facts">
                {template.fields
                  .filter(
                    (f) => answers[f.id] !== undefined && answers[f.id] !== "",
                  )
                  .map((f) => (
                    <div className="fact" key={f.id}>
                      <dt>{f.label}</dt>
                      <dd>
                        {f.options?.find((o) => o.value === answers[f.id])
                          ?.label ?? answers[f.id]}
                      </dd>
                    </div>
                  ))}
              </dl>
              <h3>Condiciones</h3>
              <ul>
                {template.conditions.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
              <label className="check-label">
                <input type="checkbox" required />
                He revisado los datos y entiendo que es un ejemplo sin
                contratación real.
              </label>
            </>
          )}
          {(error || submissionError) && (
            <p role="alert" className="notice error">
              {error ||
                (state.existingRequestTarget
                  ? "El envío anterior ya creó una solicitud. Tus respuestas actuales siguen aquí; si continúas se creará una nueva solicitud."
                  : submissionError)}
              {state.existingRequestTarget && (
                <a href={state.existingRequestTarget}>
                  Ver la solicitud ya enviada →
                </a>
              )}
            </p>
          )}
          <div className="form-actions">
            {step > 0 && (
              <button
                type="button"
                className="button secondary"
                onClick={() => go(step - 1)}
              >
                ← Volver
              </button>
            )}
            {step < last ? (
              <button type="button" className="button" onClick={next}>
                Continuar →
              </button>
            ) : (
              <button
                className="button"
                disabled={pending || !loaded || Boolean(state.target)}
              >
                {pending
                  ? "Preparando presupuesto…"
                  : "Solicitar presupuesto →"}
              </button>
            )}
          </div>
        </section>
        <aside className="panel stack">
          <p className="eyebrow">Tu presupuesto estimado</p>
          <p className="amount" aria-live="polite">
            {price ? money(price.amountMinor) : "—"}
          </p>
          <p className="muted">
            {price
              ? `${price.days} días · ${dateLabel(price.start)} → ${dateLabel(price.end)}`
              : maritime
                ? "Elige el trayecto y las fechas para ver el precio."
                : "Elige la modalidad y la fecha de inicio para ver el precio."}
          </p>
          {price &&
            template.pricing.kind === "per_day" &&
            price.amountMinor !== null && (
              <p>
                {money(Math.round(price.amountMinor / price.days))} por día ·
                ambos días incluidos
              </p>
            )}
          <hr className="divider" />
          <h3>Necesitarás</h3>
          <ul>
            {template.requirements.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
          <p className="notice">
            {payment === "stripe"
              ? "Pagarás con tarjeta a través de Stripe cuando aceptes el presupuesto."
              : "Tarifas de ejemplo y pago simulado: no se cobra dinero ni se contrata un servicio real."}
          </p>
          <a className="text-link" href="/portal/messages/new">
            ¿Tienes una duda? Escribe al equipo ↗
          </a>
        </aside>
      </form>
    </div>
  );
}
