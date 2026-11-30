import { requireOwner, requireStaff } from "@quilla/application";
import {
  DomainError,
  DuplicateSubmissionError,
  parseMoneyInput,
} from "@quilla/domain";
import type {
  InvoiceDispatcher,
  NoticeDispatcher,
  Operations,
} from "@quilla/application";
import type { Repository } from "@quilla/database";
import type { Actor } from "@quilla/domain";
import type { CheckoutDetails } from "./payments/checkout";
/** The payment provider as the dispatcher sees it. Absent means the simulated one. */
export type PaymentsGateway = {
  provider: "demo" | "stripe";
  assertReady(): void;
  checkout(details: CheckoutDetails): Promise<string>;
};
export type ActionState = {
  error?: string;
  success?: string;
  draftId?: string;
  revision?: number;
  code?: string;
  target?: string;
  existingRequestTarget?: string;
};
const draftNotes = {
  editor: "Preparado desde la configuración visual del negocio.",
  pricing:
    "Precios y opciones modificados desde la tabla de precios. Comprueba los importes y condiciones antes de publicar.",
  offline:
    "Borrador sin IA. Solo se han extraído el nombre y el resumen del documento. Los campos, precios, duración y condiciones proceden del producto elegido: revísalos antes de publicar.",
  ai: "Propuesta de IA. Comprueba los campos, precios, condiciones y ejemplos con el documento original antes de publicar.",
};
function numeric(value: string, integer = false) {
  if (!(integer ? /^\d+$/ : /^-?\d+(\.\d+)?$/).test(value.trim()))
    throw new DomainError("Introduce un importe numérico válido.");
  return Number(value);
}
const text = (data: FormData, key: string) => String(data.get(key) ?? "");
function message(error: unknown) {
  if (error instanceof DomainError) return error.message;
  if (error && typeof error === "object" && "issues" in error)
    return "Hay datos incompletos o no válidos. Revisa los campos obligatorios.";
  if (error instanceof SyntaxError)
    return "La definición avanzada no es válida. Revisa su formato o vuelve a los controles visuales.";
  console.error("Quilla action failed", error);
  return "No se ha podido guardar. Inténtalo otra vez.";
}
export function createDispatcher({
  resolveActor,
  operations,
  repository,
  payments,
  notices,
  invoices,
}: {
  resolveActor: (headers: Headers) => Promise<Actor | null>;
  operations: Operations;
  repository: Repository;
  payments?: PaymentsGateway;
  /** Delivers prepared notices; without it nothing is ever sent. */
  notices?: NoticeDispatcher;
  /** Issues prepared invoices; absent when the installation issues none. */
  invoices?: InvoiceDispatcher;
}) {
  const card = payments?.provider === "stripe" ? payments : undefined;
  /** Opens Stripe Checkout for a pending agreement. The network call happens here,
   * never inside the database transaction of `acceptOffer`. */
  async function startCheckout(user: Actor, agreementId: string) {
    try {
      return await card!.checkout(
        operations.checkoutDetails(user, { agreementId }),
      );
    } catch (error) {
      if (error instanceof DomainError) throw error;
      console.error("Stripe checkout failed", error);
      throw new DomainError(
        `Stripe no ha podido abrir la página de pago${error instanceof Error && error.message ? `: ${error.message}` : ""}.`,
      );
    }
  }
  return async function dispatch(
    headers: Headers,
    data: FormData,
  ): Promise<ActionState> {
    const user = await resolveActor(headers);
    if (!user)
      return {
        error: "Inicia sesión para continuar.",
        code: "UNAUTHENTICATED",
      };
    const kind = text(data, "intent");
    let target: string | undefined;
    let draftId: string | undefined;
    let revision: number | undefined;
    try {
      switch (kind) {
        case "request": {
          const product = repository.product(
            user.workspaceId,
            text(data, "productId"),
            Number(text(data, "version")),
          );
          const answers: Record<string, string | number> = {};
          for (const field of product.template.fields) {
            const value = text(data, `answer.${field.id}`);
            if (value !== "")
              answers[field.id] =
                field.type === "number" ? numeric(value) : value;
          }
          const id = operations.createRequest(user, {
            productId: product.id,
            version: Number(text(data, "version")),
            answers,
            submissionId: text(data, "submissionId"),
          });
          target = `/portal/requests/${id}`;
          break;
        }
        case "accept": {
          card?.assertReady(); // never accept first and discover a broken config later
          const id = operations.acceptOffer(user, {
            requestId: text(data, "id"),
            confirm: data.get("confirm") === "on",
          });
          target = `/portal/agreements/${id}`;
          if (card) {
            // The agreement is already saved and pending; a failed checkout leaves
            // it payable from its page ("Pagar con tarjeta").
            try {
              target = await startCheckout(user, id);
            } catch (error) {
              // Already paid or no longer payable: the agreement page says so.
              if (!(error instanceof DomainError && error.code === "CONFLICT"))
                target = `${target}?pago=error`;
            }
          }
          break;
        }
        case "checkout": {
          if (!card) throw new DomainError("Esta acción no está disponible.");
          card.assertReady();
          target = await startCheckout(user, text(data, "id"));
          break;
        }
        case "offer": {
          const amountMinor = parseMoneyInput(text(data, "amount"));
          if (amountMinor < 1)
            throw new DomainError(
              "El presupuesto debe ser de al menos 0,01 €.",
            );
          operations.prepareManualOffer(user, {
            requestId: text(data, "id"),
            amountMinor,
          });
          break;
        }
        case "cancel":
          operations.cancel(user, text(data, "id"));
          break;
        case "activate":
          operations.activate(user, text(data, "id"));
          break;
        case "case": {
          const id = operations.openCase(user, {
            agreementId: text(data, "agreementId") || text(data, "id") || null,
            customerId: text(data, "customerId") || undefined,
            kind: text(data, "kind") || "claim",
            incidentLocation: text(data, "incidentLocation"),
            incidentType: text(data, "incidentType"),
            title: text(data, "title"),
            description: text(data, "description"),
            incidentDate: text(data, "incidentDate"),
          });
          target = `/${user.role === "customer" ? "portal" : "desk"}/${text(data, "kind") === "question" ? "messages" : "cases"}/${id}`;
          break;
        }
        case "message":
          operations.postMessage(user, {
            caseId: text(data, "id"),
            body: text(data, "body"),
            visibility: text(data, "visibility") || "shared",
          });
          break;
        case "case-read":
          operations.markRead(
            user,
            text(data, "id"),
            numeric(text(data, "sequence"), true),
          );
          break;
        case "case-assignment":
          operations.assignCase(user, {
            caseId: text(data, "id"),
            assignedTo: text(data, "assignedTo") || null,
            estimatedMinor: text(data, "estimatedAmount")
              ? parseMoneyInput(text(data, "estimatedAmount"))
              : null,
            approvedMinor: text(data, "approvedAmount")
              ? parseMoneyInput(text(data, "approvedAmount"))
              : null,
          });
          break;
        case "case-status":
          operations.updateCase(user, {
            caseId: text(data, "id"),
            status: text(data, "status"),
            priority: text(data, "priority"),
          });
          break;
        case "customer":
          operations.updateCustomer(user, {
            id: text(data, "id"),
            company: text(data, "company"),
            notes: text(data, "notes"),
          });
          break;
        case "brand":
          operations.saveBrand(user, {
            name: text(data, "name"),
            tagline: text(data, "tagline"),
            accent: text(data, "accent"),
            monogram: text(data, "monogram"),
          });
          break;
        case "draft": {
          requireOwner(user);
          const definition = text(data, "definition");
          if (definition.length > 100000)
            throw new DomainError(
              "La configuración supera el máximo de 100.000 caracteres.",
            );
          const origin = text(data, "origin");
          const saved = operations.draft(
            user,
            JSON.parse(definition),
            (Object.hasOwn(draftNotes, origin)
              ? draftNotes[origin as keyof typeof draftNotes]
              : draftNotes.editor) +
              (text(data, "sourceNotes")
                ? `\n${text(data, "sourceNotes").slice(0, 4000)}`
                : ""),
            text(data, "draftId") || undefined,
            text(data, "revision") ? Number(text(data, "revision")) : undefined,
          );
          draftId = saved.id;
          revision = saved.revision;
          break;
        }
        case "publish":
          if (data.get("confirm") !== "on")
            throw new DomainError(
              "Confirma que has revisado los cambios antes de publicar.",
            );
          operations.publish(
            user,
            text(data, "id"),
            Number(text(data, "revision")),
          );
          break;
        case "discard-draft":
          if (data.get("confirm") !== "on")
            throw new DomainError(
              "Confirma que quieres descartar este borrador sin publicar.",
            );
          operations.discardDraft(
            user,
            text(data, "id"),
            Number(text(data, "revision")),
          );
          break;
        case "upload": {
          const file = data.get("file");
          if (!(file instanceof File))
            throw new DomainError("Elige un archivo primero.");
          if (file.size > 5 * 1024 * 1024)
            throw new DomainError("Elige un archivo de menos de 5 MB.");
          operations.upload(user, text(data, "id"), {
            name: file.name,
            mime: file.type,
            content: new Uint8Array(await file.arrayBuffer()),
          });
          break;
        }
        case "send-notices": {
          requireStaff(user);
          if (!notices)
            throw new DomainError("El envío de avisos no está disponible.");
          const sent = await notices.sendPending(user.workspaceId);
          if (sent.failed)
            return {
              error:
                `No se ha podido enviar ${sent.failed === 1 ? "1 aviso" : `${sent.failed} avisos`}. ${sent.error ?? ""}`.trim(),
            };
          return {
            success: sent.sent
              ? `${sent.sent === 1 ? "1 aviso enviado" : `${sent.sent} avisos enviados`}.`
              : "No hay avisos pendientes.",
          };
        }
        case "issue-invoices": {
          requireStaff(user);
          if (!invoices)
            throw new DomainError("La facturación no está activada.");
          const result = await invoices.issuePending(user.workspaceId);
          if (result.failed)
            return {
              error:
                `No se ha podido emitir ${result.failed === 1 ? "1 factura" : `${result.failed} facturas`}. ${result.error ?? ""}`.trim(),
            };
          return {
            success: result.issued
              ? `${result.issued === 1 ? "1 factura emitida" : `${result.issued} facturas emitidas`}.`
              : "No hay facturas pendientes.",
          };
        }
        default:
          throw new DomainError("Esta acción no está disponible.");
      }
    } catch (error) {
      return {
        error: message(error),
        ...(error instanceof DuplicateSubmissionError
          ? { existingRequestTarget: `/portal/requests/${error.requestId}` }
          : {}),
        ...(error instanceof DomainError ? { code: error.code } : {}),
      };
    }
    // Network work starts only after the transaction above has committed.
    // Accepting is the only action here that records a payment; card payments
    // arrive through the Stripe webhook, which issues their invoices itself.
    if (invoices && kind === "accept")
      void invoices.issuePending(user.workspaceId).catch((error) => {
        console.error("Quilla could not issue invoices", error);
      });
    if (notices)
      void notices.sendPending(user.workspaceId).catch((error) => {
        console.error("Quilla could not send notices", error);
      });
    if (target)
      return {
        success:
          kind === "request" ? "Solicitud creada." : "Guardado correctamente.",
        target,
      };
    return {
      success: "Guardado correctamente.",
      ...(draftId ? { draftId, revision } : {}),
    };
  };
}
