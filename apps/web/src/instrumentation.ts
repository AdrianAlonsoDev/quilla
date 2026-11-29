/** Runs once when the server starts. With PAYMENTS_PROVIDER=stripe, a missing or
 * unsafe configuration stops the server here with a clear message instead of
 * failing at the first payment. Demo mode needs nothing. */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { paymentsConfig } = await import("@quilla/application");
  paymentsConfig(process.env);
}
