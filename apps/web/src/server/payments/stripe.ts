import "server-only";
import Stripe from "stripe";
import { DomainError } from "@quilla/domain";
import type { PaymentsConfig } from "@quilla/application";
import {
  checkoutIdempotencyKey,
  checkoutParams,
  type CheckoutDetails,
} from "./checkout";

type StripeConfig = Extract<PaymentsConfig, { provider: "stripe" }>;

export function createStripe(config: StripeConfig) {
  const client = new Stripe(config.secretKey, { maxNetworkRetries: 2 });
  return {
    /** Verifies the signature over the raw body; throws when it does not match. */
    verifyEvent(rawBody: string, signature: string) {
      return client.webhooks.constructEvent(
        rawBody,
        signature,
        config.webhookSecret,
      );
    },
    /** Opens a Checkout session and returns the URL to send the customer to. */
    async checkout(details: CheckoutDetails) {
      const session = await client.checkout.sessions.create(
        checkoutParams(config.publicUrl, details),
        {
          idempotencyKey: checkoutIdempotencyKey(
            details.agreementId,
            new Date(),
          ),
        },
      );
      if (!session.url)
        throw new DomainError("Stripe no ha devuelto la página de pago.");
      return session.url;
    },
  };
}
export type StripeGateway = ReturnType<typeof createStripe>;
