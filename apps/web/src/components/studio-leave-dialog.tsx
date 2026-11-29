"use client";

import { type StudioEditorState } from "./use-studio-editor";
export function StudioLeaveDialog({
  editor,
}: {
  editor: Pick<
    StudioEditorState,
    | "saving"
    | "review"
    | "pendingSwitch"
    | "setPendingSwitch"
    | "allowSaveOnLeave"
    | "setContinueAfterSave"
    | "dialog"
    | "draft"
    | "stale"
    | "validation"
    | "advancedDirty"
    | "canSave"
  >;
}) {
  const {
    saving,
    review,
    pendingSwitch,
    setPendingSwitch,
    allowSaveOnLeave,
    setContinueAfterSave,
    dialog,
    draft,
    stale,
    validation,
    advancedDirty,
    canSave,
  } = editor;
  return (
    <>
      <dialog
        ref={dialog}
        className="studio-dialog"
        aria-labelledby="unsaved-title"
        onCancel={() => {
          setPendingSwitch(null);
          setContinueAfterSave(false);
        }}
      >
        {saving ? (
          <>
            <h2 id="unsaved-title">Guardando antes de salir</h2>
            <p>
              Continuaremos cuando se confirme el guardado. Si falla, tus
              cambios seguirán aquí.
            </p>
            <button
              type="button"
              className="button secondary"
              onClick={() => {
                setPendingSwitch(null);
                setContinueAfterSave(false);
              }}
            >
              Seguir aquí
            </button>
          </>
        ) : (
          <>
            <h2 id="unsaved-title">Tienes cambios sin guardar</h2>
            <p>
              Si sales ahora perderás los cambios de{" "}
              {draft.name || "este producto"}.
            </p>
            {allowSaveOnLeave && !canSave && (
              <p className="notice">
                {review.length
                  ? `${review.length === 1 ? "Falta 1 sección" : `Faltan ${review.length} secciones`} por revisar. Abre las secciones marcadas y comprueba lo que viene del producto base.`
                  : stale
                    ? "Este producto ya tiene una versión más reciente. Carga esa versión o conserva tus cambios como producto nuevo."
                    : advancedDirty
                      ? "Aplica o descarta la edición técnica antes de guardar."
                      : validation ||
                        "Revisa los datos pendientes antes de guardar."}
              </p>
            )}
            <div className="stack">
              {allowSaveOnLeave && canSave ? (
                <button
                  type="button"
                  className="button"
                  onClick={() => {
                    setContinueAfterSave(true);
                    (
                      document.getElementById(
                        "studio-save",
                      ) as HTMLFormElement | null
                    )?.requestSubmit();
                  }}
                >
                  Guardar borrador y continuar
                </button>
              ) : (
                <button
                  type="button"
                  className="button"
                  onClick={() => {
                    setPendingSwitch(null);
                    setContinueAfterSave(false);
                  }}
                >
                  Seguir editando
                </button>
              )}
              <button
                type="button"
                className="button secondary"
                onClick={() => {
                  const next = pendingSwitch;
                  setPendingSwitch(null);
                  setContinueAfterSave(false);
                  next?.();
                }}
              >
                Descartar y continuar
              </button>
              {allowSaveOnLeave && canSave && (
                <button
                  type="button"
                  className="text-link"
                  onClick={() => {
                    setPendingSwitch(null);
                    setContinueAfterSave(false);
                  }}
                >
                  Seguir editando
                </button>
              )}
            </div>
          </>
        )}
      </dialog>
    </>
  );
}
