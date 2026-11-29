import Link from "next/link";
import {
  neutralVocabulary,
  type RequestRecord,
  type Agreement,
  type Vocabulary,
} from "@quilla/domain";
import { firstCustomerStep } from "./first-customer-model";
export function FirstCustomerGuide({
  requests,
  agreements,
  nouns = neutralVocabulary,
}: {
  requests: RequestRecord[];
  agreements: Agreement[];
  nouns?: Vocabulary;
}) {
  const { request, agreement, expired, step, body, title, href, action } =
    firstCustomerStep(requests, agreements, undefined, nouns.agreement);
  return (
    <section className="sheet stack first-customer-guide">
      <p className="eyebrow">
        {step?.actor === "Cliente" ? "Tu siguiente paso" : "Siguiente paso"}
      </p>
      <h2>{title}</h2>
      {step ? (
        <>
          <p>
            {agreement
              ? `${nouns.agreement} ${agreement.reference}. `
              : request
                ? `${nouns.request} ${request.reference}. `
                : ""}
            {body}
          </p>
          <p className="muted">{step.after}</p>
        </>
      ) : (
        <p>
          Elige lo que necesitas. Verás el precio antes de aceptar y podrás
          hablar con el equipo en el mismo expediente.
        </p>
      )}
      <div className="row">
        <Link className="button" href={href}>
          {action}
        </Link>
        {request && !expired && (
          <Link
            className="text-link"
            href={`/portal/new?product=${encodeURIComponent(request.productId)}`}
          >
            Pedir otro presupuesto
          </Link>
        )}
      </div>
    </section>
  );
}
