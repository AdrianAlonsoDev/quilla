"use client";

import { type Draft, type Product } from "@quilla/domain";

import { StudioImport } from "./studio-import";

import { newBusiness } from "./studio-model";

import { sessionFor, sessionForDraft } from "./studio-session";
import { useStudioEditor } from "./use-studio-editor";
import { StudioChooser } from "./studio-chooser";
import { StudioSections } from "./studio-sections";
import { StudioSave } from "./studio-save";
import { StudioAdvanced } from "./studio-advanced";
import { StudioLeaveDialog } from "./studio-leave-dialog";
export function StudioEditor({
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
  const editor = useStudioEditor({
    products,
    drafts,
    aiAvailable,
    initialTab,
    initialDraftId,
    initialProductId,
    initialMode,
  });
  const {
    saving,
    mode,
    draft,
    dirty,
    state,
    load,
    setReview,
    changedElsewhere,
    published,
    remoteDraft,
    guard,
    imported,
    stale,
    validation,
    advancedDirty,
  } = editor;
  return (
    <>
      <fieldset
        disabled={saving}
        aria-busy={saving}
        className="stack product-studio"
        id="templates"
      >
        <legend className="sr-only">Configuración del producto</legend>
        <div className="studio-editor-heading">
          <div>
            <p className="eyebrow">
              {mode === "editor" && published
                ? "Editar servicio"
                : "Crear un servicio"}
            </p>
            <h1>
              {mode === "editor"
                ? draft.name || "Tu producto"
                : mode === "document"
                  ? "Empieza con un documento"
                  : "¿Qué quieres ofrecer?"}
            </h1>
          </div>
          {mode === "editor" && (
            <div className="row">
              <span className="tag">
                {dirty
                  ? "Cambios sin guardar"
                  : state.draftId
                    ? "Borrador guardado"
                    : "Publicado"}
              </span>
              {dirty && (
                <small className="muted">
                  Guarda los cambios para poder publicarlos.
                </small>
              )}
              {!dirty && state.draftId && (
                <a className="button small" href="/studio?view=publish">
                  Revisar y publicar
                </a>
              )}
            </div>
          )}
        </div>
        <StudioChooser editor={editor} />
        {mode === "document" && (
          <StudioImport
            products={products}
            aiAvailable={aiAvailable}
            onImport={(template, source, notes, origin) => {
              load({
                draft: {
                  ...newBusiness(template, crypto.randomUUID().slice(0, 8)),
                  icon: "briefcase",
                },
                baseline: "",
                origin,
                notes,
                source,
              });
              setReview(["fields", "pricing", "duration", "conditions"]);
            }}
          />
        )}
        {mode === "editor" && (
          <>
            {dirty && changedElsewhere && remoteDraft && (
              <p className="notice error" role="alert">
                El borrador ha cambiado en otra pantalla. Tus cambios siguen
                aquí y no sobrescribirán los guardados.{" "}
                <button
                  type="button"
                  className="text-link"
                  onClick={() =>
                    guard(() => load(sessionForDraft(remoteDraft)), false)
                  }
                >
                  Cargar la última revisión
                </button>
              </p>
            )}
            {state.draftId && (
              <p className="notice">
                Estás editando el borrador v{draft.version}.{" "}
                {published
                  ? `La v${published.version} sigue activa hasta que publiques.`
                  : "Tus clientes todavía no lo ven."}
              </p>
            )}
            {state.notes &&
              (imported ? (
                <aside className="studio-import-notice">
                  <strong>
                    ⓘ{" "}
                    {state.origin === "ai" ||
                    state.notes.startsWith("Propuesta de IA")
                      ? "Propuesta de IA pendiente de revisión"
                      : "Solo hemos leído el nombre y el resumen"}
                  </strong>
                  <p>
                    {state.origin === "ai" ||
                    state.notes.startsWith("Propuesta de IA")
                      ? "Contrasta los datos, precios y condiciones propuestos con tu documento antes de publicar."
                      : "Los datos, precios y condiciones vienen del producto base. Revísalos y adáptalos antes de publicar."}
                  </p>
                  <details>
                    <summary>Ver procedencia</summary>
                    <p>{state.notes}</p>
                  </details>
                </aside>
              ) : (
                <p className="muted studio-origin">{state.notes}</p>
              ))}
            {stale && (
              <p className="notice error" role="alert">
                Este producto ya tiene una versión más reciente.{" "}
                {published && (
                  <button
                    type="button"
                    className="text-link"
                    onClick={() =>
                      guard(() => load(sessionFor(published, drafts)), false)
                    }
                  >
                    Cargar la versión publicada
                  </button>
                )}
                {dirty && (
                  <button
                    type="button"
                    className="text-link"
                    onClick={() =>
                      load({
                        ...state,
                        draft: newBusiness(
                          draft,
                          crypto.randomUUID().slice(0, 8),
                        ),
                        draftId: undefined,
                        baseline: "",
                      })
                    }
                  >
                    Conservar mis cambios como producto nuevo
                  </button>
                )}
              </p>
            )}
            <StudioSections editor={editor} />
            {validation && (
              <p className="notice error" role="alert">
                {validation}
              </p>
            )}
            {advancedDirty && (
              <p className="notice">
                Aplica o descarta los cambios avanzados antes de guardar.
              </p>
            )}
            <StudioSave editor={editor} />
            <StudioAdvanced editor={editor} />
          </>
        )}
      </fieldset>
      <StudioLeaveDialog editor={editor} />
    </>
  );
}
