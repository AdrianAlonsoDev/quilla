import { DomainError } from "@quilla/domain";
import type { Operations } from "@quilla/application";
import { metadataKeys } from "./checkout";

/** The part of a Stripe event Quilla reads. A structural type keeps this module
 * testable with a hand-built object, without the Stripe SDK or a network. */
export type StripeEventLike = {
  id: string;
  type: string;
  data: { object: object };
};
export type WebhookResult =
  | "recorded"
  | "duplicate"
  | "already_paid"
  | "ignored";

const handled = new Set([
  "checkout.session.completed",
  "checkout.session.async_payment_succeeded",
]);
const text = (value: unknown) => (typeof value === "string" ? value : "");

/** Maps a verified Stripe event to a recorded payment. Events that are not a
 * completed, paid Quilla checkout are acknowledged and ignored. A paid session whose
 * amount, currency or workspace disagrees with the stored offer throws, so the
 * response is an error and Stripe keeps the event visible as failed. */
export function handleStripeEvent(
  event: StripeEventLike,
  operations: Pick<Operations, "recordProviderPayment">,
): WebhookResult {
  if (!handled.has(event.type)) return "ignored";
  const session = event.data.object as Record<string, unknown>;
  const metadata = (session.metadata ?? {}) as Record<string, unknown>;
  const agreementId = text(metadata[metadataKeys.agreement]);
  // Sessions created outside Quilla (the same Stripe account may sell other things).
  if (!agreementId) return "ignored";
  if (session.payment_status !== "paid") return "ignored";
  if (typeof session.amount_total !== "number")
    throw new DomainError("El evento de pago no trae importe.");
  return operations.recordProviderPayment({
    provider: "stripe",
    workspaceId: text(metadata[metadataKeys.workspace]),
    agreementId,
    offerId: text(metadata[metadataKeys.offer]),
    eventId: event.id,
    sessionId: text(session.id),
    amountMinor: session.amount_total,
    currency: text(session.currency),
  });
}
