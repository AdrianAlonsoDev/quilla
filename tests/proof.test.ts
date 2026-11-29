import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it, vi } from "vitest";
import { Database } from "@quilla/database";
import { createProofEnvironment } from "../apps/web/src/server/proof/environment";
import { runScenarios } from "../apps/web/src/server/proof/scenarios";
import { RequestStore } from "../packages/database/src/stores/requests";
import { CatalogStore } from "../packages/database/src/stores/catalog";
import type { ProofAccess } from "../apps/web/src/server/proof/types";
async function fixture(
  run: (access: ProofAccess, db: Database) => Promise<void>,
  prepare?: () => void,
) {
  const dir = mkdtempSync(join(tmpdir(), "quilla-proof-test-"));
  let env: Awaited<ReturnType<typeof createProofEnvironment>> | undefined,
    db: Database | undefined;
  try {
    prepare?.();
    env = await createProofEnvironment(dir);
    db = new Database(join(dir, "business.sqlite"));
    await run(env.access, db);
  } finally {
    vi.restoreAllMocks();
    db?.close();
    env?.close();
    rmSync(dir, { recursive: true, force: true });
  }
}
it("five attempts resist through real sessions, the shared dispatcher and independent SQLite observations", async () =>
  fixture(async (access) => {
    const results = await runScenarios(access);
    expect(results).toHaveLength(5);
    expect(
      results.map((r) => ({
        id: r.id,
        verdict: r.verdict,
        response: r.response,
      })),
    ).toEqual(
      results.map((r) => ({
        id: r.id,
        verdict: "resisted",
        response: r.response,
      })),
    );
  }));
it("negative control: removing token lookup and its unique index is detected", async () =>
  fixture(
    async (access, db) => {
      db.run("DROP INDEX request_submission");
      const result = (await runScenarios(access))[0]!;
      expect(result.verdict).toBe("broken");
      expect(result.checks.find((c) => c.id === "one-request")?.ok).toBe(false);
    },
    () => {
      vi.spyOn(RequestStore.prototype, "requestForSubmission").mockReturnValue(
        undefined,
      );
    },
  ));
it("negative control: a boundary resolving B as A is detected", async () =>
  fixture(async (access) => {
    const broken: ProofAccess = {
      ...access,
      readRequest: (role, id) =>
        access.readRequest(role === "customerB" ? "customerA" : role, id),
      command: (role, intent, values) =>
        access.command(
          role === "customerB" && intent === "accept" ? "customerA" : role,
          intent,
          values,
        ),
    };
    const result = (await runScenarios(broken))[1]!;
    expect(result.verdict).toBe("broken");
    expect(result.checks.find((c) => c.id === "customer-read")?.ok).toBe(false);
  }));
it("negative control: acceptance without a transaction leaves observable partial writes", async () =>
  fixture(async (access) => {
    vi.spyOn(Database.prototype, "transaction").mockImplementation((fn) =>
      fn(),
    );
    const result = (await runScenarios(access))[2]!;
    expect(result.verdict).toBe("broken");
    expect(result.checks.find((c) => c.id === "rollback")?.ok).toBe(false);
  }));
it("negative control: stale revision checks reading a fabricated old revision are detected", async () =>
  fixture(
    async (access) => {
      const result = (await runScenarios(access))[3]!;
      expect(result.verdict).toBe("broken");
      expect(result.checks.find((c) => c.id === "stale-save")?.ok).toBe(false);
    },
    () => {
      const original = CatalogStore.prototype.draft;
      vi.spyOn(CatalogStore.prototype, "draft").mockImplementation(function (
        this: CatalogStore,
        ...args
      ) {
        const draft = original.apply(this, args);
        return draft ? { ...draft, revision: 1 } : draft;
      });
    },
  ));
it("negative control: removing historical snapshot protection changes the observed hash", async () =>
  fixture(async (access, db) => {
    db.run("DROP TRIGGER immutable_offer_snapshot");
    const result = (await runScenarios(access))[4]!;
    expect(result.verdict).toBe("broken");
    expect(result.checks.find((c) => c.id === "history-price")?.ok).toBe(false);
  }));
it("a harness failure is unverified, never passed", async () =>
  fixture(async (access) => {
    const broken = {
      ...access,
      command: async () => {
        throw new Error("fixture unavailable");
      },
    };
    const results = await runScenarios(broken);
    expect(results).toHaveLength(5);
    expect(results.every((r) => r.verdict === "unverified")).toBe(true);
  }));

it("an aborted run never reports an unexecuted attempt as passed", async () =>
  fixture(async (access) => {
    const command = vi.fn(access.command);
    const results = await runScenarios(
      { ...access, command },
      AbortSignal.abort(),
    );
    expect(results).toHaveLength(5);
    expect(results.every((r) => r.verdict === "unverified")).toBe(true);
    expect(command).not.toHaveBeenCalled();
  }));
it("dropping only the unique index is detected even when application replay lookup still works", async () =>
  fixture(async (access, db) => {
    db.run("DROP INDEX request_submission");
    const results = await runScenarios(access);
    expect(results[0]?.verdict).toBe("broken");
    expect(
      results[0]?.checks.find((c) => c.id === "unique-constraint")?.ok,
    ).toBe(false);
    expect(results.slice(1).every((r) => r.verdict === "resisted")).toBe(true);
  }));

it("negative control: removing the actual resource-ownership check is detected", async () =>
  fixture(async (access) => {
    const checks = await import("../packages/application/src/use-cases/access");
    vi.spyOn(checks, "accessible").mockImplementation((_actor, record) => {
      if (!record) throw new Error("missing fixture");
      return record;
    });
    const results = await runScenarios(access);
    expect(results[1]?.verdict).toBe("broken");
    expect(results[1]?.checks.find((c) => c.id === "customer-read")?.ok).toBe(
      false,
    );
    expect(
      results.filter((_, i) => i !== 1).every((r) => r.verdict === "resisted"),
    ).toBe(true);
  }));
it("proof composition never opens or mutates the normal installation directory", async () => {
  const { mkdirSync, writeFileSync, readFileSync, readdirSync } = await import(
    "node:fs"
  );
  const normal = mkdtempSync(join(tmpdir(), "quilla-isolation-sentinel-"));
  const previous = process.env.QUILLA_DATA_DIR;
  try {
    mkdirSync(normal, { recursive: true });
    writeFileSync(join(normal, "preserve.txt"), "ordinary data");
    process.env.QUILLA_DATA_DIR = normal;
    await fixture(async (access) => {
      const results = await runScenarios(access);
      expect(results).toHaveLength(5);
      expect(results.every((r) => r.verdict === "resisted")).toBe(true);
    });
    expect(readdirSync(normal)).toEqual(["preserve.txt"]);
    expect(readFileSync(join(normal, "preserve.txt"), "utf8")).toBe(
      "ordinary data",
    );
  } finally {
    if (previous === undefined) delete process.env.QUILLA_DATA_DIR;
    else process.env.QUILLA_DATA_DIR = previous;
    rmSync(normal, { recursive: true, force: true });
  }
});

it.each([
  ["immutable_agreement_terms", "history-agreement"],
  ["immutable_payments_delete", "history-payment"],
])(
  "negative control: %s reports its exact failed check",
  async (trigger, checkId) =>
    fixture(async (access, db) => {
      db.run(`DROP TRIGGER ${trigger}`);
      const results = await runScenarios(access);
      expect(results[4]?.verdict).toBe("broken");
      expect(results[4]?.checks.filter((c) => !c.ok).map((c) => c.id)).toEqual([
        checkId,
        "history-identical",
      ]);
      expect(results.slice(0, 4).every((r) => r.verdict === "resisted")).toBe(
        true,
      );
    }),
);
it("negative control: removing both offer deletion protections is detected", async () =>
  fixture(async (access, db) => {
    db.run("DROP TRIGGER offers_no_delete");
    const original = Database.prototype.run;
    vi.spyOn(Database.prototype, "run").mockImplementation(function (
      this: Database,
      ...args
    ) {
      if (args[0] !== "DELETE FROM offers WHERE id=?")
        return original.apply(this, args);
      this.raw.exec("PRAGMA foreign_keys=OFF");
      try {
        return original.apply(this, args);
      } finally {
        this.raw.exec("PRAGMA foreign_keys=ON");
      }
    });
    const results = await runScenarios(access);
    expect(results[4]?.verdict).toBe("broken");
    expect(
      results[4]?.checks.find((c) => c.id === "history-deletion")?.ok,
    ).toBe(false);
  }));

it("an unexpected SQL failure is unverified rather than mistaken for a successful refusal", async () =>
  fixture(async (access) => {
    const original = Database.prototype.run;
    vi.spyOn(Database.prototype, "run").mockImplementation(function (
      this: Database,
      ...args
    ) {
      if (args[0].startsWith("UPDATE offers SET amount_minor"))
        throw new Error("SQL syntax failure");
      return original.apply(this, args);
    });
    const result = (await runScenarios(access))[4]!;
    expect(result.verdict).toBe("unverified");
    expect(result.checks).toEqual([]);
  }));
