import { mkdtempSync, rmSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createProofEnvironment } from "./environment";
import { runScenarios } from "./scenarios";
import type { ProofResult } from "./types";
const shared = globalThis as typeof globalThis & { quillaProofBusy?: boolean };
export class ProofBusyError extends Error {}
export async function runProof() {
  if (shared.quillaProofBusy)
    throw new ProofBusyError(
      "Ya hay una comprobación en curso. Espera a que termine.",
    );
  shared.quillaProofBusy = true;
  let directory: string | undefined,
    environment: Awaited<ReturnType<typeof createProofEnvironment>> | undefined;
  let results: ProofResult[] | undefined,
    failure: unknown,
    cleaned = true;
  const started = Date.now();
  try {
    directory = mkdtempSync(join(tmpdir(), "quilla-proof-"));
    const signal = AbortSignal.timeout(60_000);
    environment = await createProofEnvironment(directory);
    signal.throwIfAborted();
    results = await runScenarios(environment.access, signal);
  } catch (error) {
    failure = error;
  } finally {
    try {
      environment?.close();
    } catch {
      cleaned = false;
    }
    try {
      if (directory) {
        rmSync(directory, { recursive: true, force: true });
        if (existsSync(directory)) cleaned = false;
      }
    } catch {
      cleaned = false;
    }
    shared.quillaProofBusy = false;
  }
  // A cleanup problem must not erase an observed broken guarantee.
  if (results)
    return {
      results,
      elapsedMs: Date.now() - started,
      at: new Date().toISOString(),
      cleaned,
    };
  throw failure instanceof Error
    ? failure
    : new Error("No se pudo preparar la comprobación.");
}
