import "server-only";
import { BeeL, type RequestOptions } from "@beel_es/sdk";
import type { InvoicingConfig, InvoicingProvider } from "@quilla/application";
import { explainFailure, invoiceBody, issuedInvoice } from "./beel-invoice";

type BeeLConfig = Extract<InvoicingConfig, { provider: "beel" }>;

/** Covers the SDK's own retries too, so a call that never answers cannot hang
 * the dispatcher; the invoice stays pending and the next run tries again. */
const requestOptions: RequestOptions = { timeoutMs: 20_000 };

/** Issues each invoice through the official SDK. `createOnce` looks the agreement
 * up by its reference first and, after a lost response, returns the invoice that
 * does exist: retrying never issues a second one. */
export function beelInvoicing(config: BeeLConfig): InvoicingProvider {
  const { invoices } = new BeeL({ apiKey: config.apiKey }).company(
    config.companyId,
  );
  return {
    name: "beel",
    environment: config.environment,
    async issue(invoice) {
      let found;
      try {
        found = await invoices.createOnce(
          invoiceBody(invoice, config.vatRate),
          undefined,
          requestOptions,
        );
      } catch (error) {
        throw explainFailure(error, "emitir la factura");
      }
      return issuedInvoice(found);
    },
    async pdfUrl(providerId) {
      try {
        return (await invoices.getPdf(providerId, requestOptions)).download_url;
      } catch (error) {
        throw explainFailure(error, "preparar el PDF de la factura");
      }
    },
  };
}
