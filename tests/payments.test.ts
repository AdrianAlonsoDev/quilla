import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { Database, migrate, Repository } from "@quilla/database";
import {
  Operations,
  paymentsConfig,
  PaymentsConfigError,
  workQueue,
} from "@quilla/application";
import { starterTemplates, type Actor } from "@quilla/domain";
import {
  checkoutIdempotencyKey,
  checkoutParams,
  metadataKeys,
} from "../apps/web/src/server/payments/checkout";
import { handleStripeEvent } from "../apps/web/src/server/payments/webhook";

const stripeEnv = {
  PAYMENTS_PROVIDER: "stripe",
  STRIPE_SECRET_KEY: "sk_test_abc123",
  STRIPE_WEBHOOK_SECRET: "whsec_abc123",
  PUBLIC_URL: "https://quilla.example.test/",
};

describe("payments configuration", () => {
  it("defaults to the simulated payment with no variables", () => {
    expect(paymentsConfig({})).toEqual({ provider: "demo" });
    expect(paymentsConfig({ PAYMENTS_PROVIDER: "demo" })).toEqual({
      provider: "demo",
    });
  });
  it("accepts a complete test-mode configuration", () => {
    expect(paymentsConfig(stripeEnv)).toMatchObject({
      provider: "stripe",
      live: false,
      publicUrl: "https://quilla.example.test",
    });
  });
  it("never falls back to the simulation when Stripe is misconfigured", () => {
    for (const env of [
      { PAYMENTS_PROVIDER: "stripe" },
      { ...stripeEnv, STRIPE_SECRET_KEY: "" },
      { ...stripeEnv, STRIPE_WEBHOOK_SECRET: "nope" },
      { ...stripeEnv, PUBLIC_URL: "not a url" },
      { PAYMENTS_PROVIDER: "strpie" },
    ])
      expect(() => paymentsConfig(env)).toThrow(PaymentsConfigError);
  });
  it("requires an explicit opt-in for live keys", () => {
    const live = { ...stripeEnv, STRIPE_SECRET_KEY: "sk_live_abc123" };
    expect(() => paymentsConfig(live)).toThrow("STRIPE_ALLOW_LIVE=true");
    expect(
      paymentsConfig({ ...live, STRIPE_ALLOW_LIVE: "true" }),
    ).toMatchObject({ live: true });
    expect(() =>
      paymentsConfig({
        ...live,
        STRIPE_ALLOW_LIVE: "true",
        PUBLIC_URL: "http://example.test",
      }),
    ).toThrow("https");
  });
});

describe("card payments through a provider", () => {
  let db: Database, repo: Repository, ops: Operations, alice: Actor;
  let owner: Actor;
  const now = new Date("2030-06-01T12:00:00Z");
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
    ops = new Operations(repo, () => now, {
      provider: "stripe",
      record() {
        throw new Error("a card provider records through the webhook");
      },
    });
  });
  afterEach(() => db.close());
  function accepted() {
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
    const { offer } = ops.agreement(alice, agreementId);
    return { agreementId, offer };
  }
  const input = (
    a: ReturnType<typeof accepted>,
    over: Record<string, unknown> = {},
  ) => ({
    provider: "stripe",
    workspaceId: alice.workspaceId,
    agreementId: a.agreementId,
    offerId: a.offer.id,
    eventId: "evt_1",
    sessionId: "cs_test_1",
    amountMinor: a.offer.amountMinor,
    currency: "eur", // Stripe sends lower case
    ...over,
  });
  const payments = () =>
    db.one<{ n: number }>("SELECT count(*) n FROM payments")!.n;

  it("accepts without a payment and offers checkout details", () => {
    const a = accepted();
    expect(payments()).toBe(0);
    expect(ops.agreement(alice, a.agreementId).payment).toBeUndefined();
    expect(
      ops.checkoutDetails(alice, { agreementId: a.agreementId }),
    ).toMatchObject({
      amountMinor: a.offer.amountMinor,
      currency: a.offer.currency,
      offerId: a.offer.id,
    });
    expect(() => ops.activate(owner, a.agreementId)).toThrow();
  });
  it("records a verified payment once and ignores a repeated event", () => {
    const a = accepted();
    expect(ops.recordProviderPayment(input(a))).toBe("recorded");
    expect(ops.recordProviderPayment(input(a))).toBe("duplicate");
    expect(payments()).toBe(1);
    expect(ops.agreement(alice, a.agreementId).payment).toMatchObject({
      provider: "stripe",
      checkoutSessionId: "cs_test_1",
    });
    expect(
      db.one("SELECT * FROM outbox WHERE subject='Pago recibido'"),
    ).toBeTruthy();
    expect(() =>
      ops.checkoutDetails(alice, { agreementId: a.agreementId }),
    ).toThrow("ya está pagado");
    ops.activate(owner, a.agreementId);
    expect(ops.agreement(alice, a.agreementId).agreement.status).toBe("active");
  });
  it("rejects a mismatched amount, currency, offer or workspace", () => {
    const a = accepted();
    for (const over of [
      { amountMinor: a.offer.amountMinor - 1 },
      { currency: "usd" },
      { offerId: "other" },
      { workspaceId: "elsewhere" },
    ])
      expect(() => ops.recordProviderPayment(input(a, over))).toThrow();
    expect(payments()).toBe(0);
  });
  it("keeps the first payment when a second session is paid, and flags it", () => {
    const a = accepted();
    ops.recordProviderPayment(input(a));
    expect(
      ops.recordProviderPayment(
        input(a, { eventId: "evt_2", sessionId: "cs_2" }),
      ),
    ).toBe("already_paid");
    expect(payments()).toBe(1);
    expect(
      db.one("SELECT * FROM audit_events WHERE action LIKE 'Duplicate card%'"),
    ).toBeTruthy();
  });
  it("keeps an unpaid card agreement out of the team's attention list", () => {
    const a = accepted();
    const queue = () =>
      workQueue({ ...ops.overview(owner), conversations: [] });
    expect(queue().attention.map((i) => i.id)).not.toContain(a.agreementId);
    expect(queue().waiting.map((i) => i.id)).toContain(a.agreementId);
    ops.recordProviderPayment(input(a));
    expect(queue().attention.map((i) => i.id)).toContain(a.agreementId);
  });
  it("blocks cancelling an agreement paid through Stripe", () => {
    const a = accepted();
    ops.recordProviderPayment(input(a));
    expect(() => ops.cancel(owner, a.agreementId)).toThrow("panel de Stripe");
    expect(ops.agreement(alice, a.agreementId).agreement.status).toBe(
      "pending",
    );
  });
  it("still lets the team cancel an unpaid agreement", () => {
    const a = accepted();
    ops.cancel(owner, a.agreementId);
    expect(ops.agreement(alice, a.agreementId).agreement.status).toBe(
      "cancelled",
    );
  });
  it("turns a constructed webhook event into a payment", () => {
    const a = accepted();
    const event = (over: Record<string, unknown> = {}, type?: string) => ({
      id: "evt_9",
      type: type ?? "checkout.session.completed",
      data: {
        object: {
          id: "cs_test_9",
          payment_status: "paid",
          amount_total: a.offer.amountMinor,
          currency: "eur",
          metadata: {
            [metadataKeys.workspace]: alice.workspaceId,
            [metadataKeys.agreement]: a.agreementId,
            [metadataKeys.offer]: a.offer.id,
          },
          ...over,
        },
      },
    });
    expect(handleStripeEvent(event({ payment_status: "unpaid" }), ops)).toBe(
      "ignored",
    );
    expect(handleStripeEvent(event({ metadata: {} }), ops)).toBe("ignored");
    expect(handleStripeEvent(event({}, "charge.refunded"), ops)).toBe(
      "ignored",
    );
    expect(() => handleStripeEvent(event({ amount_total: 1 }), ops)).toThrow(
      "no coinciden",
    );
    expect(payments()).toBe(0);
    expect(handleStripeEvent(event(), ops)).toBe("recorded");
    expect(handleStripeEvent(event(), ops)).toBe("duplicate");
    expect(payments()).toBe(1);
  });
  it("builds the checkout from the stored offer with a stable idempotency key", () => {
    const a = accepted();
    const details = ops.checkoutDetails(alice, { agreementId: a.agreementId });
    const params = checkoutParams("https://quilla.example.test", details);
    expect(params.line_items[0]!.price_data).toMatchObject({
      currency: "eur",
      unit_amount: a.offer.amountMinor,
    });
    expect(params.metadata[metadataKeys.agreement]).toBe(a.agreementId);
    expect(params.success_url).toBe(
      `https://quilla.example.test/portal/agreements/${a.agreementId}?pago=ok`,
    );
    expect(checkoutIdempotencyKey(a.agreementId, now)).toBe(
      checkoutIdempotencyKey(a.agreementId, new Date(now.getTime() + 60_000)),
    );
  });
});

it("migration 5 keeps existing simulated payments and allows Stripe ones", () => {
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
    // Put `payments` back in its shape before migration 5 (old CHECK, no column).
    db.raw.exec(`PRAGMA foreign_keys=OFF;
      CREATE TABLE payments_old (id TEXT PRIMARY KEY, event_key TEXT NOT NULL UNIQUE, workspace_id TEXT NOT NULL REFERENCES workspaces(id), agreement_id TEXT NOT NULL UNIQUE REFERENCES agreements(id), amount_minor INTEGER NOT NULL CHECK(amount_minor>=0), currency TEXT NOT NULL, status TEXT NOT NULL CHECK(status='succeeded'), provider TEXT NOT NULL CHECK(provider='demo'), created_at TEXT NOT NULL, FOREIGN KEY(workspace_id,agreement_id) REFERENCES agreements(workspace_id,id));
      INSERT INTO payments_old SELECT id,event_key,workspace_id,agreement_id,amount_minor,currency,status,provider,created_at FROM payments;
      DROP TABLE payments;
      ALTER TABLE payments_old RENAME TO payments;
      CREATE TRIGGER immutable_payments_update BEFORE UPDATE ON payments BEGIN SELECT RAISE(ABORT,'Payments are append-only'); END;
      CREATE TRIGGER immutable_payments_delete BEFORE DELETE ON payments BEGIN SELECT RAISE(ABORT,'Payments are append-only'); END;
      DELETE FROM schema_migrations WHERE version=5;
      PRAGMA foreign_keys=ON;`);
    const before = db.one<object>("SELECT * FROM payments");
    migrate(db);
    migrate(db);
    expect(db.one("SELECT * FROM payments")).toMatchObject({
      ...before,
      checkout_session_id: null,
    });
    expect(ops.agreement(alice, agreementId).payment?.provider).toBe("demo");
    expect(() => db.run("DELETE FROM payments")).toThrow("append-only");
    expect(db.all("SELECT version FROM schema_migrations")).toHaveLength(7);
  } finally {
    db.close();
  }
});
