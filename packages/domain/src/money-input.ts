import { DomainError } from "./template";

/** Convert a human decimal to integer cents without floating-point rounding. */
export function parseMoneyInput(text: string): number {
  const value = text.trim();
  if (!value) throw new DomainError("Indica un importe.");
  const match = /^(\d{1,7})(?:[.,](\d{1,2}))?$/.exec(value);
  if (!match)
    throw new DomainError(
      "Usa 0 o un importe mayor, con hasta dos decimales y sin separador de miles (1250,50).",
    );
  const amount =
    Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0"));
  if (amount > 100_000_000) throw new DomainError("El máximo es 1.000.000 €.");
  return amount;
}
