import { z } from "zod";
import {
  DomainError,
  calendarDate,
  type Actor,
  type CaseRecord,
} from "@quilla/domain";

import { idSchema, accessible, requireStaff } from "./access";
import type { UseCaseContext } from "./context";
type Context = UseCaseContext<
  | "assignCase"
  | "audit"
  | "case"
  | "conversations"
  | "customer"
  | "documents"
  | "events"
  | "insertCase"
  | "insertMessage"
  | "markRead"
  | "messages"
  | "teamMembers"
  | "transaction"
  | "updateCase",
  "now" | "today" | "visibleCase"
>;

import type { Agreements } from "./agreements";
export class Cases {
  constructor(
    private readonly context: Context,
    private readonly agreements: Pick<Agreements, "agreement">,
  ) {}
  openCase(actor: Actor, input: unknown) {
    const data = z
      .object({
        agreementId: idSchema.nullable().optional(),
        customerId: idSchema.optional(),
        kind: z.enum(["claim", "question"]).default("claim"),
        incidentLocation: z.string().trim().max(200).default(""),
        incidentType: z.string().trim().max(100).default(""),
        title: z.string().trim().min(4).max(120),
        description: z.string().trim().min(10).max(5000),
        incidentDate: z.string(),
      })
      .strict()
      .parse(input);
    return this.context.repo.transaction(() => {
      const agreement = data.agreementId
        ? this.agreements.agreement(actor, data.agreementId).agreement
        : undefined;
      const customerId =
        agreement?.customerId ??
        (actor.role === "customer" ? actor.customerId : data.customerId);
      if (
        !customerId ||
        !this.context.repo.customer(actor.workspaceId, customerId)
      )
        throw new DomainError("Selecciona un cliente de este negocio.");
      const date = calendarDate(data.incidentDate);
      if (date > this.context.today())
        throw new DomainError(
          "La fecha del incidente no puede estar en el futuro.",
        );
      // Capture the report even after expiry. Eligibility is a separate team decision.
      const id = this.context.repo.insertCase(
        actor,
        customerId,
        agreement?.id ?? null,
        data,
        this.context.now(),
      );
      // The first message participates in the same unread/read protocol as replies.
      this.context.repo.insertMessage(
        actor,
        id,
        data.description,
        "shared",
        this.context.now(),
      );
      this.context.repo.audit(actor, id, "Case opened", this.context.now());
      return id;
    });
  }
  case(actor: Actor, id: string) {
    const record = accessible(
      actor,
      this.context.repo.case(actor.workspaceId, idSchema.parse(id)),
    );
    return {
      record: this.context.visibleCase(actor, record),
      messages: this.context.repo.messages(actor, id),
      documents: this.context.repo.documents(actor.workspaceId, id),
      events: this.context.repo
        .events(actor.workspaceId, id)
        .filter(
          (event) =>
            actor.role !== "customer" ||
            (!event.action.startsWith("Priority set to ") &&
              event.action !== "Responsable e importes actualizados"),
        )
        .map((event) =>
          actor.role === "customer" && event.action.startsWith("Case moved to ")
            ? { ...event, action: event.action.replace(/ · \w+ priority$/, "") }
            : event,
        ),
      agreement: record.agreementId
        ? this.agreements.agreement(actor, record.agreementId).agreement
        : null,
    };
  }
  postMessage(actor: Actor, input: unknown) {
    const data = z
      .object({
        caseId: idSchema,
        body: z.string().trim().min(1).max(5000),
        visibility: z.enum(["shared", "internal"]),
      })
      .strict()
      .parse(input);
    if (data.visibility === "internal" && actor.role === "customer")
      throw new DomainError(
        "Solo el equipo puede escribir notas internas.",
        "FORBIDDEN",
      );
    return this.context.repo.transaction(() => {
      const { record } = this.case(actor, data.caseId);
      this.context.repo.insertMessage(
        actor,
        data.caseId,
        data.body,
        data.visibility,
        this.context.now(),
      );
      // A reply is a shared business event. Personal read receipts never change the team's turn.
      if (
        actor.role === "customer" &&
        ["waiting", "resolved"].includes(record.status)
      ) {
        this.context.repo.updateCase(
          actor.workspaceId,
          record.id,
          "in_review",
          record.priority,
        );
        this.context.repo.audit(
          actor,
          record.id,
          "Customer replied · team review resumed",
          this.context.now(),
        );
      }
    });
  }
  updateCase(actor: Actor, input: unknown) {
    requireStaff(actor);
    const data = z
      .object({
        caseId: idSchema,
        status: z.enum([
          "open",
          "in_review",
          "waiting",
          "approved",
          "rejected",
          "resolved",
        ]),
        priority: z.enum(["low", "normal", "high", "urgent"]),
      })
      .strict()
      .parse(input);
    return this.context.repo.transaction(() => {
      const { record } = this.case(actor, data.caseId);
      if (
        record.kind === "question" &&
        ["approved", "rejected"].includes(data.status)
      )
        throw new DomainError(
          "Las consultas se cierran cuando quedan resueltas; no tienen una decisión de indemnización.",
        );
      const transitions: Record<CaseRecord["status"], CaseRecord["status"][]> =
        {
          open: ["open", "in_review"],
          in_review: [
            "in_review",
            "waiting",
            "approved",
            "rejected",
            "resolved",
          ],
          waiting: ["waiting", "in_review", "approved", "rejected", "resolved"],
          approved: ["approved", "resolved", "in_review"],
          rejected: ["rejected", "resolved", "in_review"],
          resolved: ["resolved", "in_review"],
        };
      if (!transitions[record.status].includes(data.status))
        throw new DomainError(
          "Pasa la incidencia a revisión antes de tomar esa decisión.",
        );
      this.context.repo.updateCase(
        actor.workspaceId,
        data.caseId,
        data.status,
        data.priority,
      );
      this.context.repo.audit(
        actor,
        record.id,
        record.status === data.status
          ? `Priority set to ${data.priority}`
          : `Case moved to ${data.status.replaceAll("_", " ")} · ${data.priority} priority`,
        this.context.now(),
      );
    });
  }
  conversations(actor: Actor) {
    return this.context.repo
      .conversations(actor)
      .map((c) => this.context.visibleCase(actor, c));
  }
  markRead(actor: Actor, caseId: string, sequence: number) {
    const { messages } = this.case(actor, idSchema.parse(caseId));
    if (
      !Number.isSafeInteger(sequence) ||
      sequence < 0 ||
      (sequence > 0 &&
        !messages.some(
          (m) => m.sequence === sequence && m.visibility === "shared",
        ))
    )
      throw new DomainError("El mensaje no está disponible.");
    this.context.repo.markRead(actor, caseId, sequence);
  }
  assignCase(actor: Actor, input: unknown) {
    requireStaff(actor);
    const amount = z.number().int().min(0).max(100_000_000).nullable();
    const data = z
      .object({
        caseId: idSchema,
        assignedTo: idSchema.nullable(),
        estimatedMinor: amount,
        approvedMinor: amount,
      })
      .strict()
      .parse(input);
    return this.context.repo.transaction(() => {
      this.case(actor, data.caseId);
      if (
        data.assignedTo &&
        !this.context.repo
          .teamMembers(actor.workspaceId)
          .some((m) => m.userId === data.assignedTo)
      )
        throw new DomainError(
          "El responsable debe pertenecer al equipo de este negocio.",
        );
      if (
        data.approvedMinor !== null &&
        data.estimatedMinor !== null &&
        data.approvedMinor > data.estimatedMinor
      )
        throw new DomainError(
          "El importe aprobado no puede superar la estimación.",
        );
      this.context.repo.assignCase(
        actor.workspaceId,
        data.caseId,
        data.assignedTo,
        data.estimatedMinor,
        data.approvedMinor,
      );
      this.context.repo.audit(
        actor,
        data.caseId,
        "Responsable e importes actualizados",
        this.context.now(),
      );
    });
  }
}
