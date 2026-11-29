import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { Database, migrate, Repository } from "@quilla/database";
import {
  environmentOf,
  InvoiceDispatcher,
  invoicingConfig,
  InvoicingConfigError,
  Operations,
  unavailableInvoicing,
  type InvoicingProvider,
  type PaymentPort,
} from "@quilla/application";
import { starterTemplates, type Actor, type Invoice } from "@quilla/domain";
// The SDK is a dependency of the web app only; import the ESM build its code
// resolves, so `instanceof BeeLApiError` sees the same class.
import { BeeLApiError } from "../apps/web/node_modules/@beel_es/sdk/dist/index.mjs";
import {
  explainFailure,
  invoiceBody,
  issuedInvoice,
} from "../apps/web/src/server/invoicing/beel-invoice";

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
      environment: "test",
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
    ).toMatchObject({ environment: "live" });
  });
  it("treats only a live key as live", () => {
    expect(environmentOf("beel_sk_live_abc123")).toBe("live");
    expect(environmentOf("beel_sk_test_abc123")).toBe("test");
    expect(environmentOf("not a key")).toBe("test");
    expect(environmentOf(undefined)).toBe("test");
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
    const ops = new Operations(repo, () => now, undefined, "test");
    const a = accept(ops);
    expect(a.invoice).toMatchObject({
      agreementId: a.agreementId,
      environment: "test",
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
  it("never invoices a simulated payment with a live provider", () => {
    accept(new Operations(repo, () => now, undefined, "live"));
    expect(count("payments")).toBe(1);
    expect(count("invoices")).toBe(0);
  });
  it("invoices a card payment with a live provider", () => {
    const ops = new Operations(repo, () => now, card, "live");
    cardPayment(ops, accept(ops));
    expect(
      db.one<{ environment: string }>("SELECT environment FROM invoices"),
    ).toEqual({ environment: "live" });
  });
  it("never commits a payment without its invoice", () => {
    repo.queueInvoice = () => {
      throw new Error("disk full");
    };
    expect(() =>
      accept(new Operations(repo, () => now, undefined, "test")),
    ).toThrow("disk full");
    expect([count("agreements"), count("payments"), count("invoices")]).toEqual(
      [0, 0, 0],
    );
  });
  it("prepares the invoice when the card payment arrives, once per agreement", () => {
    const ops = new Operations(repo, () => now, card, "test");
    const a = accept(ops);
    expect(count("invoices")).toBe(0);
    expect(cardPayment(ops, a)).toBe("recorded");
    expect(cardPayment(ops, a)).toBe("duplicate");
    expect(cardPayment(ops, a, "evt_2")).toBe("already_paid");
    expect(count("invoices")).toBe(1);
  });
  it("does not invoice a card payment for a cancelled agreement", () => {
    const ops = new Operations(repo, () => now, card, "test");
    const a = accept(ops);
    ops.cancel(owner, a.agreementId);
    expect(cardPayment(ops, a)).toBe("recorded");
    expect(count("invoices")).toBe(0);
  });
  it("refuses to cancel an invoiced agreement", () => {
    const ops = new Operations(repo, () => now, undefined, "test");
    const a = accept(ops);
    expect(() => ops.cancel(owner, a.agreementId)).toThrow(
      "factura rectificativa",
    );
    expect(ops.agreement(owner, a.agreementId).agreement.status).toBe(
      "pending",
    );
  });
  it("keeps the invoice content immutable and an issued invoice final", () => {
    const a = accept(new Operations(repo, () => now, undefined, "test"));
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
    function fake(failures = 0, environment: Invoice["environment"] = "test") {
      const calls: Invoice[] = [];
      let remaining = failures;
      const provider: InvoicingProvider = {
        name: "fake",
        environment,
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
      accept(new Operations(repo, () => now, undefined, "test"));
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
      expect(repo.pendingInvoices(alice.workspaceId, "test")).toHaveLength(0);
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
        unavailableInvoicing("beel", "test", "Falta BEEL_COMPANY_ID."),
      ).issuePending(alice.workspaceId);
      expect(result.failed).toBe(1);
      expect(stored(a.agreementId).lastError).toBe("Falta BEEL_COMPANY_ID.");
    });
    it("leaves an invoice prepared in the sandbox alone after switching to a live key", async () => {
      const a = prepared();
      const { calls, provider } = fake(0, "live");
      expect(
        await new InvoiceDispatcher(repo, provider).issuePending(
          alice.workspaceId,
        ),
      ).toEqual({ issued: 0, failed: 0 });
      expect(calls).toHaveLength(0);
      expect(stored(a.agreementId)).toMatchObject({
        environment: "test",
        number: null,
      });
    });
  });
});

describe("the BeeL. invoice", () => {
  const invoice: Invoice = {
    id: "invoice-1",
    agreementId: "agreement-1",
    environment: "test",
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
  it("counts only a numbered, live invoice as issued", () => {
    expect(
      issuedInvoice({ id: "inv_1", status: "ISSUED", invoice_number: "F-1" }),
    ).toEqual({ providerId: "inv_1", number: "F-1" });
    expect(() =>
      issuedInvoice({ id: "inv_1", status: "VOIDED", invoice_number: "F-1" }),
    ).toThrow("anulada");
    expect(() =>
      issuedInvoice({ id: "inv_1", status: "DRAFT", invoice_number: null }),
    ).toThrow("sin emitir (DRAFT)");
  });
  it("tells the team what BeeL. answered, or that it did not answer", () => {
    const rejected = new BeeLApiError(
      "Simplified invoice above the legal limit",
      400,
      "BAD_REQUEST",
      undefined,
      undefined,
      "SIMPLIFIED_INVOICE_EXCEEDS_LEGAL_LIMIT",
    );
    expect(explainFailure(rejected, "emitir la factura").message).toBe(
      "BeeL. no ha podido emitir la factura (400 SIMPLIFIED_INVOICE_EXCEEDS_LEGAL_LIMIT): Simplified invoice above the legal limit",
    );
    expect(
      explainFailure(new TypeError("fetch failed"), "emitir la factura")
        .message,
    ).toBe(
      "No se pudo contactar con BeeL. para emitir la factura. Inténtalo de nuevo.",
    );
  });
});

it("migration 7 adds invoices to an existing database without invoicing its past payments", () => {
  const db = new Database(":memory:");
  try {
    migrate(db);
    const repo = new Repository(db);
    const at = "2030-06-01T12:00:00Z";
    repo.ensureWorkspace("quilla-demo", {
      name: "Test",
      tagline: "Testing the structure",
      accent: "#E8552B",
      monogram: "T",
    });
    const template = starterTemplates.find((t) => t.id === "maritime")!;
    repo.insertProduct("quilla-demo", template, at);
    const alice = repo.actor({
      id: "alice",
      name: "Alice",
      email: "alice@example.test",
    });
    const ops = new Operations(repo, () => new Date(at));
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
    // Put the database back in its shape before migration 7.
    db.raw.exec(
      "DROP TABLE invoices; DELETE FROM schema_migrations WHERE version=7;",
    );
    const before = db.one<object>("SELECT * FROM payments");
    migrate(db);
    migrate(db);
    expect(db.one("SELECT * FROM payments")).toEqual(before);
    expect(db.one<{ n: number }>("SELECT count(*) n FROM invoices")!.n).toBe(0);
    expect(ops.agreement(alice, agreementId).invoice).toBeUndefined();
    expect(() =>
      db.run(
        "INSERT INTO invoices(id,workspace_id,agreement_id,environment,description,amount_minor,currency,created_at) VALUES('x','quilla-demo',?,'staging','x',1,'EUR',?)",
        agreementId,
        at,
      ),
    ).toThrow("CHECK");
    expect(db.all("SELECT version FROM schema_migrations")).toHaveLength(7);
  } finally {
    db.close();
  }
});
