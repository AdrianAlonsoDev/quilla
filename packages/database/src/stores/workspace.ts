import {
  DomainError,
  type Actor,
  type TeamMember,
  type Brand,
  type Customer,
  type AuditEvent,
  type Role,
  type Notice,
} from "@quilla/domain";
import type { Database } from "../connection";

import { newId, installationId } from "./shared";
export class WorkspaceStore {
  constructor(readonly db: Database) {}
  transaction<T>(fn: () => T) {
    return this.db.transaction(fn);
  }
  outbox(workspaceId: string) {
    return this.db.all<Notice>(
      `SELECT id,recipient,subject,body,created_at AS createdAt,sent_at AS sentAt,last_error AS lastError
       FROM outbox WHERE workspace_id=? ORDER BY created_at DESC LIMIT 100`,
      workspaceId,
    );
  }
  /** Oldest first, so notices leave in the order they were prepared. */
  pendingNotices(workspaceId: string, limit = 50) {
    return this.db.all<Notice>(
      `SELECT id,recipient,subject,body,created_at AS createdAt,sent_at AS sentAt,last_error AS lastError
       FROM outbox WHERE workspace_id=? AND sent_at IS NULL ORDER BY created_at ASC,rowid ASC LIMIT ?`,
      workspaceId,
      limit,
    );
  }
  markNoticeSent(workspaceId: string, id: string, now: string) {
    this.db.run(
      "UPDATE outbox SET sent_at=?,last_error=NULL WHERE workspace_id=? AND id=? AND sent_at IS NULL",
      now,
      workspaceId,
      id,
    );
  }
  markNoticeFailed(workspaceId: string, id: string, error: string) {
    this.db.run(
      "UPDATE outbox SET last_error=? WHERE workspace_id=? AND id=? AND sent_at IS NULL",
      error.slice(0, 500),
      workspaceId,
      id,
    );
  }
  workbenchCounts(workspaceId: string) {
    const counts = this.db.one<{
      inbox: number;
      cases: number;
      drafts: number;
      outbox: number;
      requests: number;
      offers: number;
      agreements: number;
      totalCases: number;
    }>(
      `
      SELECT
        (SELECT count(*) FROM agreements WHERE workspace_id=?1 AND status='pending') +
        (SELECT count(*) FROM requests WHERE workspace_id=?1 AND status='submitted') +
        (SELECT count(*) FROM cases WHERE workspace_id=?1 AND kind='claim' AND status NOT IN ('resolved','approved','rejected')) AS inbox,
        (SELECT count(*) FROM cases WHERE workspace_id=?1 AND kind='claim' AND status NOT IN ('resolved','approved','rejected')) AS cases,
        (SELECT count(*) FROM template_drafts WHERE workspace_id=?1 AND published_at IS NULL) AS drafts,
        (SELECT count(*) FROM outbox WHERE workspace_id=?1) AS outbox,
        (SELECT count(*) FROM requests WHERE workspace_id=?1) AS requests,
        (SELECT count(*) FROM offers WHERE workspace_id=?1) AS offers,
        (SELECT count(*) FROM agreements WHERE workspace_id=?1) AS agreements,
        (SELECT count(*) FROM cases WHERE workspace_id=?1 AND kind='claim') AS totalCases
    `,
      workspaceId,
    )!;
    return { ...counts };
  }
  brand(workspaceId: string): Brand {
    const row = this.db.one<{ brand: string }>(
      "SELECT brand FROM workspaces WHERE id=?",
      workspaceId,
    );
    if (!row) throw new DomainError("Workspace not found.", "NOT_FOUND");
    return JSON.parse(row.brand) as Brand;
  }
  saveBrand(workspaceId: string, brand: Brand) {
    this.db.run(
      "UPDATE workspaces SET brand=? WHERE id=?",
      JSON.stringify(brand),
      workspaceId,
    );
  }
  ensureWorkspace(id: string, brand: Brand) {
    this.db.run(
      "INSERT OR IGNORE INTO workspaces(id,brand) VALUES(?,?)",
      id,
      JSON.stringify(brand),
    );
  }
  /** `joinedAt` only applies when the profile is created by this call. */
  actor(
    user: { id: string; name: string; email: string },
    workspaceId = installationId,
    joinedAt = new Date().toISOString(),
  ): Actor {
    let member = this.db.one<{ role: Role; customerId: string | null }>(
      "SELECT role,customer_id AS customerId FROM members WHERE workspace_id=? AND user_id=?",
      workspaceId,
      user.id,
    );
    if (!member) {
      this.transaction(() => {
        const customerId = newId();
        this.db.run(
          "INSERT INTO customers(id,workspace_id,user_id,name,email,created_at) VALUES(?,?,?,?,?,?)",
          customerId,
          workspaceId,
          user.id,
          user.name,
          user.email,
          joinedAt,
        );
        this.db.run(
          "INSERT INTO members(workspace_id,user_id,role,customer_id) VALUES(?,?,'customer',?)",
          workspaceId,
          user.id,
          customerId,
        );
      });
      member = this.db.one(
        "SELECT role,customer_id AS customerId FROM members WHERE workspace_id=? AND user_id=?",
        workspaceId,
        user.id,
      )!;
    }
    return {
      userId: user.id,
      name: user.name,
      email: user.email,
      workspaceId,
      ...member,
    };
  }
  setRole(workspaceId: string, userId: string, role: Role) {
    this.db.run(
      "UPDATE members SET role=? WHERE workspace_id=? AND user_id=?",
      role,
      workspaceId,
      userId,
    );
  }
  customers(actor: Actor) {
    return this.db.all<Customer>(
      `SELECT id,name,email,company,notes,created_at AS createdAt FROM customers WHERE workspace_id=? ${actor.role === "customer" ? "AND id=?" : ""} ORDER BY name`,
      ...[
        actor.workspaceId,
        ...(actor.role === "customer" ? [actor.customerId!] : []),
      ],
    );
  }
  customer(workspaceId: string, id: string) {
    return this.db.one<Customer>(
      "SELECT id,name,email,company,notes,created_at AS createdAt FROM customers WHERE workspace_id=? AND id=?",
      workspaceId,
      id,
    );
  }
  updateCustomer(
    workspaceId: string,
    id: string,
    notes: string,
    company: string,
  ) {
    this.db.run(
      "UPDATE customers SET notes=?,company=? WHERE workspace_id=? AND id=?",
      notes,
      company,
      workspaceId,
      id,
    );
  }
  teamMembers(workspaceId: string) {
    return this.db.all<TeamMember>(
      "SELECT m.user_id AS userId,c.name,m.role FROM members m JOIN customers c ON c.workspace_id=m.workspace_id AND c.user_id=m.user_id WHERE m.workspace_id=? AND m.role IN ('owner','staff') ORDER BY c.name",
      workspaceId,
    );
  }
  notify(
    actor: Actor,
    customerId: string,
    subject: string,
    body: string,
    now: string,
  ) {
    const customer = this.customer(actor.workspaceId, customerId);
    if (!customer) throw new DomainError("Customer not found.", "NOT_FOUND");
    this.db.run(
      "INSERT INTO outbox(id,workspace_id,recipient,subject,body,created_at) VALUES(?,?,?,?,?,?)",
      newId(),
      actor.workspaceId,
      customer.email,
      subject,
      body,
      now,
    );
  }
  audit(actor: Actor, resourceId: string, action: string, now: string) {
    this.db.run(
      "INSERT INTO audit_events(id,workspace_id,resource_id,action,actor_name,actor_id,created_at) VALUES(?,?,?,?,?,?,?)",
      newId(),
      actor.workspaceId,
      resourceId,
      action,
      actor.name,
      actor.userId,
      now,
    );
  }
  events(workspaceId: string, resourceId: string) {
    return this.db.all<AuditEvent>(
      "SELECT id,resource_id AS resourceId,action,actor_name AS actorName,created_at AS createdAt FROM audit_events WHERE workspace_id=? AND resource_id=? ORDER BY created_at DESC,rowid DESC",
      workspaceId,
      resourceId,
    );
  }
}
