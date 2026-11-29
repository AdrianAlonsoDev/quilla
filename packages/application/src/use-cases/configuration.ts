import { z } from "zod";
import {
  DomainError,
  validateTemplate,
  type Actor,
  type Brand,
} from "@quilla/domain";

import { idSchema, requireOwner } from "./access";
import type { UseCaseContext } from "./context";
type Context = UseCaseContext<
  | "audit"
  | "discardDraft"
  | "draft"
  | "drafts"
  | "insertDraft"
  | "insertProduct"
  | "markPublished"
  | "products"
  | "saveBrand"
  | "transaction"
  | "updateDraft",
  "now"
>;

export class Configuration {
  constructor(private readonly context: Context) {}
  saveBrand(actor: Actor, input: unknown) {
    requireOwner(actor);
    const brand = z
      .object({
        name: z.string().trim().min(2).max(50),
        tagline: z.string().trim().min(5).max(120),
        accent: z.string().regex(/^#[0-9a-fA-F]{6}$/),
        monogram: z.string().trim().min(1).max(2),
      })
      .strict()
      .parse(input) satisfies Brand;
    this.context.repo.transaction(() => {
      this.context.repo.saveBrand(actor.workspaceId, brand);
      this.context.repo.audit(
        actor,
        "brand:workspace",
        "Brand updated",
        this.context.now(),
      );
    });
  }
  draft(
    actor: Actor,
    raw: unknown,
    notes = "Preparado desde la configuración visual del negocio.",
    draftId?: string,
    expectedRevision?: number,
  ) {
    requireOwner(actor);
    const template = validateTemplate(raw);
    return this.context.repo.transaction(() => {
      const current = this.context.repo
        .products(actor.workspaceId)
        .find((product) => product.id === template.id);
      if (template.version !== (current?.version ?? 0) + 1)
        throw new DomainError(
          "El producto ha cambiado. Carga su versión actual antes de guardar.",
          "CONFLICT",
        );
      if (draftId) {
        const existing = this.context.repo.draft(
          actor.workspaceId,
          idSchema.parse(draftId),
        );
        if (
          !existing ||
          existing.productId !== template.id ||
          existing.template.version !== template.version
        )
          throw new DomainError(
            "Este borrador ya no está disponible. Carga la versión actual del producto.",
            "CONFLICT",
          );
        // A retry after a lost response is safe only if the stored content is identical.
        if (JSON.stringify(existing.template) === JSON.stringify(template))
          return { id: draftId, revision: existing.revision };
        if (existing.revision !== expectedRevision)
          throw new DomainError(
            "El borrador cambió en otra pantalla. Tus cambios siguen aquí; carga la última revisión antes de guardar.",
            "CONFLICT",
          );
        // Keep the original document/AI provenance visible through subsequent visual edits.
        this.context.repo.updateDraft(
          actor.workspaceId,
          draftId,
          template,
          existing.notes,
        );
        return { id: draftId, revision: existing.revision + 1 };
      }
      const open = this.context.repo
        .drafts(actor.workspaceId)
        .filter(
          (draft) =>
            draft.productId === template.id &&
            draft.template.version === template.version,
        );
      const identical = open.find(
        (draft) => JSON.stringify(draft.template) === JSON.stringify(template),
      );
      if (identical) return { id: identical.id, revision: identical.revision };
      if (open.length)
        throw new DomainError(
          "Ya hay un borrador de este producto. Ábrelo para continuar sin sobrescribir sus cambios.",
          "CONFLICT",
        );
      const id = this.context.repo.insertDraft(
        actor,
        template,
        notes.slice(0, 10000),
        this.context.now(),
      );
      return { id, revision: 1 };
    });
  }
  publish(actor: Actor, id: string, expectedRevision: number) {
    requireOwner(actor);
    return this.context.repo.transaction(() => {
      const draft = this.context.repo.draft(
        actor.workspaceId,
        idSchema.parse(id),
      );
      if (!draft)
        throw new DomainError("No encontramos ese borrador.", "NOT_FOUND");
      if (draft.revision !== expectedRevision)
        throw new DomainError(
          "El borrador ha cambiado desde que lo revisaste. Recarga y revisa los cambios antes de publicar.",
          "CONFLICT",
        );
      const current = this.context.repo
        .products(actor.workspaceId)
        .find((p) => p.id === draft.productId);
      if (draft.template.version !== (current?.version ?? 0) + 1)
        throw new DomainError(
          "Este borrador se basa en una versión anterior. Crea uno nuevo con la configuración actual para conservar los cambios publicados.",
          "CONFLICT",
        );
      const template = validateTemplate(draft.template);
      this.context.repo.insertProduct(
        actor.workspaceId,
        template,
        this.context.now(),
      );
      this.context.repo.markPublished(
        actor.workspaceId,
        id,
        this.context.now(),
      );
      this.context.repo.audit(
        actor,
        `product:${template.id}`,
        `Published product version ${template.version}`,
        this.context.now(),
      );
    });
  }
  discardDraft(actor: Actor, id: string, expectedRevision: number) {
    requireOwner(actor);
    this.context.repo.transaction(() => {
      const draft = this.context.repo.draft(
        actor.workspaceId,
        idSchema.parse(id),
      );
      if (!draft)
        throw new DomainError(
          "No encontramos ese borrador pendiente.",
          "NOT_FOUND",
        );
      if (draft.revision !== expectedRevision)
        throw new DomainError(
          "El borrador ha cambiado. Recárgalo antes de descartarlo.",
          "CONFLICT",
        );
      this.context.repo.discardDraft(actor.workspaceId, id);
      this.context.repo.audit(
        actor,
        `draft:${id}`,
        "Borrador descartado",
        this.context.now(),
      );
    });
  }
}
