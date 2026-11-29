import { expect, it } from "vitest";
import { bicycleCare, type ProductTemplate } from "@quilla/domain";
import {
  reducer,
  type Session,
} from "../apps/web/src/components/studio-session";
const draft = { ...bicycleCare, version: bicycleCare.version + 1 };
const session: Session = {
  generation: 0,
  draft,
  baseline: JSON.stringify(draft),
  draftId: "draft-1",
  revision: 3,
  origin: "editor",
  notes: "",
  source: "",
};
it("a save acknowledgement never discards edits made after submission", () => {
  const submitted = JSON.stringify(draft);
  const newer: ProductTemplate = { ...draft, name: "A later local edit" };
  const result = reducer(
    { ...session, draft: newer },
    {
      type: "saved",
      generation: 0,
      submitted,
      draft,
      draftId: "draft-1",
      revision: 4,
    },
  );
  expect(result.draft.name).toBe("A later local edit");
  expect(result.baseline).toBe(submitted);
  expect(result.revision).toBe(4);
});
it("a matching save updates the baseline and adopts the authoritative revision", () => {
  const result = reducer(session, {
    type: "saved",
    generation: 0,
    submitted: JSON.stringify(draft),
    draft,
    draftId: "draft-1",
    revision: 4,
  });
  expect(JSON.stringify(result.draft)).toBe(result.baseline);
  expect(result.revision).toBe(4);
});
it("a remotely deleted draft detaches without discarding local work", () => {
  const result = reducer(session, { type: "detach" });
  expect(result.draft).toEqual(draft);
  expect(result.draftId).toBeUndefined();
  expect(result.revision).toBeUndefined();
  expect(result.baseline).toBe("");
});

it("ignores a late save after switching product or detaching a deleted draft", () => {
  const loaded = reducer(session, {
    type: "load",
    session: { ...session, draft: { ...draft, id: "another-service" } },
  });
  const saved = {
    type: "saved" as const,
    generation: session.generation,
    draft,
    submitted: JSON.stringify(draft),
    draftId: "old-id",
    revision: 4,
  };
  expect(reducer(loaded, saved)).toEqual(loaded);
  const detached = reducer(session, { type: "detach" });
  expect(reducer(detached, saved)).toEqual(detached);
});
