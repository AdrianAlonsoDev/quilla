import type { OperationsPort } from "../ports";
import type { InvoicingProvider } from "./provider";

type Repo = Pick<
  OperationsPort,
  "pendingInvoices" | "markInvoiceIssued" | "markInvoiceFailed"
>;
export interface InvoiceDispatchResult {
  issued: number;
  failed: number;
  /** The most recent provider error, for the team to read. */
  error?: string;
}

const fallbackError = "No se pudo emitir la factura.";

/** Issues the invoices prepared with each payment. The network is only touched
 * here, after the transaction that prepared an invoice has committed. An
 * invoice the provider does not issue stays pending with the error beside it,
 * and the next run tries it again. */
export class InvoiceDispatcher {
  private queue: Promise<unknown> = Promise.resolve();
  constructor(
    private readonly repo: Repo,
    readonly provider: InvoicingProvider,
    private readonly clock: () => Date = () => new Date(),
  ) {}
  /** Runs one at a time, so two triggers cannot issue the same invoice twice. */
  issuePending(workspaceId: string): Promise<InvoiceDispatchResult> {
    const run = this.queue.then(() => this.issue(workspaceId));
    this.queue = run.catch(() => undefined);
    return run;
  }
  private async issue(workspaceId: string): Promise<InvoiceDispatchResult> {
    const result: InvoiceDispatchResult = { issued: 0, failed: 0 };
    for (const invoice of this.repo.pendingInvoices(workspaceId)) {
      let issued;
      try {
        issued = await this.provider.issue(invoice);
      } catch (error) {
        const message =
          error instanceof Error && error.message
            ? error.message
            : fallbackError;
        this.repo.markInvoiceFailed(workspaceId, invoice.id, message);
        result.failed += 1;
        result.error = message;
        continue;
      }
      this.repo.markInvoiceIssued(
        workspaceId,
        invoice.id,
        issued,
        this.clock().toISOString(),
      );
      result.issued += 1;
    }
    return result;
  }
}
