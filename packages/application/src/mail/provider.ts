/** A mail provider turns one prepared message into one delivery attempt.
 * It throws when the provider did not accept the message. */
export interface EmailMessage {
  from: string;
  to: string;
  subject: string;
  text: string;
  html: string;
  /** Stable per notice, so a retry after a lost response is not delivered twice. */
  idempotencyKey: string;
}
export interface MailProvider {
  readonly name: string;
  send(message: EmailMessage): Promise<void>;
}
export type MailEnvironment = Record<string, string | undefined>;
type Fetch = typeof fetch;

/** Default: nothing leaves the machine; the email is written to the server console. */
export function consoleProvider(
  log: (line: string) => void = (line) => console.info(line),
): MailProvider {
  return {
    name: "console",
    async send(message) {
      log(
        [
          `[email] De: ${message.from}`,
          `[email] Para: ${message.to}`,
          `[email] Asunto: ${message.subject}`,
          message.text,
        ].join("\n"),
      );
    },
  };
}

/** Sends with the Resend HTTP API; no SDK, only `fetch`. */
export function resendProvider({
  apiKey,
  fetcher = fetch,
  timeoutMs = 10_000,
}: {
  apiKey: string;
  fetcher?: Fetch;
  timeoutMs?: number;
}): MailProvider {
  return {
    name: "resend",
    async send(message) {
      let response: Response;
      try {
        response = await fetcher("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
            "Idempotency-Key": message.idempotencyKey,
          },
          body: JSON.stringify({
            from: message.from,
            to: [message.to],
            subject: message.subject,
            html: message.html,
            text: message.text,
          }),
          signal: AbortSignal.timeout(timeoutMs),
        });
      } catch {
        throw new Error("No se pudo contactar con Resend. Inténtalo de nuevo.");
      }
      if (response.ok) return;
      let detail = "";
      try {
        const body = (await response.json()) as { message?: unknown };
        if (typeof body.message === "string") detail = `: ${body.message}`;
      } catch {}
      throw new Error(
        `Resend ha rechazado el aviso (${response.status})${detail}`,
      );
    },
  };
}

/** A provider that cannot work (bad configuration) keeps every notice pending
 * and explains why on the outbox page instead of stopping the application. */
function unavailable(name: string, reason: string): MailProvider {
  return {
    name,
    async send() {
      throw new Error(reason);
    },
  };
}

export function mailProviderFromEnv(
  env: MailEnvironment,
  fetcher?: Fetch,
): MailProvider {
  const name =
    (env.EMAIL_PROVIDER ?? "console").trim().toLowerCase() || "console";
  if (name === "console") return consoleProvider();
  if (name === "resend") {
    const apiKey = env.RESEND_API_KEY?.trim();
    if (!apiKey || !env.EMAIL_FROM?.trim())
      return unavailable(
        "resend",
        "Falta configurar RESEND_API_KEY y EMAIL_FROM para enviar con Resend.",
      );
    return resendProvider({ apiKey, fetcher });
  }
  return unavailable(
    name,
    `EMAIL_PROVIDER «${name}» no existe. Usa «console» o «resend».`,
  );
}

/** `EMAIL_FROM` may be a bare address or already `Name <address>`. */
export function senderFor(env: MailEnvironment, brandName: string) {
  const configured = env.EMAIL_FROM?.trim();
  if (configured?.includes("<")) return configured;
  const display = brandName.replace(/["<>\r\n]/g, "").trim();
  const address = configured || "avisos@localhost";
  return display ? `${display} <${address}>` : address;
}
