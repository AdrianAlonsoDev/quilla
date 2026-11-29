import { type Actor } from "@quilla/domain";

import { requireStaff } from "./access";
import type { UseCaseContext } from "./context";
type Context = UseCaseContext<
  "agreements" | "cases" | "offer" | "requests" | "outbox" | "payment",
  "effective" | "now" | "visibleCase"
>;

const collectedDays = 30;

export class Overview {
  constructor(private readonly context: Context) {}
  notices(actor: Actor) {
    requireStaff(actor);
    return this.context.repo.outbox(actor.workspaceId);
  }
  /** The business at a glance for the team's home. Collected money is what was
   * paid in the last 30 days for agreements that were not cancelled. */
  figures(actor: Actor) {
    requireStaff(actor);
    const agreements = this.context.repo
      .agreements(actor)
      .map((a) => this.context.effective(a));
    const since = new Date(
      Date.parse(this.context.now()) - collectedDays * 86_400_000,
    ).toISOString();
    let collectedMinor = 0;
    for (const agreement of agreements) {
      if (agreement.status === "cancelled") continue;
      const payment = this.context.repo.payment(
        actor.workspaceId,
        agreement.id,
      );
      if (payment && payment.createdAt >= since)
        collectedMinor += payment.amountMinor;
    }
    return {
      activeAgreements: agreements.filter((a) => a.status === "active").length,
      scheduledAgreements: agreements.filter((a) => a.status === "scheduled")
        .length,
      collectedMinor,
      collectedDays,
      openClaims: this.context.repo
        .cases(actor)
        .filter(
          (c) =>
            c.kind === "claim" &&
            !["approved", "rejected", "resolved"].includes(c.status),
        ).length,
    };
  }
  overview(actor: Actor) {
    return {
      requests: this.context.repo.requests(actor).map((r) => {
        const o = this.context.repo.offer(actor.workspaceId, r.id);
        return o?.status === "accepted" ||
          (o?.status === "sent" && o.expiresAt < this.context.now())
          ? { ...r, status: "closed" as const }
          : r;
      }),
      agreements: this.context.repo
        .agreements(actor)
        .map((a) => this.context.effective(a))
        .map((a) =>
          a.status === "pending" &&
          !this.context.repo.payment(actor.workspaceId, a.id)
            ? { ...a, awaitingPayment: true as const }
            : a,
        ),
      cases: this.context.repo
        .cases(actor)
        .map((c) => this.context.visibleCase(actor, c)),
    };
  }
}
