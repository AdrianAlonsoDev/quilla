import type { Invoice } from "@quilla/domain";
import type { InvoicingEnvironment } from "./config";

export interface IssuedInvoice {
  /** The provider's own id, to fetch the PDF later. */
  providerId: string;
  /** The fiscal number the provider assigned, such as `F-2030/0001`. */
  number: string;
}

/** An invoicing provider turns one prepared invoice into an issued one. Calling
 * it again for the same invoice must be safe: a retry after a lost response
 * returns the invoice already issued, never a second one. It throws when the
 * invoice could not be issued. */
export interface InvoicingProvider {
  readonly name: string;
  /** Only invoices prepared in this environment are issued through it. */
  readonly environment: InvoicingEnvironment;
  issue(invoice: Invoice): Promise<IssuedInvoice>;
  /** A short-lived link to an issued invoice's PDF. */
  pdfUrl(providerId: string): Promise<string>;
}

/** A provider that cannot work (bad configuration) keeps every invoice pending
 * and explains why on the agreement page instead of stopping the application. */
export function unavailableInvoicing(
  name: string,
  environment: InvoicingEnvironment,
  reason: string,
): InvoicingProvider {
  const refuse = async (): Promise<never> => {
    throw new Error(reason);
  };
  return { name, environment, issue: refuse, pdfUrl: refuse };
}
