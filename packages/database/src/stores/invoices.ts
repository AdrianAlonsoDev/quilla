import type { Invoice } from "@quilla/domain";
import type { Database } from "../connection";

import { newId } from "./shared";
const maxErrorLength = 500;
const invoiceSelect =
  "SELECT id,agreement_id AS agreementId,environment,description,amount_minor AS amountMinor,currency,created_at AS createdAt,provider_id AS providerId,number,issued_at AS issuedAt,last_error AS lastError FROM invoices";
export class InvoiceStore {
  constructor(readonly db: Database) {}
  /** Called inside the transaction that records the payment, so the invoice
   * commits with it or not at all. One per agreement; the table rejects a second one. */
  queueInvoice(
    workspaceId: string,
    invoice: Pick<
      Invoice,
      "agreementId" | "environment" | "description" | "amountMinor" | "currency"
    >,
    now: string,
  ) {
    this.db.run(
      "INSERT INTO invoices(id,workspace_id,agreement_id,environment,description,amount_minor,currency,created_at) VALUES(?,?,?,?,?,?,?,?)",
      newId(),
      workspaceId,
      invoice.agreementId,
      invoice.environment,
      invoice.description,
      invoice.amountMinor,
      invoice.currency,
      now,
    );
  }
  invoice(workspaceId: string, agreementId: string) {
    return this.db.one<Invoice>(
      `${invoiceSelect} WHERE workspace_id=? AND agreement_id=?`,
      workspaceId,
      agreementId,
    );
  }
  /** Oldest first, so invoices are numbered in the order they were paid. */
  pendingInvoices(
    workspaceId: string,
    environment: Invoice["environment"],
    limit = 50,
  ) {
    return this.db.all<Invoice>(
      `${invoiceSelect} WHERE workspace_id=? AND environment=? AND issued_at IS NULL ORDER BY created_at ASC,rowid ASC LIMIT ?`,
      workspaceId,
      environment,
      limit,
    );
  }
  markInvoiceIssued(
    workspaceId: string,
    id: string,
    issued: { providerId: string; number: string },
    now: string,
  ) {
    this.db.run(
      "UPDATE invoices SET provider_id=?,number=?,issued_at=?,last_error=NULL WHERE workspace_id=? AND id=? AND issued_at IS NULL",
      issued.providerId,
      issued.number,
      now,
      workspaceId,
      id,
    );
  }
  markInvoiceFailed(workspaceId: string, id: string, error: string) {
    this.db.run(
      "UPDATE invoices SET last_error=? WHERE workspace_id=? AND id=? AND issued_at IS NULL",
      error.slice(0, maxErrorLength),
      workspaceId,
      id,
    );
  }
}
