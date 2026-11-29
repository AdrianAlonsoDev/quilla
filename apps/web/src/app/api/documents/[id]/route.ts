import { actor, operations } from "../../../../server/container";
import { DomainError } from "@quilla/domain";
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await actor();
  try {
    const doc = operations.download(user, (await params).id);
    return new Response(new Uint8Array(doc.content), {
      headers: {
        "Content-Type": "application/octet-stream",
        "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(doc.name)}`,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    if (
      error instanceof DomainError ||
      (error instanceof Error && error.name === "ZodError")
    )
      return new Response("Not found", { status: 404 });
    throw error;
  }
}
