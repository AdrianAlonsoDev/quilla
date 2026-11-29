import {
  Database,
  migrate,
  Repository,
  installationId,
} from "@quilla/database";
import { createAuth, migrateAuthDatabase } from "@quilla/auth/factory";
import { Operations } from "@quilla/application";
import { bicycleCare, DomainError } from "@quilla/domain";
import { DatabaseSync } from "node:sqlite";
import { randomBytes } from "node:crypto";
import { join } from "node:path";
import { actorResolver } from "../session";
import { createDispatcher } from "../dispatch";
import type { ProofAccess, ProofRole } from "./types";
/** The composition owns adapters. Scenarios receive authenticated commands and an independent observer. */
export async function createProofEnvironment(directory: string) {
  const db = new Database(join(directory, "business.sqlite"));
  const authDb = new Database(join(directory, "auth.sqlite"));
  let observer: DatabaseSync | undefined;
  try {
    migrate(db);
    const repository = new Repository(db);
    repository.ensureWorkspace(installationId, {
      name: "Taller de prueba",
      tagline: "Datos temporales para comprobar garantías",
      accent: "#1689eb",
      monogram: "Q",
    });
    repository.insertProduct(
      installationId,
      bicycleCare,
      new Date().toISOString(),
    );
    const authInput = {
      database: authDb,
      baseURL: "http://localhost:3329",
      secret: randomBytes(48).toString("hex"),
    };
    await migrateAuthDatabase(authInput);
    const auth = createAuth(authInput);
    const cookies = {} as Record<ProofRole, Headers>;
    const password = randomBytes(24).toString("hex");
    for (const [key, role] of [
      ["customerA", "customer"],
      ["customerB", "customer"],
      ["owner", "owner"],
      ["staff", "staff"],
    ] as const) {
      const email = `${key.toLowerCase()}@quilla.test`;
      const created = await auth.api.signUpEmail({
        body: { name: key, email, password },
      });
      const member = repository.actor(created.user);
      if (role !== "customer")
        repository.setRole(member.workspaceId, member.userId, role);
      const response = await auth.api.signInEmail({
        body: { email, password },
        asResponse: true,
      });
      if (!response.ok)
        throw new Error("No se pudo preparar una sesión temporal.");
      const cookie = response.headers
        .getSetCookie()
        .map((value) => value.split(";")[0])
        .join("; ");
      if (!cookie)
        throw new Error("La sesión temporal no devolvió credenciales.");
      cookies[key] = new Headers({ cookie });
    }
    const secondOwner = await auth.api.signInEmail({
      body: { email: "owner@quilla.test", password },
      asResponse: true,
    });
    if (!secondOwner.ok || !secondOwner.headers.getSetCookie().length)
      throw new Error(
        "No se pudo abrir la segunda sesión temporal del propietario.",
      );
    cookies.ownerTab = new Headers({
      cookie: secondOwner.headers
        .getSetCookie()
        .map((value) => value.split(";")[0])
        .join("; "),
    });
    const resolveActor = actorResolver(auth, repository);
    const operations = new Operations(repository);
    const dispatch = createDispatcher({ resolveActor, operations, repository });
    const failure = createDispatcher({
      resolveActor,
      repository,
      operations: new Operations(repository, () => new Date(), {
        record() {
          throw new DomainError(
            "Fallo de pago inyectado después de crear el acuerdo.",
          );
        },
      }),
    });
    observer = new DatabaseSync(join(directory, "business.sqlite"), {
      readOnly: true,
    });
    const form = (intent: string, values: Record<string, string>) => {
      const data = new FormData();
      data.set("intent", intent);
      for (const [key, value] of Object.entries(values)) data.set(key, value);
      return data;
    };
    const access: ProofAccess = {
      command: (role, intent, values) =>
        dispatch(cookies[role], form(intent, values)),
      readRequest: async (role, id) => {
        const actor = await resolveActor(cookies[role]);
        if (!actor) throw new Error("Sesión temporal ausente.");
        return operations.request(actor, id);
      },
      failPayment: (id) =>
        failure(cookies.customerA, form("accept", { id, confirm: "on" })),
      rows: <T>(sql: string, ...values: (string | number)[]) =>
        observer!.prepare(sql).all(...values) as T[],
      attackSnapshot: (id) => {
        const commands = [
          ["price", "UPDATE offers SET amount_minor=1 WHERE id=?"],
          ["terms", "UPDATE offers SET snapshot='{}' WHERE id=?"],
          ["deletion", "DELETE FROM offers WHERE id=?"],
          [
            "agreement",
            "UPDATE agreements SET ends_on='2099-01-01' WHERE offer_id=?",
          ],
          [
            "payment",
            "DELETE FROM payments WHERE agreement_id=(SELECT id FROM agreements WHERE offer_id=?)",
          ],
        ] as const;
        return Object.fromEntries(
          commands.map(([name, sql]) => {
            try {
              db.run(sql, id);
              return [name, { blocked: false, message: "Cambio permitido" }];
            } catch (error) {
              const message =
                error instanceof Error ? error.message : String(error);
              if (
                !/immutable|append-only|FOREIGN KEY constraint/i.test(message)
              )
                throw error;
              return [name, { blocked: true, message }];
            }
          }),
        );
      },
      attemptDuplicateRequest: (id) => {
        try {
          db.run(
            `INSERT INTO requests(id,reference,workspace_id,customer_id,product_id,product_version,answers,status,created_at,submission_id)
            SELECT lower(hex(randomblob(16))),lower(hex(randomblob(16))),workspace_id,customer_id,product_id,product_version,answers,status,created_at,submission_id FROM requests WHERE id=?`,
            id,
          );
          return { blocked: false, message: "Copia permitida" };
        } catch (error) {
          const message =
            error instanceof Error ? error.message : String(error);
          if (!/UNIQUE constraint failed: requests.workspace_id/i.test(message))
            throw error;
          return { blocked: true, message };
        }
      },
    };
    return {
      access,
      close() {
        try {
          observer!.close();
        } finally {
          try {
            db.close();
          } finally {
            authDb.close();
          }
        }
      },
    };
  } catch (error) {
    try {
      observer?.close();
    } finally {
      try {
        db.close();
      } finally {
        authDb.close();
      }
    }
    throw error;
  }
}
