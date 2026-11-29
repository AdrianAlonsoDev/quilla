import { money } from "@quilla/domain";
import type { ProofResult } from "../server/proof/types";
const labels: Record<string, string> = {
  requests: "Solicitudes",
  offers: "Presupuestos",
  messages: "Mensajes",
  cases: "Conversaciones",
  products: "Versiones publicadas",
  agreements: "Acuerdos",
  payments: "Pagos de prueba",
  audits: "Registros de actividad",
  outbox: "Avisos locales",
  requestsForToken: "Solicitudes de este envío",
  internalNotes: "Notas internas",
  offer: "Estado del presupuesto",
  revision: "Revisión",
  id: "Borrador",
  name: "Nombre guardado",
  published: "Publicado",
  acceptedMinor: "Precio aceptado",
  newQuoteMinor: "Presupuesto nuevo",
  sha256: "Huella del historial",
  uniqueConstraint: "Restricción de duplicados",
};
function cell(key: string, value: unknown): string {
  if (value === undefined || value === null) return "—";
  if (key.endsWith("Minor")) return money(Number(value));
  if (typeof value === "boolean") return value ? "Sí" : "No";
  if (typeof value === "object")
    return Object.entries(value)
      .map(([k, v]) => `${k}: ${String(v)}`)
      .join(" · ");
  return value === "sent" ? "Pendiente" : String(value);
}
export function ProofEvidence({ result }: { result: ProofResult }) {
  let before: Record<string, unknown>, after: Record<string, unknown>;
  try {
    before = JSON.parse(result.before);
    after = JSON.parse(result.after);
  } catch {
    return <p>{result.response}</p>;
  }
  const moments = after.afterFailure
    ? ([
        before,
        after.afterFailure,
        after.afterRetry,
        after.afterRepeatedAcceptance,
      ] as Record<string, unknown>[])
    : [before, after];
  const headings = after.afterFailure
    ? ["Antes", "Tras el fallo", "Tras el reintento", "Tras repetir"]
    : ["Antes", "Después"];
  const keys = [...new Set(moments.flatMap((m) => Object.keys(m)))];
  return (
    <details className="proof-technical">
      <summary>Datos técnicos</summary>
      <div
        className="proof-table-wrap"
        tabIndex={0}
        aria-label="Observaciones completas"
      >
        <table>
          <thead>
            <tr>
              <th scope="col">Dato</th>
              {headings.map((h) => (
                <th scope="col" key={h}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {keys.map((key) => (
              <tr key={key}>
                <th scope="row">{labels[key] ?? key}</th>
                {moments.map((moment, index) => {
                  const value = cell(key, moment[key]),
                    changed =
                      index > 0 &&
                      value !== cell(key, moments[index - 1]![key]);
                  return (
                    <td
                      key={index}
                      className={
                        key === "sha256" || key === "id"
                          ? "proof-token"
                          : undefined
                      }
                    >
                      {changed ? <strong>{value}</strong> : value}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="preserve-lines proof-raw">{result.response}</p>
    </details>
  );
}
