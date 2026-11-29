import { expect, it } from "vitest";
import { maritimeCover, automobile, validateTemplate } from "@quilla/domain";
import {
  editingCopy,
  newBusiness,
  protectedFields,
  updateField,
  removeField,
  withExample,
  checkedDraft,
  restorePricing,
  canRestorePricing,
} from "../apps/web/src/components/studio-model";

it("creates independent drafts without mutating published data or asking the owner for identifiers", () => {
  const edit = editingCopy(maritimeCover);
  const fresh = newBusiness(maritimeCover, "example123");
  expect(edit.version).toBe(maritimeCover.version + 1);
  expect(fresh.version).toBe(1);
  expect(fresh.id).toBe("negocio-example123");
  edit.fields[0]!.label = "Otro nombre";
  expect(maritimeCover.fields[0]!.label).not.toBe("Otro nombre");
  expect(() => validateTemplate(fresh)).not.toThrow();
});

it("restores mandatory pricing selectors and refuses to restore a tariff with missing fields", () => {
  const manual = editingCopy(automobile);
  manual.pricing = { kind: "manual", currency: "EUR" };
  const selector =
    automobile.pricing.kind !== "manual"
      ? Object.keys(automobile.pricing.rules[0]!.when)[0]!
      : "";
  const optional = updateField(manual, selector, { required: false });
  expect(
    restorePricing(optional, automobile.pricing).fields.find(
      (field) => field.id === selector,
    )?.required,
  ).toBe(true);
  const missing = removeField(manual, selector);
  expect(canRestorePricing(missing, automobile.pricing)).toBe(false);
  expect(() => restorePricing(missing, automobile.pricing)).toThrow(
    "Falta un dato",
  );
  expect(() => updateField(automobile, selector, { options: [] })).toThrow(
    "Conserva las opciones",
  );
});

it.each([-1, 14900.1, 100000001, NaN])(
  "rejects invalid price %s with an actionable owner message",
  (price) => {
    const draft = editingCopy(automobile);
    if (draft.pricing.kind !== "manual")
      draft.pricing.rules[0]!.amountMinor = price;
    expect(() => checkedDraft(draft)).toThrow("Completa los importes");
  },
);

it("protects fields used by dates and pricing, and prunes removed example data", () => {
  expect(protectedFields(maritimeCover)).toEqual(
    new Set(["startDate", "endDate", "origin", "destination"]),
  );
  expect(() => removeField(maritimeCover, "origin")).toThrow();
  expect(() =>
    updateField(maritimeCover, "startDate", { required: false }),
  ).toThrow();
  const changed = removeField(automobile, "registration");
  expect(changed.scenarios[0]!.input).not.toHaveProperty("registration");
  expect(() => checkedDraft(changed)).not.toThrow();
});

it("requires a usable example when a new field becomes mandatory", () => {
  let changed = editingCopy(automobile);
  changed.fields.push({
    id: "contactExtra",
    label: "Contacto adicional",
    type: "email",
    required: false,
  });
  changed = updateField(changed, "contactExtra", { required: true });
  expect(() => checkedDraft(changed)).toThrow("obligatorio");
  changed = withExample(changed, "contactExtra", "example@quilla.test");
  expect(checkedDraft(changed).scenarios[0]!.input.contactExtra).toBe(
    "example@quilla.test",
  );
  expect(automobile.fields).not.toContainEqual(
    expect.objectContaining({ id: "contactExtra" }),
  );
});

it("recalculates examples for edited rates and manual quotes without accepting overlapping rules", () => {
  const changed = editingCopy(automobile);
  if (changed.pricing.kind !== "manual")
    changed.pricing.rules[0]!.amountMinor = 30000;
  expect(checkedDraft(changed).scenarios[0]!.expectedMinor).toBe(30000);
  changed.pricing = { kind: "manual", currency: "EUR" };
  expect(checkedDraft(changed).scenarios[0]!.expectedMinor).toBeNull();
  const invalid = editingCopy(automobile);
  if (invalid.pricing.kind !== "manual")
    invalid.pricing.rules.push({ when: {}, amountMinor: 1 });
  expect(() => checkedDraft(invalid)).toThrow();
});
