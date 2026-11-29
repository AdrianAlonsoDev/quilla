import "server-only";
import {
  environmentOf,
  invoicingConfig,
  InvoicingConfigError,
  unavailableInvoicing,
  type InvoicingProvider,
} from "@quilla/application";
import { beelInvoicing } from "./beel";

/** The invoicing provider chosen by INVOICING_PROVIDER, or undefined when the
 * installation issues no invoices (the default). Built once at server start. A
 * BeeL. configuration that fails validation still prepares every invoice and
 * keeps it pending with the reason: it never turns into "no invoices". */
export function invoicingProviderFromEnv(
  env: Record<string, string | undefined>,
): InvoicingProvider | undefined {
  try {
    const config = invoicingConfig(env);
    return config.provider === "beel" ? beelInvoicing(config) : undefined;
  } catch (error) {
    if (!(error instanceof InvoicingConfigError)) throw error;
    console.error(error.message);
    return unavailableInvoicing(
      "beel",
      environmentOf(env.BEEL_API_KEY),
      error.message,
    );
  }
}
