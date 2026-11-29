import { DomainError } from "@quilla/domain";
import {
  invoices,
  notices,
  operations,
  payments,
} from "../../../../server/container";
import { handleStripeEvent } from "../../../../server/payments/webhook";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const maxBytes = 1024 * 1024;
const reply = (status: number, body: Record<string, unknown>) =>
  Response.json(body, { status });

/** Stripe's server-to-server notification. Only a body whose signature verifies
 * against STRIPE_WEBHOOK_SECRET is acted on; the redirect back from Checkout is
 * never what records a payment. */
export async function POST(request: Request) {
  if (payments.provider !== "stripe")
    return reply(404, { error: "Card payments are not enabled." });
  try {
    payments.assertReady();
  } catch (error) {
    console.error("Stripe webhook refused", error);
    return reply(500, { error: "Stripe payments are misconfigured." });
  }
  const signature = request.headers.get("stripe-signature");
  if (!signature) return reply(400, { error: "Missing signature." });
  if (Number(request.headers.get("content-length") ?? 0) > maxBytes)
    return reply(413, { error: "Payload too large." });
  // The signature covers the exact bytes, so read the raw text, not parsed JSON.
  const rawBody = await request.text();
  if (rawBody.length > maxBytes)
    return reply(413, { error: "Payload too large." });
  let event;
  try {
    event = payments.verifyEvent(rawBody, signature);
  } catch {
    return reply(400, { error: "Invalid signature." });
  }
  try {
    const result = handleStripeEvent(event, operations);
    // The invoice and the "Pago recibido" notice were committed with the
    // payment; issue and deliver them after the transaction, never inside it.
    const workspaceId = (
      event.data.object as { metadata?: Record<string, string> | null }
    ).metadata?.quilla_workspace_id;
    if (result === "recorded" && workspaceId) {
      if (invoices)
        void invoices.issuePending(workspaceId).catch((error) => {
          console.error("Quilla could not issue invoices", error);
        });
      void notices.sendPending(workspaceId).catch((error) => {
        console.error("Quilla could not send notices", error);
      });
    }
    return reply(200, { received: true, result });
  } catch (error) {
    console.error("Stripe event rejected", event.id, error);
    if (error instanceof DomainError)
      return reply(422, { error: error.message });
    return reply(500, { error: "Could not record the event." });
  }
}
