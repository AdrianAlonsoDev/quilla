import {
  businessDate,
  type Agreement,
  type Actor,
  type CaseRecord,
} from "@quilla/domain";
import type { OperationsPort, PaymentPort } from "../ports";
import type { InvoicingEnvironment } from "../invoicing/config";
export function operationContext(
  repo: OperationsPort,
  clock: () => Date,
  payments: PaymentPort,
  /** Where a paid agreement's invoice is prepared; undefined issues none (the default). */
  invoicing: InvoicingEnvironment | undefined,
) {
  const now = () => clock().toISOString();
  const today = () => businessDate(clock());
  function effective(a: Agreement): Agreement {
    if (a.status !== "active") return a;
    if (a.endsOn < today()) return { ...a, status: "ended" };
    if (a.startsOn > today()) return { ...a, status: "scheduled" };
    return a;
  }
  function visibleCase<T extends CaseRecord>(actor: Actor, record: T): T {
    return actor.role === "customer"
      ? {
          ...record,
          assignedTo: null,
          estimatedMinor: null,
          approvedMinor:
            record.status === "approved" ? record.approvedMinor : null,
        }
      : record;
  }
  return { repo, payments, invoicing, now, today, effective, visibleCase };
}
export type OperationContext = ReturnType<typeof operationContext>;

/** Each use case declares the persistence operations and helpers it is allowed to use. */
export type UseCaseContext<
  Queries extends keyof OperationsPort,
  Helpers extends Exclude<keyof OperationContext, "repo"> = never,
> = Pick<OperationContext, Helpers> & { repo: Pick<OperationsPort, Queries> };
