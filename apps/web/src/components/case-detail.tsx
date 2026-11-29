import { TaskGuidance } from "./task-guidance";
import Link from "next/link";
import { PageHeading, Status } from "@quilla/ui";
import { money } from "@quilla/domain";
import {
  actor,
  operations,
  repository,
  read,
  vocabulary,
} from "../server/container";
import { ActionForm } from "./action-form";
import { MessageComposer } from "./message-composer";
import { FilePicker } from "./file-picker";
import { Timeline } from "./records";
import { ConversationRefresh } from "./conversation-refresh";
import { dateLabel } from "./format";
const states = {
  open: "Recibido",
  in_review: "En revisión",
  waiting: "Pendiente de información",
  approved: "Aprobado",
  rejected: "Rechazado",
  resolved: "Cerrado",
};
export async function CaseDetail({ id, base }: { id: string; base: string }) {
  const user = await actor();
  const { record, messages, documents, events, agreement } = read(() =>
    operations.case(user, id),
  );
  const staff = user.role !== "customer";
  const members = staff ? repository.teamMembers(user.workspaceId) : [];
  const lastShared =
    messages.filter((m) => m.visibility === "shared").at(-1)?.sequence ?? 0;
  // A linked record keeps the nouns it was contracted with; otherwise use today's.
  const nouns = vocabulary(user.workspaceId);
  const linked = agreement
    ? operations.agreement(user, agreement.id).offer.snapshot.labels
    : undefined;
  return (
    <>
      <div className="conversation-heading">
        <Link className="text-link conversation-back" href={`${base}/messages`}>
          ← Todas las conversaciones
        </Link>
        <PageHeading
          eyebrow={`${record.reference} · ${record.kind === "question" ? "Consulta" : linked?.case || nouns.case}`}
          title={record.title}
          description={`${record.customerName}${record.kind === "claim" ? ` · Incidente del ${dateLabel(record.incidentDate)}` : ""}`}
          action={<Status value={record.status} />}
        />
      </div>
      <TaskGuidance
        state={{
          kind: "conversation",
          status: record.status,
          lastAuthor: !messages.some((m) => m.visibility === "shared")
            ? null
            : messages.filter((m) => m.visibility === "shared").at(-1)
                  ?.authorRole === "customer"
              ? "customer"
              : "team",
        }}
      />
      <div className="split conversation-detail">
        <section className="sheet stack">
          <div className="row between conversation-title">
            <h2>
              Conversación con {staff ? record.customerName : "el equipo"}
            </h2>
            <span className="tag">Cliente y equipo</span>
          </div>
          <ConversationRefresh caseId={id} sequence={lastShared} />
          <div className="messages" aria-label="Historial de mensajes">
            {!messages.some((m) => m.body === record.description) && (
              <article className="message">
                <p className="message-author">
                  {record.customerName} · Mensaje inicial
                </p>
                <p className="preserve-lines">{record.description}</p>
              </article>
            )}
            {messages.map((m) => (
              <article
                key={m.id}
                className={`message ${m.visibility === "internal" ? "internal" : m.authorRole === "customer" ? "from-customer" : "from-team"}`}
              >
                <p className="message-author">
                  {m.authorName}
                  <span className="tag">
                    {m.visibility === "internal"
                      ? "Nota interna · solo el equipo"
                      : m.authorRole === "customer"
                        ? "Cliente"
                        : "Equipo"}
                  </span>
                </p>
                <p className="preserve-lines">{m.body}</p>
                <small className="muted">
                  {new Date(m.createdAt).toLocaleString("es-ES", {
                    timeZone: "Europe/Madrid",
                    day: "numeric",
                    month: "short",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                  {m.visibility === "shared" &&
                    (staff
                      ? m.authorRole !== "customer"
                      : m.authorRole === "customer") &&
                    ` · ${m.seenByOther ? "Leído" : "Enviado"}`}
                </small>
              </article>
            ))}
          </div>
          <MessageComposer id={id} staff={staff} />
        </section>
        <aside className="panel stack">
          <h2>Seguimiento</h2>
          <p className="eyebrow">{linked?.agreement || nouns.agreement}</p>
          {agreement ? (
            <Link
              className="record-link"
              href={`${base}/agreements/${agreement.id}`}
            >
              {agreement.reference} ↗
            </Link>
          ) : (
            <p className="muted">Conversación general, sin referencia.</p>
          )}
          {staff && (
            <Link
              className="text-link"
              href={`/desk/customers/${record.customerId}`}
            >
              Ver ficha de {record.customerName} →
            </Link>
          )}
          {record.incidentLocation && (
            <div className="fact">
              <strong>Lugar</strong>
              <span>{record.incidentLocation}</span>
            </div>
          )}
          {record.incidentType && (
            <div className="fact">
              <strong>Tipo</strong>
              <span>{record.incidentType}</span>
            </div>
          )}
          {staff ? (
            <>
              <ActionForm
                intent="case-status"
                id={id}
                label="Actualizar estado"
                secondary
              >
                <div className="form-grid">
                  <label className="field">
                    Estado
                    <select
                      key={record.status}
                      name="status"
                      defaultValue={record.status}
                    >
                      {Object.entries(states)
                        .filter(
                          ([v]) =>
                            record.kind === "claim" ||
                            !["approved", "rejected"].includes(v),
                        )
                        .map(([v, label]) => (
                          <option key={v} value={v}>
                            {label}
                          </option>
                        ))}
                    </select>
                    <small>Pasa a revisión antes de tomar una decisión.</small>
                  </label>
                  <label className="field">
                    Prioridad
                    <select
                      key={record.priority}
                      name="priority"
                      defaultValue={record.priority}
                    >
                      <option value="low">Baja</option>
                      <option value="normal">Normal</option>
                      <option value="high">Alta</option>
                      <option value="urgent">Urgente</option>
                    </select>
                  </label>
                </div>
              </ActionForm>
              <details>
                <summary>
                  {record.kind === "claim"
                    ? "Responsable e importes"
                    : "Responsable"}
                </summary>
                <ActionForm
                  intent="case-assignment"
                  id={id}
                  label="Guardar gestión"
                  secondary
                >
                  <label className="field">
                    Responsable
                    <select
                      key={record.assignedTo ?? "unassigned"}
                      name="assignedTo"
                      defaultValue={record.assignedTo ?? ""}
                    >
                      <option value="">Sin asignar</option>
                      {members.map((m) => (
                        <option value={m.userId} key={m.userId}>
                          {m.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  {record.kind === "claim" && (
                    <>
                      <label className="field">
                        Importe estimado (€)
                        <input
                          type="number"
                          name="estimatedAmount"
                          step="0.01"
                          min="0"
                          max="1000000"
                          defaultValue={
                            record.estimatedMinor === null
                              ? ""
                              : record.estimatedMinor / 100
                          }
                        />
                      </label>
                      <label className="field">
                        Importe aprobado (€)
                        <input
                          type="number"
                          name="approvedAmount"
                          step="0.01"
                          min="0"
                          max="1000000"
                          defaultValue={
                            record.approvedMinor === null
                              ? ""
                              : record.approvedMinor / 100
                          }
                        />
                      </label>
                      <p className="muted">
                        Importes orientativos de demostración. No se efectúan
                        pagos.
                      </p>
                    </>
                  )}
                </ActionForm>
              </details>
            </>
          ) : record.approvedMinor !== null && record.status === "approved" ? (
            <p>
              Importe aprobado de demostración: {money(record.approvedMinor)}
            </p>
          ) : null}
          <hr className="divider" />
          <h3>
            Documentos <span className="tag">{documents.length}</span>
          </h3>
          {documents.map((d) => (
            <a
              key={d.id}
              className="record-link"
              href={`/api/documents/${d.id}`}
            >
              {d.name} ↓<small>{Math.ceil(d.size / 1024)} KB</small>
            </a>
          ))}
          {!documents.length && (
            <p className="muted">Todavía no hay documentos adjuntos.</p>
          )}
          <ActionForm
            intent="upload"
            id={id}
            label="Adjuntar documento"
            secondary
          >
            <div className="field file-drop">
              <span>PDF, texto o imagen · máximo 5 MB</span>
              <FilePicker accept=".pdf,.txt,.png,.jpg,.jpeg" required />
            </div>
            <small>
              Los documentos son visibles para el cliente y el equipo.
            </small>
          </ActionForm>
        </aside>
      </div>
      <Timeline events={events} />
    </>
  );
}
