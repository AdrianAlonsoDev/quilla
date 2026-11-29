"use client";
import { useState } from "react";
import { proofAttempts } from "../server/proof/attempts";
import type { ProofResult } from "../server/proof/types";
import { ProofEvidence } from "./proof-evidence";
type Report = {
  results: ProofResult[];
  elapsedMs: number;
  at: string;
  cleaned: boolean;
};
function validReport(value: unknown): value is Report {
  if (!value || typeof value !== "object") return false;
  const r = value as Report;
  return (
    typeof r.elapsedMs === "number" &&
    typeof r.at === "string" &&
    !Number.isNaN(Date.parse(r.at)) &&
    typeof r.cleaned === "boolean" &&
    Array.isArray(r.results) &&
    r.results.length === proofAttempts.length &&
    proofAttempts.every(
      (a) => r.results.filter((v) => v.id === a.id).length === 1,
    ) &&
    r.results.every(
      (v) =>
        ["resisted", "broken", "unverified"].includes(v.verdict) &&
        Array.isArray(v.checks) &&
        (v.verdict !== "resisted" ||
          (v.checks.length > 0 && v.checks.every((c) => c.ok))) &&
        v.checks.every(
          (c) =>
            typeof c.ok === "boolean" &&
            typeof c.id === "string" &&
            typeof c.label === "string" &&
            typeof c.observed === "string",
        ),
    )
  );
}
export function ProofWorkbench() {
  const [report, setReport] = useState<Report | null>(null),
    [pending, setPending] = useState(false),
    [error, setError] = useState("");
  const resisted =
      report?.results.filter((r) => r.verdict === "resisted").length ?? 0,
    broken = report?.results.filter((r) => r.verdict === "broken").length ?? 0,
    unverified =
      report?.results.filter((r) => r.verdict === "unverified").length ?? 0;
  return (
    <div className="proof-workbench">
      <section className="sheet proof-start">
        <h2>Cinco intentos sobre datos temporales</h2>
        <p>
          Quilla crea un taller de prueba con su propio código, lo pone a prueba
          y lo borra al terminar. Tu negocio no se toca; no se cobra ni se envía
          nada.
        </p>
        <button
          className="button"
          disabled={pending}
          onClick={async () => {
            setPending(true);
            setReport(null);
            setError("");
            try {
              const response = await fetch("/api/proof", {
                method: "POST",
                signal: AbortSignal.timeout(75_000),
              });
              const data: unknown = await response.json().catch(() => null);
              if (!response.ok) {
                setError(
                  data &&
                    typeof data === "object" &&
                    "error" in data &&
                    typeof data.error === "string"
                    ? data.error
                    : "El servidor no pudo completar la comprobación. Inténtalo de nuevo.",
                );
                return;
              }
              if (!validReport(data)) {
                setError(
                  "La respuesta no permite comprobar los cinco intentos. Inténtalo de nuevo.",
                );
                return;
              }
              setReport(data);
            } catch {
              setError("No se pudo completar la conexión. Inténtalo de nuevo.");
            } finally {
              setPending(false);
            }
          }}
        >
          {pending
            ? "Comprobando…"
            : `Ejecutar los ${proofAttempts.length === 5 ? "cinco" : proofAttempts.length} intentos`}
        </button>
      </section>
      <div role="status" aria-live="polite">
        {report && (
          <p className={`notice${broken || !report.cleaned ? " error" : ""}`}>
            {resisted === proofAttempts.length
              ? `${resisted} de ${proofAttempts.length} resistieron`
              : `${resisted} ${resisted === 1 ? "resistió" : "resistieron"} · ${broken} ${broken === 1 ? "se rompió" : "se rompieron"} · ${unverified} sin comprobar`}{" "}
            ·{" "}
            {new Intl.NumberFormat("es", {
              minimumFractionDigits: 1,
              maximumFractionDigits: 1,
            }).format(report.elapsedMs / 1000)}{" "}
            s ·{" "}
            {new Intl.DateTimeFormat("es", {
              hour: "2-digit",
              minute: "2-digit",
            }).format(new Date(report.at))}{" "}
            ·{" "}
            {report.cleaned
              ? "Datos temporales borrados"
              : "No se pudo comprobar la limpieza de los datos temporales"}
            .
          </p>
        )}
      </div>
      {error && (
        <p role="alert" className="notice error">
          Sin comprobar. {error}
        </p>
      )}
      <div className="proof-list">
        {proofAttempts.map((attempt, index) => {
          const result = report?.results.find((r) => r.id === attempt.id),
            failed = result?.checks.filter((c) => !c.ok) ?? [];
          const status = pending
            ? "Comprobando…"
            : !result
              ? "Sin ejecutar"
              : result.verdict === "resisted"
                ? "✓ Resistió"
                : result.verdict === "broken"
                  ? "✕ Se rompió"
                  : "? Sin comprobar";
          const outcome = !result
            ? attempt.attempt
            : result.verdict === "resisted"
              ? result.outcome
              : result.verdict === "broken"
                ? failed[0]
                  ? `${failed[0].label}: ${failed[0].observed}${failed.length > 1 ? ` · y ${failed.length - 1} más` : ""}.`
                  : "Falló la comprobación."
                : "No se pudo completar; no hay resultado.";
          return (
            <details
              className="proof-attempt"
              data-verdict={result?.verdict}
              key={`${report?.at ?? (pending ? "pending" : "initial")}-${attempt.id}`}
              open={
                result?.verdict === "broken" || result?.verdict === "unverified"
              }
            >
              <summary>
                <span className="proof-heading">
                  <strong>
                    {index + 1}. {attempt.title}
                  </strong>
                  <span className="proof-tag">{status}</span>
                </span>
                <span className="proof-outcome">{outcome}</span>
                <span className="proof-limit">Límite: {attempt.limit}</span>
              </summary>
              <div className="proof-expanded">
                {result ? (
                  <>
                    <h3>Qué se observó</h3>
                    {result.verdict === "unverified" ? (
                      <p>{result.response}</p>
                    ) : (
                      <ul className="proof-checks">
                        {[...result.checks]
                          .sort((a, b) => Number(a.ok) - Number(b.ok))
                          .map((c) => (
                            <li key={c.id} data-ok={c.ok}>
                              <span>
                                {c.ok ? "✓" : "✕"} {c.label}
                              </span>
                              <strong>{c.observed}</strong>
                            </li>
                          ))}
                      </ul>
                    )}
                    {result.verdict !== "unverified" && (
                      <ProofEvidence result={result} />
                    )}
                  </>
                ) : (
                  <p>
                    Ejecuta los intentos para ver observaciones reales. Todavía
                    no hay un resultado.
                  </p>
                )}
              </div>
            </details>
          );
        })}
      </div>
    </div>
  );
}
