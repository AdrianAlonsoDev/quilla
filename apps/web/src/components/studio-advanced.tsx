"use client";

import { money } from "@quilla/domain";

import { checkedDraft, editorError } from "./studio-model";

import { type StudioEditorState } from "./use-studio-editor";
export function StudioAdvanced({
  editor,
}: {
  editor: Pick<
    StudioEditorState,
    | "state"
    | "setSessionKey"
    | "advanced"
    | "setAdvanced"
    | "advancedError"
    | "setAdvancedError"
    | "draft"
    | "ready"
    | "raw"
    | "edit"
  >;
}) {
  const {
    state,
    setSessionKey,
    advanced,
    setAdvanced,
    advancedError,
    setAdvancedError,
    draft,
    ready,
    raw,
    edit,
  } = editor;
  return (
    <>
      <details className="sheet studio-advanced">
        <summary>Herramientas avanzadas</summary>
        <div className="stack">
          <p className="muted">Uso técnico. No lo necesitas para publicar.</p>
          <h4>Ejemplos de precio</h4>
          {(ready ?? draft).scenarios.map((scenario, i) => (
            <div className="fact" key={i}>
              <span>{scenario.name}</span>
              <strong>{money(scenario.expectedMinor)}</strong>
            </div>
          ))}
          <h4>Definición técnica (JSON)</h4>
          {advanced === null ? (
            <>
              <pre className="source-text">{raw}</pre>
              <div className="row">
                <button
                  type="button"
                  className="button secondary small"
                  onClick={() => {
                    setAdvanced(raw);
                    setAdvancedError("");
                  }}
                >
                  Editar JSON
                </button>
                <button
                  type="button"
                  className="button secondary small"
                  onClick={() => {
                    const url = URL.createObjectURL(
                      new Blob([raw], { type: "application/json" }),
                    );
                    const link = document.createElement("a");
                    link.href = url;
                    link.download = "quilla-producto.json";
                    link.click();
                    URL.revokeObjectURL(url);
                  }}
                >
                  Exportar definición
                </button>
              </div>
            </>
          ) : (
            <>
              <label className="field">
                Definición técnica
                <textarea
                  className="code-editor"
                  spellCheck={false}
                  rows={16}
                  value={advanced}
                  maxLength={100000}
                  onChange={(event) => setAdvanced(event.target.value)}
                />
              </label>
              <div className="row">
                <button
                  type="button"
                  className="button secondary"
                  onClick={() => {
                    try {
                      const next = checkedDraft(JSON.parse(advanced));
                      if (
                        next.id !== draft.id ||
                        next.version !== draft.version
                      )
                        throw new Error("identity");
                      edit(next);
                      setSessionKey((key) => key + 1);
                      setAdvanced(null);
                      setAdvancedError("");
                    } catch (cause) {
                      setAdvancedError(
                        cause instanceof Error && cause.message === "identity"
                          ? "Los identificadores y versiones se gestionan automáticamente."
                          : editorError(cause),
                      );
                    }
                  }}
                >
                  Aplicar al editor
                </button>
                <button
                  type="button"
                  className="text-link"
                  onClick={() => {
                    setAdvanced(null);
                    setAdvancedError("");
                  }}
                >
                  Descartar edición técnica
                </button>
              </div>
            </>
          )}
          {advancedError && (
            <p className="notice error" role="alert">
              {advancedError}
            </p>
          )}
          {state.source && (
            <details>
              <summary>Texto leído del documento</summary>
              <pre className="source-text">{state.source}</pre>
            </details>
          )}
        </div>
      </details>
    </>
  );
}
