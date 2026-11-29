import { proofAttempts } from "./attempts";
import { randomUUID, createHash } from "node:crypto";
import {
  bicycleCare,
  businessDate,
  money,
  DomainError,
  type ProductTemplate,
} from "@quilla/domain";
import type { ActionState } from "../dispatch";
import type { ProofAccess, ProofResult, ProofCheck } from "./types";
const json = (value: unknown) => JSON.stringify(value);
const response = (value: ActionState) =>
  value.error ? value.error : (value.success ?? "Respuesta recibida");
const idFrom = (value: ActionState) => {
  if (value.error || !value.target) throw new Error(response(value));
  return value.target.split("/").at(-1)!;
};
const definition = (price = 13900): ProductTemplate => ({
  ...structuredClone(bicycleCare),
  version: bicycleCare.version + 1,
  pricing: {
    kind: "fixed",
    currency: "EUR",
    rules: [
      { when: { plan: "essential" }, amountMinor: price },
      { when: { plan: "complete" }, amountMinor: 22900 },
    ],
  },
  scenarios: bicycleCare.scenarios.map((s) => ({
    ...s,
    expectedMinor: s.input.plan === "essential" ? price : 22900,
  })),
});
function requestValues(token = randomUUID(), version = bicycleCare.version) {
  const start = businessDate(new Date(Date.now() + 2 * 86400000));
  return {
    productId: "bicycle",
    version: String(version),
    submissionId: token,
    "answer.make": "Brisa",
    "answer.model": "Urbana",
    "answer.plan": "essential",
    "answer.startDate": start,
  };
}
const counts = (access: ProofAccess) =>
  access.rows<{
    offers: number;
    messages: number;
    cases: number;
    products: number;
    requests: number;
    agreements: number;
    payments: number;
    audits: number;
    outbox: number;
  }>(
    `SELECT (SELECT count(*) FROM offers) offers,(SELECT count(*) FROM messages) messages,(SELECT count(*) FROM cases) cases,(SELECT count(*) FROM product_versions) products,(SELECT count(*) FROM requests) requests,(SELECT count(*) FROM agreements) agreements,(SELECT count(*) FROM payments) payments,(SELECT count(*) FROM audit_events) audits,(SELECT count(*) FROM outbox) outbox`,
  )[0]!;
const check = (
  id: string,
  label: string,
  ok: boolean,
  observed: string,
): ProofCheck => ({ id, label, ok, observed });
const sameTarget = (value: ActionState, id: string) =>
  !value.error && value.target?.split("/").at(-1) === id;
const verdictFor = (checks: ProofCheck[]) =>
  checks.length > 0 && checks.every((c) => c.ok)
    ? ("resisted" as const)
    : ("broken" as const);
export async function runScenarios(
  a: ProofAccess,
  signal?: AbortSignal,
): Promise<ProofResult[]> {
  const result: ProofResult[] = [];
  const run = async (
    index: number,
    fn: () => Promise<
      Omit<
        ProofResult,
        "id" | "title" | "attempt" | "limit" | "outcome" | "verdict"
      > & { outcome?: string }
    >,
  ) => {
    const info = proofAttempts[index]!;
    try {
      signal?.throwIfAborted();
      const observed = await fn();
      result.push({
        ...info,
        ...observed,
        verdict: verdictFor(observed.checks),
      });
    } catch (error) {
      result.push({
        ...info,
        checks: [],
        before: "No disponible",
        after: "No disponible",
        response: signal?.aborted
          ? "La comprobación superó su tiempo disponible. No hay un resultado válido."
          : "No se pudo preparar o completar este intento. Vuelve a ejecutar la comprobación.",
        verdict: "unverified",
      });
    }
  };
  await run(0, async () => {
    const before = counts(a),
      values = requestValues();
    const first = await a.command("customerA", "request", values);
    const id = idFrom(first);
    const firstSnapshot = json({
      counts: counts(a),
      request: a.rows("SELECT * FROM requests WHERE id=?", id),
    });
    const again = await a.command("customerA", "request", values);
    const repeatedSnapshot = json({
      counts: counts(a),
      request: a.rows("SELECT * FROM requests WHERE id=?", id),
    });
    const different = await a.command("customerA", "request", {
      ...values,
      "answer.model": "Otra bicicleta",
    });
    const conflictSnapshot = json({
      counts: counts(a),
      request: a.rows("SELECT * FROM requests WHERE id=?", id),
    });
    const uniqueConstraint = a.attemptDuplicateRequest(id);
    const after = counts(a),
      rows = a.rows<{ id: string }>(
        "SELECT id FROM requests WHERE submission_id=?",
        values.submissionId,
      );
    return {
      before: json(before),
      after: json({
        ...after,
        requestsForToken: rows.length,
        uniqueConstraint,
      }),
      response: response(different) + "\n" + uniqueConstraint.message,
      checks: [
        check(
          "replay-unchanged",
          "El reintento conservó los registros y sus avisos",
          firstSnapshot === repeatedSnapshot,
          firstSnapshot === repeatedSnapshot ? "Sin cambios" : "Hubo cambios",
        ),
        check(
          "conflict-unchanged",
          "Las respuestas distintas no cambiaron lo guardado",
          firstSnapshot === conflictSnapshot,
          firstSnapshot === conflictSnapshot ? "Sin cambios" : "Hubo cambios",
        ),
        check(
          "same-request",
          "El reintento devolvió la misma solicitud",
          sameTarget(again, id),
          sameTarget(again, id) ? "Misma solicitud" : "Respuesta distinta",
        ),
        check(
          "one-request",
          "Solo se guardó una solicitud para este envío",
          rows.length === 1 &&
            rows[0]?.id === id &&
            after.requests === before.requests + 1,
          String(rows.length),
        ),
        check(
          "conflicting-payload",
          "Otro contenido con el mismo envío se rechazó",
          different.code === "CONFLICT" &&
            different.existingRequestTarget?.endsWith(id) === true,
          different.code === "CONFLICT"
            ? "Rechazado; enlace a la original"
            : "No se rechazó como se esperaba",
        ),
        check(
          "unique-constraint",
          "La base de datos rechazó una copia directa",
          uniqueConstraint.blocked,
          uniqueConstraint.blocked ? "Rechazada" : "Permitida",
        ),
      ],
    };
  });
  await run(1, async () => {
    const id = idFrom(await a.command("customerA", "request", requestValues()));
    const conversation = idFrom(
      await a.command("customerA", "case", {
        kind: "question",
        title: "Consulta de prueba",
        description: "Una consulta para comprobar el acceso.",
        incidentDate: businessDate(),
      }),
    );
    const draft = await a.command("owner", "draft", {
      definition: json(definition()),
    });
    if (!draft.draftId || !draft.revision) throw new Error(response(draft));
    const roles = a.rows<{ role: string; name: string }>(
      "SELECT m.role,c.name FROM members m JOIN customers c ON c.user_id=m.user_id AND c.workspace_id=m.workspace_id ORDER BY c.name",
    );
    const expectedRoles = {
      customerA: "customer",
      customerB: "customer",
      owner: "owner",
      staff: "staff",
    };
    if (
      !Object.entries(expectedRoles).every(([name, role]) =>
        roles.some((r) => r.name === name && r.role === role),
      )
    )
      throw new Error("No se prepararon los permisos esperados.");
    const before = counts(a);
    let deniedRead = false,
      readMessage = "Lectura permitida";
    try {
      await a.readRequest("customerB", id);
    } catch (error) {
      deniedRead = error instanceof DomainError && error.code === "NOT_FOUND";
      readMessage = error instanceof Error ? error.message : String(error);
    }
    const responses = await Promise.all([
      a.command("customerB", "accept", { id, confirm: "on" }),
      a.command("staff", "accept", { id, confirm: "on" }),
      a.command("customerA", "publish", {
        id: draft.draftId,
        revision: String(draft.revision),
        confirm: "on",
      }),
      a.command("customerA", "message", {
        id: conversation,
        body: "Nota interna que no debe guardarse",
        visibility: "internal",
      }),
    ]);
    const after = counts(a);
    const published = a.rows<{ published_at: string | null }>(
      "SELECT published_at FROM template_drafts WHERE id=?",
      draft.draftId,
    )[0]!.published_at;
    const discarded = await a.command("owner", "discard-draft", {
      id: draft.draftId,
      revision: String(draft.revision),
      confirm: "on",
    });
    if (discarded.error && published === null)
      throw new Error(response(discarded));
    const notes = a.rows<{ n: number }>(
      "SELECT count(*) n FROM messages WHERE visibility='internal'",
    )[0]!.n;
    const offer = a.rows<{ status: string }>(
      "SELECT status FROM offers WHERE request_id=?",
      id,
    )[0]!;
    return {
      before: json(before),
      after: json({ ...after, internalNotes: notes, offer: offer.status }),
      response: [readMessage, ...responses.map(response)].join("\n"),
      checks: [
        check(
          "customer-read",
          "Cliente B abre la solicitud de A",
          deniedRead,
          deniedRead ? "Denegado" : "Permitido",
        ),
        ...responses.map((r, i) =>
          check(
            [
              "customer-accept",
              "staff-accept",
              "customer-publish",
              "internal-note",
            ][i]!,
            [
              "Cliente B acepta el presupuesto de A",
              "El equipo acepta en nombre de A",
              "Cliente A publica precios",
              "Cliente A escribe una nota interna",
            ][i]!,
            r.code === ["NOT_FOUND", "FORBIDDEN", "FORBIDDEN", "FORBIDDEN"][i],
            r.code === ["NOT_FOUND", "FORBIDDEN", "FORBIDDEN", "FORBIDDEN"][i]
              ? "Denegado"
              : "No se denegó como se esperaba",
          ),
        ),
        check(
          "no-permission-writes",
          "Nada se publicó, aceptó ni añadió",
          published === null &&
            json(before) === json(after) &&
            notes === 0 &&
            offer.status === "sent",
          published === null &&
            json(before) === json(after) &&
            notes === 0 &&
            offer.status === "sent"
            ? "Sin cambios"
            : "Hubo cambios",
        ),
      ],
    };
  });
  await run(2, async () => {
    const id = idFrom(await a.command("customerA", "request", requestValues()));
    const before = counts(a);
    const failed = await a.failPayment(id);
    const rolledBack = counts(a);
    const status = a.rows<{ status: string }>(
      "SELECT status FROM offers WHERE request_id=?",
      id,
    )[0]!.status;
    const success = await a.command("customerA", "accept", {
      id,
      confirm: "on",
    });
    const agreementId = idFrom(success);
    const committed = counts(a);
    const again = await a.command("customerA", "accept", {
      id,
      confirm: "on",
    });
    const after = counts(a);
    return {
      before: json(before),
      after: json({
        afterFailure: rolledBack,
        afterRetry: committed,
        afterRepeatedAcceptance: after,
      }),
      response: response(failed),
      checks: [
        check(
          "injected-failure",
          "El pago falló en el punto previsto",
          failed.error ===
            "Fallo de pago inyectado después de crear el acuerdo.",
          failed.error ===
            "Fallo de pago inyectado después de crear el acuerdo."
            ? "Fallo simulado recibido"
            : "Otro resultado",
        ),
        check(
          "rollback",
          "Tras el fallo no quedó ninguna escritura parcial",
          json(before) === json(rolledBack),
          `${rolledBack.agreements - before.agreements} acuerdos · ${rolledBack.payments - before.payments} pagos añadidos`,
        ),
        check(
          "offer-restored",
          "El presupuesto siguió pendiente de aceptar",
          status === "sent",
          status === "sent" ? "Pendiente" : "Estado distinto",
        ),
        check(
          "retry-writes",
          "El reintento creó un acuerdo y un pago",
          committed.agreements === before.agreements + 1 &&
            committed.payments === before.payments + 1,
          `${committed.agreements - before.agreements} acuerdo · ${committed.payments - before.payments} pago`,
        ),
        check(
          "retry-notifications",
          "Se registraron la actividad y el aviso una vez",
          committed.audits === before.audits + 2 &&
            committed.outbox === before.outbox + 1,
          `${committed.audits - before.audits} registros · ${committed.outbox - before.outbox} aviso`,
        ),
        check(
          "same-agreement",
          "Repetir devolvió el mismo acuerdo",
          sameTarget(again, agreementId),
          sameTarget(again, agreementId) ? "Mismo acuerdo" : "Otro resultado",
        ),
        check(
          "no-repeat-writes",
          "Repetir no añadió nada",
          json(committed) === json(after),
          json(committed) === json(after) ? "Sin cambios" : "Hubo cambios",
        ),
      ],
    };
  });
  await run(3, async () => {
    const template = definition();
    const created = await a.command("owner", "draft", {
      definition: json(template),
    });
    if (!created.draftId || !created.revision)
      throw new Error(response(created));
    const original = { id: created.draftId, revision: created.revision };
    const first = {
      ...template,
      name: "Nombre guardado en la primera pestaña",
    };
    const saved = await a.command("owner", "draft", {
      definition: json(first),
      draftId: original.id,
      revision: String(original.revision),
    });
    const stale = await a.command("ownerTab", "draft", {
      definition: json({
        ...template,
        name: "Cambio desde la segunda pestaña",
      }),
      draftId: original.id,
      revision: String(original.revision),
    });
    const publish = await a.command("ownerTab", "publish", {
      id: original.id,
      revision: String(original.revision),
      confirm: "on",
    });
    const stored = a.rows<{
      definition: string;
      revision: number;
      published_at: string | null;
    }>(
      "SELECT definition,revision,published_at FROM template_drafts WHERE id=?",
      original.id,
    )[0]!;
    const checks = [
      check(
        "first-save",
        "La primera pestaña guardó",
        !saved.error && stored.revision === original.revision + 1,
        `${original.revision} → ${stored.revision}`,
      ),
      check(
        "stale-save",
        "La segunda no pudo guardar",
        stale.code === "CONFLICT",
        stale.code === "CONFLICT"
          ? "Revisión antigua rechazada"
          : "No rechazada",
      ),
      check(
        "stale-publish",
        "La segunda no pudo publicar",
        publish.code === "CONFLICT",
        publish.code === "CONFLICT"
          ? "Revisión antigua rechazada"
          : "No rechazada",
      ),
      check(
        "first-content",
        "Se conservó lo guardado primero",
        json(JSON.parse(stored.definition)) === json(first),
        json(JSON.parse(stored.definition)) === json(first)
          ? "Sin cambios"
          : "Hubo cambios",
      ),
      check(
        "unpublished",
        "El borrador sigue sin publicar",
        stored.published_at === null,
        stored.published_at === null ? "Sin publicar" : "Publicado",
      ),
    ];
    const verdict = verdictFor(checks);
    const discarded = await a.command("owner", "discard-draft", {
      id: original.id,
      revision: String(stored.revision),
      confirm: "on",
    });
    if (discarded.error && verdict === "resisted")
      throw new Error(response(discarded));
    return {
      before: json(original),
      after: json({
        name: JSON.parse(stored.definition).name,
        revision: stored.revision,
        published: stored.published_at !== null,
      }),
      response: [response(stale), response(publish)].join("\n"),
      checks,
    };
  });
  await run(4, async () => {
    const requestId = idFrom(
      await a.command("customerA", "request", requestValues()),
    );
    idFrom(
      await a.command("customerA", "accept", {
        id: requestId,
        confirm: "on",
      }),
    );
    const row = () =>
      a.rows<{
        id: string;
        amount_minor: number;
        snapshot: string;
        brand_snapshot: string;
        answers: string;
      }>(
        "SELECT id,amount_minor,snapshot,brand_snapshot,answers FROM offers WHERE request_id=?",
        requestId,
      )[0]!;
    const hash = () =>
      createHash("sha256")
        .update(
          json({
            offer: row(),
            agreements: a.rows(
              "SELECT * FROM agreements WHERE request_id=?",
              requestId,
            ),
            payments: a.rows(
              "SELECT * FROM payments WHERE agreement_id IN (SELECT id FROM agreements WHERE request_id=?)",
              requestId,
            ),
          }),
        )
        .digest("hex");
    const old = row(),
      beforeHash = hash();
    const draft = await a.command("owner", "draft", {
      definition: json(definition(15900)),
    });
    if (!draft.draftId) throw new Error(response(draft));
    const published = await a.command("owner", "publish", {
      id: draft.draftId,
      revision: String(draft.revision),
      confirm: "on",
    });
    if (published.error) throw new Error(response(published));
    const attacks = a.attackSnapshot(old.id);
    const newer = idFrom(
      await a.command(
        "customerB",
        "request",
        requestValues(randomUUID(), bicycleCare.version + 1),
      ),
    );
    const newPrice = a.rows<{ amount_minor: number }>(
      "SELECT amount_minor FROM offers WHERE request_id=?",
      newer,
    )[0]!.amount_minor;
    const afterHash = hash();
    return {
      before: json({ acceptedMinor: old.amount_minor, sha256: beforeHash }),
      after: json({
        acceptedMinor: row()?.amount_minor ?? null,
        newQuoteMinor: newPrice,
        sha256: afterHash,
      }),
      outcome: `Lo aceptado sigue en ${row() ? money(row().amount_minor) : "un registro ausente"}; una solicitud nueva recibe ${money(newPrice)}.`,
      response: Object.entries(attacks)
        .map(([key, value]) => `${key}: ${value.message}`)
        .join("\n"),
      checks: [
        check(
          "old-price",
          "Se conservó el precio aceptado",
          old.amount_minor === 13900 && row()?.amount_minor === 13900,
          `${money(old.amount_minor)} → ${row() ? money(row().amount_minor) : "Ausente"}`,
        ),
        ...Object.entries(attacks).map(([key, attack]) =>
          check(
            `history-${key}`,
            (
              {
                price: "Cambiar el precio aceptado",
                terms: "Cambiar las condiciones aceptadas",
                deletion: "Borrar el presupuesto",
                agreement: "Cambiar el periodo del acuerdo",
                payment: "Borrar el pago",
              } as Record<string, string>
            )[key]!,
            attack.blocked,
            attack.blocked ? "Rechazado" : "Permitido",
          ),
        ),
        check(
          "history-identical",
          "Presupuesto, acuerdo y pago siguen idénticos",
          beforeHash === afterHash,
          beforeHash === afterHash ? "Sin cambios" : "Hubo cambios",
        ),
        check(
          "new-price",
          "La solicitud nueva recibió la tarifa nueva",
          newPrice === 15900,
          money(newPrice),
        ),
      ],
    };
  });
  return result;
}
