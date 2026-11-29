import type {
  Agreement,
  CaseRecord,
  Conversation,
  RequestRecord,
} from "@quilla/domain";

export type WorkItem = {
  id: string;
  kind: "activation" | "quote" | "case" | "message";
  reference: string;
  title: string;
  customerId: string;
  customerName: string;
  since: string;
  status: string;
  unread: number;
};

/** Read model only. Reading a message must not silently resolve a case or
 * imply that the team has replied. Explicit case status remains authoritative. */
export function workQueue({
  requests,
  agreements,
  cases,
  conversations,
}: {
  requests: RequestRecord[];
  agreements: Agreement[];
  cases: CaseRecord[];
  conversations: Conversation[];
}) {
  const attention: WorkItem[] = [];
  const waiting: WorkItem[] = [];
  const byRequest = new Map(requests.map((request) => [request.id, request]));
  const byConversation = new Map(
    conversations.map((conversation) => [conversation.id, conversation]),
  );
  const included = new Set<string>();

  for (const agreement of agreements.filter(
    (item) => item.status === "pending",
  )) {
    const request = byRequest.get(agreement.requestId);
    // Unpaid card agreements wait on the customer, not on the team.
    (agreement.awaitingPayment ? waiting : attention).push({
      id: agreement.id,
      kind: "activation",
      reference: agreement.reference,
      title: request?.productName ?? agreement.reference,
      customerId: agreement.customerId,
      customerName: request?.customerName ?? "Cliente",
      since: agreement.createdAt,
      status: agreement.status,
      unread: 0,
    });
  }
  for (const request of requests.filter(
    (item) => item.status === "submitted",
  )) {
    attention.push({
      id: request.id,
      kind: "quote",
      reference: request.reference,
      title: request.productName,
      customerId: request.customerId,
      customerName: request.customerName,
      since: request.createdAt,
      status: request.status,
      unread: 0,
    });
  }
  for (const request of requests.filter((item) => item.status === "quoted")) {
    waiting.push({
      id: request.id,
      kind: "quote",
      reference: request.reference,
      title: request.productName,
      customerId: request.customerId,
      customerName: request.customerName,
      since: request.createdAt,
      status: request.status,
      unread: 0,
    });
  }
  for (const record of cases) {
    if (["resolved", "approved", "rejected"].includes(record.status)) continue;
    const conversation = byConversation.get(record.id);
    const unread = conversation?.unread ?? 0;
    const item: WorkItem = {
      id: record.id,
      kind: record.kind === "question" ? "message" : "case",
      reference: record.reference,
      title: record.title,
      customerId: record.customerId,
      customerName: record.customerName,
      since: record.createdAt,
      status: record.status,
      unread,
    };
    included.add(record.id);
    // Customer replies transition waiting -> in_review transactionally in postMessage.
    // Reading never changes this shared team classification.
    (record.status === "waiting" ? waiting : attention).push(item);
  }
  for (const conversation of conversations) {
    if (!conversation.unread || included.has(conversation.id)) continue;
    attention.push({
      id: conversation.id,
      kind: "message",
      reference: conversation.reference,
      title: conversation.title,
      customerId: conversation.customerId,
      customerName: conversation.customerName,
      since: conversation.lastMessageAt,
      status: conversation.status,
      unread: conversation.unread,
    });
  }
  const oldestFirst = (a: WorkItem, b: WorkItem) =>
    a.since.localeCompare(b.since) || a.id.localeCompare(b.id);
  return {
    attention: attention.sort(oldestFirst),
    waiting: waiting.sort(oldestFirst),
  };
}
