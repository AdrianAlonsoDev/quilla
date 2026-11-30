import { TaskGuidance } from "./task-guidance";
import { dateLabel } from "./format";
import Link from "next/link";
import { PageHeading, Status } from "@quilla/ui";
import { money } from "@quilla/domain";
import {
  actor,
  invoices,
  operations,
  payments,
  read,
  vocabulary,
} from "../server/container";
import { ActionForm, PrintButton } from "./action-form";
import { AnswersView, Timeline } from "./records";
import { Journey, journeyStages } from "./journey";
const lower = (text: string) => text.toLocaleLowerCase("es");
export async function RequestDetail({
  id,
  base,
}: {
  id: string;
  base: string;
}) {
  const user = await actor();
  const nouns = vocabulary(user.workspaceId);
  const { request, offer, agreement, product, events } = read(() =>
    operations.request(user, id),
  );
  const mine = request.customerId === user.customerId;
  const card = payments.provider === "stripe";
  const stages = journeyStages(
    product.template,
    card ? "Pago" : undefined,
  ).labels;
  return (
    <>
      <nav
        className="resource-navigation"
        aria-label="Contexto de la solicitud"
      >
        <Link href={`${base}/requests`}>← {nouns.requests}</Link>
        {base === "/desk" && (
          <Link href={`/desk/customers/${request.customerId}`}>
            Ficha de {request.customerName}
          </Link>
        )}
        <Link
          href={`${base}/messages/new?customer=${request.customerId}${agreement ? `&agreement=${agreement.id}` : ""}`}
        >
          Iniciar una conversación
        </Link>
      </nav>
      <PageHeading
        eyebrow={`${request.reference} / ${nouns.request}`}
        title={request.productName}
        description={`Solicitud de ${request.customerName}`}
        action={<Status value={offer?.status ?? request.status} />}
      />
      {/* The form's stages are behind; this screen is the quote, and accepting
          it records the simulated payment (or opens the card checkout). */}
      <Journey
        stages={stages}
        current={agreement ? stages.length : stages.length - 2}
      />
      <TaskGuidance
        state={{
          kind: "request",
          hasOffer: Boolean(offer),
          expired: Boolean(offer && offer.expiresAt < new Date().toISOString()),
          hasAgreement: Boolean(agreement),
          cardPayment: card,
        }}
      />
      <div className="split">
        <div className="stack">
          <section className="sheet">
            <h2>Datos de la solicitud</h2>
            <AnswersView
              template={product.template}
              answers={request.answers}
            />
          </section>
          <Timeline events={events} />
        </div>
        <aside className="panel stack">
          {offer ? (
            <>
              <p className="eyebrow">
                {mine ? "Tu presupuesto" : "Presupuesto"}
              </p>
              <p className="amount">{money(offer.amountMinor)}</p>
              <p className="muted">
                {offer.status === "sent"
                  ? `Disponible hasta ${new Date(offer.expiresAt).toLocaleString("es-ES", { timeZone: "Europe/Madrid" })} (Madrid)`
                  : `Presupuesto ${offer.status === "accepted" ? "aceptado" : "caducado"}`}
              </p>
              <h3>Condiciones del producto</h3>
              <ul>
                {offer.snapshot.conditions.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
              {agreement ? (
                <Link
                  className="button"
                  href={`${base}/agreements/${agreement.id}`}
                >
                  Ver {lower(offer.snapshot.labels.agreement)} →
                </Link>
              ) : offer.status === "expired" ? (
                <div className="notice">
                  Este presupuesto ha caducado.{" "}
                  <Link href="/portal/new">Pide otro</Link> para elegir nuevas
                  fechas y condiciones.
                </div>
              ) : mine ? (
                <ActionForm
                  intent="accept"
                  id={id}
                  label={
                    card
                      ? "Aceptar y pagar con tarjeta"
                      : "Aceptar y simular pago"
                  }
                >
                  <label className="row">
                    <input type="checkbox" name="confirm" required />
                    He revisado las condiciones.
                  </label>

                  <p className="muted">
                    {card
                      ? "Pagas con tarjeta en la página segura de Stripe. Cuando recibamos el pago, el equipo revisa los datos y confirma la activación."
                      : "Pago simulado: sin tarjeta ni cobro. Después, el equipo revisa los datos y confirma la activación."}
                  </p>
                </ActionForm>
              ) : (
                <p className="notice">
                  El cliente acepta el presupuesto desde su área privada.
                </p>
              )}
            </>
          ) : (
            <>
              <h2>Presupuesto en preparación</h2>
              <p>El equipo revisará tu solicitud y te propondrá un precio.</p>
              {user.role !== "customer" && (
                <ActionForm intent="offer" id={id} label="Preparar presupuesto">
                  <label className="field">
                    Importe (€)
                    <input
                      name="amount"
                      type="number"
                      min="0.01"
                      step="0.01"
                      max="1000000"
                      required
                    />
                  </label>
                </ActionForm>
              )}
            </>
          )}
        </aside>
      </div>
    </>
  );
}
const paymentNotes: Record<string, string> = {
  ok: "Pago en proceso. Stripe nos avisa en unos segundos; recarga esta página para ver si ya está registrado. La vuelta desde Stripe no registra nada por sí sola.",
  cancelado:
    "Has cancelado el pago. Cuando quieras, pulsa «Pagar con tarjeta» para reintentarlo.",
  error:
    "Hemos guardado tu aceptación, pero no hemos podido abrir la página de pago de Stripe. Pulsa «Pagar con tarjeta» para reintentarlo; si sigue fallando, avisa al equipo.",
};
export async function AgreementDetail({
  id,
  base,
  payment: paymentNote,
}: {
  id: string;
  base: string;
  /** The `pago` query value Stripe's redirect or a failed checkout leaves behind. */
  payment?: string;
}) {
  const user = await actor();
  const nouns = vocabulary(user.workspaceId);
  const { agreement, request, offer, payment, invoice, events } = read(() =>
    operations.agreement(user, id),
  );
  const card = payments.provider === "stripe" || payment?.provider === "stripe";
  const invoicePdf = `/api/agreements/${agreement.id}/invoice`;
  // Invoices prepared with another key (sandbox before live) are never issued here.
  const invoiceReachable =
    invoice?.environment !== undefined &&
    invoice.environment === invoices?.provider.environment;
  const awaitingPayment = !payment && agreement.status === "pending";
  const stages = journeyStages(
    offer.snapshot,
    card ? "Pago" : undefined,
  ).labels;
  return (
    <>
      <nav className="resource-navigation" aria-label="Contexto">
        <Link href={`${base}/agreements`}>← {nouns.agreements}</Link>
        <Link href={`${base}/requests/${request.id}`}>
          Ver {lower(nouns.request)} original
        </Link>
        <Link href={`${base}/messages?agreement=${agreement.id}`}>
          Conversaciones relacionadas
        </Link>
      </nav>
      <PageHeading
        eyebrow={`${agreement.reference} / ${offer.snapshot.labels.agreement}`}
        title={offer.snapshot.name}
        description={`${dateLabel(agreement.startsOn)} → ${dateLabel(agreement.endsOn)}`}
        action={
          <div className="row">
            <Status value={agreement.status} />
            {payment && (
              <Link
                className="button secondary small"
                href={`${base}/agreements/${agreement.id}/receipt`}
              >
                Recibo
              </Link>
            )}
            {invoice?.number && invoiceReachable && (
              // A route handler that redirects to the PDF, not a page to prefetch.
              <a className="button secondary small" href={invoicePdf}>
                Factura
              </a>
            )}
            <PrintButton />
          </div>
        }
      />
      <Journey stages={stages} current={stages.length} />
      {!payment && paymentNote && paymentNotes[paymentNote] && (
        <p className="notice" role="status">
          {paymentNotes[paymentNote]}
        </p>
      )}
      <TaskGuidance
        state={{
          kind: "agreement",
          status: agreement.status,
          awaitingPayment,
        }}
      />
      <div className="split">
        <div className="stack">
          <article className="document">
            <header className="document-header">
              <p className="eyebrow">{offer.brandSnapshot.name}</p>
              <h2>{offer.snapshot.labels.agreement}</h2>
              <span className="mono">{agreement.reference}</span>
            </header>
            <dl className="facts">
              <div className="fact">
                <dt>Cliente</dt>
                <dd>{request.customerName}</dd>
              </div>
              <div className="fact">
                <dt>Periodo (ambos días incluidos)</dt>
                <dd>
                  {dateLabel(agreement.startsOn)} —{" "}
                  {dateLabel(agreement.endsOn)}
                </dd>
              </div>
              <div className="fact">
                <dt>Pago</dt>
                <dd>
                  {money(payment?.amountMinor ?? offer.amountMinor)} ·{" "}
                  {!payment
                    ? "pendiente de pago"
                    : payment.provider === "stripe"
                      ? "pagado con tarjeta"
                      : "simulado"}
                </dd>
              </div>
              {invoice && (
                <div className="fact">
                  <dt>Factura</dt>
                  <dd>
                    {invoice.number && invoiceReachable ? (
                      <a className="mono" href={invoicePdf}>
                        {invoice.number}
                      </a>
                    ) : invoice.number ? (
                      <span className="mono">{invoice.number}</span>
                    ) : (
                      "pendiente de emitir"
                    )}
                  </dd>
                </div>
              )}
              <div className="fact">
                <dt>Estado</dt>
                <dd>
                  <Status value={agreement.status} />
                </dd>
              </div>
              <div className="fact">
                <dt>Aceptado por</dt>
                <dd>
                  {request.customerName} ·{" "}
                  {new Date(agreement.createdAt).toLocaleString("es-ES", {
                    timeZone: "Europe/Madrid",
                  })}{" "}
                  (Madrid)
                </dd>
              </div>
              <div className="fact">
                <dt>Versión de condiciones</dt>
                <dd>{offer.snapshot.version}</dd>
              </div>
            </dl>
            <AnswersView template={offer.snapshot} answers={offer.answers} />
            <h3>Condiciones aceptadas</h3>
            <ol>
              {offer.snapshot.conditions.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ol>
            <p className="notice">
              Documento de ejemplo sin validez como póliza, contrato real o
              justificante de pago.
            </p>
          </article>
          <Timeline events={events} />
        </div>
        <aside className="panel stack">
          <h2>Siguiente paso</h2>
          {agreement.status === "pending" ? (
            <>
              <p>
                {!payment
                  ? user.role === "customer"
                    ? "Falta el pago con tarjeta. Se hace en la página segura de Stripe y, al recibirlo, el equipo revisa los datos."
                    : "Esperando el pago del cliente. Cuando Stripe lo confirme aparecerá aquí."
                  : payment.provider === "stripe"
                    ? "El pago con tarjeta está registrado. El equipo revisa los datos antes de confirmar la activación."
                    : "El pago simulado está registrado. El equipo revisa los datos antes de confirmar la activación."}
              </p>
              {user.role === "customer" && awaitingPayment && card && (
                <ActionForm
                  intent="checkout"
                  id={id}
                  label="Pagar con tarjeta"
                />
              )}
              {user.role !== "customer" && (
                <>
                  {payment && (
                    <ActionForm
                      intent="activate"
                      id={id}
                      label={`Activar ${lower(offer.snapshot.labels.agreement)}`}
                    />
                  )}
                  {invoice ? (
                    <p className="notice">
                      Con factura: para anularlo, devuelve el pago, emite una
                      factura rectificativa y avisa al cliente. La aplicación no
                      cancela contratos con factura.
                    </p>
                  ) : payment?.provider === "stripe" ? (
                    <p className="notice">
                      Pagado con tarjeta: para anularlo, reembolsa primero el
                      pago desde el panel de Stripe. La aplicación no cancela
                      contratos cobrados.
                    </p>
                  ) : (
                    <ActionForm
                      intent="cancel"
                      id={id}
                      label="Cancelar antes de activar"
                    />
                  )}
                </>
              )}
            </>
          ) : (
            <p>
              Puedes consultar el estado, guardar el documento y hablar con el
              equipo desde aquí.
            </p>
          )}
          {user.role !== "customer" &&
            invoice &&
            !invoice.number &&
            (invoiceReachable ? (
              <>
                <p className="notice" role="status">
                  La factura está preparada y pendiente de emitir.
                  {invoice.lastError && ` Último intento: ${invoice.lastError}`}
                </p>
                <ActionForm
                  intent="issue-invoices"
                  label="Emitir facturas pendientes"
                  secondary
                />
              </>
            ) : (
              <p className="notice" role="status">
                Esta factura se preparó con otra configuración de facturación y
                no se emitirá con la actual.
              </p>
            ))}
          <Link className="text-link" href={`${base}/requests/${request.id}`}>
            Ver {lower(nouns.request)} original ↗
          </Link>
          <hr className="divider" />
          <h3>Habla con el equipo</h3>
          <p className="muted">
            La conversación conservará la referencia {agreement.reference}.
          </p>
          <Link
            className="button secondary"
            href={`${base}/messages/new?agreement=${id}`}
          >
            Hacer una consulta
          </Link>
          <Link
            className="text-link"
            href={`${base}/messages/new?agreement=${id}&kind=claim`}
          >
            Comunicar {lower(offer.snapshot.labels.case)} →
          </Link>
        </aside>
      </div>
    </>
  );
}
export { CaseDetail } from "./case-detail";
