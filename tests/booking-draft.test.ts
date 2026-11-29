import { expect, it } from "vitest";
import { automobile, maritimeCover } from "@quilla/domain";
import {
  rememberedAnswers,
  compatibleAnswers,
} from "../apps/web/src/components/booking-draft";

it("remembers only quote choices, including when reading an older stored draft", () => {
  const answers = {
    ...maritimeCover.scenarios[0]!.input,
    customIdentity: "sensitive",
    fullName: "Private Person",
    documentNumber: "PRIVATE-ID",
  };
  expect(rememberedAnswers(maritimeCover, answers)).toEqual({
    origin: "es",
    destination: "es",
    startDate: "2027-01-10",
    endDate: "2027-01-14",
  });
  expect(
    rememberedAnswers(automobile, {
      plan: "third_party",
      startDate: "2027-02-01",
      registration: "PRIVATE-PLATE",
      email: "private@example.test",
    }),
  ).toEqual({ plan: "third_party", startDate: "2027-02-01" });
});

it("ignores invalid storage values instead of restoring arbitrary objects", () => {
  expect(rememberedAnswers(maritimeCover, null)).toEqual({});
  expect(rememberedAnswers(maritimeCover, [])).toEqual({});
  expect(
    rememberedAnswers(maritimeCover, {
      origin: { malformed: true },
      destination: Infinity,
    }),
  ).toEqual({});
});

it("drops quote options removed or disabled in a newer product version", () => {
  const t = structuredClone(maritimeCover);
  t.fields
    .find((f) => f.id === "destination")!
    .options!.find((o) => o.value === "fr")!.disabled = true;
  expect(
    rememberedAnswers(t, {
      origin: "es",
      destination: "fr",
      startDate: "2030-01-01",
    }),
  ).toEqual({ origin: "es", startDate: "2030-01-01" });
});

it("retains compatible personal answers in memory while dropping removed or disabled fields", () => {
  const t = structuredClone(maritimeCover);
  t.fields
    .find((f) => f.id === "destination")!
    .options!.find((o) => o.value === "fr")!.disabled = true;
  const answers = {
    fullName: "Example Customer",
    documentNumber: "DEMO-ID",
    origin: "es",
    destination: "fr",
    removed: "old value",
  };
  expect(compatibleAnswers(t, answers)).toEqual({
    fullName: "Example Customer",
    documentNumber: "DEMO-ID",
    origin: "es",
  });
  expect(rememberedAnswers(t, answers)).toEqual({ origin: "es" });
});
