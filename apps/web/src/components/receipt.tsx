import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeading } from "@quilla/ui";
import { money, paymentMethodLabel } from "@quilla/domain";
import { actor, operations, read } from "../server/container";
import { PrintButton } from "./action-form";
import { dateLabel } from "./format";

/** The receipt of the payment recorded for an agreement. It only reads what
 * the agreement screen already reads, so access follows the same rules. */
export async function ReceiptDetail({
  id,
  base,
}: {
  id: string;
  base: string;
}) {
  const user = await actor();
  const { agreement, request, offer, payment } = read(() =>
    operations.agreement(user, id),
  );
  if (!payment) notFound();
  const paidAt = new Date(payment.createdAt).toLocaleString("es-ES", {
    timeZone: "Europe/Madrid",
  });
  return (
    <>
      <nav className="resource-navigation" aria-label="Contexto">
        <Link href={`${base}/agreements/${agreement.id}`}>
          ← {agreement.reference}
        </Link>
      </nav>
      <PageHeading
        eyebrow={`${agreement.reference} / Recibo`}
        title="Recibo de pago"
        description="Guárdalo o imprímelo desde el botón."
        action={<PrintButton />}
      />
      <article className="document" aria-label="Recibo de pago">
        <header className="document-header">
          <p className="eyebrow">{offer.brandSnapshot.name}</p>
          <h2>Recibo de pago</h2>
          <span className="mono">{agreement.reference}</span>
        </header>
        <dl className="facts">
          <div className="fact">
            <dt>Cliente</dt>
            <dd>{request.customerName}</dd>
          </div>
          <div className="fact">
            <dt>Referencia de la póliza</dt>
            <dd className="mono">{agreement.reference}</dd>
          </div>
          <div className="fact">
            <dt>Periodo (ambos días incluidos)</dt>
            <dd>
              {dateLabel(agreement.startsOn)} — {dateLabel(agreement.endsOn)}
            </dd>
          </div>
          <div className="fact">
            <dt>Concepto</dt>
            <dd>
              {offer.snapshot.labels.agreement} · {offer.snapshot.name}
            </dd>
          </div>
          <div className="fact">
            <dt>Importe</dt>
            <dd className="mono">
              {money(payment.amountMinor, payment.currency)}
            </dd>
          </div>
          <div className="fact">
            <dt>Fecha del pago</dt>
            <dd>{paidAt} (Madrid)</dd>
          </div>
          <div className="fact">
            <dt>Forma de pago</dt>
            <dd>{paymentMethodLabel(payment.provider)}</dd>
          </div>
          <div className="fact">
            <dt>Referencia del pago</dt>
            <dd className="mono">{payment.id.slice(0, 8).toUpperCase()}</dd>
          </div>
        </dl>
        <p className="notice">
          Documento de ejemplo sin validez fiscal ni como justificante de pago.
        </p>
      </article>
    </>
  );
}
