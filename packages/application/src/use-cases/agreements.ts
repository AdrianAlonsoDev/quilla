import { z } from "zod";
import {
  DomainError,
  termFor,
  type Actor,
  type Agreement,
  type Offer,
  type Payment,
} from "@quilla/domain";

import { idSchema, accessible, requireStaff } from "./access";
import type { UseCaseContext } from "./context";
type Context = UseCaseContext<
  | "acceptOffer"
  | "activate"
  | "agreement"
  | "agreementForOffer"
  | "audit"
  | "cancel"
  | "events"
  | "insertAgreement"
  | "insertProviderPayment"
  | "invoice"
  | "notify"
  | "offer"
  | "payment"
  | "paymentForEvent"
  | "queueInvoice"
  | "request"
  | "transaction",
  "effective" | "invoicing" | "now" | "payments" | "today"
>;

import type { Requests } from "./requests";

/** `2030-06-01` → `01/06/2030`, as the invoice line reads it. */
const dayLabel = (date: string) => date.split("-").reverse().join("/");
export class Agreements {
  constructor(
    private readonly context: Context,
    private readonly requests: Pick<Requests, "request">,
  ) {}
  acceptOffer(actor: Actor, input: unknown) {
    const data = z
      .object({
        requestId: idSchema,
        confirm: z.literal(true),
      })
      .strict()
      .parse(input);
    return this.context.repo.transaction(() => {
      const timestamp = this.context.now();
      const { request, offer } = this.requests.request(actor, data.requestId);
      if (request.customerId !== actor.customerId)
        throw new DomainError(
          "Solo el cliente que hizo la solicitud puede aceptar este presupuesto.",
          "FORBIDDEN",
        );
      if (!offer)
        throw new DomainError("Todavía no hay un presupuesto para aceptar.");
      const existing = this.context.repo.agreementForOffer(
        actor.workspaceId,
        offer.id,
      );
      if (existing) return existing.id; // A repeated click is a read of the committed result.
      if (offer.status !== "sent" || offer.expiresAt < timestamp)
        throw new DomainError(
          "Este presupuesto ha caducado o ya no está disponible.",
          "CONFLICT",
        );
      const term = termFor(offer.snapshot, offer.answers);
      if (term.start < this.context.today())
        throw new DomainError(
          "La fecha de inicio ya ha pasado. Envía otra solicitud con fechas actuales.",
        );
      this.context.repo.acceptOffer(actor.workspaceId, offer.id);
      const id = this.context.repo.insertAgreement(
        actor,
        request,
        offer,
        term,
        timestamp,
      );
      // With a card provider nothing is recorded here: the payment arrives later
      // from the provider's signed webhook, outside this transaction.
      const awaitingCard = this.context.payments.provider === "stripe";
      if (!awaitingCard) {
        this.context.payments.record(actor.workspaceId, id, offer, timestamp);
        this.queueInvoice(
          actor.workspaceId,
          this.context.repo.agreement(actor.workspaceId, id)!,
          offer,
          "demo",
          timestamp,
        );
      }
      this.context.repo.audit(
        actor,
        request.id,
        awaitingCard
          ? "Offer accepted · awaiting card payment"
          : "Offer accepted · simulated payment received",
        timestamp,
      );
      this.context.repo.audit(
        actor,
        id,
        "Agreement created · awaiting team activation",
        timestamp,
      );
      this.context.repo.notify(
        actor,
        request.customerId,
        awaitingCard
          ? "Tu contrato está pendiente de pago"
          : "Tu contrato está pendiente de activación",
        awaitingCard
          ? "Hemos registrado tu aceptación. Completa el pago con tarjeta desde tu contrato; cuando lo recibamos, el equipo lo revisará."
          : "Hemos registrado el pago simulado. El equipo revisará tu contrato. Esta demostración no realiza cobros ni contrata servicios reales.",
        timestamp,
      );
      return id;
    });
  }
  /** What the web layer needs to open a card checkout for a pending agreement.
   * Read-only: the network call to the provider happens outside any transaction. */
  checkoutDetails(actor: Actor, input: unknown) {
    const { agreementId } = z
      .object({ agreementId: idSchema })
      .strict()
      .parse(input);
    const { agreement, offer, payment } = this.agreement(actor, agreementId);
    if (agreement.customerId !== actor.customerId)
      throw new DomainError(
        "Solo el cliente de este contrato puede pagarlo.",
        "FORBIDDEN",
      );
    if (payment)
      throw new DomainError("Este contrato ya está pagado.", "CONFLICT");
    if (agreement.status !== "pending")
      throw new DomainError("Este contrato ya no admite pagos.", "CONFLICT");
    if (agreement.endsOn < this.context.today())
      throw new DomainError("El periodo ya ha terminado.");
    return {
      workspaceId: actor.workspaceId,
      agreementId: agreement.id,
      offerId: offer.id,
      reference: agreement.reference,
      amountMinor: offer.amountMinor,
      currency: offer.currency,
      productName: offer.snapshot.name,
      customerEmail: actor.email,
    };
  }
  /** Records a payment the provider reports as collected, from its verified
   * webhook. Idempotent per provider event; checks the amount, currency and
   * workspace against the accepted offer, never against what the event claims. */
  recordProviderPayment(input: unknown) {
    const data = z
      .object({
        provider: z.literal("stripe"),
        workspaceId: idSchema,
        agreementId: idSchema,
        offerId: idSchema,
        eventId: idSchema,
        sessionId: idSchema,
        amountMinor: z.number().int().min(0),
        currency: z.string().min(3).max(3),
      })
      .strict()
      .parse(input);
    // Fixed internal identity: never built from request data.
    const system: Actor = {
      userId: `system:${data.provider}`,
      workspaceId: data.workspaceId,
      role: "staff",
      customerId: null,
      name: "Stripe",
      email: "",
    };
    return this.context.repo.transaction(
      (): "recorded" | "duplicate" | "already_paid" => {
        const timestamp = this.context.now();
        if (
          this.context.repo.paymentForEvent(
            data.workspaceId,
            data.provider,
            data.eventId,
          )
        )
          return "duplicate";
        const agreement = this.context.repo.agreement(
          data.workspaceId,
          data.agreementId,
        );
        if (!agreement || agreement.offerId !== data.offerId)
          throw new DomainError(
            "El pago no corresponde a ningún contrato de este negocio.",
            "NOT_FOUND",
          );
        const request = this.context.repo.request(
          data.workspaceId,
          agreement.requestId,
        );
        const offer =
          request && this.context.repo.offer(data.workspaceId, request.id);
        if (!request || !offer || offer.id !== agreement.offerId)
          throw new DomainError(
            "El pago no corresponde a ningún presupuesto de este negocio.",
            "NOT_FOUND",
          );
        if (
          data.amountMinor !== offer.amountMinor ||
          data.currency.toUpperCase() !== offer.currency.toUpperCase()
        )
          throw new DomainError(
            "El importe o la moneda del pago no coinciden con el presupuesto aceptado.",
            "CONFLICT",
          );
        if (this.context.repo.payment(data.workspaceId, agreement.id)) {
          // A second paid session for the same agreement (a retry that was also
          // completed). Keep the first payment and flag the team to refund.
          this.context.repo.audit(
            system,
            agreement.id,
            `Duplicate card payment received · refund it from the Stripe dashboard (session ${data.sessionId})`,
            timestamp,
          );
          return "already_paid";
        }
        this.context.repo.insertProviderPayment(
          data.workspaceId,
          {
            agreementId: agreement.id,
            provider: data.provider,
            eventKey: data.eventId,
            checkoutSessionId: data.sessionId,
            amountMinor: data.amountMinor,
            currency: offer.currency,
          },
          timestamp,
        );
        if (agreement.status === "cancelled") {
          this.context.repo.audit(
            system,
            agreement.id,
            `Card payment received for a cancelled agreement · refund it from the Stripe dashboard (session ${data.sessionId})`,
            timestamp,
          );
          return "recorded";
        }
        this.queueInvoice(
          data.workspaceId,
          agreement,
          offer,
          data.provider,
          timestamp,
        );
        this.context.repo.audit(
          system,
          agreement.id,
          "Card payment received · awaiting team activation",
          timestamp,
        );
        this.context.repo.notify(
          system,
          agreement.customerId,
          "Pago recibido",
          `Hemos recibido el pago de tu contrato ${agreement.reference}. El equipo lo revisará y confirmará su activación.`,
          timestamp,
        );
        return "recorded";
      },
    );
  }
  /** Prepares the invoice of the payment just recorded, inside its transaction,
   * so the invoice commits with the payment or not at all. The line is built
   * from the accepted offer: what was contracted, its reference and its period.
   * A simulated payment collected no money, so a live provider never invoices it. */
  private queueInvoice(
    workspaceId: string,
    agreement: Agreement,
    offer: Offer,
    collectedBy: Payment["provider"],
    now: string,
  ) {
    const environment = this.context.invoicing;
    if (!environment || (environment === "live" && collectedBy === "demo"))
      return;
    this.context.repo.queueInvoice(
      workspaceId,
      {
        agreementId: agreement.id,
        environment,
        description: `${offer.snapshot.name} · ${agreement.reference} · del ${dayLabel(agreement.startsOn)} al ${dayLabel(agreement.endsOn)}`,
        amountMinor: offer.amountMinor,
        currency: offer.currency,
      },
      now,
    );
  }
  agreement(actor: Actor, id: string) {
    const agreement = accessible(
      actor,
      this.context.repo.agreement(actor.workspaceId, idSchema.parse(id)),
    );
    const request = this.context.repo.request(
      actor.workspaceId,
      agreement.requestId,
    )!;
    const offer = this.context.repo.offer(actor.workspaceId, request.id)!;
    return {
      agreement: this.context.effective(agreement),
      request,
      offer,
      payment: this.context.repo.payment(actor.workspaceId, agreement.id),
      invoice: this.context.repo.invoice(actor.workspaceId, agreement.id),
      events: this.context.repo.events(actor.workspaceId, agreement.id),
    };
  }
  activate(actor: Actor, id: string) {
    requireStaff(actor);
    return this.context.repo.transaction(() => {
      const { agreement, payment } = this.agreement(actor, id);
      if (agreement.status !== "pending" || !payment)
        throw new DomainError(
          "Solo se puede activar un contrato pagado y pendiente de revisión.",
          "CONFLICT",
        );
      if (agreement.endsOn < this.context.today())
        throw new DomainError("El periodo ya ha terminado.");
      this.context.repo.activate(
        actor.workspaceId,
        agreement.id,
        this.context.now(),
      );
      this.context.repo.audit(
        actor,
        agreement.id,
        "Team approved activation",
        this.context.now(),
      );
    });
  }
  cancel(actor: Actor, id: string) {
    requireStaff(actor);
    this.context.repo.transaction(() => {
      const { agreement, payment, invoice } = this.agreement(actor, id);
      if (agreement.status !== "pending")
        throw new DomainError(
          "Solo se puede cancelar un contrato pendiente de activación.",
          "CONFLICT",
        );
      if (invoice)
        throw new DomainError(
          "Este contrato ya tiene factura y una factura no se borra. Para anularlo, devuelve el pago, emite una factura rectificativa y avisa al cliente.",
          "CONFLICT",
        );
      if (payment?.provider === "stripe")
        throw new DomainError(
          "Este contrato se pagó con tarjeta a través de Stripe. Reembolsa primero el pago desde el panel de Stripe, avisa al cliente y deja el contrato como está: la app no cancela contratos cobrados.",
          "CONFLICT",
        );
      this.context.repo.cancel(actor.workspaceId, agreement.id);
      this.context.repo.audit(
        actor,
        agreement.id,
        "Pending agreement cancelled · demo payment retained in the audit trail",
        this.context.now(),
      );
    });
  }
}
