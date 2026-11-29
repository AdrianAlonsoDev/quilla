/** Pure parts of the Stripe Checkout flow, kept free of `server-only` and of the
 * Stripe client so they can be unit-tested without a network. */
export type CheckoutDetails = {
  workspaceId: string;
  agreementId: string;
  offerId: string;
  reference: string;
  amountMinor: number;
  currency: string;
  productName: string;
  customerEmail: string;
};

/** Metadata keys Quilla puts on every session; the webhook reads them back. */
export const metadataKeys = {
  workspace: "quilla_workspace_id",
  agreement: "quilla_agreement_id",
  offer: "quilla_offer_id",
} as const;

/** The session is built only from the accepted offer's stored values; nothing the
 * browser sends can change the amount. */
export function checkoutParams(publicUrl: string, details: CheckoutDetails) {
  const metadata = {
    [metadataKeys.workspace]: details.workspaceId,
    [metadataKeys.agreement]: details.agreementId,
    [metadataKeys.offer]: details.offerId,
  };
  const agreementPage = `${publicUrl}/portal/agreements/${details.agreementId}`;
  return {
    mode: "payment" as const,
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: details.currency.toLowerCase(),
          unit_amount: details.amountMinor,
          product_data: {
            name: `${details.productName} · ${details.reference}`,
          },
        },
      },
    ],
    metadata,
    payment_intent_data: { metadata },
    client_reference_id: details.agreementId,
    ...(details.customerEmail ? { customer_email: details.customerEmail } : {}),
    success_url: `${agreementPage}?pago=ok`,
    cancel_url: `${agreementPage}?pago=cancelado`,
  };
}

/** Derived from the agreement, so a double click returns the same session. The hour
 * bucket lets a later retry open a fresh session once the old one has lapsed.
 * Deterministic parameters matter: Stripe rejects a reused key with new ones. */
export function checkoutIdempotencyKey(agreementId: string, now: Date) {
  return `quilla-checkout-${agreementId}-${Math.floor(now.getTime() / 3_600_000)}`;
}
