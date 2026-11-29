import { describe, expect, it } from "vitest";
import { workQueue } from "@quilla/application";
import type { CaseRecord, Conversation } from "@quilla/domain";
const record: CaseRecord = {
  id: "case-1",
  reference: "Q-1",
  agreementId: null,
  customerId: "customer-1",
  title: "Necesito cambiar las fechas",
  description: "Nueva fecha de inicio",
  incidentDate: "2030-01-01",
  status: "in_review",
  priority: "normal",
  kind: "question",
  incidentLocation: "",
  incidentType: "",
  assignedTo: null,
  estimatedMinor: null,
  approvedMinor: null,
  createdAt: "2030-01-01T12:00:00Z",
  customerName: "Mira",
};
const conversation: Conversation = {
  ...record,
  unread: 1,
  lastMessage: "Ya tengo las fechas",
  lastMessageAt: "2030-01-02T12:00:00Z",
};
const input = {
  requests: [],
  agreements: [],
  cases: [record],
  conversations: [conversation],
};
describe("daily work", () => {
  it("lists a conversation once and preserves type, position and team attention after reading", () => {
    const before = workQueue(input);
    const after = workQueue({
      ...input,
      conversations: [{ ...conversation, unread: 0 }],
    });
    expect(before.attention).toHaveLength(1);
    expect(before.attention[0]).toMatchObject({
      kind: "message",
      since: record.createdAt,
    });
    expect(after.attention[0]).toEqual({ ...before.attention[0], unread: 0 });
  });
  it("waiting is an explicit shared state, not a personal read receipt", () => {
    for (const unread of [0, 1]) {
      const queue = workQueue({
        ...input,
        cases: [{ ...record, status: "waiting" }],
        conversations: [{ ...conversation, unread }],
      });
      expect(queue.attention).toHaveLength(0);
      expect(queue.waiting[0]).toMatchObject({
        id: record.id,
        status: "waiting",
      });
    }
  });
  it("surfaces unread messages on closed cases without reopening the decision", () => {
    const closed = { ...record, status: "resolved" as const };
    expect(workQueue({ ...input, cases: [closed] }).attention[0]?.kind).toBe(
      "message",
    );
    expect(
      workQueue({
        ...input,
        cases: [closed],
        conversations: [{ ...conversation, unread: 0 }],
      }).attention,
    ).toHaveLength(0);
  });
  it("includes questions without a contract and quotes awaiting customer acceptance", () => {
    const queue = workQueue({
      ...input,
      conversations: [],
      requests: [
        {
          id: "req-1",
          reference: "R-1",
          customerId: "c-1",
          customerName: "Ana",
          productName: "Cuidado anual",
          createdAt: record.createdAt,
          status: "quoted",
          productId: "bicycle",
          productVersion: 2,
          answers: {},
        },
      ],
    });
    expect(queue.attention[0]).toMatchObject({
      kind: "message",
      customerId: "customer-1",
    });
    expect(queue.waiting[0]).toMatchObject({ kind: "quote", status: "quoted" });
  });
});
