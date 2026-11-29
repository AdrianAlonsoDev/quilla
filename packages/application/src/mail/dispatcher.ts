import type { OperationsPort } from "../ports";
import { renderNoticeEmail } from "./template";
import { senderFor, type MailEnvironment, type MailProvider } from "./provider";

type Repo = Pick<
  OperationsPort,
  "brand" | "pendingNotices" | "markNoticeSent" | "markNoticeFailed"
>;
export interface DispatchResult {
  sent: number;
  failed: number;
  /** The most recent provider error, for the team to read. */
  error?: string;
}

/** Sends the notices the business has prepared. The network is only touched
 * here, after the transaction that created a notice has committed. A notice
 * the provider does not accept stays pending with the error beside it. */
export class NoticeDispatcher {
  private queue: Promise<unknown> = Promise.resolve();
  constructor(
    private readonly repo: Repo,
    readonly provider: MailProvider,
    private readonly env: MailEnvironment = {},
    private readonly clock: () => Date = () => new Date(),
  ) {}
  /** Runs one at a time, so two triggers cannot deliver the same notice twice. */
  sendPending(workspaceId: string): Promise<DispatchResult> {
    const run = this.queue.then(() => this.deliver(workspaceId));
    this.queue = run.catch(() => undefined);
    return run;
  }
  private async deliver(workspaceId: string): Promise<DispatchResult> {
    const result: DispatchResult = { sent: 0, failed: 0 };
    const pending = this.repo.pendingNotices(workspaceId);
    if (!pending.length) return result;
    const brand = this.repo.brand(workspaceId);
    const from = senderFor(this.env, brand.name);
    for (const notice of pending) {
      try {
        const { html, text } = renderNoticeEmail({
          brandName: brand.name,
          accent: brand.accent,
          subject: notice.subject,
          body: notice.body,
        });
        await this.provider.send({
          from,
          to: notice.recipient,
          subject: notice.subject,
          text,
          html,
          idempotencyKey: notice.id,
        });
      } catch (error) {
        const message =
          error instanceof Error && error.message
            ? error.message
            : "No se pudo enviar el aviso.";
        this.repo.markNoticeFailed(workspaceId, notice.id, message);
        result.failed += 1;
        result.error = message;
        continue;
      }
      this.repo.markNoticeSent(
        workspaceId,
        notice.id,
        this.clock().toISOString(),
      );
      result.sent += 1;
    }
    return result;
  }
}
