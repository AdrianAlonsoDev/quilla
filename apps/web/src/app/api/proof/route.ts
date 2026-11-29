import { runProof, ProofBusyError } from "../../../server/proof/run";
export const runtime = "nodejs";
/** POST only; prefetching a link cannot create a run. Local demonstration surface. */
export async function POST(request: Request) {
  let allowed = false;
  try {
    const origin = request.headers.get("origin"),
      host = request.headers.get("host");
    if (origin && host) {
      const url = new URL(origin);
      allowed =
        origin === url.origin &&
        url.protocol === "http:" &&
        ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) &&
        url.host === host.toLowerCase();
    }
  } catch {
    /* A malformed origin never starts a run. */
  }
  if (!allowed)
    return Response.json(
      {
        error:
          "Esta comprobación solo está disponible desde la demostración local.",
      },
      { status: 403 },
    );
  try {
    return Response.json(await runProof(), {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    if (!(error instanceof ProofBusyError))
      console.error("Proof setup failed", error);
    return Response.json(
      {
        error:
          error instanceof ProofBusyError
            ? error.message
            : "No se pudo completar la comprobación.",
      },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
