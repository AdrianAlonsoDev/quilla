import type { Answers, ProductTemplate } from "./template";
export type Role = "owner" | "staff" | "customer";
export interface Actor {
  userId: string;
  workspaceId: string;
  role: Role;
  customerId: string | null;
  name: string;
  email: string;
}
export interface Brand {
  name: string;
  tagline: string;
  accent: string;
  monogram: string;
}
export interface Product {
  id: string;
  version: number;
  template: ProductTemplate;
  publishedAt: string;
}
export interface Customer {
  id: string;
  name: string;
  email: string;
  company: string;
  notes: string;
  createdAt: string;
}
export interface RequestRecord {
  id: string;
  reference: string;
  customerId: string;
  productId: string;
  productVersion: number;
  answers: Answers;
  status: "submitted" | "quoted" | "closed";
  createdAt: string;
  customerName: string;
  productName: string;
}
export interface Offer {
  id: string;
  requestId: string;
  amountMinor: number;
  currency: string;
  status: "sent" | "accepted" | "expired";
  expiresAt: string;
  snapshot: ProductTemplate;
  answers: Answers;
  createdAt: string;
}
export interface Agreement {
  id: string;
  reference: string;
  requestId: string;
  offerId: string;
  customerId: string;
  status: "pending" | "active" | "scheduled" | "ended" | "cancelled";
  startsOn: string;
  endsOn: string;
  activatedAt: string | null;
  createdAt: string;
  /** Set on a pending agreement that has no recorded payment yet (card payments
   * arrive later); absent otherwise. Added by the overview, not stored. */
  awaitingPayment?: true;
}
export interface Payment {
  id: string;
  agreementId: string;
  amountMinor: number;
  currency: string;
  status: "succeeded";
  provider: "demo" | "stripe";
  /** Stripe Checkout session that collected the payment; null for simulated ones. */
  checkoutSessionId: string | null;
  createdAt: string;
}
export interface CaseRecord {
  id: string;
  reference: string;
  agreementId: string | null;
  customerId: string;
  title: string;
  description: string;
  incidentDate: string;
  status:
    | "open"
    | "in_review"
    | "waiting"
    | "approved"
    | "rejected"
    | "resolved";
  priority: "low" | "normal" | "high" | "urgent";
  kind: "claim" | "question";
  incidentLocation: string;
  incidentType: string;
  assignedTo: string | null;
  estimatedMinor: number | null;
  approvedMinor: number | null;
  createdAt: string;
  customerName: string;
}
export interface CaseInput {
  title: string;
  description: string;
  incidentDate: string;
  kind: "claim" | "question";
  incidentLocation: string;
  incidentType: string;
}
export interface TeamMember {
  userId: string;
  name: string;
  role: Role;
}
export interface Conversation extends CaseRecord {
  unread: number;
  lastMessage: string;
  lastMessageAt: string;
}
export interface Message {
  sequence: number;
  seenByOther: boolean;
  id: string;
  caseId: string;
  body: string;
  visibility: "shared" | "internal";
  authorName: string;
  authorRole: Role;
  createdAt: string;
}
export interface DocumentRecord {
  id: string;
  caseId: string;
  name: string;
  mime: string;
  size: number;
  createdAt: string;
}
export interface AuditEvent {
  id: string;
  resourceId: string;
  action: string;
  actorName: string;
  createdAt: string;
}
export interface Draft {
  id: string;
  revision: number;
  productId: string;
  template: ProductTemplate;
  notes: string;
  createdAt: string;
}

/** A notice prepared for a customer. `sentAt` stays empty until a mail provider accepts it. */
export interface Notice {
  id: string;
  recipient: string;
  subject: string;
  body: string;
  createdAt: string;
  sentAt: string | null;
  lastError: string | null;
}

/** The invoice prepared for a paid agreement. Its content is fixed when the
 * payment is recorded; `number` stays empty until the invoicing provider issues it. */
export interface Invoice {
  id: string;
  agreementId: string;
  /** Whether it was prepared with a test or a live key: only a provider of the
   * same environment issues it. */
  environment: "test" | "live";
  description: string;
  amountMinor: number;
  currency: string;
  createdAt: string;
  providerId: string | null;
  number: string | null;
  issuedAt: string | null;
  lastError: string | null;
}
