import { expect, it } from "vitest";
import type { RequestRecord, Agreement } from "@quilla/domain";
import { firstCustomerStep } from "../apps/web/src/components/first-customer-model";
const request: RequestRecord = {
  id: "request-1",
  reference: "SOL-1",
  customerId: "customer-1",
  customerName: "Mira",
  productId: "bicycle",
  productVersion: 3,
  productName: "Plan",
  answers: { startDate: "2030-06-02" },
  status: "submitted",
  createdAt: "2030-06-01T12:00:00Z",
};
it("never tells a customer to accept a quote that has not been prepared", () => {
  const guide = firstCustomerStep([request], [], "2030-06-01");
  expect(guide.step?.actor).toBe("Equipo");
  expect(guide.action).toBe("Ver solicitud pendiente");
  expect(guide.title).toContain("preparando");
  expect(guide.body).toBe(
    "Ahora le toca al equipo: revisar la solicitud y preparar un precio.",
  );
  expect(guide.step?.after).not.toContain("El cliente");
});
it("a pending agreement assigns activation to the team, not the customer", () => {
  const agreement: Agreement = {
    id: "agreement-1",
    reference: "AGR-1",
    requestId: request.id,
    offerId: "offer-1",
    customerId: request.customerId,
    status: "pending",
    startsOn: "2030-06-02",
    endsOn: "2031-06-01",
    activatedAt: null,
    createdAt: request.createdAt,
  };
  const guide = firstCustomerStep([request], [agreement], "2030-06-01");
  expect(guide.body).toBe(
    "Ahora le toca al equipo: revisar los datos y confirmar la activación.",
  );
  expect(guide.step?.after).not.toContain("El cliente");
});
it.each([
  { ...request, status: "closed" as const },
  {
    ...request,
    status: "quoted" as const,
    answers: { startDate: "2030-05-01" },
  },
])("an expired quote directs the customer to a new request", (r) => {
  const guide = firstCustomerStep([r], [], "2030-06-01");
  expect(guide.expired).toBe(true);
  expect(guide.action).toBe("Pedir otro presupuesto");
  expect(guide.href).toBe("/portal/new?product=bicycle");
});
it("a person with no previous request gets a concrete starting action", () => {
  expect(firstCustomerStep([], [], "2030-06-01").action).toBe(
    "Pedir el primer presupuesto",
  );
});
it("follows a newly created service instead of sending its customer back to the bicycle example", () => {
  const custom = {
    ...request,
    id: "custom-1",
    productId: "revision-costa",
    productName: "Revisión Costa",
  };
  const guide = firstCustomerStep([custom], [], "2030-06-01");
  expect(guide.step?.actor).toBe("Equipo");
  expect(guide.href).toBe("/portal/requests/custom-1");
  const expired = firstCustomerStep(
    [{ ...custom, status: "closed" }],
    [],
    "2030-06-01",
  );
  expect(expired.href).toBe("/portal/new?product=revision-costa");
  expect(firstCustomerStep([], [], "2030-06-01").href).toBe("/portal/new");
});

it("every guide state addresses the reader and identifies responsibility without third-person customer instructions", () => {
  const states = (["submitted", "quoted", "closed"] as const).map((status) =>
    firstCustomerStep([{ ...request, status }], [], "2030-06-01"),
  );
  for (const status of [
    "pending",
    "scheduled",
    "active",
    "ended",
    "cancelled",
  ] as const) {
    states.push(
      firstCustomerStep(
        [request],
        [
          {
            id: "agreement-1",
            reference: "AGR-1",
            requestId: request.id,
            offerId: "offer-1",
            customerId: request.customerId,
            status,
            startsOn: "2030-06-02",
            endsOn: "2031-06-01",
            activatedAt: null,
            createdAt: request.createdAt,
          },
        ],
        "2030-06-01",
      ),
    );
  }
  for (const state of states) {
    expect(`${state.title} ${state.body} ${state.step?.after}`).not.toMatch(
      /el cliente/i,
    );
    expect(state.body).not.toBe("");
    if (state.step?.actor === "Equipo")
      expect(state.body).toMatch(/^Ahora le toca al equipo:/);
    if (state.step?.actor === "Cliente")
      expect(state.body).toMatch(/^Te toca a ti:/);
  }
});
