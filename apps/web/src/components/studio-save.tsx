"use client";

import { ActionForm } from "./action-form";

import { sessionFor } from "./studio-session";
import { type StudioEditorState } from "./use-studio-editor";
export function StudioSave({
  editor,
}: {
  editor: Pick<
    StudioEditorState,
    | "state"
    | "setMode"
    | "review"
    | "sessionKey"
    | "saved"
    | "setSaving"
    | "published"
    | "ready"
    | "dirty"
    | "canSave"
    | "guard"
    | "load"
    | "drafts"
    | "submitSave"
    | "failSave"
    | "finishSave"
  >;
}) {
  const {
    state,
    setMode,
    review,
    sessionKey,
    saved,
    setSaving,
    published,
    ready,
    dirty,
    canSave,
    guard,
    load,
    drafts,
    submitSave,
    failSave,
    finishSave,
  } = editor;
  return (
    <>
      <div className="sheet studio-savebar" hidden={!dirty}>
        <ActionForm
          key={sessionKey}
          formId="studio-save"
          intent="draft"
          quiet
          className="studio-save-form"
          onPendingChange={setSaving}
          onSubmit={submitSave}
          onError={failSave}
          label={"Guardar borrador"}
          disabled={!canSave}
          onSuccess={finishSave}
        >
          <input type="hidden" name="draftId" value={state.draftId ?? ""} />
          <input type="hidden" name="revision" value={state.revision ?? ""} />
          <input type="hidden" name="origin" value={state.origin} />
          <input type="hidden" name="sourceNotes" value={state.notes} />
          <input
            type="hidden"
            name="definition"
            value={ready ? JSON.stringify(ready) : ""}
          />
          <span className="studio-save-status">
            {review.length
              ? review.length === 1
                ? "Falta 1 sección por revisar"
                : `Faltan ${review.length} secciones por revisar`
              : "● Sin guardar"}
          </span>
          <button
            type="button"
            className="text-link"
            onClick={() =>
              guard(() => {
                if (state.baseline)
                  load({ ...state, draft: JSON.parse(state.baseline) });
                else if (published) load(sessionFor(published, drafts));
                else setMode("choose");
              }, false)
            }
          >
            Deshacer cambios sin guardar
          </button>
        </ActionForm>
      </div>
      {saved && !dirty && (
        <p className="notice success" role="status">
          Todo guardado. El borrador está pendiente de publicar.{" "}
          <a className="text-link" href="/studio?view=publish">
            Revisar y publicar →
          </a>
        </p>
      )}
    </>
  );
}
