import type { Invoice } from "@quilla/domain";

/** Which invoicing provider an installation uses, read once from the environment.
 * Pure: the environment is passed in, so the rules can be tested without Next.
 * Like payments, a misconfiguration is an error the team can read, never a
 * silent switch to "no invoices". */
export type InvoicingConfig =
  | { provider: "none" }
  | {
      provider: "beel";
      apiKey: string;
      /** The company (NIF) that issues the invoices. */
      companyId: string;
      /** VAT included in every price, in percent. */
      vatRate: VatRate;
      environment: InvoicingEnvironment;
    };
export type InvoicingEnvironment = Invoice["environment"];

/** The general, reduced and super-reduced Spanish VAT rates. */
const vatRates = [21, 10, 4] as const;
export type VatRate = (typeof vatRates)[number];
const defaultVatRate: VatRate = 21;

const providers = ["none", "beel"] as const;
const testKeyPrefix = "beel_sk_test_";
const liveKeyPrefix = "beel_sk_live_";
const apiKeyPattern = /^beel_sk_(test|live)_\S+$/;

export class InvoicingConfigError extends Error {
  constructor(problems: string[]) {
    super(
      `La facturación con BeeL. no está bien configurada. ${problems.join(" ")}`,
    );
    this.name = "InvoicingConfigError";
  }
}

type Env = Record<string, string | undefined>;
const clean = (value: string | undefined) => (value ?? "").trim();

/** A live key issues real invoices; anything else, a valid test key or not, is test. */
export const environmentOf = (
  apiKey: string | undefined,
): InvoicingEnvironment =>
  clean(apiKey).startsWith(liveKeyPrefix) ? "live" : "test";

export function invoicingConfig(env: Env): InvoicingConfig {
  const provider = clean(env.INVOICING_PROVIDER).toLowerCase() || "none";
  if (provider === "none") return { provider };
  if (provider !== "beel")
    throw new InvoicingConfigError([
      `INVOICING_PROVIDER="${clean(env.INVOICING_PROVIDER)}" no existe: usa ${providers.map((name) => `"${name}"`).join(" o ")}.`,
    ]);
  const problems: string[] = [];
  const apiKey = clean(env.BEEL_API_KEY);
  const companyId = clean(env.BEEL_COMPANY_ID);
  const configuredRate = clean(env.BEEL_VAT_RATE);
  const vatRate = configuredRate
    ? vatRates.find((rate) => String(rate) === configuredRate)
    : defaultVatRate;
  const environment = environmentOf(apiKey);
  if (!apiKeyPattern.test(apiKey))
    problems.push(
      `Falta BEEL_API_KEY o no tiene el formato ${testKeyPrefix}… / ${liveKeyPrefix}….`,
    );
  else if (environment === "live") {
    if (clean(env.BEEL_ALLOW_LIVE) !== "true")
      problems.push(
        `La clave es de producción (${liveKeyPrefix}…): sus facturas llegan a la AEAT y no se pueden borrar. Añade BEEL_ALLOW_LIVE=true para confirmarlo.`,
      );
    if (clean(env.PAYMENTS_PROVIDER).toLowerCase() !== "stripe")
      problems.push(
        "Con una clave de producción los pagos tienen que ser reales (PAYMENTS_PROVIDER=stripe): un pago simulado no se factura.",
      );
  }
  if (!companyId)
    problems.push(
      "Falta BEEL_COMPANY_ID, el identificador de la empresa (NIF) que factura.",
    );
  if (vatRate === undefined)
    problems.push(
      `BEEL_VAT_RATE="${configuredRate}" no es un tipo de IVA admitido: usa ${vatRates.join(", ")}.`,
    );
  if (problems.length || vatRate === undefined)
    throw new InvoicingConfigError(problems);
  return { provider, apiKey, companyId, vatRate, environment };
}
