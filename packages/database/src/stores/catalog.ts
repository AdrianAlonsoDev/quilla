import {
  DomainError,
  templateSchema,
  type Actor,
  type Product,
  type Draft,
  type ProductTemplate,
} from "@quilla/domain";
import type { Database } from "../connection";

import { newId } from "./shared";
export class CatalogStore {
  constructor(readonly db: Database) {}
  products(workspaceId: string): Product[] {
    return this.db
      .all<{
        id: string;
        version: number;
        definition: string;
        publishedAt: string;
      }>(
        `SELECT product_id AS id,version,definition,published_at AS publishedAt FROM product_versions p WHERE workspace_id=? AND version=(SELECT MAX(version) FROM product_versions v WHERE v.workspace_id=p.workspace_id AND v.product_id=p.product_id) ORDER BY published_at,product_id`,
        workspaceId,
      )
      .map((p) => ({
        id: p.id,
        version: p.version,
        publishedAt: p.publishedAt,
        template: templateSchema.parse(JSON.parse(p.definition)),
      }));
  }
  product(workspaceId: string, id: string, version?: number): Product {
    const row = this.db.one<{
      definition: string;
      version: number;
      publishedAt: string;
    }>(
      `SELECT definition,version,published_at AS publishedAt FROM product_versions WHERE workspace_id=? AND product_id=? ${version === undefined ? "ORDER BY version DESC LIMIT 1" : "AND version=?"}`,
      ...[workspaceId, id, ...(version === undefined ? [] : [version])],
    );
    if (!row)
      throw new DomainError("No encontramos ese producto.", "NOT_FOUND");
    return {
      id,
      version: row.version,
      template: templateSchema.parse(JSON.parse(row.definition)),
      publishedAt: row.publishedAt,
    };
  }
  insertProduct(workspaceId: string, template: ProductTemplate, now: string) {
    this.db.run(
      "INSERT INTO product_versions VALUES(?,?,?,?,?)",
      workspaceId,
      template.id,
      template.version,
      JSON.stringify(template),
      now,
    );
  }
  drafts(workspaceId: string): Draft[] {
    return this.db
      .all<
        Omit<Draft, "template"> & { definition: string }
      >("SELECT id,revision,product_id AS productId,definition,notes,created_at AS createdAt FROM template_drafts WHERE workspace_id=? AND published_at IS NULL ORDER BY created_at DESC,id DESC", workspaceId)
      .map((d) => ({
        ...d,
        template: templateSchema.parse(JSON.parse(d.definition)),
      }));
  }
  draft(workspaceId: string, id: string) {
    return this.drafts(workspaceId).find((d) => d.id === id);
  }
  insertDraft(
    actor: Actor,
    template: ProductTemplate,
    notes: string,
    now: string,
  ) {
    const id = newId();
    this.db.run(
      "INSERT INTO template_drafts(id,workspace_id,product_id,definition,notes,created_by,created_at,published_at) VALUES(?,?,?,?,?,?,?,NULL)",
      id,
      actor.workspaceId,
      template.id,
      JSON.stringify(template),
      notes,
      actor.userId,
      now,
    );
    return id;
  }
  markPublished(workspaceId: string, id: string, now: string) {
    this.db.run(
      "UPDATE template_drafts SET published_at=? WHERE workspace_id=? AND id=? AND published_at IS NULL",
      now,
      workspaceId,
      id,
    );
  }
  discardDraft(workspaceId: string, id: string) {
    this.db.run(
      "DELETE FROM template_drafts WHERE workspace_id=? AND id=? AND published_at IS NULL",
      workspaceId,
      id,
    );
  }
  updateDraft(
    workspaceId: string,
    id: string,
    template: ProductTemplate,
    notes: string,
  ) {
    this.db.run(
      "UPDATE template_drafts SET definition=?,notes=?,revision=revision+1 WHERE workspace_id=? AND id=? AND published_at IS NULL",
      JSON.stringify(template),
      notes,
      workspaceId,
      id,
    );
  }
}
