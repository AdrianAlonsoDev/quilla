import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { Database, migrate, Repository } from "@quilla/database";
import {
  InvoiceDispatcher,
  invoicingConfig,
  InvoicingConfigError,
  Operations,
  unavailableInvoicing,
  type InvoicingProvider,
  type PaymentPort,
} from "@quilla/application";
import { starterTemplates, type Actor, type Invoice } from "@quilla/domain";
import { invoiceBody } from "../apps/web/src/server/invoicing/beel-invoice";

const beelEnv = {
  INVOICING_PROVIDER: "beel",
  BEEL_API_KEY: "beel_sk_test_abc123",
  BEEL_COMPANY_ID: "company-1",
};

describe("invoicing configuration", () => {
  it("issues no invoices with no variables", () => {
    expect(invoicingConfig({})).toEqual({ provider: "none" });
    expect(invoicingConfig({ INVOICING_PROVIDER: "none" })).toEqual({
      provider: "none",
    });
  });
  it("accepts a sandbox configuration with the general VAT rate by default", () => {
    expect(invoicingConfig(beelEnv)).toEqual({
      provider: "beel",
      apiKey: "beel_sk_test_abc123",
      companyId: "company-1",
      vatRate: 21,
      live: false,
    });
    expect(invoicingConfig({ ...beelEnv, BEEL_VAT_RATE: "10" })).toMatchObject({
      vatRate: 10,
    });
  });
  it("never turns a broken configuration into no invoices", () => {
    for (const env of [
      { INVOICING_PROVIDER: "beell" },
      { INVOICING_PROVIDER: "beel" },
      { ...beelEnv, BEEL_API_KEY: "sk_test_abc123" },
      { ...beelEnv, BEEL_COMPANY_ID: " " },
      { ...beelEnv, BEEL_VAT_RATE: "7" },
      { ...beelEnv, BEEL_VAT_RATE: "veintiuno" },
    ])
      expect(() => invoicingConfig(env)).toThrow(InvoicingConfigError);
  });
  it("requires an explicit opt-in and real payments for a production key", () => {
    const live = { ...beelEnv, BEEL_API_KEY: "beel_sk_live_abc123" };
    expect(() =>
      invoicingConfig({ ...live, PAYMENTS_PROVIDER: "stripe" }),
    ).toThrow("BEEL_ALLOW_LIVE=true");
    expect(() => invoicingConfig({ ...live, BEEL_ALLOW_LIVE: "true" })).toThrow(
      "PAYMENTS_PROVIDER=stripe",
    );
    expect(
      invoicingConfig({
        ...live,
        BEEL_ALLOW_LIVE: "true",
        PAYMENTS_PROVIDER: "stripe",
      }),
    ).toMatchObject({ live: true });
  });
});

describe("invoices for paid agreements", () => {
  let db: Database, repo: Repository, owner: Actor, alice: Actor;
  const now = new Date("2030-06-01T12:00:00Z");
  const card: PaymentPort = {
    provider: "stripe",
    record() {
      throw new Error("a card provider records through the webhook");
    },
  };
  beforeEach(() => {
    db = new Database(":memory:");
    migrate(db);
    repo = new Repository(db);
    repo.ensureWorkspace("quilla-demo", {
      name: "Test",
      tagline: "Testing the structure",
      accent: "#E8552B",
      monogram: "T",
    });
    for (const t of starterTemplates)
      repo.insertProduct("quilla-demo", t, now.toISOString());
    repo.actor({ id: "owner", name: "Owner", email: "owner@example.test" });
    repo.setRole("quilla-demo", "owner", "owner");
    owner = repo.actor({
      id: "owner",
      name: "Owner",
      email: "owner@example.test",
    });
    alice = repo.actor({
      id: "alice",
      name: "Alice",
      email: "alice@example.test",
    });
  });
  afterEach(() => db.close());
  const count = (table: "invoices" | "payments" | "agreements") =>
    db.one<{ n: number }>(`SELECT count(*) n FROM ${table}`)!.n;
  function accept(ops: Operations) {
    const template = starterTemplates.find((t) => t.id === "maritime")!;
    const requestId = ops.createRequest(alice, {
      productId: template.id,
      version: template.version,
      answers: {
        ...template.scenarios[0]!.input,
        startDate: "2030-06-01",
        endDate: "2030-06-05",
      },
    });
    const agreementId = ops.acceptOffer(alice, { requestId, confirm: true });
    return { requestId, agreementId, ...ops.agreement(alice, agreementId) };
  }
  const cardPayment = (
    ops: Operations,
    a: ReturnType<typeof accept>,
    eventId = "evt_1",
  ) =>
    ops.recordProviderPayment({
      provider: "stripe",
      workspaceId: alice.workspaceId,
      agreementId: a.agreementId,
      offerId: a.offer.id,
      eventId,
      sessionId: `cs_${eventId}`,
      amountMinor: a.offer.amountMinor,
      currency: "eur",
    });

  it("prepares no invoice when invoicing is off", () => {
    accept(new Operations(repo, () => now));
    expect(count("payments")).toBe(1);
    expect(count("invoices")).toBe(0);
  });
  it("prepares one invoice with the simulated payment, from the accepted offer", () => {
    const ops = new Operations(repo, () => now, undefined, true);
    const a = accept(ops);
    expect(a.invoice).toMatchObject({
      agreementId: a.agreementId,
      amountMinor: a.offer.amountMinor,
      currency: a.offer.currency,
      description: `${a.offer.snapshot.name} · ${a.agreement.reference} · del 01/06/2030 al 05/06/2030`,
      number: null,
      issuedAt: null,
    });
    // A repeated click reads the committed agreement; it prepares nothing new.
    ops.acceptOffer(alice, { requestId: a.requestId, confirm: true });
    expect(count("invoices")).toBe(1);
  });
  it("never commits a payment without its invoice", () => {
    repo.queueInvoice = () => {
      throw new Error("disk full");
    };
    expect(() =>
      accept(new Operations(repo, () => now, undefined, true)),
    ).toThrow("disk full");
    expect([count("agreements"), count("payments"), count("invoices")]).toEqual(
      [0, 0, 0],
    );
  });
  it("prepares the invoice when the card payment arrives, once per agreement", () => {
    const ops = new Operations(repo, () => now, card, true);
    const a = accept(ops);
    expect(count("invoices")).toBe(0);
    expect(cardPayment(ops, a)).toBe("recorded");
    expect(cardPayment(ops, a)).toBe("duplicate");
    expect(cardPayment(ops, a, "evt_2")).toBe("already_paid");
    expect(count("invoices")).toBe(1);
  });
  it("does not invoice a card payment for a cancelled agreement", () => {
    const ops = new Operations(repo, () => now, card, true);
    const a = accept(ops);
    ops.cancel(owner, a.agreementId);
    expect(cardPayment(ops, a)).toBe("recorded");
    expect(count("invoices")).toBe(0);
  });
  it("refuses to cancel an invoiced agreement", () => {
    const ops = new Operations(repo, () => now, undefined, true);
    const a = accept(ops);
    expect(() => ops.cancel(owner, a.agreementId)).toThrow(
      "factura rectificativa",
    );
    expect(ops.agreement(owner, a.agreementId).agreement.status).toBe(
      "pending",
    );
  });
  it("keeps the invoice content immutable and an issued invoice final", () => {
    const a = accept(new Operations(repo, () => now, undefined, true));
    expect(() => db.run("UPDATE invoices SET amount_minor=1")).toThrow(
      "immutable",
    );
    expect(() => db.run("DELETE FROM invoices")).toThrow("append-only");
    repo.markInvoiceIssued(
      alice.workspaceId,
      a.invoice!.id,
      { providerId: "inv_1", number: "F-2030/0001" },
      now.toISOString(),
    );
    expect(() => db.run("UPDATE invoices SET number='F-2030/0002'")).toThrow(
      "final",
    );
    expect(repo.invoice(alice.workspaceId, a.agreementId)).toMatchObject({
      providerId: "inv_1",
      number: "F-2030/0001",
      lastError: null,
    });
  });

  describe("issuing", () => {
    function fake(failures = 0) {
      const calls: Invoice[] = [];
      let remaining = failures;
      const provider: InvoicingProvider = {
        name: "fake",
        async issue(invoice) {
          calls.push(invoice);
          if (remaining-- > 0) throw new Error("BeeL. no responde");
          return {
            providerId: `inv_${invoice.agreementId}`,
            number: `F-2030/${String(calls.length).padStart(4, "0")}`,
          };
        },
        pdfUrl: async (providerId) => `https://pdf.example.test/${providerId}`,
      };
      return { calls, provider };
    }
    const prepared = () =>
      accept(new Operations(repo, () => now, undefined, true));
    const stored = (agreementId: string) =>
      repo.invoice(alice.workspaceId, agreementId)!;

    it("issues a prepared invoice and stores its number", async () => {
      const a = prepared();
      const { provider } = fake();
      const result = await new InvoiceDispatcher(
        repo,
        provider,
        () => now,
      ).issuePending(alice.workspaceId);
      expect(result).toEqual({ issued: 1, failed: 0 });
      expect(stored(a.agreementId)).toMatchObject({
        providerId: `inv_${a.agreementId}`,
        number: "F-2030/0001",
        issuedAt: now.toISOString(),
      });
      expect(repo.pendingInvoices(alice.workspaceId)).toHaveLength(0);
    });
    it("keeps a failed invoice pending with the reason, and issues it on retry", async () => {
      const a = prepared();
      const { calls, provider } = fake(1);
      const dispatcher = new InvoiceDispatcher(repo, provider, () => now);
      expect(await dispatcher.issuePending(alice.workspaceId)).toEqual({
        issued: 0,
        failed: 1,
        error: "BeeL. no responde",
      });
      expect(stored(a.agreementId)).toMatchObject({
        number: null,
        lastError: "BeeL. no responde",
      });
      expect(await dispatcher.issuePending(alice.workspaceId)).toEqual({
        issued: 1,
        failed: 0,
      });
      expect(stored(a.agreementId).lastError).toBeNull();
      // Both attempts send the same prepared invoice, so the provider can dedupe it.
      expect(calls.map((invoice) => invoice.id)).toEqual([
        a.invoice!.id,
        a.invoice!.id,
      ]);
    });
    it("never issues the same invoice twice when two triggers overlap", async () => {
      prepared();
      const { calls, provider } = fake();
      const dispatcher = new InvoiceDispatcher(repo, provider, () => now);
      const results = await Promise.all([
        dispatcher.issuePending(alice.workspaceId),
        dispatcher.issuePending(alice.workspaceId),
      ]);
      expect(calls).toHaveLength(1);
      expect(results.map((result) => result.issued)).toEqual([1, 0]);
    });
    it("explains a broken configuration on every pending invoice", async () => {
      const a = prepared();
      const result = await new InvoiceDispatcher(
        repo,
        unavailableInvoicing("beel", "Falta BEEL_COMPANY_ID."),
      ).issuePending(alice.workspaceId);
      expect(result.failed).toBe(1);
      expect(stored(a.agreementId).lastError).toBe("Falta BEEL_COMPANY_ID.");
    });
  });
});

describe("the BeeL. invoice", () => {
  const invoice: Invoice = {
    id: "invoice-1",
    agreementId: "agreement-1",
    description: "Seguro de viaje · AGR-1 · del 01/06/2030 al 05/06/2030",
    amountMinor: 3950,
    currency: "EUR",
    createdAt: "2030-06-01T12:00:00.000Z",
    providerId: null,
    number: null,
    issuedAt: null,
    lastError: null,
  };
  it("is a ticket for what the customer paid, VAT included, issued at once", () => {
    expect(invoiceBody(invoice, 21)).toEqual({
      type: "SIMPLIFIED",
      external_ref: "agreement-1",
      recipient: {},
      lines: [
        {
          description: invoice.description,
          quantity: 1,
          total_including_tax: 39.5,
          main_tax: { type: "IVA", percentage: 21, regime_key: "01" },
        },
      ],
      options: { issue_directly: true },
    });
  });
  it("refuses an amount that is not in euros", () => {
    expect(() => invoiceBody({ ...invoice, currency: "USD" }, 21)).toThrow(
      "euros",
    );
  });
});
