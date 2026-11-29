import { expect, it } from "vitest";
import { nextStep } from "@quilla/domain";
it("makes responsibility explicit throughout quotation and acceptance", () => {
  expect(
    nextStep({
      kind: "request",
      hasOffer: false,
      expired: false,
      hasAgreement: false,
    }).actor,
  ).toBe("Equipo");
  expect(
    nextStep({
      kind: "request",
      hasOffer: true,
      expired: false,
      hasAgreement: false,
    }).actor,
  ).toBe("Cliente");
  expect(
    nextStep({
      kind: "request",
      hasOffer: true,
      expired: true,
      hasAgreement: false,
    }).missing,
  ).toContain("otro presupuesto");
  expect(
    nextStep({
      kind: "request",
      hasOffer: true,
      expired: false,
      hasAgreement: true,
    }).actor,
  ).toBe("Nadie");
});
it.each(["pending", "scheduled", "active", "ended", "cancelled"] as const)(
  "explains the next action for %s agreements",
  (status) => {
    const step = nextStep({ kind: "agreement", status });
    expect(step.missing.length).toBeGreaterThan(15);
    expect(step.after.length).toBeGreaterThan(15);
    if (status === "scheduled")
      expect(step.missing).toContain("ya está aprobada");
  },
);
it("distinguishes waiting on a customer, a team response and a final decision", () => {
  expect(
    nextStep({
      kind: "conversation",
      status: "waiting",
      lastAuthor: "customer",
    }).actor,
  ).toBe("Cliente");
  expect(
    nextStep({ kind: "conversation", status: "open", lastAuthor: "customer" })
      .actor,
  ).toBe("Equipo");
  expect(
    nextStep({ kind: "conversation", status: "open", lastAuthor: "team" })
      .actor,
  ).toBe("Cliente");
  expect(
    nextStep({
      kind: "conversation",
      status: "approved",
      lastAuthor: "customer",
    }).after,
  ).toContain("no la cambia");
});
