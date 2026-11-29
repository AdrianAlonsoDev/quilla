import { z } from "zod";
import { DomainError, type Actor } from "@quilla/domain";

import { idSchema, requireStaff } from "./access";
import type { UseCaseContext } from "./context";
type Context = UseCaseContext<
  "audit" | "customer" | "customers" | "transaction" | "updateCustomer",
  "now"
>;

import type { Overview } from "./overview";
export class Customers {
  constructor(
    private readonly context: Context,
    private readonly overviewUseCase: Pick<Overview, "overview">,
  ) {}
  customers(actor: Actor) {
    requireStaff(actor);
    return this.context.repo.customers(actor);
  }
  customer(actor: Actor, id: string) {
    requireStaff(actor);
    const customer = this.context.repo.customer(
      actor.workspaceId,
      idSchema.parse(id),
    );
    if (!customer)
      throw new DomainError("No encontramos ese cliente.", "NOT_FOUND");
    const overview = this.overviewUseCase.overview(actor);
    return {
      customer,
      requests: overview.requests.filter((r) => r.customerId === id),
      agreements: overview.agreements.filter((a) => a.customerId === id),
      cases: overview.cases.filter((c) => c.customerId === id),
    };
  }
  updateCustomer(actor: Actor, input: unknown) {
    requireStaff(actor);
    const data = z
      .object({
        id: idSchema,
        company: z.string().trim().max(120),
        notes: z.string().trim().max(5000),
      })
      .strict()
      .parse(input);
    this.context.repo.transaction(() => {
      if (!this.context.repo.customer(actor.workspaceId, data.id))
        throw new DomainError("No encontramos ese cliente.", "NOT_FOUND");
      this.context.repo.updateCustomer(
        actor.workspaceId,
        data.id,
        data.notes,
        data.company,
      );
      this.context.repo.audit(
        actor,
        data.id,
        "Customer notes updated",
        this.context.now(),
      );
    });
  }
}
