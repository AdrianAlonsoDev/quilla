import "server-only";
import { DomainError } from "@quilla/domain";
import {
  paymentsConfig,
  PaymentsConfigError,
  type PaymentPort,
} from "@quilla/application";
import type { CheckoutDetails } from "./checkout";
import { createStripe, type StripeGateway } from "./stripe";

/** What the web layer needs from the configured payment provider. Built once at
 * server start. Stripe mode that fails validation stays in Stripe mode and
 * refuses every payment action with the configuration error: it never turns
 * into the simulated payment. */
export type PaymentsRuntime = {
  provider: "demo" | "stripe";
  /** Payment port for `Operations`; undefined keeps the simulated default. */
  port: PaymentPort | undefined;
  /** Throws the configuration error, if any. */
  assertReady(): void;
  checkout(details: CheckoutDetails): Promise<string>;
  verifyEvent: StripeGateway["verifyEvent"];
};

const deferred: PaymentPort = {
  provider: "stripe",
  record() {
    throw new Error("Stripe payments are recorded by the webhook.");
  },
};

export function createPaymentsRuntime(
  env: Record<string, string | undefined>,
): PaymentsRuntime {
  const unavailable = (): never => {
    throw new DomainError("Los pagos con tarjeta no están activados.");
  };
  try {
    const config = paymentsConfig(env);
    if (config.provider === "demo")
      return {
        provider: "demo",
        port: undefined,
        assertReady() {},
        checkout: async () => unavailable(),
        verifyEvent: () => unavailable(),
      };
    const stripe = createStripe(config);
    return {
      provider: "stripe",
      port: deferred,
      assertReady() {},
      checkout: stripe.checkout,
      verifyEvent: stripe.verifyEvent,
    };
  } catch (error) {
    if (!(error instanceof PaymentsConfigError)) throw error;
    const failure = () => {
      throw new DomainError(error.message);
    };
    return {
      provider: "stripe",
      port: deferred,
      assertReady: failure,
      checkout: async () => failure(),
      verifyEvent: () => failure(),
    };
  }
}
