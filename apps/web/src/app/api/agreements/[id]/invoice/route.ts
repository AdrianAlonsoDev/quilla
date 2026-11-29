import { DomainError } from "@quilla/domain";
import { actor, invoices, operations } from "../../../../../server/container";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const notFound = () => new Response("Not found", { status: 404 });

/** Sends the customer or the team to the PDF of an agreement's issued invoice.
 * Access is checked like the agreement page; the provider's link is short-lived,
 * so it is fetched on each click and never cached. */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await actor();
  if (!invoices) return notFound();
  let providerId: string | null | undefined;
  try {
    providerId = operations.agreement(user, (await params).id).invoice
      ?.providerId;
  } catch (error) {
    if (
      error instanceof DomainError ||
      (error instanceof Error && error.name === "ZodError")
    )
      return notFound();
    throw error;
  }
  if (!providerId) return notFound();
  try {
    return new Response(null, {
      status: 302,
      headers: {
        Location: await invoices.provider.pdfUrl(providerId),
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    console.error("Quilla could not fetch the invoice PDF", error);
    return new Response(
      error instanceof Error ? error.message : "No se pudo abrir la factura.",
      {
        status: 502,
        headers: { "Content-Type": "text/plain; charset=utf-8" },
      },
    );
  }
}
