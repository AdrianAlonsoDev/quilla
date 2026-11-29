/** The words a receipt uses for the payment provider recorded with a payment. */
export function paymentMethodLabel(provider: string) {
  if (provider === "demo") return "Pago simulado";
  if (provider === "stripe") return "Tarjeta (Stripe)";
  return provider;
}
