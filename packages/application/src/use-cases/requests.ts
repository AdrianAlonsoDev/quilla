import { z } from "zod";
import {
  DomainError,
  DuplicateSubmissionError,
  calculatePrice,
  validateAnswers,
  type Actor,
} from "@quilla/domain";

import { idSchema, accessible, requireStaff } from "./access";
import type { UseCaseContext } from "./context";
type Context = UseCaseContext<
  | "agreementForOffer"
  | "audit"
  | "customer"
  | "events"
  | "insertOffer"
  | "insertRequest"
  | "notify"
  | "offer"
  | "product"
  | "request"
  | "requestForSubmission"
  | "transaction",
  "effective" | "now" | "today"
>;

export class Requests {
  constructor(private readonly context: Context) {}
  request(actor: Actor, id: string) {
    const request = accessible(
      actor,
      this.context.repo.request(actor.workspaceId, idSchema.parse(id)),
    );
    const offer = this.context.repo.offer(actor.workspaceId, request.id);
    const effectiveOffer =
      offer && offer.status === "sent" && offer.expiresAt < this.context.now()
        ? { ...offer, status: "expired" as const }
        : offer;
    const customer = this.context.repo.customer(
      actor.workspaceId,
      request.customerId,
    );
    return {
      request:
        effectiveOffer?.status === "accepted" ||
        effectiveOffer?.status === "expired"
          ? { ...request, status: "closed" as const }
          : request,
      product: this.context.repo.product(
        actor.workspaceId,
        request.productId,
        request.productVersion,
      ),
      offer: effectiveOffer,
      agreement: offer
        ? (() => {
            const a = this.context.repo.agreementForOffer(
              actor.workspaceId,
              offer.id,
            );
            return a ? this.context.effective(a) : undefined;
          })()
        : undefined,
      events: this.context.repo.events(actor.workspaceId, id),
      customer: customer
        ? {
            id: customer.id,
            name: customer.name,
            email: customer.email,
            company: customer.company,
          }
        : undefined,
    };
  }
  createRequest(actor: Actor, input: unknown) {
    const data = z
      .object({
        productId: idSchema,
        version: z.number().int().positive(),
        answers: z.unknown(),
        submissionId: z.string().uuid().optional(),
      })
      .strict()
      .parse(input);
    if (!actor.customerId)
      throw new DomainError(
        "Necesitas un perfil de cliente para solicitar un presupuesto.",
      );
    return this.context.repo.transaction(() => {
      const existing = data.submissionId
        ? this.context.repo.requestForSubmission(actor, data.submissionId)
        : undefined;
      if (existing) {
        const original = this.context.repo.product(
          actor.workspaceId,
          existing.productId,
          existing.productVersion,
        );
        if (
          existing.productId !== data.productId ||
          existing.productVersion !== data.version
        )
          throw new DuplicateSubmissionError(existing.id);
        let retried: ReturnType<typeof validateAnswers>;
        try {
          retried = validateAnswers(original.template, data.answers);
        } catch {
          throw new DuplicateSubmissionError(existing.id);
        }
        const canonical = (answers: Record<string, string | number>) =>
          JSON.stringify(
            Object.entries(answers).sort(([a], [b]) => a.localeCompare(b)),
          );
        if (canonical(retried) !== canonical(existing.answers))
          throw new DuplicateSubmissionError(existing.id);
        return existing.id;
      }
      const product = this.context.repo.product(
        actor.workspaceId,
        data.productId,
      );
      if (product.version !== data.version)
        throw new DomainError(
          "El producto ha cambiado. Recarga la página y revisa las nuevas condiciones antes de enviar.",
          "CONFLICT",
        );
      const answers = validateAnswers(product.template, data.answers);
      const price = calculatePrice(product.template, answers);
      if (price.start < this.context.today())
        throw new DomainError("Elige una fecha de inicio de hoy en adelante.");
      const now = this.context.now();
      const id = this.context.repo.insertRequest(
        actor,
        product,
        answers,
        now,
        data.submissionId,
      );
      this.context.repo.audit(actor, id, "Request submitted", now);
      if (price.amountMinor !== null) {
        const request = this.context.repo.request(actor.workspaceId, id)!;
        this.context.repo.insertOffer(
          actor,
          request,
          product.template,
          price.amountMinor,
          now,
        );
        this.context.repo.audit(
          actor,
          id,
          "Offer prepared from the published price rules",
          now,
        );
      }
      this.context.repo.notify(
        actor,
        actor.customerId!,
        "Tu solicitud está registrada",
        "Hemos registrado tu solicitud. Entra en tu área de cliente para consultar el siguiente paso. Esta notificación es local; no se ha enviado ningún correo.",
        now,
      );
      return id;
    });
  }
  prepareManualOffer(actor: Actor, input: unknown) {
    requireStaff(actor);
    const data = z
      .object({
        requestId: idSchema,
        amountMinor: z.number().int().min(1).max(100_000_000),
      })
      .strict()
      .parse(input);
    return this.context.repo.transaction(() => {
      const { request, product, offer } = this.request(actor, data.requestId);
      if (offer)
        throw new DomainError(
          "Esta solicitud ya tiene un presupuesto.",
          "CONFLICT",
        );
      if (product.template.pricing.kind !== "manual")
        throw new DomainError(
          "El precio de este producto se calcula con las tarifas publicadas.",
        );
      this.context.repo.insertOffer(
        actor,
        request,
        product.template,
        data.amountMinor,
        this.context.now(),
      );
      this.context.repo.audit(
        actor,
        request.id,
        "Team prepared a manual offer",
        this.context.now(),
      );
    });
  }
}
