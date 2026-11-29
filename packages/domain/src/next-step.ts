export type TaskState =
  | {
      kind: "request";
      hasOffer: boolean;
      expired: boolean;
      hasAgreement: boolean;
      /** The offer is paid by card through a provider instead of simulated. */
      cardPayment?: boolean;
    }
  | {
      kind: "agreement";
      status: "pending" | "scheduled" | "active" | "ended" | "cancelled";
      /** Accepted, but the card payment has not arrived yet. */
      awaitingPayment?: boolean;
    }
  | {
      kind: "conversation";
      status: string;
      lastAuthor: "customer" | "team" | null;
    };
export type NextStep = {
  actor: "Cliente" | "Equipo" | "Nadie";
  missing: string;
  after: string;
};
/** A business explanation, independent of components, routes and persistence.
 * It names no product noun, so it reads the same for a policy or a care plan. */
export function nextStep(state: TaskState): NextStep {
  if (state.kind === "request") {
    if (state.hasAgreement)
      return {
        actor: "Nadie",
        missing:
          "Este presupuesto ya está aceptado. Consulta lo contratado para continuar.",
        after:
          "Lo contratado conserva las condiciones aceptadas y reúne la activación y el seguimiento.",
      };
    if (state.expired)
      return {
        actor: "Cliente",
        missing: "Pedir otro presupuesto con fechas actuales.",
        after: "La nueva solicitud tendrá su propio precio y condiciones.",
      };
    return state.hasOffer
      ? {
          actor: "Cliente",
          missing:
            "Revisar el precio y las condiciones y aceptar el presupuesto.",
          after: state.cardPayment
            ? "Pagas con tarjeta en Stripe y la contratación pasa al equipo para activarla."
            : "Se registra el pago simulado y la contratación pasa al equipo para activarla.",
        }
      : {
          actor: "Equipo",
          missing: "Revisar la solicitud y preparar un precio.",
          after: "El presupuesto aparecerá aquí para decidir si se acepta.",
        };
  }
  if (
    state.kind === "agreement" &&
    state.status === "pending" &&
    state.awaitingPayment
  )
    return {
      actor: "Cliente",
      missing: "Pagar con tarjeta para completar la contratación.",
      after:
        "Cuando recibamos el pago, el equipo revisa los datos y confirma la activación.",
    };
  if (state.kind === "agreement") {
    const steps: Record<typeof state.status, NextStep> = {
      pending: {
        actor: "Equipo",
        missing: "Revisar los datos y confirmar la activación.",
        after:
          "Si la fecha de inicio es futura quedará con inicio programado; si ya ha llegado, en vigor.",
      },
      scheduled: {
        actor: "Nadie",
        missing:
          "Esperar a la fecha de inicio; la activación ya está aprobada.",
        after:
          "Pasará a estar en vigor cuando llegue esa fecha, sin otra aprobación.",
      },
      active: {
        actor: "Nadie",
        missing: "Ningún trámite de activación pendiente.",
        after:
          "Desde aquí se puede preguntar al equipo, comunicar un problema y aportar documentos.",
      },
      ended: {
        actor: "Cliente",
        missing: "Solicitar otro presupuesto si necesitas un periodo nuevo.",
        after:
          "Las condiciones aceptadas y el historial siguen disponibles aquí.",
      },
      cancelled: {
        actor: "Cliente",
        missing: "Pedir otro presupuesto si quieres volver a contratar.",
        after:
          "La cancelación queda en el historial; no se ha cobrado dinero real.",
      },
    };
    return steps[state.status];
  }
  if (state.status === "resolved")
    return {
      actor: "Nadie",
      missing: "La conversación está cerrada; no hay respuesta pendiente.",
      after: "Si el cliente añade información, el equipo volverá a revisarla.",
    };
  if (["approved", "rejected"].includes(state.status))
    return {
      actor: "Cliente",
      missing: "Consultar la decisión del equipo.",
      after:
        "El cliente puede preguntar aquí por la decisión; un mensaje no la cambia automáticamente.",
    };
  const customer = state.status === "waiting" || state.lastAuthor === "team";
  return customer
    ? {
        actor: "Cliente",
        missing: "Revisar la respuesta del equipo y aportar lo que falte.",
        after:
          "Al responder el cliente, el equipo verá el mensaje y continuará el seguimiento.",
      }
    : {
        actor: "Equipo",
        missing: "Leer la consulta o información recibida y responder.",
        after: "El cliente verá la respuesta en esta misma conversación.",
      };
}
