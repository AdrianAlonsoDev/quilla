import { expect, it } from "vitest";
import {
  automobile,
  bicycleCare,
  businessVocabulary,
  maritimeCover,
  neutralVocabulary,
  pluralize,
} from "@quilla/domain";

const manual = (template: typeof maritimeCover) => ({
  ...template,
  pricing: { kind: "manual" as const, currency: "EUR" as const },
});

it("names the menu after the nouns of the published insurance product", () => {
  expect(businessVocabulary([maritimeCover])).toEqual({
    request: "Presupuesto",
    requests: "Presupuestos",
    agreement: "Póliza",
    agreements: "Pólizas",
    case: "Siniestro",
    cases: "Siniestros",
    start: "Contratar seguro",
    startShort: "Contratar",
  });
  // Two products that speak the same language are still one business.
  expect(businessVocabulary([maritimeCover, automobile])).toMatchObject({
    agreements: "Pólizas",
    cases: "Siniestros",
  });
});

it("gives another business its own words instead of insurance ones", () => {
  expect(businessVocabulary([bicycleCare])).toEqual({
    request: "Presupuesto",
    requests: "Presupuestos",
    agreement: "Plan de mantenimiento",
    agreements: "Planes de mantenimiento",
    case: "Solicitud de reparación",
    cases: "Solicitudes de reparación",
    start: "Nueva solicitud",
    startShort: "Solicitar",
  });
});

it("falls back to neutral nouns when the catalogue mixes vocabularies or is empty", () => {
  expect(businessVocabulary([maritimeCover, bicycleCare])).toEqual(
    neutralVocabulary,
  );
  expect(businessVocabulary([])).toEqual(neutralVocabulary);
  // Sharing one noun is not enough: half-translated menus are worse than neutral ones.
  expect(
    businessVocabulary([
      maritimeCover,
      {
        ...automobile,
        labels: { ...automobile.labels, case: "Parte" },
      },
    ]),
  ).toEqual(neutralVocabulary);
  expect(
    businessVocabulary([
      { ...maritimeCover, labels: { ...maritimeCover.labels, case: " " } },
    ]),
  ).toEqual(neutralVocabulary);
});

it("does not promise immediate quotes or contracting when the team prices by hand", () => {
  expect(businessVocabulary([manual(maritimeCover)])).toMatchObject({
    requests: "Solicitudes",
    agreements: "Pólizas",
    start: "Nueva solicitud",
    startShort: "Solicitar",
  });
  expect(businessVocabulary([maritimeCover, manual(automobile)]).requests).toBe(
    "Solicitudes",
  );
});

it.each([
  ["Póliza", "Pólizas"],
  ["Siniestro", "Siniestros"],
  ["Plan de mantenimiento", "Planes de mantenimiento"],
  ["Solicitud de reparación", "Solicitudes de reparación"],
  ["Reclamación", "Reclamaciones"],
  ["Seguro anual", "Seguros anuales"],
  ["Orden de trabajo", "Órdenes de trabajo"],
  ["Lápiz", "Lápices"],
  ["País", "Países"],
  ["Análisis", "Análisis"],
  ["Pólizas", "Pólizas"],
])("pluralizes the label %s as %s", (label, plural) => {
  expect(pluralize(label)).toBe(plural);
});

it("leaves a label it cannot pluralize safely exactly as the owner wrote it", () => {
  expect(pluralize("Seguro y asistencia")).toBe("Seguro y asistencia");
  expect(pluralize("Check-in")).toBe("Check-in");
});
