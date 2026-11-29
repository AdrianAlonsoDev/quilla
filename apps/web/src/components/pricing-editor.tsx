"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  money,
  validateTemplate,
  type Draft,
  type Product,
  type ProductTemplate,
} from "@quilla/domain";
import { ActionForm } from "./action-form";
import { UnsavedNavigation } from "./unsaved-navigation";
import {
  applyPricingPatch,
  optionKey,
  parseAmount,
  priceMatrix,
  pricingBase,
  ruleKey,
  pricingRuleLabel,
  type PricingPatch,
} from "./pricing-model";

const emptyPatch = (): PricingPatch => ({ amounts: {}, disabled: {} });
export function PricingEditor({
  product,
  draft,
}: {
  product: Product;
  draft?: Draft;
}) {
  const router = useRouter();
  const [base, setBase] = useState(() => pricingBase(product, draft));
  const [patch, setPatch] = useState<PricingPatch>(emptyPatch);
  const [touched, setTouched] = useState<Set<string>>(new Set());
  const [pending, setPending] = useState(false);
  const [saved, setSaved] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [storageReady, setStorageReady] = useState(false);
  const [restored, setRestored] = useState(false);
  const storageKey = `quilla.prices.${product.id}`;
  const submitted = useRef<ProductTemplate | undefined>(undefined);
  const rules =
    base.template.pricing.kind === "manual" ? [] : base.template.pricing.rules;
  const updated = applyPricingPatch(base.template, patch);
  const visibleErrors = Object.entries(updated.errors).filter(([key]) =>
    touched.has(key),
  );
  const matrix = priceMatrix(base.template);
  const dims = new Set(rules.flatMap((r) => Object.keys(r.when)));
  const options = updated.template.fields.filter(
    (f) => dims.has(f.id) && f.type === "select",
  );
  const changedPrices = rules.filter(
    (r) =>
      patch.amounts[ruleKey(r)] !== undefined &&
      parseAmount(patch.amounts[ruleKey(r)]!) !== r.amountMinor,
  ).length;
  const changedOptions = base.template.fields.flatMap((f) =>
    (f.options ?? []).filter(
      (o) =>
        patch.disabled[optionKey(f.id, o.value)] !== undefined &&
        patch.disabled[optionKey(f.id, o.value)] !== Boolean(o.disabled),
    ),
  ).length;
  const dirty =
    changedPrices > 0 ||
    changedOptions > 0 ||
    Object.keys(updated.errors).length > 0 ||
    Boolean(updated.error);
  const next = pricingBase(product, draft);
  const remoteChanged =
    next.template.version !== base.template.version ||
    next.draftId !== base.draftId ||
    (next.revision ?? 0) > (base.revision ?? 0);
  useEffect(() => {
    if (remoteChanged && !dirty && !pending) {
      setBase(pricingBase(product, draft));
      setPatch(emptyPatch());
    }
  }, [remoteChanged, dirty, pending, product, draft]);
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(storageKey);
      if (raw) {
        const saved = JSON.parse(raw);
        const template = validateTemplate(saved.base.template);
        if (
          template.id === product.id &&
          saved.patch &&
          Object.values(saved.patch.amounts).every(
            (value) => typeof value === "string",
          ) &&
          Object.values(saved.patch.disabled).every(
            (value) => typeof value === "boolean",
          )
        ) {
          setBase({
            template,
            draftId:
              typeof saved.base.draftId === "string"
                ? saved.base.draftId
                : undefined,
            revision: Number.isSafeInteger(saved.base.revision)
              ? saved.base.revision
              : undefined,
          });
          setPatch(saved.patch);
          setRestored(true);
        }
      }
    } catch {
      /* Ignore malformed browser storage; server remains authoritative. */
    }
    setStorageReady(true);
  }, [storageKey, product.id]);
  useEffect(() => {
    if (!storageReady) return;
    try {
      if (dirty)
        sessionStorage.setItem(storageKey, JSON.stringify({ base, patch }));
      else sessionStorage.removeItem(storageKey);
    } catch {}
  }, [storageReady, storageKey, dirty, base, patch]);
  const label = (when: Record<string, string>) =>
    pricingRuleLabel(base.template, when);
  const publishedPrices = new Map(
    product.template.pricing.kind === "manual"
      ? []
      : product.template.pricing.rules.map((rule) => [
          ruleKey(rule),
          rule.amountMinor,
        ]),
  );
  const unpublishedPrices = (
    updated.template.pricing.kind === "manual"
      ? []
      : updated.template.pricing.rules
  ).filter(
    (rule) => publishedPrices.get(ruleKey(rule)) !== rule.amountMinor,
  ).length;
  const cells = (index: number, bandLabel: string) => {
    const rule = rules[index]!;
    const key = ruleKey(rule);
    const value =
      patch.amounts[key] ??
      (rule.amountMinor / 100).toFixed(2).replace(".", ",");
    const error = touched.has(key) ? updated.errors[key] : undefined;
    const changed = parseAmount(value) !== rule.amountMinor;
    const published = publishedPrices.get(key);
    const unpublished = parseAmount(value) !== published;
    return (
      <div
        className={`price-cell${changed ? " changed" : unpublished ? " unpublished" : ""}`}
      >
        <div className="price-input">
          <input
            id={`price-${index}`}
            type="text"
            inputMode="decimal"
            value={value}
            aria-label={`${label(rule.when)}, ${bandLabel}, euros`}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? `price-error-${index}` : undefined}
            onBlur={() => {
              setTouched((old) => new Set([...old, key]));
              setPatch((old) => {
                if (parseAmount(old.amounts[key] ?? "") !== rule.amountMinor)
                  return old;
                const amounts = { ...old.amounts };
                delete amounts[key];
                return { ...old, amounts };
              });
            }}
            onChange={(e) => {
              setConfirmDiscard(false);
              setPatch((old) => {
                const amounts = { ...old.amounts };
                amounts[key] = e.target.value;
                return { ...old, amounts };
              });
              setSaved(false);
            }}
          />
          <span aria-hidden="true">€</span>
        </div>
        {(changed || unpublished) && !error && (
          <small>
            {changed ? "Sin guardar · " : "Borrador · "}
            {published === undefined
              ? "tarifa nueva"
              : `publicado ${money(published)}`}
          </small>
        )}
        {error && (
          <small className="error-text" id={`price-error-${index}`}>
            Importe no válido
          </small>
        )}
      </div>
    );
  };
  function focusError() {
    setTouched(new Set(rules.map(ruleKey)));
    const index = rules.findIndex((r) => updated.errors[ruleKey(r)]);
    requestAnimationFrame(() =>
      document
        .getElementById(index >= 0 ? `price-${index}` : "pricing-errors")
        ?.focus(),
    );
  }
  return (
    <>
      <UnsavedNavigation
        dirty={dirty}
        onDiscard={() => {
          try {
            sessionStorage.removeItem(storageKey);
          } catch {}
        }}
      />
      <div className="pricing-context">
        <span className={`tag${base.draftId ? " lilac" : ""}`}>
          {dirty ? "Sin guardar" : base.draftId ? "Borrador" : "Publicado"}
        </span>
        <span>
          {base.draftId || dirty
            ? "Tus clientes siguen viendo los precios publicados hasta que publiques este borrador."
            : "Estos son los precios que ven tus clientes."}
        </span>
      </div>
      {remoteChanged && dirty && !pending && (
        <div className="notice error" role="alert">
          <p>
            El producto cambió en otra pantalla. Tus importes siguen aquí. Carga
            la nueva versión antes de guardarlos.
          </p>
          <button
            className="button secondary small"
            type="button"
            onClick={() => setBase(pricingBase(product, draft))}
          >
            Cargar última revisión y aplicar mis cambios
          </button>
        </div>
      )}
      {restored && dirty && (
        <p className="notice" role="status">
          Recuperamos los cambios sin guardar de esta pestaña. Revísalos antes
          de continuar.
        </p>
      )}
      {!dirty && base.draftId && (
        <p className="notice">
          {saved ? "Borrador guardado. " : ""}
          {unpublishedPrices
            ? `${unpublishedPrices} ${unpublishedPrices === 1 ? "precio distinto del publicado" : "precios distintos de los publicados"}.`
            : "Borrador pendiente de publicar."}{" "}
          <Link href="/studio?view=publish">Revisar y publicar →</Link>
        </p>
      )}
      <fieldset disabled={pending} className="pricing-workspace">
        {base.template.pricing.kind === "manual" ? (
          <div className="sheet stack">
            <h2>Presupuesto a medida</h2>
            <p>
              El equipo propone un precio desde cada solicitud. Este producto no
              tiene una tabla de tarifas.
            </p>
            <Link href={`/studio?product=${product.id}`}>
              Cambiar la forma de presupuestar →
            </Link>
          </div>
        ) : (
          <section className="pricing-sheet">
            <div className="pricing-table-heading">
              <h2>
                {base.template.pricing.kind === "per_day"
                  ? "Precio por día"
                  : "Precio del servicio"}
              </h2>
              <p>
                {base.template.pricing.kind === "per_day"
                  ? "El precio del tramo se aplica a todos los días del periodo contratado, con inicio y fin incluidos."
                  : "Un importe para el periodo completo."}
              </p>
            </div>
            <div
              className="pricing-table-wrap"
              tabIndex={0}
              role="region"
              aria-label="Tabla editable de tarifas"
            >
              <table className="data-table price-matrix">
                <thead>
                  <tr>
                    <th>
                      {matrix?.dims.includes("origin") &&
                      matrix.dims.includes("destination")
                        ? "Trayecto"
                        : "Modalidad"}
                    </th>
                    {matrix ? (
                      matrix.bands.map(([key, band]) => (
                        <th key={key}>{band.label}</th>
                      ))
                    ) : (
                      <>
                        <th>Duración</th>
                        <th>Precio</th>
                      </>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {matrix
                    ? matrix.rows.map(([key, row]) => (
                        <tr key={key}>
                          <th scope="row">{label(row.when)}</th>
                          {matrix.bands.map(([bandKey, band]) => (
                            <td data-label={band.label} key={bandKey}>
                              {cells(row.cells.get(bandKey)!, band.label)}
                            </td>
                          ))}
                        </tr>
                      ))
                    : rules.map((rule, i) => (
                        <tr key={ruleKey(rule)}>
                          <th scope="row">{label(rule.when)}</th>
                          <td data-label="Duración">
                            {rule.minDays ?? 1}–{rule.maxDays ?? 730} días
                          </td>
                          <td data-label="Precio">
                            {cells(
                              i,
                              `${rule.minDays ?? 1}–${rule.maxDays ?? 730} días`,
                            )}
                          </td>
                        </tr>
                      ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
        {options.length > 0 && (
          <details className="sheet availability">
            <summary>Opciones disponibles para nuevas solicitudes</summary>
            <p className="muted">
              Activa o desactiva cada opción. Las tarifas y los contratos
              anteriores se conservan.
            </p>
            <div className="form-grid">
              {options.map((field) => (
                <fieldset key={field.id}>
                  <legend>{field.label}</legend>
                  <div className="row">
                    {field.options?.map((option) => (
                      <label className="check-label" key={option.value}>
                        <input
                          type="checkbox"
                          checked={!option.disabled}
                          onChange={(e) => {
                            setConfirmDiscard(false);
                            setPatch((old) => {
                              const disabled = { ...old.disabled };
                              const key = optionKey(field.id, option.value);
                              const original = base.template.fields
                                .find((f) => f.id === field.id)
                                ?.options?.find(
                                  (o) => o.value === option.value,
                                );
                              if (
                                !e.target.checked ===
                                Boolean(original?.disabled)
                              )
                                delete disabled[key];
                              else disabled[key] = !e.target.checked;
                              return { ...old, disabled };
                            });
                            setSaved(false);
                          }}
                        />
                        {option.label}
                      </label>
                    ))}
                  </div>
                </fieldset>
              ))}
            </div>
          </details>
        )}
        {(updated.error || visibleErrors.length > 0) && (
          <div
            id="pricing-errors"
            tabIndex={-1}
            className="notice error"
            role="alert"
          >
            {updated.error ||
              `${visibleErrors.length} ${visibleErrors.length === 1 ? "importe por corregir" : "importes por corregir"}. ${visibleErrors[0]?.[1] ?? ""}`}
            {visibleErrors.length > 0 && (
              <button type="button" className="text-link" onClick={focusError}>
                Ir al primero
              </button>
            )}
          </div>
        )}
        {updated.adjustedExamples.length > 0 && (
          <details className="notice">
            <summary>
              También se ajustan los ejemplos a las opciones disponibles
            </summary>
            <ul>
              {updated.adjustedExamples.map((change) => (
                <li key={change}>{change}</li>
              ))}
            </ul>
          </details>
        )}
        <div className="sheet pricing-savebar" hidden={!dirty && !saved}>
          <ActionForm
            className={dirty ? "stack" : "pricing-saved-form"}
            key={`${base.draftId ?? "new"}:${base.revision ?? 0}:${base.template.version}`}
            intent="draft"
            formId="pricing-save"
            quiet
            label="Guardar borrador"
            disabled={!dirty || remoteChanged}
            onPendingChange={setPending}
            onSubmit={() => {
              if (!updated.checked || Object.keys(updated.errors).length) {
                focusError();
                return false;
              }
              submitted.current = structuredClone(updated.checked);
            }}
            onError={() => router.refresh()}
            onSuccess={(result) => {
              if (!submitted.current) return;
              setBase({
                template: submitted.current,
                draftId: result.draftId,
                revision: result.revision,
              });
              setPatch(emptyPatch());
              setTouched(new Set());
              setSaved(true);
              setRestored(false);
            }}
          >
            <input
              type="hidden"
              name="definition"
              value={JSON.stringify(updated.checked ?? base.template)}
            />
            <input type="hidden" name="origin" value="pricing" />
            <input type="hidden" name="draftId" value={base.draftId ?? ""} />
            <input type="hidden" name="revision" value={base.revision ?? ""} />
            <span role={saved && !dirty ? "status" : undefined}>
              {dirty
                ? `${[changedPrices ? `${changedPrices} ${changedPrices === 1 ? "precio" : "precios"}` : "", changedOptions ? `${changedOptions} ${changedOptions === 1 ? "opción" : "opciones"}` : ""].filter(Boolean).join(" y ")} por guardar`
                : saved
                  ? "Borrador guardado"
                  : base.draftId
                    ? "Cambios pendientes de publicar"
                    : "Sin cambios"}
            </span>
            {dirty && (
              <button
                type="button"
                className="text-link"
                onClick={() => {
                  if (!confirmDiscard) {
                    setConfirmDiscard(true);
                    return;
                  }
                  setConfirmDiscard(false);
                  setBase(pricingBase(product, draft));
                  setPatch(emptyPatch());
                  setTouched(new Set());
                  setSaved(false);
                  setRestored(false);
                }}
              >
                {confirmDiscard
                  ? `Confirmar: deshacer ${changedPrices + changedOptions} cambios`
                  : "Deshacer cambios sin guardar"}
              </button>
            )}
            {!dirty && base.draftId && (
              <Link className="text-link" href="/studio?view=publish">
                Revisar y publicar →
              </Link>
            )}
          </ActionForm>
        </div>
      </fieldset>
    </>
  );
}
