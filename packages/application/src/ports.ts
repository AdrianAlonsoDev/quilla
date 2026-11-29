import type {
  Actor,
  CaseInput,
  Conversation,
  TeamMember,
  Product,
  Brand,
  Customer,
  RequestRecord,
  Offer,
  Agreement,
  Payment,
  CaseRecord,
  Message,
  DocumentRecord,
  AuditEvent,
  Draft,
  ProductTemplate,
  Answers,
  Notice,
  Invoice,
} from "@quilla/domain";
/** Synchronous persistence boundary: no framework, SQL or authentication dependency. */
export interface OperationsPort {
  transaction<T>(fn: () => T): T;
  outbox(workspaceId: string): Notice[];
  pendingNotices(workspaceId: string, limit?: number): Notice[];
  markNoticeSent(workspaceId: string, id: string, now: string): void;
  markNoticeFailed(workspaceId: string, id: string, error: string): void;
  brand(workspaceId: string): Brand;
  saveBrand(workspaceId: string, brand: Brand): void;
  products(workspaceId: string): Product[];
  product(workspaceId: string, id: string, version?: number): Product;
  insertProduct(
    workspaceId: string,
    template: ProductTemplate,
    now: string,
  ): void;
  customers(actor: Actor): Customer[];
  customer(workspaceId: string, id: string): Customer | undefined;
  updateCustomer(
    workspaceId: string,
    id: string,
    notes: string,
    company: string,
  ): void;
  requests(actor: Actor): RequestRecord[];
  request(workspaceId: string, id: string): RequestRecord | undefined;
  requestForSubmission(
    actor: Actor,
    submissionId: string,
  ): RequestRecord | undefined;
  insertRequest(
    actor: Actor,
    product: Product,
    answers: Answers,
    now: string,
    submissionId?: string,
  ): string;
  offer(
    workspaceId: string,
    requestId: string,
  ): (Offer & { brandSnapshot: Brand }) | undefined;
  insertOffer(
    actor: Actor,
    request: RequestRecord,
    template: ProductTemplate,
    amount: number,
    now: string,
  ): string;
  acceptOffer(workspaceId: string, id: string): void;
  agreements(actor: Actor): Agreement[];
  agreement(workspaceId: string, id: string): Agreement | undefined;
  agreementForOffer(
    workspaceId: string,
    offerId: string,
  ): Agreement | undefined;
  insertAgreement(
    actor: Actor,
    request: RequestRecord,
    offer: Offer,
    term: { start: string; end: string },
    now: string,
  ): string;
  cancel(workspaceId: string, id: string): void;
  activate(workspaceId: string, id: string, now: string): void;
  insertPayment(
    workspaceId: string,
    agreementId: string,
    offer: Offer,
    now: string,
  ): void;
  insertProviderPayment(
    workspaceId: string,
    payment: {
      agreementId: string;
      provider: "stripe";
      eventKey: string;
      checkoutSessionId: string;
      amountMinor: number;
      currency: string;
    },
    now: string,
  ): void;
  paymentForEvent(
    workspaceId: string,
    provider: "stripe",
    eventKey: string,
  ): Payment | undefined;
  payment(workspaceId: string, agreementId: string): Payment | undefined;
  queueInvoice(
    workspaceId: string,
    invoice: Pick<
      Invoice,
      "agreementId" | "environment" | "description" | "amountMinor" | "currency"
    >,
    now: string,
  ): void;
  invoice(workspaceId: string, agreementId: string): Invoice | undefined;
  pendingInvoices(
    workspaceId: string,
    environment: Invoice["environment"],
    limit?: number,
  ): Invoice[];
  markInvoiceIssued(
    workspaceId: string,
    id: string,
    issued: { providerId: string; number: string },
    now: string,
  ): void;
  markInvoiceFailed(workspaceId: string, id: string, error: string): void;
  cases(actor: Actor): CaseRecord[];
  case(workspaceId: string, id: string): CaseRecord | undefined;
  insertCase(
    actor: Actor,
    customerId: string,
    agreementId: string | null,
    data: CaseInput,
    now: string,
  ): string;
  updateCase(
    workspaceId: string,
    id: string,
    status: CaseRecord["status"],
    priority: CaseRecord["priority"],
  ): void;
  teamMembers(workspaceId: string): TeamMember[];
  conversations(actor: Actor): Conversation[];
  markRead(actor: Actor, caseId: string, sequence: number): void;
  assignCase(
    workspaceId: string,
    id: string,
    assignedTo: string | null,
    estimatedMinor: number | null,
    approvedMinor: number | null,
  ): void;
  messages(actor: Actor, caseId: string): Message[];
  insertMessage(
    actor: Actor,
    caseId: string,
    body: string,
    visibility: Message["visibility"],
    now: string,
  ): void;
  documents(workspaceId: string, caseId: string): DocumentRecord[];
  document(
    workspaceId: string,
    id: string,
  ): (DocumentRecord & { content: Uint8Array }) | undefined;
  insertDocument(
    actor: Actor,
    caseId: string,
    data: { name: string; mime: string; content: Uint8Array },
    now: string,
  ): void;
  notify(
    actor: Actor,
    customerId: string,
    subject: string,
    body: string,
    now: string,
  ): void;
  audit(actor: Actor, resourceId: string, action: string, now: string): void;
  events(workspaceId: string, resourceId: string): AuditEvent[];
  drafts(workspaceId: string): Draft[];
  draft(workspaceId: string, id: string): Draft | undefined;
  insertDraft(
    actor: Actor,
    template: ProductTemplate,
    notes: string,
    now: string,
  ): string;
  markPublished(workspaceId: string, id: string, now: string): void;
  discardDraft(workspaceId: string, id: string): void;
  updateDraft(
    workspaceId: string,
    id: string,
    template: ProductTemplate,
    notes: string,
  ): void;
}

/** How an accepted offer is paid. The default simulates the payment: `record` runs
 * inside the acceptance transaction and writes it synchronously. A `stripe`
 * provider records nothing at acceptance (no network call may happen inside a
 * transaction): the payment arrives later, from the provider's signed webhook,
 * through `Agreements.recordProviderPayment`. */
export interface PaymentPort {
  readonly provider?: "demo" | "stripe";
  record(
    workspaceId: string,
    agreementId: string,
    offer: Offer,
    now: string,
  ): void;
}
