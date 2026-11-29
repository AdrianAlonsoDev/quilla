"use client";

import { StudioFields } from "./studio-fields";
import {
  StudioConditions,
  StudioIdentity,
  StudioPreview,
  StudioPricing,
  StudioTerm,
  StudioLanguage,
} from "./studio-panels";

import { type StudioEditorState } from "./use-studio-editor";
export function StudioSections({
  editor,
}: {
  editor: Pick<
    StudioEditorState,
    | "section"
    | "setSection"
    | "preview"
    | "setPreview"
    | "review"
    | "setReview"
    | "sessionKey"
    | "advanced"
    | "draft"
    | "published"
    | "edit"
    | "sectionNames"
    | "summaries"
  >;
}) {
  const {
    section,
    setSection,
    preview,
    setPreview,
    review,
    setReview,
    sessionKey,
    advanced,
    draft,
    published,
    edit,
    sectionNames,
    summaries,
  } = editor;
  return (
    <>
      <p className="muted">
        Contesta estas decisiones. Puedes probar el precio antes de guardar; tus
        clientes no verán el borrador hasta que lo publiques.
      </p>
      <button
        type="button"
        className="button secondary studio-preview-toggle"
        aria-expanded={preview}
        aria-controls="studio-preview"
        onClick={() => {
          setPreview(!preview);
          if (!preview)
            requestAnimationFrame(() => {
              const panel = document.getElementById("studio-preview");
              panel?.scrollIntoView({ block: "start" });
              panel?.focus({ preventScroll: true });
            });
        }}
      >
        Probar un presupuesto {preview ? "−" : "+"}
      </button>
      <div className={`studio-grid${preview ? " preview-open" : ""}`}>
        {advanced !== null && (
          <p className="notice">
            La edición avanzada está abierta. Ciérrala o aplica su contenido
            para volver a los controles visuales.
          </p>
        )}
        <fieldset className="studio-sections" disabled={advanced !== null}>
          <legend className="sr-only">Edición visual</legend>
          {(
            [
              "identity",
              "fields",
              "pricing",
              "duration",
              "conditions",
              "language",
            ] as const
          ).map((id, index) => (
            <section className="sheet studio-section" key={id}>
              <button
                type="button"
                className="studio-section-heading"
                aria-expanded={section === id}
                aria-controls={`studio-${id}`}
                onClick={() => {
                  setSection(section === id ? null : id);
                }}
              >
                <span>
                  <strong>
                    {index + 1}. {sectionNames[id]}
                  </strong>
                  <small>{summaries[id]}</small>
                </span>
                {review.includes(id) ? (
                  <span className="tag">Por revisar</span>
                ) : (
                  <span aria-hidden="true">{section === id ? "−" : "+"}</span>
                )}
              </button>
              <div
                className="studio-section-body"
                id={`studio-${id}`}
                hidden={section !== id}
              >
                {id === "identity" && (
                  <StudioIdentity template={draft} onChange={edit} />
                )}
                {id === "fields" && (
                  <StudioFields
                    key={`${draft.id}.${draft.version}.${sessionKey}`}
                    template={draft}
                    onChange={edit}
                  />
                )}
                {id === "pricing" && (
                  <StudioPricing
                    key={`${draft.id}.${draft.version}.${sessionKey}`}
                    template={draft}
                    onChange={edit}
                    published={Boolean(published)}
                  />
                )}
                {id === "duration" && (
                  <StudioTerm
                    template={draft}
                    onChange={(next) => {
                      edit(next);
                      setReview((current) =>
                        current.includes("conditions")
                          ? current
                          : [...current, "conditions"],
                      );
                    }}
                  />
                )}
                {id === "language" && (
                  <StudioLanguage template={draft} onChange={edit} />
                )}
                {id === "conditions" && (
                  <StudioConditions template={draft} onChange={edit} />
                )}
                {review.includes(id) && (
                  <button
                    type="button"
                    className="button secondary small"
                    onClick={() =>
                      setReview((current) =>
                        current.filter((item) => item !== id),
                      )
                    }
                  >
                    He revisado esta sección
                  </button>
                )}
              </div>
            </section>
          ))}
        </fieldset>
        <StudioPreview key={`${draft.id}.${sessionKey}`} template={draft} />
      </div>
    </>
  );
}
