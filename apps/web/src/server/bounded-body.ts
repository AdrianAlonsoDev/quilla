import { DomainError } from "@quilla/domain";
/** Count bytes while reading; Content-Length is a hint, never the enforcement boundary. */
export async function boundedFormData(
  request: Request,
  limit = 2.5 * 1024 * 1024,
) {
  if (!request.body)
    throw new DomainError("Elige un documento o pega una descripción.");
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let length = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > limit) {
        await reader.cancel();
        throw new DomainError(
          "El documento es demasiado grande. Usa un archivo de menos de 2 MB.",
        );
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const buffer = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) {
    buffer.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new Response(buffer, {
    headers: { "content-type": request.headers.get("content-type") || "" },
  }).formData();
}
