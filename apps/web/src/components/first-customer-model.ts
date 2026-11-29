import {
  businessDate,
  nextStep,
  type RequestRecord,
  type Agreement,
} from "@quilla/domain";
/** Guide state is derived from current records, not persisted tutorial-completion flags.
 * `agreementNoun` is what this business calls an accepted agreement. */
export function firstCustomerStep(
  requests: RequestRecord[],
  agreements: Agreement[],
  today = businessDate(),
  agreementNoun = "Acuerdo",
) {
  const noun = agreementNoun.toLocaleLowerCase("es");
  const request = [...requests].sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt),
  )[0];
  const agreement =
    request && agreements.find((a) => a.requestId === request.id);
  const expired = Boolean(
    request &&
      !agreement &&
      (request.status === "closed" ||
        (typeof request.answers.startDate === "string" &&
          request.answers.startDate < today)),
  );
  const step = agreement
    ? nextStep({ kind: "agreement", status: agreement.status })
    : request
      ? nextStep({
          kind: "request",
          hasOffer: request.status === "quoted",
          expired,
          hasAgreement: false,
        })
      : null;
  return {
    request,
    agreement,
    expired,
    step,
    body: !step
      ? ""
      : step.actor === "Nadie"
        ? step.missing
        : `${step.actor === "Equipo" ? "Ahora le toca al equipo" : "Te toca a ti"}: ${step.missing.charAt(0).toLocaleLowerCase("es")}${step.missing.slice(1)}`,
    title: agreement
      ? `Tu ${noun} y la atención, juntos`
      : expired
        ? "Este presupuesto ya no está disponible"
        : request?.status === "submitted"
          ? "El equipo está preparando tu presupuesto"
          : request
            ? "Continúa tu última solicitud"
            : "Empieza por lo que necesitas",
    href: agreement
      ? `/portal/agreements/${agreement.id}`
      : !request
        ? "/portal/new"
        : expired
          ? `/portal/new?product=${encodeURIComponent(request.productId)}`
          : `/portal/requests/${request.id}`,
    action: agreement
      ? `Ver mi ${noun}`
      : expired
        ? "Pedir otro presupuesto"
        : request?.status === "submitted"
          ? "Ver solicitud pendiente"
          : request
            ? "Continuar mi solicitud"
            : "Pedir el primer presupuesto",
  };
}
