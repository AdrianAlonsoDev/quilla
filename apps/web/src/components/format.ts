import { businessDate } from "@quilla/domain";

const calendar = new Intl.DateTimeFormat("es-ES", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});
export function dateLabel(value: string) {
  return calendar.format(
    new Date(value.length === 10 ? `${value}T00:00:00Z` : value),
  );
}
export function quantity(count: number, noun: string) {
  return `${count} ${noun}${count === 1 ? "" : "s"}`;
}
export function waitingLabel(value: string) {
  const today = Date.parse(`${businessDate()}T00:00:00Z`);
  const day = Date.parse(`${businessDate(new Date(value))}T00:00:00Z`);
  const days = Math.max(0, Math.floor((today - day) / 86400000));
  return days === 0 ? "Hoy" : `Hace ${quantity(days, "día")}`;
}

const eventLabels: Record<string, string> = {
  "Request submitted": "Solicitud recibida",
  "Offer prepared from the published price rules":
    "Presupuesto calculado con las tarifas publicadas",
  "Team prepared a manual offer": "Presupuesto preparado por el equipo",
  "Offer accepted · simulated payment received":
    "Presupuesto aceptado · pago simulado registrado",
  "Offer accepted · awaiting card payment":
    "Presupuesto aceptado · pendiente del pago con tarjeta",
  "Card payment received · awaiting team activation":
    "Pago con tarjeta recibido · pendiente de activación",
  "Agreement created · awaiting team activation":
    "Contratación registrada · pendiente de activación",
  "Team approved activation": "Activación aprobada por el equipo",
  "Customer replied · team review resumed":
    "El cliente respondió · revisión reanudada",
  "Case opened": "Conversación abierta",
  "Document added": "Documento adjunto",
  "Customer notes updated": "Datos del cliente actualizados",
  "Brand updated": "Marca actualizada",
  "Pending agreement cancelled · demo payment retained in the audit trail":
    "Cancelación antes de activar · el pago simulado se conserva en el historial",
};
export function eventLabel(action: string) {
  if (eventLabels[action]) return eventLabels[action];
  if (action.startsWith("Duplicate card payment received"))
    return "Segundo pago con tarjeta recibido · reembólsalo desde el panel de Stripe";
  if (action.startsWith("Card payment received for a cancelled"))
    return "Pago con tarjeta recibido tras cancelar el contrato · reembólsalo desde el panel de Stripe";
  if (action.startsWith("Published product version "))
    return `Condiciones publicadas · versión ${action.split(" ").at(-1)}`;
  const states: Record<string, string> = {
    open: "recibido",
    in_review: "en revisión",
    waiting: "pendiente de información",
    resolved: "cerrado",
    approved: "aprobado",
    rejected: "rechazado",
  };
  const priorities: Record<string, string> = {
    low: "baja",
    normal: "normal",
    high: "alta",
    urgent: "urgente",
  };
  if (action.startsWith("Priority set to "))
    return `Prioridad ${priorities[action.split(" ").at(-1)!] ?? "actualizada"}`;
  const match = action.match(/^Case moved to (.+) · (\w+) priority$/);
  if (match)
    return `Estado: ${states[match[1]!.replaceAll(" ", "_")] ?? match[1]} · prioridad ${priorities[match[2]!] ?? match[2]}`;
  if (action.startsWith("Case moved to ")) {
    const status = action.slice("Case moved to ".length).replaceAll(" ", "_");
    return `Estado: ${states[status] ?? status}`;
  }
  return action;
}

export function entryLabel(value: string) {
  return new Intl.DateTimeFormat("es-ES", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/Madrid",
  }).format(new Date(value));
}
