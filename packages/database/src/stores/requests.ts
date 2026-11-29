import {
  DomainError,
  templateSchema,
  type Actor,
  type Product,
  type Brand,
  type RequestRecord,
  type Offer,
  type ProductTemplate,
  type Answers,
} from "@quilla/domain";
import type { Database } from "../connection";

import {
  newId,
  reference,
  requestSelect,
  type RequestRow,
  type OfferRow,
} from "./shared";
export class RequestStore {
  constructor(
    readonly db: Database,
    readonly brand: (workspaceId: string) => Brand,
  ) {}
  requests(actor: Actor): RequestRecord[] {
    return this.db
      .all<RequestRow>(
        `${requestSelect} WHERE r.workspace_id=? ${actor.role === "customer" ? "AND r.customer_id=?" : ""} ORDER BY r.created_at DESC`,
        ...[
          actor.workspaceId,
          ...(actor.role === "customer" ? [actor.customerId!] : []),
        ],
      )
      .map((r) => ({ ...r, answers: JSON.parse(r.answers) as Answers }));
  }
  request(workspaceId: string, id: string) {
    const row = this.db.one<RequestRow>(
      `${requestSelect} WHERE r.workspace_id=? AND r.id=?`,
      workspaceId,
      id,
    );
    return row
      ? { ...row, answers: JSON.parse(row.answers) as Answers }
      : undefined;
  }
  requestForSubmission(actor: Actor, submissionId: string) {
    const row = this.db.one<{ id: string }>(
      "SELECT id FROM requests WHERE workspace_id=? AND customer_id=? AND submission_id=?",
      actor.workspaceId,
      actor.customerId!,
      submissionId,
    );
    return row ? this.request(actor.workspaceId, row.id) : undefined;
  }
  insertRequest(
    actor: Actor,
    product: Product,
    answers: Answers,
    now: string,
    submissionId?: string,
  ) {
    const id = newId();
    this.db.run(
      "INSERT INTO requests(id,reference,workspace_id,customer_id,product_id,product_version,answers,status,created_at,submission_id) VALUES(?,?,?,?,?,?,?,'submitted',?,?)",
      id,
      reference("REQ"),
      actor.workspaceId,
      actor.customerId!,
      product.id,
      product.version,
      JSON.stringify(answers),
      now,
      submissionId ?? null,
    );
    return id;
  }
  offer(
    workspaceId: string,
    requestId: string,
  ): (Offer & { brandSnapshot: Brand }) | undefined {
    const row = this.db.one<OfferRow>(
      "SELECT id,request_id AS requestId,amount_minor AS amountMinor,currency,status,expires_at AS expiresAt,snapshot,brand_snapshot AS brandSnapshot,answers,created_at AS createdAt FROM offers WHERE workspace_id=? AND request_id=?",
      workspaceId,
      requestId,
    );
    return row
      ? {
          ...row,
          snapshot: templateSchema.parse(JSON.parse(row.snapshot)),
          brandSnapshot: JSON.parse(row.brandSnapshot) as Brand,
          answers: JSON.parse(row.answers) as Answers,
        }
      : undefined;
  }
  insertOffer(
    actor: Actor,
    request: RequestRecord,
    template: ProductTemplate,
    amount: number,
    now: string,
  ) {
    const id = newId();
    const expires = new Date(Date.parse(now) + 86400000).toISOString();
    this.db.run(
      "INSERT INTO offers VALUES(?,?,?,?,'EUR','sent',?,?,?,?,?)",
      id,
      actor.workspaceId,
      request.id,
      amount,
      expires,
      JSON.stringify(template),
      JSON.stringify(this.brand(actor.workspaceId)),
      JSON.stringify(request.answers),
      now,
    );
    this.db.run(
      "UPDATE requests SET status='quoted' WHERE workspace_id=? AND id=?",
      actor.workspaceId,
      request.id,
    );
    return id;
  }
  acceptOffer(workspaceId: string, id: string) {
    const result = this.db.run(
      "UPDATE offers SET status='accepted' WHERE workspace_id=? AND id=? AND status='sent'",
      workspaceId,
      id,
    );
    if (result.changes !== 1)
      throw new DomainError("Offer was already processed.", "CONFLICT");
  }
}
