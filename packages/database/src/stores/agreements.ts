import {
  type Actor,
  type RequestRecord,
  type Offer,
  type Agreement,
  type Payment,
} from "@quilla/domain";
import type { Database } from "../connection";

import { newId, reference, agreementSelect } from "./shared";
const paymentSelect =
  "SELECT id,agreement_id AS agreementId,amount_minor AS amountMinor,currency,status,provider,checkout_session_id AS checkoutSessionId,created_at AS createdAt FROM payments";
export class AgreementStore {
  constructor(readonly db: Database) {}
  agreements(actor: Actor): Agreement[] {
    return this.db.all<Agreement>(
      `${agreementSelect} WHERE workspace_id=? ${actor.role === "customer" ? "AND customer_id=?" : ""} ORDER BY created_at DESC`,
      ...[
        actor.workspaceId,
        ...(actor.role === "customer" ? [actor.customerId!] : []),
      ],
    );
  }
  agreement(workspaceId: string, id: string) {
    return this.db.one<Agreement>(
      `${agreementSelect} WHERE workspace_id=? AND id=?`,
      workspaceId,
      id,
    );
  }
  agreementForOffer(workspaceId: string, offerId: string) {
    return this.db.one<Agreement>(
      `${agreementSelect} WHERE workspace_id=? AND offer_id=?`,
      workspaceId,
      offerId,
    );
  }
  insertAgreement(
    actor: Actor,
    request: RequestRecord,
    offer: Offer,
    term: { start: string; end: string },
    now: string,
  ) {
    const id = newId();
    this.db.run(
      "INSERT INTO agreements VALUES(?,?,?,?,?,?,'pending',?,?,NULL,?)",
      id,
      reference("AGR"),
      actor.workspaceId,
      request.id,
      offer.id,
      request.customerId,
      term.start,
      term.end,
      now,
    );
    return id;
  }
  cancel(workspaceId: string, id: string) {
    this.db.run(
      "UPDATE agreements SET status='cancelled' WHERE workspace_id=? AND id=? AND status='pending'",
      workspaceId,
      id,
    );
  }
  activate(workspaceId: string, id: string, now: string) {
    this.db.run(
      "UPDATE agreements SET status='active',activated_at=? WHERE workspace_id=? AND id=? AND status='pending'",
      now,
      workspaceId,
      id,
    );
  }
  insertPayment(
    workspaceId: string,
    agreementId: string,
    offer: Offer,
    now: string,
  ) {
    this.db.run(
      "INSERT INTO payments(id,event_key,workspace_id,agreement_id,amount_minor,currency,status,provider,created_at) VALUES(?,?,?,?,?,?,'succeeded','demo',?)",
      newId(),
      `demo:${offer.id}`,
      workspaceId,
      agreementId,
      offer.amountMinor,
      offer.currency,
      now,
    );
  }
  /** A payment collected by an external provider. `eventKey` is the provider's
   * event id, so a redelivered event cannot be recorded twice. */
  insertProviderPayment(
    workspaceId: string,
    payment: {
      agreementId: string;
      provider: "stripe";
      eventKey: string;
      checkoutSessionId: string;
      amountMinor: number;
      currency: string;
    },
    now: string,
  ) {
    this.db.run(
      "INSERT INTO payments(id,event_key,workspace_id,agreement_id,amount_minor,currency,status,provider,checkout_session_id,created_at) VALUES(?,?,?,?,?,?,'succeeded',?,?,?)",
      newId(),
      `${payment.provider}:${payment.eventKey}`,
      workspaceId,
      payment.agreementId,
      payment.amountMinor,
      payment.currency,
      payment.provider,
      payment.checkoutSessionId,
      now,
    );
  }
  paymentForEvent(workspaceId: string, provider: "stripe", eventKey: string) {
    return this.db.one<Payment>(
      `${paymentSelect} WHERE workspace_id=? AND event_key=?`,
      workspaceId,
      `${provider}:${eventKey}`,
    );
  }
  payment(workspaceId: string, agreementId: string) {
    return this.db.one<Payment>(
      `${paymentSelect} WHERE workspace_id=? AND agreement_id=?`,
      workspaceId,
      agreementId,
    );
  }
}
