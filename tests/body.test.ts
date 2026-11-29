import { expect, it } from "vitest";
import { boundedFormData } from "../apps/web/src/server/bounded-body";
it("bounds a body even without Content-Length", async () => {
  const stream = new ReadableStream({
    start(c) {
      c.enqueue(new Uint8Array(11));
      c.close();
    },
  });
  const request = new Request("http://localhost/import", {
    method: "POST",
    body: stream,
    duplex: "half",
  } as RequestInit);
  await expect(boundedFormData(request, 10)).rejects.toThrow(
    "demasiado grande",
  );
});
it("parses a small multipart form after bounding it", async () => {
  const body = new FormData();
  body.set("source", "A small readable brief");
  const request = new Request("http://localhost/import", {
    method: "POST",
    body,
  });
  expect((await boundedFormData(request)).get("source")).toBe(
    "A small readable brief",
  );
});
