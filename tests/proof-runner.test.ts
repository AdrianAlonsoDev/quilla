import { afterEach, expect, it, vi } from "vitest";
import { existsSync } from "node:fs";
const mocks = vi.hoisted(() => ({ create: vi.fn(), scenarios: vi.fn() }));
vi.mock("../apps/web/src/server/proof/environment", () => ({
  createProofEnvironment: mocks.create,
}));
vi.mock("../apps/web/src/server/proof/scenarios", () => ({
  runScenarios: mocks.scenarios,
}));
import { runProof } from "../apps/web/src/server/proof/run";
import { POST } from "../apps/web/src/app/api/proof/route";
afterEach(() => {
  vi.clearAllMocks();
  vi.restoreAllMocks();
});
it("the route translates setup failures without exposing internal error details", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  mocks.create.mockRejectedValueOnce(
    new Error("SQLITE_ERROR: private internal path"),
  );
  const response = await POST(
    new Request("http://localhost:3320/api/proof", {
      method: "POST",
      headers: { host: "localhost:3320", origin: "http://localhost:3320" },
    }),
  );
  expect(response.status).toBe(503);
  expect(await response.json()).toEqual({
    error: "No se pudo completar la comprobación.",
  });
  expect(log).toHaveBeenCalledWith("Proof setup failed", expect.any(Error));
});
it("rejects a simultaneous run, deletes only its own directory and releases the guard", async () => {
  let resume!: () => void;
  const close = vi.fn();
  let directory = "";
  mocks.create.mockImplementation(async (path: string) => {
    directory = path;
    return { access: {}, close };
  });
  mocks.scenarios.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        resume = () => resolve([]);
      }),
  );
  const first = runProof();
  await vi.waitFor(() => expect(resume).toBeTypeOf("function"));
  expect(existsSync(directory)).toBe(true);
  await expect(runProof()).rejects.toThrow("Ya hay una comprobación");
  resume();
  expect((await first).cleaned).toBe(true);
  expect(close).toHaveBeenCalledOnce();
  expect(existsSync(directory)).toBe(false);
  mocks.scenarios.mockResolvedValue([]);
  await expect(runProof()).resolves.toHaveProperty("cleaned", true);
});
it("removes partial setup and allows a later run after a harness failure", async () => {
  let directory = "";
  mocks.create.mockImplementationOnce(async (path: string) => {
    directory = path;
    throw new Error("setup failed");
  });
  await expect(runProof()).rejects.toThrow("setup failed");
  expect(existsSync(directory)).toBe(false);
  mocks.create.mockResolvedValue({ access: {}, close: vi.fn() });
  mocks.scenarios.mockResolvedValue([]);
  await expect(runProof()).resolves.toHaveProperty("cleaned", true);
});
it.each(["localhost:3320", "127.0.0.1:3320", "[::1]:3320"])(
  "HTTP boundary accepts an exact local Host and Origin pair: %s",
  async (host) => {
    mocks.create.mockResolvedValue({ access: {}, close: vi.fn() });
    mocks.scenarios.mockResolvedValue([]);
    // Framework-internal URL is deliberately different from the browser authority.
    const response = await POST(
      new Request("http://internal:3320/api/proof", {
        method: "POST",
        headers: { host, origin: `http://${host}` },
      }),
    );
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
  },
);
it.each([
  { host: "localhost:3320" },
  { host: "localhost:3320", origin: "https://elsewhere.test" },
  { host: "elsewhere.test", origin: "http://localhost:3320" },
  { host: "localhost:3320", origin: "http://localhost:3321" },
  { host: "localhost:3320", origin: "null" },
  { host: "localhost:3320", origin: "http://localhost:3320/path" },
])(
  "HTTP boundary rejects absent, foreign and malformed origins before allocating data: %j",
  async (headers) => {
    const response = await POST(
      new Request("http://localhost:3320/api/proof", {
        method: "POST",
        headers: headers as Record<string, string>,
      }),
    );
    expect(response.status).toBe(403);
    expect(mocks.create).not.toHaveBeenCalled();
  },
);

it("cleanup failure preserves an already observed broken result and releases the guard", async () => {
  const broken = [{ id: "duplicates", verdict: "broken" }];
  mocks.create.mockResolvedValue({
    access: {},
    close: () => {
      throw new Error("close failed");
    },
  });
  mocks.scenarios.mockResolvedValue(broken);
  const report = await runProof();
  expect(report.results).toEqual(broken);
  expect(report.cleaned).toBe(false);
  mocks.create.mockResolvedValue({ access: {}, close: vi.fn() });
  await expect(runProof()).resolves.toHaveProperty("cleaned", true);
});
