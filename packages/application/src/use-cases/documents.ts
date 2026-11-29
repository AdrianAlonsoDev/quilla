import { DomainError, type Actor } from "@quilla/domain";

import { idSchema } from "./access";
import type { UseCaseContext } from "./context";
type Context = UseCaseContext<
  | "audit"
  | "document"
  | "insertDocument"
  | "insertMessage"
  | "transaction"
  | "updateCase",
  "now"
>;

import type { Cases } from "./cases";
export class Documents {
  constructor(
    private readonly context: Context,
    private readonly cases: Pick<Cases, "case">,
  ) {}
  upload(
    actor: Actor,
    caseId: string,
    input: { name: string; mime: string; content: Uint8Array },
  ) {
    this.cases.case(actor, idSchema.parse(caseId));
    const allowed = [
      "text/plain",
      "application/pdf",
      "image/png",
      "image/jpeg",
    ];
    if (
      !allowed.includes(input.mime) ||
      input.content.byteLength < 1 ||
      input.content.byteLength > 5 * 1024 * 1024
    )
      throw new DomainError(
        "Elige un PDF, texto, PNG o JPEG de menos de 5 MB.",
      );
    const head = Array.from(input.content.slice(0, 8));
    const signatureOK =
      input.mime === "text/plain"
        ? !input.content.includes(0)
        : input.mime === "application/pdf"
          ? String.fromCharCode(...head.slice(0, 5)) === "%PDF-"
          : input.mime === "image/png"
            ? head.join() === "137,80,78,71,13,10,26,10"
            : head[0] === 255 && head[1] === 216 && head[2] === 255;
    if (!signatureOK)
      throw new DomainError(
        "El contenido del archivo no corresponde con su formato.",
      );
    const name =
      input.name.replace(/[^\p{L}\p{N} ._-]/gu, "_").slice(0, 120) ||
      "document";
    this.context.repo.transaction(() => {
      const { record } = this.cases.case(actor, caseId);
      this.context.repo.insertDocument(
        actor,
        caseId,
        { ...input, name },
        this.context.now(),
      );
      this.context.repo.insertMessage(
        actor,
        caseId,
        `Documento adjunto: ${name}`,
        "shared",
        this.context.now(),
      );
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
      this.context.repo.audit(
        actor,
        caseId,
        "Document added",
        this.context.now(),
      );
    });
  }
  download(actor: Actor, id: string) {
    const doc = this.context.repo.document(
      actor.workspaceId,
      idSchema.parse(id),
    );
    if (!doc)
      throw new DomainError("No encontramos ese documento.", "NOT_FOUND");
    this.cases.case(actor, doc.caseId);
    return doc;
  }
}
