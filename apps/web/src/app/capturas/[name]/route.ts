import { readFile } from "node:fs/promises";
import { capturePath } from "../../../server/captures";
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ name: string }> },
) {
  const path = capturePath((await params).name);
  if (!path) return new Response("Not found", { status: 404 });
  try {
    return new Response(new Uint8Array(await readFile(path)), {
      headers: {
        "Content-Type": "image/png",
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "public, max-age=0, must-revalidate",
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
