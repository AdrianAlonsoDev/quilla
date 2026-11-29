import "server-only";
import { BeeL, BeeLApiError, type RequestOptions } from "@beel_es/sdk";
import type { InvoicingConfig, InvoicingProvider } from "@quilla/application";
import { DomainError } from "@quilla/domain";
import { invoiceBody } from "./beel-invoice";

type BeeLConfig = Extract<InvoicingConfig, { provider: "beel" }>;

/** Covers the SDK's own retries too, so a call that never answers cannot hang
 * the dispatcher; the invoice stays pending and the next run tries again. */
const requestOptions: RequestOptions = { timeoutMs: 20_000 };

/** Turns a failure into a sentence the team can act on from the agreement page. */
function explain(error: unknown, action: string): Error {
  if (error instanceof DomainError) return error;
  if (error instanceof BeeLApiError)
    return new Error(
      `BeeL. no ha podido ${action} (${error.statusCode} ${error.apiCode}): ${error.message}`,
    );
  return new Error(
    `No se pudo contactar con BeeL. para ${action}. Inténtalo de nuevo.`,
  );
}

/** Issues each invoice through the official SDK. `createOnce` looks the agreement
 * up by its reference first and, after a lost response, returns the invoice that
 * does exist: retrying never issues a second one. */
export function beelInvoicing(config: BeeLConfig): InvoicingProvider {
  const { invoices } = new BeeL({ apiKey: config.apiKey }).company(
    config.companyId,
  );
  return {
    name: "beel",
    async issue(invoice) {
      let issued;
      try {
        issued = await invoices.createOnce(
          invoiceBody(invoice, config.vatRate),
          undefined,
          requestOptions,
        );
      } catch (error) {
        throw explain(error, "emitir la factura");
      }
      // The reference can hold an invoice someone changed by hand in BeeL.
      if (issued.status === "VOIDED")
        throw new Error(
          "La factura de este contrato está anulada en BeeL.: revísala allí.",
        );
      if (!issued.invoice_number)
        throw new Error(
          `La factura de este contrato está en BeeL. sin emitir (${issued.status}): emítela allí y vuelve a intentarlo.`,
        );
      return { providerId: issued.id, number: issued.invoice_number };
    },
    async pdfUrl(providerId) {
      try {
        return (await invoices.getPdf(providerId, requestOptions)).download_url;
      } catch (error) {
        throw explain(error, "preparar el PDF de la factura");
      }
    },
  };
}
