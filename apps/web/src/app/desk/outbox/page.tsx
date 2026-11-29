import { team, operations, notices } from "../../../server/container";
import { PageHeading } from "@quilla/ui";
import { ActionForm } from "../../../components/action-form";
import { entryLabel } from "../../../components/format";
export const dynamic = "force-dynamic";
export default async function Page() {
  const user = await team();
  const rows = operations.notices(user);
  const pending = rows.filter((row) => !row.sentAt).length;
  const provider = notices.provider.name;
  return (
    <>
      <PageHeading
        eyebrow="Avisos al cliente"
        title="Avisos preparados"
        description={
          provider === "console"
            ? "Los avisos del negocio salen por la consola del servidor: no se envía ningún correo real. Para enviarlos de verdad, configura Resend (docs/email.md)."
            : `Los avisos del negocio se envían por correo con ${provider === "resend" ? "Resend" : provider}. Si un envío falla, el aviso sigue pendiente y verás el motivo.`
        }
      />
      {pending > 0 && (
        <section className="sheet stack">
          <ActionForm
            intent="send-notices"
            label={`Enviar avisos pendientes (${pending})`}
          />
        </section>
      )}
      {rows.length === 0 && (
        <p className="notice">Todavía no hay avisos preparados.</p>
      )}
      {rows.map((r) => (
        <article className="sheet stack" key={r.id}>
          <p className="eyebrow">
            Para {r.recipient} ·{" "}
            {r.sentAt ? `Enviado ${entryLabel(r.sentAt)}` : "Pendiente"}
          </p>
          <h2>{r.subject}</h2>
          <p className="preserve-lines">{r.body}</p>
          {r.lastError && !r.sentAt && (
            <p className="notice error" role="alert">
              Último intento fallido: {r.lastError}
            </p>
          )}
          <time className="muted">{entryLabel(r.createdAt)}</time>
        </article>
      ))}
    </>
  );
}
