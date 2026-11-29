"use client";

import { starterTemplates, describeTemplate } from "@quilla/domain";

import { ProductIcon } from "./studio-panels";

import { newBusiness } from "./studio-model";

import { type StudioEditorState } from "./use-studio-editor";
export function StudioChooser({
  editor,
}: {
  editor: Pick<
    StudioEditorState,
    "mode" | "setMode" | "section" | "draft" | "load"
  >;
}) {
  const { mode, setMode, section, draft, load } = editor;
  return (
    <>
      {mode === "choose" && (
        <section className="sheet stack">
          <h3>¿A qué se parece lo que ofreces?</h3>
          <p className="muted">
            Estas bases incluyen preguntas, tarifas y condiciones de ejemplo. No
            copian los cambios de tus servicios publicados. Revísalas y
            adáptalas antes de publicar.
          </p>
          <div className="studio-starters">
            {starterTemplates.map((template) => (
              <button
                type="button"
                className="studio-starter"
                key={template.id}
                onClick={() =>
                  load({
                    draft: newBusiness(
                      template,
                      crypto.randomUUID().slice(0, 8),
                    ),
                    baseline: "",
                    origin: "editor",
                    notes: `Punto de partida: ${template.name}. Adapta sus datos y condiciones a tu negocio.`,
                    source: "",
                  })
                }
              >
                <ProductIcon icon={template.icon} />
                <small>Base de ejemplo</small>
                <strong>{template.name}</strong>
                <span>{template.summary}</span>
                <small>
                  {describeTemplate(template).price} ·{" "}
                  {describeTemplate(template).duration}
                </small>
              </button>
            ))}
          </div>
          <button
            type="button"
            className="text-link"
            onClick={() => setMode("document")}
          >
            Tengo un documento que lo describe →
          </button>
        </section>
      )}
    </>
  );
}
