/** Pure parts of the BeeL. invoice, kept free of `server-only` and of the SDK
 * client so they can be unit-tested without a network. */
import type { CreateInvoiceOnceRequest } from "@beel_es/sdk";
import type { VatRate } from "@quilla/application";
import { DomainError, type Invoice } from "@quilla/domain";

/** BeeL. takes every amount in euros (rule TAX-013). */
export const invoiceCurrency = "EUR";
/** VAT regime key 01: the general regime. */
const generalRegime = "01";
const centsPerEuro = 100;

/** A simplified invoice (a ticket): Quilla keeps no tax id or fiscal address for
 * its customers, so there is no recipient to identify. The line carries what the
 * customer paid, VAT included, and BeeL. works the base and the VAT backwards to
 * that exact total. `external_ref` is the agreement id: BeeL. keeps at most one
 * invoice per reference, which makes issuing it again safe. */
export function invoiceBody(
  invoice: Invoice,
  vatRate: VatRate,
): CreateInvoiceOnceRequest {
  if (invoice.currency.toUpperCase() !== invoiceCurrency)
    throw new DomainError(
      `BeeL. factura en euros y este contrato está en ${invoice.currency}.`,
    );
  return {
    type: "SIMPLIFIED",
    external_ref: invoice.agreementId,
    recipient: {},
    lines: [
      {
        description: invoice.description,
        quantity: 1,
        total_including_tax: invoice.amountMinor / centsPerEuro,
        main_tax: {
          type: "IVA",
          percentage: vatRate,
          regime_key: generalRegime,
        },
      },
    ],
    options: { issue_directly: true },
  };
}
