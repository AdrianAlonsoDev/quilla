import {
  type Actor,
  type CaseInput,
  type Conversation,
  type CaseRecord,
  type Message,
  type DocumentRecord,
} from "@quilla/domain";
import type { Database } from "../connection";

import { newId, reference, caseSelect } from "./shared";
export class ConversationStore {
  constructor(readonly db: Database) {}
  cases(actor: Actor): CaseRecord[] {
    return this.db.all<CaseRecord>(
      `${caseSelect} WHERE x.workspace_id=? ${actor.role === "customer" ? "AND x.customer_id=?" : ""} ORDER BY x.created_at DESC`,
      ...[
        actor.workspaceId,
        ...(actor.role === "customer" ? [actor.customerId!] : []),
      ],
    );
  }
  case(workspaceId: string, id: string) {
    return this.db.one<CaseRecord>(
      `${caseSelect} WHERE x.workspace_id=? AND x.id=?`,
      workspaceId,
      id,
    );
  }
  insertCase(
    actor: Actor,
    customerId: string,
    agreementId: string | null,
    data: CaseInput,
    now: string,
  ) {
    const id = newId();
    this.db.run(
      "INSERT INTO cases(id,reference,workspace_id,agreement_id,customer_id,title,description,incident_date,status,priority,created_at,kind,incident_location,incident_type) VALUES(?,?,?,?,?,?,?,?,'open','normal',?,?,?,?)",
      id,
      reference("CASE"),
      actor.workspaceId,
      agreementId,
      customerId,
      data.title,
      data.description,
      data.incidentDate,
      now,
      data.kind,
      data.incidentLocation,
      data.incidentType,
    );
    return id;
  }
  updateCase(
    workspaceId: string,
    id: string,
    status: CaseRecord["status"],
    priority: CaseRecord["priority"],
  ) {
    this.db.run(
      "UPDATE cases SET status=?,priority=? WHERE workspace_id=? AND id=?",
      status,
      priority,
      workspaceId,
      id,
    );
  }
  conversations(actor: Actor): Conversation[] {
    // One scoped query; never load private notes into inbox previews or counts.
    const side =
      actor.role === "customer"
        ? "m.author_role<>'customer'"
        : "m.author_role='customer'";
    const select = caseSelect.replace(
      " FROM cases x",
      `,
      (SELECT count(*) FROM messages m WHERE m.workspace_id=x.workspace_id AND m.case_id=x.id AND m.visibility='shared' AND ${side}
        AND m.rowid>COALESCE((SELECT cr.last_sequence FROM conversation_reads cr WHERE cr.workspace_id=x.workspace_id AND cr.case_id=x.id AND cr.user_id=?1),0)) AS unread,
      COALESCE((SELECT m.body FROM messages m WHERE m.workspace_id=x.workspace_id AND m.case_id=x.id AND m.visibility='shared' ORDER BY m.rowid DESC LIMIT 1),x.description) AS lastMessage,
      COALESCE((SELECT m.created_at FROM messages m WHERE m.workspace_id=x.workspace_id AND m.case_id=x.id AND m.visibility='shared' ORDER BY m.rowid DESC LIMIT 1),x.created_at) AS lastMessageAt
      FROM cases x`,
    );
    return this.db.all<Conversation>(
      `${select} WHERE x.workspace_id=?2 ${actor.role === "customer" ? "AND x.customer_id=?3" : ""} ORDER BY lastMessageAt DESC,x.id`,
      actor.userId,
      actor.workspaceId,
      ...(actor.role === "customer" ? [actor.customerId!] : []),
    );
  }
  markRead(actor: Actor, caseId: string, sequence: number) {
    this.db.run(
      "INSERT INTO conversation_reads VALUES(?,?,?,?) ON CONFLICT(workspace_id,case_id,user_id) DO UPDATE SET last_sequence=MAX(last_sequence,excluded.last_sequence)",
      actor.workspaceId,
      caseId,
      actor.userId,
      sequence,
    );
  }
  assignCase(
    workspaceId: string,
    id: string,
    assignedTo: string | null,
    estimatedMinor: number | null,
    approvedMinor: number | null,
  ) {
    this.db.run(
      "UPDATE cases SET assigned_to=?,estimated_minor=?,approved_minor=? WHERE workspace_id=? AND id=?",
      assignedTo,
      estimatedMinor,
      approvedMinor,
      workspaceId,
      id,
    );
  }
  messages(actor: Actor, caseId: string): Message[] {
    return this.db
      .all<Omit<Message, "seenByOther"> & { seenByOther: number }>(
        `SELECT m.rowid AS sequence,m.id,m.case_id AS caseId,m.body,m.visibility,m.author_name AS authorName,m.author_role AS authorRole,m.created_at AS createdAt,
       EXISTS(SELECT 1 FROM conversation_reads cr JOIN members mm ON mm.workspace_id=cr.workspace_id AND mm.user_id=cr.user_id WHERE cr.workspace_id=m.workspace_id AND cr.case_id=m.case_id AND cr.last_sequence>=m.rowid AND m.visibility='shared' AND (CASE WHEN m.author_role='customer' THEN mm.role<>'customer' ELSE mm.role='customer' END)) AS seenByOther
       FROM messages m WHERE m.workspace_id=? AND m.case_id=? ${actor.role === "customer" ? "AND m.visibility='shared'" : ""} ORDER BY m.rowid`,
        actor.workspaceId,
        caseId,
      )
      .map((m) => ({ ...m, seenByOther: Boolean(m.seenByOther) }));
  }
  insertMessage(
    actor: Actor,
    caseId: string,
    body: string,
    visibility: Message["visibility"],
    now: string,
  ) {
    this.db.run(
      "INSERT INTO messages(id,workspace_id,case_id,body,visibility,author_name,author_role,created_at,author_id) VALUES(?,?,?,?,?,?,?,?,?)",
      newId(),
      actor.workspaceId,
      caseId,
      body,
      visibility,
      actor.name,
      actor.role,
      now,
      actor.userId,
    );
  }
  documents(workspaceId: string, caseId: string) {
    return this.db.all<DocumentRecord>(
      "SELECT id,case_id AS caseId,name,mime,size,created_at AS createdAt FROM documents WHERE workspace_id=? AND case_id=? ORDER BY created_at",
      workspaceId,
      caseId,
    );
  }
  document(workspaceId: string, id: string) {
    return this.db.one<DocumentRecord & { content: Uint8Array }>(
      "SELECT id,case_id AS caseId,name,mime,size,content,created_at AS createdAt FROM documents WHERE workspace_id=? AND id=?",
      workspaceId,
      id,
    );
  }
  insertDocument(
    actor: Actor,
    caseId: string,
    data: { name: string; mime: string; content: Uint8Array },
    now: string,
  ) {
    this.db.run(
      "INSERT INTO documents VALUES(?,?,?,?,?,?,?,?)",
      newId(),
      actor.workspaceId,
      caseId,
      data.name,
      data.mime,
      data.content.byteLength,
      data.content,
      now,
    );
  }
}
