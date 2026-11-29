import { afterEach, beforeEach, expect, it } from "vitest";
import {
  Database,
  migrate,
  Repository,
  installationId,
} from "@quilla/database";
import { Operations, workQueue } from "@quilla/application";
import { bicycleCare, maritimeCover, type Actor } from "@quilla/domain";
import {
  exampleBrand,
  exampleCustomers,
  exampleJoinedAt,
  exampleTeam,
  openExampleBusiness,
  seedExampleBusiness,
  type ExampleCustomer,
} from "../scripts/example-business";

let db: Database, repo: Repository;
beforeEach(() => {
  db = new Database(":memory:");
  migrate(db);
  repo = new Repository(db);
});
afterEach(() => db.close());
const later = new Date("2030-06-12T10:15:00Z");
const ownBrand = {
  name: "Taller Costa",
  tagline: "Mantenimiento y reparaciones",
  accent: "#087e72",
  monogram: "T",
};
/** Every row an owner could lose or find changed. */
const state = () =>
  JSON.stringify(
    [
      "workspaces",
      "product_versions",
      "template_drafts",
      "customers",
      "members",
      "requests",
      "offers",
      "agreements",
      "payments",
      "cases",
      "messages",
      "audit_events",
      "outbox",
    ].map((table) => db.all(`SELECT * FROM ${table} ORDER BY rowid`)),
  );

function people(now: Date) {
  repo.actor(
    { id: "team", ...exampleTeam },
    installationId,
    exampleJoinedAt(exampleTeam, now),
  );
  repo.setRole(installationId, "team", "owner");
  const customers = {} as Record<ExampleCustomer, Actor>;
  for (const key of Object.keys(exampleCustomers) as ExampleCustomer[])
    customers[key] = repo.actor(
      { id: key, ...exampleCustomers[key] },
      installationId,
      exampleJoinedAt(exampleCustomers[key], now),
    );
  return { team: repo.actor({ id: "team", ...exampleTeam }), customers };
}
function install(now: Date) {
  expect(openExampleBusiness(repo, installationId, now)).toBe(true);
  const { team, customers } = people(now);
  const scene = seedExampleBusiness({ repo, team, customers, now });
  return { team, customers, scene, ops: new Operations(repo, () => now) };
}
const counts = () => ({
  ...db.one<Record<string, number>>(
    `SELECT (SELECT count(*) FROM product_versions) products,
      (SELECT count(*) FROM customers) people,
      (SELECT count(*) FROM requests) requests,
      (SELECT count(*) FROM agreements) agreements,
      (SELECT count(*) FROM payments) payments,
      (SELECT count(*) FROM cases) conversations,
      (SELECT count(*) FROM messages) messages,
      (SELECT count(*) FROM audit_events) events`,
  ),
});

it.each([
  ["an ordinary morning", "2030-06-12T10:15:00Z"],
  ["just after midnight in Madrid", "2030-03-10T23:10:00Z"],
  ["the night the clocks go back", "2026-10-25T01:30:00Z"],
  ["new year's morning", "2027-01-01T05:00:00Z"],
])(
  "a new installation opens on a working maritime business: %s",
  (_name, instant) => {
    const now = new Date(instant);
    const { team, customers, scene, ops } = install(now);
    expect(repo.products(installationId).map((p) => p.id)).toEqual([
      "maritime",
    ]);
    expect(
      Object.fromEntries(
        Object.entries(scene.policies).map(([name, id]) => [
          name,
          ops.agreement(team, id).agreement.status,
        ]),
      ),
    ).toEqual({
      ended: "ended",
      cancelled: "cancelled",
      scheduled: "scheduled",
      active: "active",
      claimed: "active",
      pending: "pending",
    });
    // Amounts are whatever the published rates give, not numbers written in the scene.
    expect(
      ops.agreement(team, scene.policies.active).payment?.amountMinor,
    ).toBe(9660);
    const open = ops.request(customers.noa, scene.quoted);
    expect(open.offer).toMatchObject({ status: "sent", amountMinor: 7450 });
    expect(open.agreement).toBeUndefined();
    // The team's day: one claim under review, one activation and one question.
    const queue = workQueue({
      ...ops.overview(team),
      conversations: ops.conversations(team),
    });
    expect(
      queue.attention.map((item) => [item.kind, item.status, item.unread]),
    ).toEqual([
      ["case", "in_review", 1],
      ["activation", "pending", 0],
      ["message", "open", 1],
    ]);
    expect(queue.waiting.map((item) => item.id)).toEqual([scene.quoted]);
    // The team's home opens on a month of business, not on an empty desk.
    expect(ops.figures(team)).toEqual({
      activeAgreements: 6,
      scheduledAgreements: 1,
      collectedMinor: 120920,
      collectedDays: 30,
      openClaims: 1,
    });
    expect(() => ops.figures(customers.mira)).toThrow();
    expect(ops.case(team, scene.resolved).record.status).toBe("resolved");
    // The customer who was answered has nothing unread; the last word is theirs.
    expect(
      ops.conversations(customers.elio).map((thread) => thread.unread),
    ).toEqual([0]);
    expect(ops.case(team, scene.claim).messages.at(-1)).toMatchObject({
      authorRole: "customer",
      seenByOther: false,
    });
  },
);

it("keeps private notes, estimates and other customers' records out of reach in the seeded scene", () => {
  const { team, customers, scene, ops } = install(
    new Date("2030-06-12T10:15:00Z"),
  );
  const staff = ops.case(team, scene.claim);
  const customer = ops.case(customers.elio, scene.claim);
  expect(staff.messages.some((m) => m.visibility === "internal")).toBe(true);
  expect(customer.messages.some((m) => m.visibility === "internal")).toBe(
    false,
  );
  expect(staff.record.estimatedMinor).toBe(42000);
  expect(customer.record.estimatedMinor).toBeNull();
  expect(customer.documents).toHaveLength(1);
  const document = customer.documents[0]!.id;
  expect(() => ops.download(customers.mira, document)).toThrow();
  expect(() => ops.case(customers.mira, scene.claim)).toThrow();
  expect(() => ops.agreement(customers.noa, scene.policies.active)).toThrow();
  expect(() => ops.request(customers.celia, scene.quoted)).toThrow();
});

it("records the scene on a clock that only moves forward and never passes the present", () => {
  const now = new Date("2030-03-10T23:10:00Z");
  install(now);
  const present = now.toISOString();
  const events = db
    .all<{
      at: string;
    }>("SELECT created_at AS at FROM audit_events ORDER BY rowid")
    .map((row) => row.at);
  expect(events).toEqual([...events].sort());
  expect(events.at(-1)! <= present).toBe(true);
  const messages = db
    .all<{ at: string }>("SELECT created_at AS at FROM messages ORDER BY rowid")
    .map((row) => row.at);
  expect(messages).toEqual([...messages].sort());
  for (const row of db.all<{
    joined: string;
    requested: string;
    quoted: string;
    accepted: string;
    paid: string;
    activated: string | null;
  }>(
    `SELECT c.created_at AS joined,r.created_at AS requested,o.created_at AS quoted,
      a.created_at AS accepted,p.created_at AS paid,a.activated_at AS activated
     FROM agreements a JOIN offers o ON o.id=a.offer_id JOIN requests r ON r.id=a.request_id
     JOIN customers c ON c.id=a.customer_id JOIN payments p ON p.agreement_id=a.id`,
  )) {
    expect(row.joined <= row.requested).toBe(true);
    expect(row.requested <= row.quoted && row.quoted <= row.accepted).toBe(
      true,
    );
    expect(row.paid).toBe(row.accepted);
    if (row.activated) expect(row.accepted < row.activated).toBe(true);
  }
  // A claim happens inside the period of the policy it refers to.
  expect(
    db.all(
      `SELECT x.id FROM cases x JOIN agreements a ON a.id=x.agreement_id
       WHERE x.kind='claim' AND (x.incident_date<a.starts_on OR x.incident_date>a.ends_on)`,
    ),
  ).toEqual([]);
});

it("opens the example once: a second setup changes nothing", () => {
  install(later);
  expect(repo.brand(installationId)).toEqual(exampleBrand);
  expect(counts()).toMatchObject({
    products: 1,
    people: 15,
    requests: 15,
    agreements: 14,
    payments: 14,
    conversations: 3,
  });
  const seeded = state();
  expect(
    openExampleBusiness(
      repo,
      installationId,
      new Date(later.getTime() + 86_400_000),
    ),
  ).toBe(false);
  expect(state()).toBe(seeded);
});

it("does not guess at a first run that stopped halfway: it is left for an explicit reset", () => {
  expect(openExampleBusiness(repo, installationId, later)).toBe(true);
  const stopped = state();
  expect(openExampleBusiness(repo, installationId, later)).toBe(false);
  expect(state()).toBe(stopped);
});

it("leaves an installation with its own catalogue, brand and history exactly as it was", () => {
  const then = new Date("2030-05-01T09:00:00Z");
  repo.ensureWorkspace(installationId, ownBrand);
  const earlier = {
    ...maritimeCover,
    version: 4,
    labels: {
      ...maritimeCover.labels,
      agreement: "Cobertura",
      case: "Incidencia",
    },
  };
  repo.insertProduct(installationId, bicycleCare, then.toISOString());
  repo.insertProduct(installationId, earlier, then.toISOString());
  const ana = repo.actor({ id: "ana", name: "Ana", email: "ana@example.test" });
  const requestId = new Operations(repo, () => then).createRequest(ana, {
    productId: earlier.id,
    version: earlier.version,
    answers: {
      ...earlier.scenarios[0]!.input,
      startDate: "2030-05-02",
      endDate: "2030-05-06",
    },
  });
  const before = state();
  expect(openExampleBusiness(repo, installationId, later)).toBe(false);
  expect(state()).toBe(before);
  expect(repo.brand(installationId)).toEqual(ownBrand);
  expect(repo.product(installationId, "maritime").version).toBe(4);
  expect(repo.offer(installationId, requestId)?.snapshot.labels.agreement).toBe(
    "Cobertura",
  );
});

it.each<[string, () => void]>([
  ["a brand and an empty catalogue", () => {}],
  [
    "a customer with a general conversation and no catalogue",
    () => {
      const ana = repo.actor({
        id: "ana",
        name: "Ana",
        email: "ana@example.test",
      });
      new Operations(repo, () => new Date("2030-05-01T09:00:00Z")).openCase(
        ana,
        {
          kind: "question",
          title: "¿Atendéis en agosto?",
          description: "Quiero saber si el taller abre en agosto.",
          incidentDate: "2030-05-01",
        },
      );
    },
  ],
  [
    "an owner's first, still unpublished draft",
    () => {
      repo.actor({ id: "owner", name: "Owner", email: "owner@example.test" });
      repo.setRole(installationId, "owner", "owner");
      new Operations(repo, () => new Date("2030-05-01T09:00:00Z")).draft(
        repo.actor({ id: "owner", name: "Owner", email: "owner@example.test" }),
        {
          ...bicycleCare,
          id: "taller-costa",
          version: 1,
          name: "Taller Costa",
        },
      );
    },
  ],
  [
    "its own product with the example's id and version",
    () =>
      repo.insertProduct(
        installationId,
        { ...maritimeCover, name: "Seguro de la casa" },
        "2030-05-01T09:00:00.000Z",
      ),
  ],
  [
    "only another business published",
    () =>
      repo.insertProduct(
        installationId,
        bicycleCare,
        "2030-05-01T09:00:00.000Z",
      ),
  ],
])("never fills an existing installation that has %s", (_name, arrange) => {
  repo.ensureWorkspace(installationId, ownBrand);
  arrange();
  const before = state();
  expect(openExampleBusiness(repo, installationId, later)).toBe(false);
  expect(state()).toBe(before);
  expect(repo.brand(installationId)).toEqual(ownBrand);
});
