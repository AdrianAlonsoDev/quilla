import type { ActionState } from "../dispatch";
export type ProofRole =
  | "customerA"
  | "customerB"
  | "owner"
  | "ownerTab"
  | "staff";
export type ProofCheck = {
  id: string;
  label: string;
  observed: string;
  ok: boolean;
};
export type SQLAttempt = { blocked: boolean; message: string };
export type ProofResult = {
  checks: ProofCheck[];
  outcome: string;
  id: string;
  title: string;
  attempt: string;
  response: string;
  before: string;
  after: string;
  verdict: "resisted" | "broken" | "unverified";
  limit: string;
};
export type ProofAccess = {
  command: (
    role: ProofRole,
    intent: string,
    values: Record<string, string>,
  ) => Promise<ActionState>;
  readRequest: (role: ProofRole, id: string) => Promise<unknown>;
  failPayment: (requestId: string) => Promise<ActionState>;
  rows: <T>(sql: string, ...values: (string | number)[]) => T[];
  attackSnapshot: (offerId: string) => Record<string, SQLAttempt>;
  attemptDuplicateRequest: (requestId: string) => SQLAttempt;
};
