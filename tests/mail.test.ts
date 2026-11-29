import { beforeEach, describe, expect, it } from "vitest";
import { Database, migrate, Repository } from "@quilla/database";
import {
  NoticeDispatcher,
  mailProviderFromEnv,
  renderNoticeEmail,
  senderFor,
  type EmailMessage,
  type MailProvider,
} from "@quilla/application";
import { starterTemplates, paymentMethodLabel } from "@quilla/domain";

const now = "2030-06-01T12:00:00.000Z";
let repo: Repository;
let workspaceId: string;
let customerId: string;
function prepare(subject: string, body = "Contenido") {
  const owner = repo.actor({
    id: "owner",
    name: "Owner",
    email: "owner@example.test",
  });
  repo.notify(owner, customerId, subject, body, now);
}
beforeEach(() => {
  const db = new Database(":memory:");
  migrate(db);
  repo = new Repository(db);
  repo.ensureWorkspace("quilla-demo", {
    name: "Náutica Test",
    tagline: "x",
    accent: "#E8552B",
    monogram: "N",
  });
  for (const t of starterTemplates) repo.insertProduct("quilla-demo", t, now);
  const owner = repo.actor({
    id: "owner",
    name: "Owner",
    email: "owner@example.test",
  });
  repo.setRole(owner.workspaceId, owner.userId, "owner");
  workspaceId = owner.workspaceId;
  customerId = repo.actor({
    id: "alice",
    name: "Alice",
    email: "alice@example.test",
  }).customerId!;
});
function fake(fail: (message: EmailMessage) => boolean = () => false) {
  const sent: EmailMessage[] = [];
  const provider: MailProvider = {
    name: "fake",
    async send(message) {
      if (fail(message)) throw new Error("El proveedor no responde");
      sent.push(message);
    },
  };
  return { sent, provider };
}

describe("notice dispatcher", () => {
  it("sends pending notices in order and marks them sent once", async () => {
    prepare("Primero");
    prepare("Segundo");
    const { sent, provider } = fake();
    const dispatcher = new NoticeDispatcher(
      repo,
      provider,
      { EMAIL_FROM: "avisos@example.test" },
      () => new Date(now),
    );
    expect(await dispatcher.sendPending(workspaceId)).toEqual({
      sent: 2,
      failed: 0,
    });
    expect(sent.map((m) => m.subject)).toEqual(["Primero", "Segundo"]);
    expect(sent[0]).toMatchObject({
      to: "alice@example.test",
      from: "Náutica Test <avisos@example.test>",
    });
    expect(repo.outbox(workspaceId).every((n) => n.sentAt === now)).toBe(true);
    await dispatcher.sendPending(workspaceId);
    expect(sent).toHaveLength(2);
  });

  it("keeps a notice pending with its error when sending fails, then retries it", async () => {
    prepare("Falla");
    prepare("Sale");
    let down = true;
    const { sent, provider } = fake((m) => down && m.subject === "Falla");
    const dispatcher = new NoticeDispatcher(repo, provider);
    const first = await dispatcher.sendPending(workspaceId);
    expect(first).toMatchObject({
      sent: 1,
      failed: 1,
      error: "El proveedor no responde",
    });
    const rows = repo.outbox(workspaceId);
    expect(rows.find((n) => n.subject === "Falla")).toMatchObject({
      sentAt: null,
      lastError: "El proveedor no responde",
    });
    expect(rows.find((n) => n.subject === "Sale")?.sentAt).not.toBeNull();
    down = false;
    expect(await dispatcher.sendPending(workspaceId)).toMatchObject({
      sent: 1,
      failed: 0,
    });
    expect(sent.map((m) => m.subject)).toEqual(["Sale", "Falla"]);
    const retried = repo.outbox(workspaceId).find((n) => n.subject === "Falla");
    expect(retried?.lastError).toBeNull();
    expect(retried?.sentAt).toEqual(expect.any(String));
  });

  it("never delivers a notice twice when triggers overlap", async () => {
    prepare("Una vez");
    const { sent, provider } = fake();
    const dispatcher = new NoticeDispatcher(repo, provider);
    await Promise.all([
      dispatcher.sendPending(workspaceId),
      dispatcher.sendPending(workspaceId),
    ]);
    expect(sent).toHaveLength(1);
  });
});

describe("mail configuration and template", () => {
  it("defaults to the console and explains a broken configuration", async () => {
    expect(mailProviderFromEnv({}).name).toBe("console");
    const resend = mailProviderFromEnv({ EMAIL_PROVIDER: "resend" });
    await expect(resend.send({} as EmailMessage)).rejects.toThrow(
      /RESEND_API_KEY/,
    );
    await expect(
      mailProviderFromEnv({ EMAIL_PROVIDER: "otro" }).send({} as EmailMessage),
    ).rejects.toThrow(/no existe/);
    expect(senderFor({}, 'Mar "Azul"')).toBe("Mar Azul <avisos@localhost>");
    expect(senderFor({ EMAIL_FROM: "A <a@x.test>" }, "B")).toBe("A <a@x.test>");
  });

  it("posts to Resend with the key and reports its refusal", async () => {
    const calls: { url: string; init: RequestInit }[] = [];
    const reply = (status: number, body: unknown) =>
      (async (url: string, init: RequestInit) => {
        calls.push({ url, init });
        return new Response(JSON.stringify(body), { status });
      }) as unknown as typeof fetch;
    const message: EmailMessage = {
      from: "A <a@x.test>",
      to: "b@x.test",
      subject: "Hola",
      text: "t",
      html: "<p>t</p>",
      idempotencyKey: "n1",
    };
    const env = {
      EMAIL_PROVIDER: "resend",
      RESEND_API_KEY: "re_test",
      EMAIL_FROM: "a@x.test",
    };
    await mailProviderFromEnv(env, reply(200, { id: "1" })).send(message);
    expect(calls[0]!.url).toBe("https://api.resend.com/emails");
    expect(
      (calls[0]!.init.headers as Record<string, string>).Authorization,
    ).toBe("Bearer re_test");
    await expect(
      mailProviderFromEnv(
        env,
        reply(422, { message: "dominio sin verificar" }),
      ).send(message),
    ).rejects.toThrow("(422): dominio sin verificar");
  });

  it("escapes the notice text and ignores a malformed accent", () => {
    const { html, text } = renderNoticeEmail({
      brandName: "Mar <b>",
      accent: "red;x",
      subject: "Hola",
      body: "Línea <script>\nsegunda",
    });
    expect(html).not.toContain("<script>");
    expect(html).toContain("Línea &lt;script&gt;<br>segunda");
    expect(html).not.toContain("red;x");
    expect(text).toContain("— Mar <b>");
  });

  it("labels the payment method for receipts", () => {
    expect(paymentMethodLabel("demo")).toBe("Pago simulado");
    expect(paymentMethodLabel("stripe")).toBe("Tarjeta (Stripe)");
  });
});
