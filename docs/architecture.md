# One keel, replaceable ribs

Quilla models a specific family of businesses, rather than abstracting every possible CRM. A customer supplies details; the business offers a price and conditions; acceptance creates an agreement for an inclusive calendar period; cases keep later conversations connected.

```mermaid
flowchart LR
  Web[Next.js composition root] --> App[Application use cases]
  Web --> Auth[Better Auth]
  Web --> DB[Repository adapter]
  App --> Domain[Pure domain]
  DB --> Domain
  App -. persistence port .-> DB
  DB --> SQL[(Business SQLite)]
  Auth --> ASQL[(Auth SQLite)]
```

The application imports only domain contracts and validation libraries. SQL and authentication do not leak into its use cases. The web composition root resolves the authenticated actor, injects the adapter and owns redirects, uploads and HTTP responses. UI components never import persistence or authentication secrets.

## The records

```mermaid
erDiagram
  WORKSPACE ||--o{ CUSTOMER : owns
  WORKSPACE ||--o{ PRODUCT_VERSION : publishes
  CUSTOMER ||--o{ REQUEST : submits
  PRODUCT_VERSION ||--o{ REQUEST : defines
  REQUEST ||--o| OFFER : receives
  OFFER ||--o| AGREEMENT : creates
  AGREEMENT ||--o| PAYMENT : records
  AGREEMENT ||--o| INVOICE : bills
  AGREEMENT |o--o{ CASE : optionally_contextualizes
  CUSTOMER ||--o{ CASE : opens
  CASE ||--o{ CONVERSATION_READ : tracks
  CASE ||--o{ MESSAGE : contains
  CASE ||--o{ DOCUMENT : stores
```

Each business record is scoped to a workspace, with composite foreign keys protecting parent/child relationships. The UI currently exposes one installation; multi-workspace onboarding is deliberately absent. Members store the server-owned role and customer identity. A newly registered user becomes a customer, never an owner.

## Money and time

Amounts use integer EUR cents. Templates support fixed prices, inclusive daily prices, or manual review. A rule matches required select options; overlapping option predicates AND duration ranges are rejected. No arbitrary expressions, JavaScript or client-supplied calculated amount enter the engine.

Publication checks coverage of every enabled option/duration combination, beyond the golden examples. Since rule regions are disjoint, symbolic cardinality with `BigInt` proves complete coverage without enumerating a Cartesian product. Daily prices are checked at the longest reachable duration. User-entered money accepts a decimal comma or point, with at most two decimal places; it is parsed directly into cents without floating-point rounding.

Periods are calendar dates, independent of timestamp arithmetic. Business-day cutoffs use Europe/Madrid. Event timestamps use UTC. Offers last 24 hours. An expired offer needs a new request; this release does not revise offers in place. A paid agreement remains pending until staff activation. Staff can cancel a pending agreement; its simulated payment remains as immutable evidence, not a real refund ledger.

A staff-confirmed future agreement is presented as `scheduled`, becomes `active` on its start date and `ended` after its end date. These are read projections; the persisted activation and historical snapshot are not rewritten by a scheduled job.

Cases distinguish questions from claims and may exist before any agreement. Authenticated customers may only create/read their own records; staff may select a customer in the same workspace. Claims include incident location/type, an assigned team member, priority and integer-cent estimates/decisions. Approval is a demonstration state, not a real insurance decision. An expired agreement may still receive a historical report.

Messages and read cursors are scoped to workspace, case and member. Cursors are monotonic and cannot advance to an unseen/internal message. Inbox previews and unread counts exclude internal notes. Customer and staff replies are polled every 15 seconds while the tab is visible; this is not a websocket service. Unsent reply text survives refreshes. Database migration 2 preserves existing cases/messages/documents and checks foreign keys before committing the rebuilt case table.

## Payments

The default payment is simulated and recorded inside the acceptance transaction. With `PAYMENTS_PROVIDER=stripe`, acceptance creates a pending agreement without a payment; the web layer then opens a Stripe Checkout session (the only network call, outside any transaction) and a signed webhook records the payment later through `Agreements.recordProviderPayment`, which checks amount, currency and workspace against the stored offer and is idempotent per Stripe event id. Migration 5 widens `payments.provider` and adds the Checkout session id. A Stripe-paid agreement cannot be cancelled in the app; the team refunds from the Stripe dashboard. See [payments](payments.md).

## Invoices

With `INVOICING_PROVIDER=beel`, recording a payment (simulated or from the Stripe webhook) also prepares the agreement's invoice in the same transaction, from the accepted offer. Each invoice records whether it was prepared with a test or a live key; a live provider never invoices a simulated payment and never issues an invoice prepared in the sandbox. An `InvoiceDispatcher` issues prepared invoices of its provider's environment through an `InvoicingProvider` only after that transaction has committed, one run at a time, keeping an invoice pending with its error when the provider fails. The BeeL. provider uses the official SDK's `createOnce` with the agreement id as external reference, so a retry after a lost response returns the existing invoice instead of issuing a second one. Migration 7 adds `invoices`, one per agreement; its content is immutable, an issued row is final and no row is deleted. An invoiced agreement cannot be cancelled in the app: correcting it is a corrective invoice. See [invoices](invoicing.md).

## Transaction boundary

`BEGIN IMMEDIATE` acquires the write lock before acceptance. The offer transition, agreement insertion, simulated payment and audit entries commit together. A unique agreement per offer and payment per agreement, plus an idempotent repeat path, prevent double acceptance. The failure simulation throws inside the transaction; all changes roll back. Transaction callbacks must be synchronous. There are no network calls inside transactions.

SQLite WAL is intentionally simple for this single-process local demonstration. Authentication uses a separate SQLite file so asynchronous auth work cannot share a domain transaction. PostgreSQL is a possible new adapter, not an implemented feature or a promised drop-in migration.

Migration 4 adds a nullable request submission token, unique within workspace/customer. The browser reuses the token after a lost response. An identical retry returns the existing request and offer, including after a product version changes. Reusing the token for different answers reports a conflict with a link to the existing request. The request form retains personal answers in memory during recoverable errors; session storage contains only permitted pricing/date choices and the token, and is cleared after confirmed success.

Customer replies and document uploads move waiting or resolved follow-up back to review in the same transaction as their message and audit event. Uploads create a shared attachment message. Personal read receipts do not change team status; approved/rejected decisions are not silently reopened. The work queue distinguishes team action from waiting on the customer; unread indicators remain personal.

## Versions and evidence

Published templates, payment records and audit events are append-only. Requests, offers and agreement terms are protected by SQL triggers. An offer snapshots the template, answers and brand; the agreement document reads that snapshot. Publishing version 2 never rewrites version 1.

`schemaVersion: 1` distinguishes the document format from the business product's `version`. Supporting a later schema requires an explicit parser/migration path; old snapshots must remain readable. Golden scenarios check expected prices before a draft can be published.

The visual product editor and pricing editor share one draft. Migration 3 adds its optimistic revision. Save, publish and discard check the reviewed revision inside the write transaction, so another tab cannot silently overwrite or publish newer content. The price editor stores its base and local patch separately; recovery after a remote edit or deletion requires an explicit rebase. Publication compares the saved candidate with the current published version. None of these operations edits an already issued offer or accepted agreement.

## Deliberate tradeoffs

No generic workflow language, event bus, background queue, repository-per-table or distributed service layer. A synchronous persistence port keeps use cases testable without creating abstractions for imagined deployment requirements. The outbox holds prepared notices and a `NoticeDispatcher` sends them through a `MailProvider` (console by default, Resend optionally; see `docs/email.md`) only after the creating transaction has committed, keeping a notice pending with its error when delivery fails; attachments remain in the database for a reproducible demo. Production would require storage, operational limits, lifecycle policies and deployment-specific threat modeling.

## Responsibility boundaries

`Operations` composes request, agreement, conversation, customer, configuration, document and overview use cases. Each declares a `UseCaseContext` with only its used persistence methods and helpers. The SQL repository binds workspace, catalog, request, agreement and conversation stores to **one connection**; splitting files does not split the transaction. The adapter's connection is private to the facade. Team notices use a role-checked, bounded query instead of a raw SQL page.

The product editor separates the pure session reducer, state/reconciliation hook, navigation guard and focused views. A generation identifies the editing session; late acknowledgements cannot attach an old draft to another product. The hook owns the save snapshot and continuation protocol. Loading or detaching a session clears an in-flight guard. The browser disables conflicting edits during a save and preserves the draft after a transport failure.

The local proof runner composes isolated adapters through the same auth factory, actor resolver and command dispatcher. Its read-only SQLite observer checks persisted results, and deliberately broken protections are exercised only in tests. The synchronous `PaymentPort` represents local payment recording; a future network payment provider requires a separate outbox/confirmation workflow, not an awaited call inside this transaction.
