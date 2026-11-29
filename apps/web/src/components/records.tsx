import { dateLabel, eventLabel } from "./format";
import { payments } from "../server/container";
import Link from "next/link";
import { Status, EmptyState } from "@quilla/ui";
import {
  neutralVocabulary,
  type RequestRecord,
  type Agreement,
  type CaseRecord,
  type AuditEvent,
  type ProductTemplate,
  type Answers,
  type Vocabulary,
} from "@quilla/domain";
const lower = (text: string) => text.toLocaleLowerCase("es");
export function RequestTable({
  records,
  base,
  nouns = neutralVocabulary,
}: {
  records: RequestRecord[];
  base: string;
  nouns?: Vocabulary;
}) {
  return records.length ? (
    <div
      className="table-wrap"
      tabIndex={0}
      role="region"
      aria-label={nouns.requests}
    >
      <table className="data-table responsive-table">
        <thead>
          <tr>
            <th>
              {base === "/portal"
                ? nouns.request
                : `${nouns.request} / cliente`}
            </th>
            <th>Producto</th>
            <th>Estado</th>
            <th>Fecha</th>
          </tr>
        </thead>
        <tbody>
          {records.map((r) => (
            <tr key={r.id}>
              <td data-label={nouns.request}>
                <Link className="record-link" href={`${base}/requests/${r.id}`}>
                  {base === "/portal" ? r.productName : r.reference} →
                </Link>
                <small>
                  {base === "/portal" ? r.reference : r.customerName}
                </small>
              </td>
              <td data-label="Producto">{r.productName}</td>
              <td data-label="Estado">
                <Status value={r.status} />
              </td>
              <td data-label="Fecha">{dateLabel(r.createdAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  ) : (
    <EmptyState
      title={`Todavía no hay ${lower(nouns.requests)}.`}
      description="Solicita un presupuesto para iniciar la contratación."
    />
  );
}
export function AgreementTable({
  records,
  base,
  requests = [],
  nouns = neutralVocabulary,
}: {
  records: Agreement[];
  base: string;
  requests?: RequestRecord[];
  nouns?: Vocabulary;
}) {
  const byRequest = new Map(requests.map((request) => [request.id, request]));
  return records.length ? (
    <div
      className="table-wrap"
      tabIndex={0}
      role="region"
      aria-label={nouns.agreements}
    >
      <table className="data-table responsive-table">
        <thead>
          <tr>
            <th>
              {base === "/portal"
                ? nouns.agreement
                : `${nouns.agreement} / cliente`}
            </th>
            <th>Producto</th>
            <th>Periodo</th>
            <th>Estado</th>
          </tr>
        </thead>
        <tbody>
          {records.map((a) => (
            <tr key={a.id}>
              <td data-label={nouns.agreement}>
                <Link
                  className="record-link"
                  href={`${base}/agreements/${a.id}`}
                >
                  {a.reference} ↗
                </Link>
                {base !== "/portal" && (
                  <small>{byRequest.get(a.requestId)?.customerName}</small>
                )}
              </td>
              <td data-label="Producto">
                {byRequest.get(a.requestId)?.productName ?? "Ver detalles"}
              </td>
              <td data-label="Periodo">
                {dateLabel(a.startsOn)} → {dateLabel(a.endsOn)}
              </td>
              <td data-label="Estado">
                <Status value={a.status} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  ) : (
    <EmptyState
      title={`Todavía no hay ${lower(nouns.agreements)}.`}
      description={`Aparecerán aquí cuando se acepte un presupuesto y se registre el pago${payments.provider === "stripe" ? "" : " simulado"}.`}
      action={
        base === "/portal" ? (
          <Link className="button" href="/portal/new">
            Solicitar un presupuesto
          </Link>
        ) : undefined
      }
    />
  );
}
export function CaseTable({
  records,
  base,
  nouns = neutralVocabulary,
}: {
  records: CaseRecord[];
  base: string;
  nouns?: Vocabulary;
}) {
  return records.length ? (
    <div
      className="table-wrap"
      tabIndex={0}
      role="region"
      aria-label={`${nouns.cases} y consultas`}
    >
      <table className="data-table responsive-table">
        <thead>
          <tr>
            <th>Asunto</th>
            {base !== "/portal" && <th>Cliente</th>}
            <th>Estado</th>
            {base !== "/portal" && <th>Prioridad</th>}
          </tr>
        </thead>
        <tbody>
          {records.map((c) => (
            <tr key={c.id}>
              <td data-label="Asunto">
                <Link className="record-link" href={`${base}/cases/${c.id}`}>
                  {c.title} ↗
                </Link>
                <small className="mono">{c.reference}</small>
              </td>
              {base !== "/portal" && (
                <td data-label="Cliente">{c.customerName}</td>
              )}
              <td data-label="Estado">
                <Status value={c.status} />
              </td>
              {base !== "/portal" && (
                <td data-label="Prioridad">
                  <Status value={c.priority} />
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  ) : (
    <EmptyState
      title={`Todavía no hay ${lower(nouns.cases)}.`}
      description={
        base === "/portal"
          ? "Se abren desde lo que tienes contratado. También puedes escribir al equipo desde Mensajes."
          : "Cuando un cliente comunique algo, aparecerá aquí y en Pendientes."
      }
    />
  );
}
export function Timeline({ events }: { events: AuditEvent[] }) {
  return (
    <section className="activity-trail">
      <h2 className="section-title">Historial de actividad</h2>
      <ol className="timeline">
        {events.map((e) => (
          <li className="timeline-item" key={e.id}>
            <strong>{eventLabel(e.action)}</strong>
            <p className="muted">
              {e.actorName} ·{" "}
              <time dateTime={e.createdAt}>
                {new Date(e.createdAt).toLocaleString("es-ES", {
                  timeZone: "Europe/Madrid",
                  dateStyle: "medium",
                  timeStyle: "short",
                })}{" "}
                (Madrid)
              </time>
            </p>
          </li>
        ))}
      </ol>
    </section>
  );
}
export function AnswersView({
  template,
  answers,
}: {
  template: ProductTemplate;
  answers: Answers;
}) {
  return (
    <dl className="facts">
      {template.fields
        .filter((f) => answers[f.id] !== undefined)
        .map((f) => (
          <div className="fact" key={f.id}>
            <dt>{f.label}</dt>
            <dd>
              {f.options?.find((o) => o.value === answers[f.id])?.label ??
                (f.type === "date"
                  ? dateLabel(String(answers[f.id]))
                  : String(answers[f.id]))}
            </dd>
          </div>
        ))}
    </dl>
  );
}
