import { boundedFormData } from "../../../../server/bounded-body";
import { headers } from "next/headers";
import { auth, trustedOrigins } from "@quilla/auth";
import { repository } from "../../../../server/container";
import {
  requireOwner,
  draftFromText,
  parseAIProposal,
} from "@quilla/application";
import { extractDocument, proposeWithAI } from "../../../../server/documents";
import { DomainError } from "@quilla/domain";
export const runtime = "nodejs";
export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin || !trustedOrigins.includes(origin))
    return Response.json(
      { error: "Esta solicitud no procede de una dirección autorizada." },
      { status: 403 },
    );
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session)
    return Response.json(
      { error: "Inicia sesión para continuar." },
      { status: 401 },
    );
  try {
    const actor = repository.actor(session.user);
    requireOwner(actor);
    if (Number(request.headers.get("content-length") || 0) > 6 * 1024 * 1024)
      throw new DomainError("El documento es demasiado grande.");
    const form = await boundedFormData(request);
    const file = form.get("file");
    const source =
      file instanceof File && file.size
        ? await extractDocument(file)
        : String(form.get("source") || "");
    const base = repository.product(
      actor.workspaceId,
      String(form.get("base")),
    ).template;
    if (form.get("mode") === "ai") {
      if (form.get("consent") !== "yes")
        throw new DomainError(
          "Confirma que permites enviar el texto al proveedor de IA.",
        );
      const template = parseAIProposal(await proposeWithAI(source, base));
      return Response.json({
        source,
        template,
        notes:
          "Borrador propuesto por IA. Revisa los datos solicitados, precios, condiciones y ejemplos antes de guardarlo. Publicar requiere una confirmación aparte.",
        evidence: [],
      });
    }
    const proposal = draftFromText(source, base);
    const ids = new Set(
      repository.products(actor.workspaceId).map((p) => p.id),
    );
    if (ids.has(proposal.template.id)) {
      proposal.template.id = `${proposal.template.id.slice(0, 36)}-${crypto.randomUUID().slice(0, 8)}`;
      proposal.notes +=
        " Se creará un negocio nuevo; no se sustituirá uno existente.";
    }
    return Response.json({ source, ...proposal });
  } catch (error) {
    if (!(error instanceof DomainError))
      console.error("Document import failed", error);
    return Response.json(
      {
        error:
          error instanceof DomainError
            ? error.message
            : "No se ha podido preparar un borrador válido. Prueba con un documento de texto más claro.",
      },
      {
        status:
          error instanceof DomainError && error.code === "FORBIDDEN"
            ? 403
            : 400,
      },
    );
  }
}
