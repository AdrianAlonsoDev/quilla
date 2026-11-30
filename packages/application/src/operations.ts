import type { OperationsPort, PaymentPort } from "./ports";
import type { InvoicingEnvironment } from "./invoicing/config";
import { operationContext } from "./use-cases/context";
export { requireStaff, requireOwner } from "./use-cases/access";
import { Requests } from "./use-cases/requests";
import { Agreements } from "./use-cases/agreements";
import { Cases } from "./use-cases/cases";
import { Overview } from "./use-cases/overview";
import { Customers } from "./use-cases/customers";
import { Configuration } from "./use-cases/configuration";
import { Documents } from "./use-cases/documents";

/** Composes focused use cases; all share one transaction-capable persistence port. */
export class Operations {
  readonly request: Requests["request"];
  readonly createRequest: Requests["createRequest"];
  readonly prepareManualOffer: Requests["prepareManualOffer"];
  readonly acceptOffer: Agreements["acceptOffer"];
  readonly checkoutDetails: Agreements["checkoutDetails"];
  readonly recordProviderPayment: Agreements["recordProviderPayment"];
  readonly agreement: Agreements["agreement"];
  readonly activate: Agreements["activate"];
  readonly cancel: Agreements["cancel"];
  readonly openCase: Cases["openCase"];
  readonly case: Cases["case"];
  readonly postMessage: Cases["postMessage"];
  readonly updateCase: Cases["updateCase"];
  readonly conversations: Cases["conversations"];
  readonly markRead: Cases["markRead"];
  readonly assignCase: Cases["assignCase"];
  readonly notices: Overview["notices"];
  readonly overview: Overview["overview"];
  readonly figures: Overview["figures"];
  readonly customers: Customers["customers"];
  readonly customer: Customers["customer"];
  readonly updateCustomer: Customers["updateCustomer"];
  readonly saveBrand: Configuration["saveBrand"];
  readonly draft: Configuration["draft"];
  readonly publish: Configuration["publish"];
  readonly discardDraft: Configuration["discardDraft"];
  readonly upload: Documents["upload"];
  readonly download: Documents["download"];
  constructor(
    repo: OperationsPort,
    clock = () => new Date(),
    payments: PaymentPort = {
      provider: "demo",
      record: repo.insertPayment.bind(repo),
    },
    /** The environment of the configured invoicing provider, if any: each
     * recorded payment then prepares its invoice in the same transaction.
     * See docs/invoicing.md. */
    invoicing?: InvoicingEnvironment,
  ) {
    const context = operationContext(repo, clock, payments, invoicing);
    const requests = new Requests(context);
    this.request = requests.request.bind(requests);
    this.createRequest = requests.createRequest.bind(requests);
    this.prepareManualOffer = requests.prepareManualOffer.bind(requests);
    const agreements = new Agreements(context, requests);
    this.acceptOffer = agreements.acceptOffer.bind(agreements);
    this.checkoutDetails = agreements.checkoutDetails.bind(agreements);
    this.recordProviderPayment =
      agreements.recordProviderPayment.bind(agreements);
    this.agreement = agreements.agreement.bind(agreements);
    this.activate = agreements.activate.bind(agreements);
    this.cancel = agreements.cancel.bind(agreements);
    const cases = new Cases(context, agreements);
    this.openCase = cases.openCase.bind(cases);
    this.case = cases.case.bind(cases);
    this.postMessage = cases.postMessage.bind(cases);
    this.updateCase = cases.updateCase.bind(cases);
    this.conversations = cases.conversations.bind(cases);
    this.markRead = cases.markRead.bind(cases);
    this.assignCase = cases.assignCase.bind(cases);
    const overviewUseCase = new Overview(context);
    this.notices = overviewUseCase.notices.bind(overviewUseCase);
    this.overview = overviewUseCase.overview.bind(overviewUseCase);
    this.figures = overviewUseCase.figures.bind(overviewUseCase);
    const customers = new Customers(context, overviewUseCase);
    this.customers = customers.customers.bind(customers);
    this.customer = customers.customer.bind(customers);
    this.updateCustomer = customers.updateCustomer.bind(customers);
    const configuration = new Configuration(context);
    this.saveBrand = configuration.saveBrand.bind(configuration);
    this.draft = configuration.draft.bind(configuration);
    this.publish = configuration.publish.bind(configuration);
    this.discardDraft = configuration.discardDraft.bind(configuration);
    const documents = new Documents(context, cases);
    this.upload = documents.upload.bind(documents);
    this.download = documents.download.bind(documents);
  }
}
