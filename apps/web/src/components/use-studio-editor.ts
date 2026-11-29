"use client";
import type { ActionState } from "../server/dispatch";
import {
  useEffect,
  useLayoutEffect,
  useReducer,
  useRef,
  useState,
} from "react";
import {
  starterTemplates,
  describeTemplate,
  type Draft,
  type Product,
  type ProductTemplate,
} from "@quilla/domain";
import { useRouter } from "next/navigation";

import { useStudioGuard } from "./studio-guard";
import { checkedDraft, editorError, newBusiness } from "./studio-model";

import {
  reducer,
  sessionFor,
  sessionForDraft,
  type Session,
  type SessionInput,
  type EditAction,
  type Mode,
  type Section,
} from "./studio-session";
import { useEditorNavigation } from "./use-editor-navigation";
export function useStudioEditor({
  products,
  drafts = [],
  aiAvailable,
  initialTab = "editor",
  initialDraftId,
  initialProductId,
  initialMode,
}: {
  products: Product[];
  drafts?: Draft[];
  aiAvailable: boolean;
  initialTab?: "editor" | "document";
  initialDraftId?: string;
  initialProductId?: string;
  initialMode?: "choose";
}) {
  const first =
    products.find((product) => product.id === initialProductId) ?? products[0];
  const requested = drafts.find((draft) => draft.id === initialDraftId);
  const [state, dispatch] = useReducer(
    reducer,
    undefined,
    (): Session =>
      requested
        ? {
            generation: 0,
            draft: structuredClone(requested.template),
            baseline: JSON.stringify(requested.template),
            draftId: requested.id,
            revision: requested.revision,
            origin: "editor",
            notes: requested.notes,
            source: "",
          }
        : first
          ? sessionFor(first, drafts)
          : {
              generation: 0,
              draft: newBusiness(starterTemplates[0]!, "placeholder"),
              baseline: "",
              origin: "editor",
              notes: "",
              source: "",
            },
  );
  const [mode, setMode] = useState<Mode>(
    initialTab === "document"
      ? "document"
      : initialMode === "choose"
        ? "choose"
        : first || requested
          ? "editor"
          : "choose",
  );
  const router = useRouter();
  const [section, setSection] = useState<Section | null>("identity");
  const [preview, setPreview] = useState(false);
  const [review, setReview] = useState<Section[]>([]);
  const [pendingSwitch, setPendingSwitch] = useState<(() => void) | null>(null);
  const [allowSaveOnLeave, setAllowSaveOnLeave] = useState(true);
  const [sessionKey, setSessionKey] = useState(0);
  const [continueAfterSave, setContinueAfterSave] = useState(false);
  const [advanced, setAdvanced] = useState<string | null>(null);
  const [advancedError, setAdvancedError] = useState("");
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const leaving = useRef(false);
  const submitted = useRef<{
    draft: ProductTemplate;
    raw: string;
    generation: number;
  } | null>(null);
  const justSaved = useRef<Session | null>(null);
  const knownDrafts = useRef(new Set(drafts.map((item) => item.id)));
  const { setDirty } = useStudioGuard();
  const draft = state.draft;
  const imported =
    state.origin !== "editor" ||
    /Borrador sin IA|Propuesta de IA/.test(state.notes);
  const published = products.find((product) => product.id === draft.id);
  const remoteDraft =
    drafts.find((item) => item.id === state.draftId) ??
    drafts.find(
      (item) =>
        item.productId === draft.id && item.template.version === draft.version,
    );
  const changedElsewhere =
    remoteDraft &&
    (remoteDraft.id !== state.draftId ||
      remoteDraft.revision > (state.revision ?? 0));
  const stale = (published?.version ?? 0) + 1 !== draft.version;
  let ready: ProductTemplate | undefined;
  let validation = "";
  try {
    ready = checkedDraft(draft);
  } catch (cause) {
    validation = editorError(cause);
  }
  const raw = JSON.stringify(ready ?? draft, null, 2);
  const advancedDirty = advanced !== null && advanced !== raw;
  const dirty = JSON.stringify(draft) !== state.baseline || advancedDirty;
  if (draft.name.trim().length < 2)
    validation = "El nombre necesita entre 2 y 100 caracteres.";
  else if (draft.summary.trim().length < 10)
    validation = "El resumen necesita entre 10 y 300 caracteres.";
  else if (draft.fields.some((field) => !field.label.trim()))
    validation = "Ponle nombre a cada dato del formulario.";
  const canSave = Boolean(
    ready &&
      !saving &&
      !validation &&
      !stale &&
      !advancedDirty &&
      !review.length &&
      dirty,
  );
  const guard = (next: () => void, allowSave = true) => {
    setAllowSaveOnLeave(allowSave);
    if (dirty && mode === "editor") setPendingSwitch(() => next);
    else next();
  };
  const load = (session: SessionInput) => {
    if (
      justSaved.current?.draft.id === session.draft.id &&
      justSaved.current.draft.version === session.draft.version &&
      (justSaved.current.revision ?? 0) > (session.revision ?? 0)
    )
      session = justSaved.current;
    submitted.current = null;
    setSaving(false);
    setSessionKey((key) => key + 1);
    dispatch({ type: "load", session });
    setMode("editor");
    setSection("identity");
    setReview([]);
    setAdvanced(null);
    setAdvancedError("");
    setSaved(false);
  };
  const edit = (next: ProductTemplate) => {
    dispatch({ type: "edit", draft: next });
    setSaved(false);
  };
  useEffect(() => {
    setDirty(dirty && mode === "editor");
  }, [dirty, mode, setDirty]);
  useEffect(() => () => setDirty(false), [setDirty]);
  useLayoutEffect(() => {
    for (const item of drafts) knownDrafts.current.add(item.id);
    // A lost response can still have committed. Adopt only a canonical, exactly equal remote draft.
    if (
      !saving &&
      remoteDraft &&
      ready &&
      changedElsewhere &&
      JSON.stringify(ready) === JSON.stringify(remoteDraft.template)
    ) {
      dispatch({
        type: "saved",
        generation: state.generation,
        draft: remoteDraft.template,
        submitted: JSON.stringify(draft),
        draftId: remoteDraft.id,
        revision: remoteDraft.revision,
      });
      submitted.current = null;
      setSessionKey((key) => key + 1);
      setSaved(true);
      return;
    }
    if (!dirty && remoteDraft && changedElsewhere && mode === "editor") {
      load(sessionForDraft(remoteDraft));
      return;
    }
    if (stale && !dirty && !state.draftId && published && mode === "editor") {
      load(sessionFor(published, drafts));
      return;
    }
    if (
      !state.draftId ||
      !knownDrafts.current.has(state.draftId) ||
      drafts.some((item) => item.id === state.draftId)
    )
      return;
    knownDrafts.current.delete(state.draftId);
    submitted.current = null;
    setSaving(false);
    setSessionKey((key) => key + 1);
    if (dirty || mode !== "editor") dispatch({ type: "detach" });
    else if (published) load(sessionFor(published, drafts));
    else {
      dispatch({ type: "detach" });
      setMode("choose");
    }
  }, [
    drafts,
    saving,
    state.draftId,
    dirty,
    published,
    mode,
    stale,
    remoteDraft,
    changedElsewhere,
  ]);
  useEditorNavigation({
    dirty,
    saving,
    setContinueAfterSave,
    mode,
    leaving,
    setAllowSaveOnLeave,
    setPendingSwitch,
  });
  useEffect(() => {
    if (pendingSwitch) dialog.current?.showModal();
    else dialog.current?.close();
  }, [pendingSwitch]);
  const submitSave = (data: FormData) => {
    if (submitted.current?.generation === state.generation || saving)
      return false;
    submitted.current = {
      draft: JSON.parse(String(data.get("definition"))),
      raw: JSON.stringify(draft),
      generation: state.generation,
    };
  };
  const failSave = () => {
    submitted.current = null;
    router.refresh();
    setPendingSwitch(null);
    setContinueAfterSave(false);
    document.getElementById("studio-save")?.scrollIntoView({ block: "center" });
  };
  const finishSave = (result: ActionState) => {
    const snapshot = submitted.current;
    submitted.current = null;
    if (!snapshot || snapshot.generation !== state.generation) return;
    const action: EditAction = {
      type: "saved",
      generation: snapshot.generation,
      draft: snapshot.draft,
      submitted: snapshot.raw,
      draftId: result.draftId,
      revision: result.revision,
    };
    dispatch(action);
    setAdvanced(null);
    setSaved(true);
    if (
      continueAfterSave &&
      pendingSwitch &&
      JSON.stringify(draft) === snapshot.raw
    ) {
      const next = pendingSwitch;
      setPendingSwitch(null);
      setContinueAfterSave(false);
      justSaved.current = reducer(state, action);
      next();
      justSaved.current = null;
    }
  };
  const recipe = describeTemplate(draft);
  const sectionNames: Record<Section, string> = {
    identity: "¿Qué ofreces?",
    fields: "¿Qué te cuenta el cliente?",
    pricing: "¿Cómo pones el precio?",
    duration: "¿Cuánto dura?",
    conditions: "¿Qué acepta el cliente?",
    language: "¿Cómo se presenta?",
  };
  const summaries: Record<Section, string> = {
    identity: draft.name || "Ponle nombre al servicio",
    fields: `${draft.fields.length} preguntas · ${draft.fields.filter((f) => f.required).length} obligatorias`,
    pricing: recipe.price,
    duration: recipe.duration,
    conditions: `${draft.conditions.length} condiciones que el cliente revisa y acepta`,
    language: `${draft.labels.subject} · ${draft.labels.agreement} · ${draft.labels.case}`,
  };
  return {
    products,
    drafts,
    aiAvailable,
    state,
    submitSave,
    failSave,
    finishSave,
    mode,
    setMode,
    router,
    section,
    setSection,
    preview,
    setPreview,
    review,
    setReview,
    pendingSwitch,
    setPendingSwitch,
    allowSaveOnLeave,
    setAllowSaveOnLeave,
    sessionKey,
    setSessionKey,
    continueAfterSave,
    setContinueAfterSave,
    advanced,
    setAdvanced,
    advancedError,
    setAdvancedError,
    saved,
    setSaved,
    saving,
    setSaving,
    dialog,
    draft,
    imported,
    published,
    remoteDraft,
    changedElsewhere,
    stale,
    ready,
    validation,
    raw,
    advancedDirty,
    dirty,
    canSave,
    guard,
    load,
    edit,
    sectionNames,
    summaries,
  };
}
export type StudioEditorState = ReturnType<typeof useStudioEditor>;
