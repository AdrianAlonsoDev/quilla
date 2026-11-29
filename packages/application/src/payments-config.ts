/** Which payment provider an installation uses, read once from the environment.
 * Pure: the environment is passed in, so the rules can be tested without Next.
 * A misconfigured Stripe mode is an error, never a silent fallback to the
 * simulated payment. */
export type PaymentsConfig =
  | { provider: "demo" }
  | {
      provider: "stripe";
      secretKey: string;
      webhookSecret: string;
      /** Base URL (no trailing slash) the customer returns to from Stripe. */
      publicUrl: string;
      live: boolean;
    };

export class PaymentsConfigError extends Error {
  constructor(problems: string[]) {
    super(
      `Los pagos con Stripe no están bien configurados. ${problems.join(" ")}`,
    );
    this.name = "PaymentsConfigError";
  }
}

type Env = Record<string, string | undefined>;
const clean = (value: string | undefined) => (value ?? "").trim();

export function paymentsConfig(env: Env): PaymentsConfig {
  const provider = clean(env.PAYMENTS_PROVIDER).toLowerCase() || "demo";
  if (provider === "demo") return { provider };
  if (provider !== "stripe")
    throw new PaymentsConfigError([
      `PAYMENTS_PROVIDER="${clean(env.PAYMENTS_PROVIDER)}" no existe: usa "demo" o "stripe".`,
    ]);
  const problems: string[] = [];
  const secretKey = clean(env.STRIPE_SECRET_KEY);
  const webhookSecret = clean(env.STRIPE_WEBHOOK_SECRET);
  let publicUrl = clean(env.PUBLIC_URL);
  let live = false;
  if (!/^(sk|rk)_(test|live)_\S+$/.test(secretKey))
    problems.push(
      "Falta STRIPE_SECRET_KEY o no tiene el formato sk_test_… / sk_live_….",
    );
  else if (secretKey.includes("_live_")) {
    live = true;
    if (clean(env.STRIPE_ALLOW_LIVE) !== "true")
      problems.push(
        "La clave es de cobros reales (sk_live_…): añade STRIPE_ALLOW_LIVE=true para confirmar que quieres cobrar de verdad.",
      );
  }
  if (!/^whsec_\S+$/.test(webhookSecret))
    problems.push(
      "Falta STRIPE_WEBHOOK_SECRET (empieza por whsec_…): se obtiene al crear el endpoint del webhook.",
    );
  try {
    const url = new URL(publicUrl);
    if (url.protocol !== "https:" && url.protocol !== "http:")
      throw new Error();
    if (live && url.protocol !== "https:")
      problems.push("Con cobros reales, PUBLIC_URL debe usar https.");
    publicUrl = url.origin + url.pathname.replace(/\/+$/, "");
  } catch {
    problems.push(
      "Falta PUBLIC_URL o no es una URL válida (por ejemplo https://tu-dominio.com).",
    );
  }
  if (problems.length) throw new PaymentsConfigError(problems);
  return { provider, secretKey, webhookSecret, publicUrl, live };
}
