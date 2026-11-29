import Link from "next/link";
import { PageHeading, Status, EmptyState } from "@quilla/ui";
import { actor, operations, vocabulary } from "../server/container";
import { ConversationRefresh } from "./conversation-refresh";
import { dateLabel } from "./format";
export async function Conversations({
  base,
  searchParams,
}: {
  base: string;
  searchParams: Promise<{ q?: string; view?: string; agreement?: string }>;
}) {
  const user = await actor();
  const nouns = vocabulary(user.workspaceId);
  const { q = "", view = "all", agreement } = await searchParams;
  const all = operations.conversations(user);
  const records = all.filter(
    (c) =>
      (view !== "unread" || c.unread > 0) &&
      (!agreement || c.agreementId === agreement) &&
      `${c.title} ${c.customerName} ${c.reference} ${c.lastMessage}`
        .toLocaleLowerCase()
        .includes(q.toLocaleLowerCase()),
  );
  const unread = all.reduce((n, c) => n + c.unread, 0);
  return (
    <>
      <PageHeading
        eyebrow={
          base === "/desk" ? "Atención al cliente" : "Tu equipo de atención"
        }
        title="Mensajes"
        description={
          base === "/desk"
            ? `${unread} ${unread === 1 ? "mensaje sin leer" : "mensajes sin leer"}. Consultas, ${nouns.cases.toLocaleLowerCase("es")} y documentos, con su contexto.`
            : "Habla con el equipo y encuentra todas sus respuestas aquí."
        }
        action={
          <Link
            className="button"
            href={`${base}/messages/new${agreement ? `?agreement=${encodeURIComponent(agreement)}` : ""}`}
          >
            Nueva conversación +
          </Link>
        }
      />
      <form className="toolbar">
        {agreement && (
          <input type="hidden" name="agreement" value={agreement} />
        )}
        <label className="field">
          Buscar conversación
          <input
            name="q"
            defaultValue={q}
            placeholder="Cliente, asunto o referencia"
          />
        </label>
        <label className="field">
          Mostrar
          <select name="view" defaultValue={view}>
            <option value="all">Todas las conversaciones</option>
            <option value="unread">Sin leer</option>
          </select>
        </label>
        <button className="button secondary">Buscar</button>
      </form>
      {agreement && (
        <p className="notice">
          Mostrando solo las conversaciones relacionadas.{" "}
          <Link href={`${base}/messages`}>Ver todas</Link>
        </p>
      )}
      <ConversationRefresh />
      <div className="conversation-list">
        {records.map((c) => (
          <Link
            key={c.id}
            href={`${base}/messages/${c.id}`}
            className={`conversation-row ${c.unread ? "has-unread" : ""}`}
          >
            <span className="avatar" aria-hidden="true">
              {c.customerName.slice(0, 1)}
            </span>
            <div className="conversation-copy">
              <div className="row">
                <strong>{c.title}</strong>
                <span className="tag">
                  {c.kind === "question" ? "Consulta" : nouns.case}
                </span>
              </div>
              <p>{c.lastMessage}</p>
              <small>
                {c.customerName} · {c.reference} · {dateLabel(c.lastMessageAt)}
              </small>
            </div>
            <div className="conversation-meta">
              <Status value={c.status} />
              {c.unread > 0 && (
                <span className="unread-pill">{c.unread} sin leer</span>
              )}
            </div>
          </Link>
        ))}
      </div>
      {!records.length && (
        <EmptyState
          title="No hay conversaciones en esta vista"
          description="Escribe al equipo o cambia el filtro para ver los mensajes anteriores."
        />
      )}
    </>
  );
}
