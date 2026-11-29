import { type ProductTemplate, type Product, type Draft } from "@quilla/domain";
import { editingCopy } from "./studio-model";
export type Section =
  | "identity"
  | "fields"
  | "pricing"
  | "duration"
  | "conditions"
  | "language";
export type Mode = "editor" | "choose" | "document";
export type Session = {
  generation: number;
  draft: ProductTemplate;
  baseline: string;
  draftId?: string;
  revision?: number;
  origin: "editor" | "offline" | "ai";
  notes: string;
  source: string;
};
export type SessionInput = Omit<Session, "generation">;
export type EditAction =
  | { type: "load"; session: SessionInput }
  | { type: "edit"; draft: ProductTemplate }
  | { type: "detach" }
  | {
      type: "saved";
      generation: number;
      draft: ProductTemplate;
      submitted: string;
      draftId?: string;
      revision?: number;
    };
export function reducer(state: Session, action: EditAction): Session {
  if (action.type === "load")
    return { ...action.session, generation: state.generation + 1 };
  if (action.type === "edit") return { ...state, draft: action.draft };
  if (action.type === "detach")
    return {
      ...state,
      generation: state.generation + 1,
      draftId: undefined,
      revision: undefined,
      baseline: "",
    };
  if (action.generation !== state.generation) return state;
  return {
    ...state,
    draft:
      JSON.stringify(state.draft) === action.submitted
        ? action.draft
        : state.draft,
    baseline: JSON.stringify(action.draft),
    draftId: action.draftId ?? state.draftId,
    revision: action.revision ?? state.revision,
  };
}
export function sessionFor(product: Product, drafts: Draft[]): Session {
  const saved = drafts.find(
    (draft) =>
      draft.productId === product.id &&
      draft.template.version === product.version + 1,
  );
  const draft = structuredClone(
    saved?.template ?? editingCopy(product.template),
  );
  return {
    generation: 0,
    draft,
    baseline: JSON.stringify(draft),
    draftId: saved?.id,
    revision: saved?.revision,
    origin: "editor",
    notes: saved?.notes ?? "",
    source: "",
  };
}

/** An unpublished service has a complete editing session without a published product. */
export function sessionForDraft(saved: Draft): Session {
  return {
    generation: 0,
    draft: structuredClone(saved.template),
    baseline: JSON.stringify(saved.template),
    draftId: saved.id,
    revision: saved.revision,
    origin: "editor",
    notes: saved.notes,
    source: "",
  };
}
