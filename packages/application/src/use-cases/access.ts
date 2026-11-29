import { z } from "zod";
import { DomainError, type Actor } from "@quilla/domain";

export const idSchema = z.string().min(1).max(100);
export function requireStaff(actor: Actor) {
  if (actor.role !== "owner" && actor.role !== "staff")
    throw new DomainError(
      "Esta página solo está disponible para el equipo.",
      "FORBIDDEN",
    );
}
export function requireOwner(actor: Actor) {
  if (actor.role !== "owner")
    throw new DomainError(
      "Solo el propietario puede modificar la configuración del negocio.",
      "FORBIDDEN",
    );
}
export function accessible<T extends { customerId: string }>(
  actor: Actor,
  record: T | undefined,
): T {
  if (
    !record ||
    (actor.role === "customer" &&
      (!actor.customerId || actor.customerId !== record.customerId))
  )
    throw new DomainError("No encontramos ese registro.", "NOT_FOUND");
  return record;
}
