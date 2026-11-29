import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { Database, migrate, Repository } from "@quilla/database";
import { Operations } from "@quilla/application";
import { starterTemplates, DomainError, type Actor } from "@quilla/domain";
let db: Database,
  repo: Repository,
  ops: Operations,
  owner: Actor,
  alice: Actor,
  bob: Actor;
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
  owner = repo.actor({
    id: "owner",
    name: "Owner",
    email: "owner@example.test",
  });
  repo.setRole(owner.workspaceId, owner.userId, "owner");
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
  bob = repo.actor({ id: "bob", name: "Bob", email: "bob@example.test" });
  ops = new Operations(repo, () => now);
});
afterEach(() => db.close());
function request(user = alice) {
  const template = starterTemplates.find(
    (template) => template.id === "maritime",
  )!;
  return ops.createRequest(user, {
    productId: template.id,
    version: template.version,
    answers: {
      ...template.scenarios[0]!.input,
      startDate: "2030-06-01",
      endDate: "2030-06-05",
    },
  });
}
function agreement() {
  return ops.acceptOffer(alice, { requestId: request(), confirm: true });
}
it("summarizes the workspace with scoped counts", () => {
  request();
  const counts = repo.workbenchCounts(owner.workspaceId);
  expect(Object.getPrototypeOf(counts)).toBe(Object.prototype);
  expect(counts.requests).toBe(1);
  expect(counts.offers).toBe(1);
  expect(counts.cases).toBe(0);
});
describe("the business journey", () => {
  it("accepts exactly once, with a payment and a separately activated agreement", () => {
    const id = request();
    const a = ops.acceptOffer(alice, { requestId: id, confirm: true });
    expect(ops.acceptOffer(alice, { requestId: id, confirm: true })).toBe(a);
    expect(db.one<{ n: number }>("SELECT count(*) n FROM payments")?.n).toBe(1);
    expect(ops.agreement(alice, a).agreement.status).toBe("pending");
    expect(ops.overview(alice).requests.find((r) => r.id === id)?.status).toBe(
      "closed",
    );
    expect(ops.request(alice, id).request.status).toBe("closed");
    ops.activate(owner, a);
    expect(ops.agreement(alice, a).agreement.status).toBe("active");
    expect(() => ops.activate(owner, a)).toThrow();
  });
  it("rolls back all effects when a payment fails", () => {
    const id = request();
    expect(() =>
      new Operations(repo, () => now, {
        record() {
          throw new DomainError("El pago simulado ha fallado.");
        },
      }).acceptOffer(alice, { requestId: id, confirm: true }),
    ).toThrow("pago simulado ha fallado");
    expect(repo.offer(alice.workspaceId, id)?.status).toBe("sent");
    expect(ops.overview(alice).agreements).toHaveLength(0);
    expect(db.one<{ n: number }>("SELECT count(*) n FROM payments")?.n).toBe(0);
    expect(
      ops.acceptOffer(alice, { requestId: id, confirm: true }),
    ).toBeTruthy();
  });
  it("enforces ownership on every linked resource and internal messages", () => {
    const id = agreement();
    const c = ops.openCase(alice, {
      agreementId: id,
      title: "Help needed",
      description: "Please review these details.",
      incidentDate: "2030-06-01",
    });
    ops.postMessage(owner, {
      caseId: c,
      body: "Private team context",
      visibility: "internal",
    });
    ops.postMessage(owner, {
      caseId: c,
      body: "Public response",
      visibility: "shared",
    });
    expect(ops.case(alice, c).messages.map((m) => m.body)).toEqual([
      "Please review these details.",
      "Public response",
    ]);
    expect(() => ops.case(bob, c)).toThrow();
    expect(() => ops.agreement(bob, id)).toThrow();
    expect(() =>
      ops.postMessage(alice, {
        caseId: c,
        body: "Not allowed",
        visibility: "internal",
      }),
    ).toThrow();
    expect(() => ops.activate(alice, id)).toThrow();
    expect(() => ops.customers(alice)).toThrow();
    ops.upload(alice, c, {
      name: "note.txt",
      mime: "text/plain",
      content: new TextEncoder().encode("A useful note"),
    });
    const d = ops.case(alice, c).documents[0]!;
    expect(() => ops.download(bob, d.id)).toThrow();
    expect(ops.download(alice, d.id).name).toBe("note.txt");
  });
  it("does not leak customer notes and scopes other workspaces", () => {
    const id = request();
    ops.updateCustomer(owner, {
      id: alice.customerId,
      notes: "Private",
      company: "Test",
    });
    expect(ops.request(alice, id).customer).not.toHaveProperty("notes");
    expect(() =>
      ops.request({ ...owner, workspaceId: "another" }, id),
    ).toThrow();
    expect(ops.overview(bob).requests).toHaveLength(0);
    expect(() => ops.request(bob, id)).toThrow();
  });
  it("pins old offers when the brand and product evolve", () => {
    const id = request();
    const old = repo.offer(alice.workspaceId, id)!;
    const t = structuredClone(
      starterTemplates.find((template) => template.id === "maritime")!,
    );
    t.version += 1;
    t.name = "A new product name";
    const draft = ops.draft(owner, t).id;
    ops.publish(owner, draft, 1);
    ops.saveBrand(owner, {
      name: "New workshop",
      tagline: "New brand, same structure",
      accent: "#123456",
      monogram: "N",
    });
    const still = repo.offer(alice.workspaceId, id)!;
    expect(still.snapshot).toEqual(old.snapshot);
    expect(still.brandSnapshot.name).toBe("Test");
    expect(() =>
      ops.createRequest(alice, {
        productId: t.id,
        version: 1,
        answers: old.answers,
      }),
    ).toThrow("cambiado");
    expect(() => ops.publish(owner, draft, 1)).toThrow();
    expect(() => ops.discardDraft(owner, draft, 1)).toThrow();
  });
  it("lets only the workspace owner discard an unpublished draft without changing the product", () => {
    const current = repo.products(owner.workspaceId)[0]!;
    const draft = ops.draft(owner, {
      ...current.template,
      version: current.version + 1,
    }).id;
    expect(() => ops.discardDraft(alice, draft, 1)).toThrow();
    expect(() =>
      ops.discardDraft({ ...owner, workspaceId: "another" }, draft, 1),
    ).toThrow();
    expect(repo.draft(owner.workspaceId, draft)).toBeDefined();
    ops.discardDraft(owner, draft, 1);
    expect(repo.draft(owner.workspaceId, draft)).toBeUndefined();
    expect(repo.product(owner.workspaceId, current.id).template).toEqual(
      current.template,
    );
  });
  it("updates one unpublished draft and preserves its document provenance", () => {
    const current = repo.products(owner.workspaceId)[0]!;
    const template = { ...current.template, version: current.version + 1 };
    const draft = ops.draft(
      owner,
      template,
      "Campos y precios heredados del documento base.",
    ).id;
    expect(() => ops.draft(alice, template, "", draft)).toThrow();
    expect(() =>
      ops.draft({ ...owner, workspaceId: "another" }, template, "", draft),
    ).toThrow();
    expect(
      ops.draft(
        owner,
        { ...template, name: "Producto revisado" },
        "Editor visual",
        draft,
        1,
      ).id,
    ).toBe(draft);
    expect(repo.draft(owner.workspaceId, draft)?.notes).toContain("heredados");
    expect(repo.drafts(owner.workspaceId)).toHaveLength(1);
    ops.publish(owner, draft, 2);
    expect(() => ops.draft(owner, template, "", draft)).toThrow();
    expect(repo.product(owner.workspaceId, current.id).template.name).toBe(
      "Producto revisado",
    );
  });
  it("makes draft retries idempotent and rejects stale edits, publication and discard", () => {
    const current = repo.products(owner.workspaceId)[0]!;
    const first = { ...current.template, version: current.version + 1 };
    const saved = ops.draft(owner, first);
    expect(ops.draft(owner, first)).toEqual(saved);
    expect(repo.drafts(owner.workspaceId)).toHaveLength(1);
    expect(() => ops.draft(owner, { ...first, name: "Another tab" })).toThrow(
      "Ya hay",
    );
    const updated = ops.draft(
      owner,
      { ...first, name: "New name" },
      "",
      saved.id,
      1,
    );
    expect(updated.revision).toBe(2);
    expect(() =>
      ops.draft(
        owner,
        { ...first, summary: "A conflicting change from another tab" },
        "",
        saved.id,
        1,
      ),
    ).toThrow("otra pantalla");
    expect(repo.draft(owner.workspaceId, saved.id)?.template.name).toBe(
      "New name",
    );
    expect(() => ops.publish(owner, saved.id, 1)).toThrow("revisaste");
    expect(() => ops.discardDraft(owner, saved.id, 1)).toThrow("cambiado");
    ops.publish(owner, saved.id, 2);
    expect(() => ops.draft(owner, first)).toThrow("cambiado");
    expect(repo.product(owner.workspaceId, current.id).template.name).toBe(
      "New name",
    );
  });
  it("rejects expired offers and client-supplied amounts", () => {
    const id = request();
    const future = new Operations(repo, () => new Date("2030-06-03T12:00:00Z"));
    expect(() =>
      future.acceptOffer(alice, { requestId: id, confirm: true }),
    ).toThrow();
    expect(() =>
      ops.acceptOffer(alice, { requestId: id, confirm: true, amountMinor: 1 }),
    ).toThrow();
    expect(() =>
      ops.prepareManualOffer(owner, { requestId: id, amountMinor: 1 }),
    ).toThrow();
  });
  it("database protects immutable products, payment and offer values", () => {
    const id = agreement();
    expect(() => db.run("UPDATE product_versions SET definition='{}'")).toThrow(
      "immutable",
    );
    expect(() => db.run("UPDATE offers SET amount_minor=1")).toThrow(
      "immutable",
    );
    expect(() => db.run("DELETE FROM payments")).toThrow("append-only");
    expect(ops.agreement(alice, id).payment).toBeTruthy();
  });
  it("rejects disguised attachments and invalid case transitions", () => {
    const id = agreement();
    const c = ops.openCase(alice, {
      agreementId: id,
      title: "A report",
      description: "Please review the report.",
      incidentDate: "2030-06-01",
    });
    expect(() =>
      ops.upload(alice, c, {
        name: "bad.pdf",
        mime: "application/pdf",
        content: new TextEncoder().encode("<script>"),
      }),
    ).toThrow("contenido");
    expect(() =>
      ops.updateCase(owner, {
        caseId: c,
        status: "resolved",
        priority: "normal",
      }),
    ).toThrow();
    ops.updateCase(owner, {
      caseId: c,
      status: "in_review",
      priority: "urgent",
    });
    ops.updateCase(owner, {
      caseId: c,
      status: "resolved",
      priority: "normal",
    });
    expect(ops.case(alice, c).record.status).toBe("resolved");
  });
});

describe("conversations and claim management", () => {
  it("opens a question before buying, keeps unread counts private, and records read receipts", () => {
    const id = ops.openCase(alice, {
      kind: "question",
      title: "Fechas de mi viaje",
      description: "¿Puedo cambiar las fechas antes de contratar?",
      incidentDate: "2030-06-01",
    });
    expect(ops.case(alice, id).agreement).toBeNull();
    expect(() =>
      ops.updateCase(owner, {
        caseId: id,
        status: "approved",
        priority: "normal",
      }),
    ).toThrow("consultas");
    expect(ops.conversations(owner).find((c) => c.id === id)?.unread).toBe(1);
    expect(ops.conversations(alice).find((c) => c.id === id)?.unread).toBe(0);
    expect(ops.conversations(bob)).toHaveLength(0);
    const first = ops.case(owner, id).messages[0]!;
    expect(() => ops.markRead(bob, id, first.sequence)).toThrow();
    expect(() => ops.markRead(owner, id, first.sequence + 999)).toThrow();
    ops.markRead(owner, id, first.sequence);
    expect(ops.case(alice, id).messages[0]!.seenByOther).toBe(true);
    ops.postMessage(owner, {
      caseId: id,
      body: "Solo para el equipo",
      visibility: "internal",
    });
    expect(ops.conversations(alice)[0]!.unread).toBe(0);
    ops.postMessage(owner, {
      caseId: id,
      body: "Sí, antes de aceptar el presupuesto.",
      visibility: "shared",
    });
    expect(ops.conversations(alice)[0]!.unread).toBe(1);
    expect(ops.conversations(alice)[0]!.lastMessage).not.toContain("Solo para");
    const last = ops.case(alice, id).messages.at(-1)!;
    ops.markRead(alice, id, last.sequence);
    ops.markRead(alice, id, first.sequence);
    expect(ops.conversations(alice)[0]!.unread).toBe(0);
    expect(ops.case(owner, id).messages.at(-1)!.seenByOther).toBe(true);
  });
  it("authorizes claim assignment, validates amounts and allows reviewed decisions", () => {
    const id = ops.openCase(alice, {
      agreementId: agreement(),
      kind: "claim",
      title: "Incidente en puerto",
      description: "Accidente ficticio durante una inspección.",
      incidentDate: "2030-06-01",
      incidentLocation: "Valencia",
      incidentType: "Accidente personal",
    });
    expect(ops.case(owner, id).record.incidentLocation).toBe("Valencia");
    const assign = {
      caseId: id,
      assignedTo: owner.userId,
      estimatedMinor: 10000,
      approvedMinor: 8000,
    };
    expect(() => ops.assignCase(alice, assign)).toThrow();
    expect(() =>
      ops.assignCase(owner, { ...assign, assignedTo: bob.userId }),
    ).toThrow();
    expect(() =>
      ops.assignCase(owner, { ...assign, approvedMinor: 11000 }),
    ).toThrow();
    ops.assignCase(owner, assign);
    expect(ops.case(owner, id).record.approvedMinor).toBe(8000);
    for (const record of [
      ops.case(alice, id).record,
      ops.overview(alice).cases[0]!,
      ops.conversations(alice)[0]!,
    ]) {
      expect(record.assignedTo).toBeNull();
      expect(record.estimatedMinor).toBeNull();
      expect(record.approvedMinor).toBeNull();
    }
    expect(() =>
      ops.updateCase(owner, {
        caseId: id,
        status: "approved",
        priority: "high",
      }),
    ).toThrow();
    ops.updateCase(owner, {
      caseId: id,
      status: "in_review",
      priority: "high",
    });
    ops.updateCase(owner, { caseId: id, status: "approved", priority: "high" });
    expect(ops.case(alice, id).record.status).toBe("approved");
    const publicEvents = ops.case(alice, id).events;
    expect(
      publicEvents.some((event) =>
        /priority|Priority|Responsable/.test(event.action),
      ),
    ).toBe(false);
    expect(
      publicEvents.some((event) => event.action === "Case moved to approved"),
    ).toBe(true);
    expect(
      ops
        .case(owner, id)
        .events.some((event) => event.action.includes("high priority")),
    ).toBe(true);
    expect(repo.workbenchCounts(owner.workspaceId).cases).toBe(0);
  });
  it("upgrades existing case/message rows atomically and remains idempotent", () => {
    const policy = agreement();
    const id = ops.openCase(alice, {
      agreementId: policy,
      title: "Legacy report",
      description: "A report from the previous schema.",
      incidentDate: "2030-06-01",
    });
    ops.upload(alice, id, {
      name: "note.txt",
      mime: "text/plain",
      content: new TextEncoder().encode("Legacy evidence"),
    });
    db.raw.exec(
      "DROP TABLE conversation_reads; ALTER TABLE messages DROP COLUMN author_id; DELETE FROM schema_migrations WHERE version=2;",
    );
    migrate(db);
    migrate(db);
    expect(ops.case(alice, id).agreement?.id).toBe(policy);
    // Initial report and the shared document event both survive the upgrade.
    expect(ops.case(alice, id).messages).toHaveLength(2);
    expect(ops.case(alice, id).documents).toHaveLength(1);
    expect(db.all("PRAGMA foreign_key_check")).toHaveLength(0);
    expect(
      db.one<{ foreign_keys: number }>("PRAGMA foreign_keys")?.foreign_keys,
    ).toBe(1);
  });
});

it("a customer reply atomically resumes team review; read receipts and internal notes never do", () => {
  const id = ops.openCase(alice, {
    kind: "question",
    title: "Cambiar las fechas",
    description: "Necesito consultar las fechas del servicio",
    incidentDate: "2030-06-01",
  });
  ops.updateCase(owner, {
    caseId: id,
    status: "in_review",
    priority: "normal",
  });
  ops.updateCase(owner, { caseId: id, status: "waiting", priority: "normal" });
  ops.postMessage(owner, {
    caseId: id,
    body: "Nota de seguimiento",
    visibility: "internal",
  });
  expect(ops.case(owner, id).record.status).toBe("waiting");
  ops.postMessage(alice, {
    caseId: id,
    body: "Aquí están los datos que pedisteis",
    visibility: "shared",
  });
  expect(ops.case(owner, id).record.status).toBe("in_review");
  const last = ops.case(owner, id).messages.at(-1)!;
  ops.markRead(owner, id, last.sequence);
  expect(ops.case(owner, id).record.status).toBe("in_review");
  expect(ops.case(alice, id).record.status).toBe("in_review");
  expect(
    ops
      .case(owner, id)
      .events.some(
        (e) => e.action === "Customer replied · team review resumed",
      ),
  ).toBe(true);
});

it("retries a request exactly once per customer submission, including after product publication", () => {
  const template = starterTemplates.find(
    (template) => template.id === "maritime",
  )!;
  const input = {
    productId: template.id,
    version: template.version,
    submissionId: "16c14dc1-70ca-4989-9ec2-4f360a7d3f39",
    answers: {
      ...template.scenarios[0]!.input,
      startDate: "2030-06-01",
      endDate: "2030-06-05",
    },
  };
  const id = ops.createRequest(alice, input);
  const newer = structuredClone(template);
  newer.version++;
  newer.name = "Presentación nueva";
  const draft = ops.draft(owner, newer, "Revisión");
  ops.publish(owner, draft.id, draft.revision);
  expect(ops.createRequest(alice, input)).toBe(id);
  expect(ops.overview(alice).requests).toHaveLength(1);
  expect(db.one<{ n: number }>("SELECT count(*) n FROM offers")?.n).toBe(1);
  expect(() =>
    ops.createRequest(alice, {
      ...input,
      answers: { ...input.answers, endDate: "2030-06-06" },
    }),
  ).toThrow("ya creó");
  expect(() => ops.createRequest(bob, input)).toThrow("producto ha cambiado");
});
it("a customer document resumes waiting review, is unread evidence and rolls back on audit failure", () => {
  const id = ops.openCase(alice, {
    kind: "question",
    title: "Revisar documentos",
    description: "Necesito enviar documentación de prueba",
    incidentDate: "2030-06-01",
  });
  ops.updateCase(owner, { caseId: id, status: "in_review", priority: "high" });
  ops.updateCase(owner, { caseId: id, status: "waiting", priority: "high" });
  ops.upload(alice, id, {
    name: "evidencia.txt",
    mime: "text/plain",
    content: new TextEncoder().encode("Documento sintético"),
  });
  expect(ops.case(owner, id).record).toMatchObject({
    status: "in_review",
    priority: "high",
  });
  expect(ops.case(owner, id).messages.at(-1)?.body).toBe(
    "Documento adjunto: evidencia.txt",
  );
  const messages = ops.case(owner, id).messages.length;
  const originalAudit = repo.audit;
  repo.audit = () => {
    throw new Error("Injected audit failure");
  };
  expect(() =>
    ops.upload(alice, id, {
      name: "rollback.txt",
      mime: "text/plain",
      content: new TextEncoder().encode("No debe persistir"),
    }),
  ).toThrow("Injected");
  repo.audit = originalAudit;
  expect(ops.case(owner, id).messages).toHaveLength(messages);
  expect(ops.case(owner, id).documents).toHaveLength(1);
});

it("distinguishes a confirmed future agreement from one already in force", () => {
  const template = starterTemplates.find(
    (template) => template.id === "maritime",
  )!;
  const id = ops.createRequest(alice, {
    productId: template.id,
    version: template.version,
    answers: {
      ...template.scenarios[0]!.input,
      startDate: "2030-06-10",
      endDate: "2030-06-14",
    },
  });
  const agreementId = ops.acceptOffer(alice, { requestId: id, confirm: true });
  expect(ops.agreement(alice, agreementId).agreement.status).toBe("pending");
  ops.activate(owner, agreementId);
  expect(repo.agreement(owner.workspaceId, agreementId)?.status).toBe("active");
  expect(ops.agreement(alice, agreementId).agreement.status).toBe("scheduled");
  expect(ops.overview(alice).agreements[0]?.status).toBe("scheduled");
  expect(
    new Operations(repo, () => new Date("2030-06-10T12:00:00Z")).agreement(
      alice,
      agreementId,
    ).agreement.status,
  ).toBe("active");
  expect(
    new Operations(repo, () => new Date("2030-06-15T12:00:00Z")).agreement(
      alice,
      agreementId,
    ).agreement.status,
  ).toBe("ended");
});

it("submits a bicycle maintenance request without a frame number or purchase value", () => {
  const template = starterTemplates.find((t) => t.id === "bicycle")!;
  const { serial: _serial, ...answers } = template.scenarios[0]!.input;
  const id = ops.createRequest(alice, {
    productId: template.id,
    version: template.version,
    answers: { ...answers, startDate: "2030-06-02" },
  });
  expect(ops.request(alice, id).offer?.amountMinor).toBe(13900);
});

it("local notices are staff-only and scoped through the application boundary", () => {
  expect(() => ops.notices(alice)).toThrow(
    "solo está disponible para el equipo",
  );
  repo.notify(
    owner,
    alice.customerId!,
    "Aviso",
    "Contenido",
    now.toISOString(),
  );
  expect(ops.notices(owner)).toHaveLength(1);
  expect(ops.notices({ ...owner, workspaceId: "another" })).toEqual([]);
});
