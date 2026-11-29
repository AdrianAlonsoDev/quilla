"use client";
import { useState } from "react";
import { ChevronDown, LockKeyhole } from "lucide-react";
import type { Field, ProductTemplate } from "@quilla/domain";
import {
  fieldTypeLabels,
  protectedFields,
  removeField,
  updateField,
  withExample,
} from "./studio-model";

type Undo = {
  field: Field;
  index: number;
  values: (string | number | undefined)[];
};
export function StudioFields({
  template,
  onChange,
}: {
  template: ProductTemplate;
  onChange: (next: ProductTemplate) => void;
}) {
  const [expanded, setExpanded] = useState("");
  const [kind, setKind] = useState<"text" | "email" | "number" | "date">(
    "text",
  );
  const [undo, setUndo] = useState<Undo | null>(null);
  const protectedIds = protectedFields(template);
  const change = (id: string, patch: Parameters<typeof updateField>[2]) =>
    onChange(updateField(template, id, patch));
  return (
    <div className="stack">
      <p className="muted">
        Decide qué necesitas saber de tu cliente. Los datos necesarios para
        calcular el precio o la duración se conservan.
      </p>
      <div className="studio-field-list">
        {template.fields.map((field, index) => {
          const locked = protectedIds.has(field.id);
          const open = expanded === field.id;
          const example = template.scenarios[0]?.input[field.id] ?? "";
          return (
            <article className="studio-field-row" key={field.id}>
              <div className="studio-field-heading">
                <button
                  type="button"
                  className="field-expander"
                  aria-expanded={open}
                  aria-controls={`field-${field.id}`}
                  onClick={() => setExpanded(open ? "" : field.id)}
                >
                  <strong>{field.label || "Dato sin nombre"}</strong>
                  <span className="tag">{fieldTypeLabels[field.type]}</span>
                  <ChevronDown
                    size={18}
                    aria-hidden="true"
                    style={{ transform: open ? "rotate(180deg)" : undefined }}
                  />
                </button>
                <label className="check-label">
                  <input
                    type="checkbox"
                    checked={field.required}
                    disabled={locked}
                    aria-label={`Obligatorio: ${field.label || "nuevo dato"}`}
                    onChange={(event) => {
                      change(field.id, { required: event.target.checked });
                      if (event.target.checked) setExpanded(field.id);
                    }}
                  />
                  Obligatorio
                </label>
                {locked && (
                  <small className="studio-field-lock">
                    <LockKeyhole size={12} aria-hidden="true" />
                    Necesario para{" "}
                    {field.type === "date" ? "la vigencia" : "el precio"}
                  </small>
                )}
              </div>
              {open && (
                <div
                  className="stack studio-field-body"
                  id={`field-${field.id}`}
                >
                  <div className="form-grid">
                    <label className="field">
                      Nombre del dato
                      <input
                        value={field.label}
                        required
                        maxLength={100}
                        onChange={(event) =>
                          change(field.id, { label: event.target.value })
                        }
                      />
                    </label>
                    <label className="field">
                      Texto de ayuda
                      <input
                        value={field.help ?? ""}
                        maxLength={240}
                        onChange={(event) =>
                          change(field.id, {
                            help: event.target.value || undefined,
                          })
                        }
                      />
                    </label>
                    {field.type === "number" && (
                      <>
                        <label className="field">
                          Mínimo
                          <input
                            type="number"
                            value={field.min ?? ""}
                            onChange={(event) =>
                              change(field.id, {
                                min:
                                  event.target.value === ""
                                    ? undefined
                                    : Number(event.target.value),
                              })
                            }
                          />
                        </label>
                        <label className="field">
                          Máximo
                          <input
                            type="number"
                            value={field.max ?? ""}
                            onChange={(event) =>
                              change(field.id, {
                                max:
                                  event.target.value === ""
                                    ? undefined
                                    : Number(event.target.value),
                              })
                            }
                          />
                        </label>
                      </>
                    )}
                  </div>
                  {field.type === "select" && (
                    <div className="form-grid">
                      {field.options?.map((option, optionIndex) => (
                        <label className="field" key={option.value}>
                          Opción {optionIndex + 1}
                          <input
                            value={option.label}
                            maxLength={100}
                            disabled={locked}
                            onChange={(event) =>
                              change(field.id, {
                                options: field.options!.map((item, i) =>
                                  i === optionIndex
                                    ? { ...item, label: event.target.value }
                                    : item,
                                ),
                              })
                            }
                          />
                        </label>
                      ))}
                    </div>
                  )}
                  {locked ? (
                    <p className="notice">
                      {field.type === "date"
                        ? "Este dato define la vigencia del contrato."
                        : "Este dato se usa para calcular el precio."}{" "}
                      Puedes cambiar su nombre y ayuda.
                    </p>
                  ) : (
                    field.required && (
                      <label className="field">
                        Valor de ejemplo
                        {field.type === "select" ? (
                          <select
                            value={example}
                            onChange={(event) =>
                              onChange(
                                withExample(
                                  template,
                                  field.id,
                                  event.target.value,
                                ),
                              )
                            }
                          >
                            <option value="">Selecciona una opción</option>
                            {field.options
                              ?.filter((option) => !option.disabled)
                              .map((option) => (
                                <option key={option.value} value={option.value}>
                                  {option.label}
                                </option>
                              ))}
                          </select>
                        ) : (
                          <input
                            type={field.type}
                            value={example}
                            onChange={(event) =>
                              onChange(
                                withExample(
                                  template,
                                  field.id,
                                  field.type === "number" &&
                                    event.target.value !== ""
                                    ? Number(event.target.value)
                                    : event.target.value,
                                ),
                              )
                            }
                          />
                        )}
                        <small>
                          Solo para comprobar el formulario y los precios.
                          Utiliza datos ficticios.
                        </small>
                      </label>
                    )
                  )}
                  <button
                    type="button"
                    className="text-link"
                    disabled={locked || template.fields.length === 1}
                    onClick={() => {
                      setUndo({
                        field,
                        index,
                        values: template.scenarios.map(
                          (s) => s.input[field.id],
                        ),
                      });
                      onChange(removeField(template, field.id));
                      setExpanded("");
                    }}
                  >
                    Eliminar este dato
                  </button>
                </div>
              )}
            </article>
          );
        })}
      </div>
      {undo && (
        <p className="notice" role="status">
          Dato eliminado.{" "}
          <button
            type="button"
            className="text-link"
            disabled={template.fields.length >= 30}
            onClick={() => {
              const fields = [...template.fields];
              fields.splice(undo.index, 0, undo.field);
              onChange({
                ...template,
                fields,
                scenarios: template.scenarios.map((scenario, index) => ({
                  ...scenario,
                  input:
                    undo.values[index] === undefined
                      ? scenario.input
                      : {
                          ...scenario.input,
                          [undo.field.id]: undo.values[index]!,
                        },
                })),
              });
              setUndo(null);
            }}
          >
            Deshacer
          </button>
        </p>
      )}
      <div className="row">
        <label className="field">
          Tipo de dato
          <select
            value={kind}
            onChange={(event) => setKind(event.target.value as typeof kind)}
          >
            {(["text", "email", "number", "date"] as const).map((type) => (
              <option key={type} value={type}>
                {fieldTypeLabels[type]}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          className="button secondary"
          disabled={template.fields.length >= 30}
          onClick={() => {
            const id = `extra${crypto.randomUUID().replaceAll("-", "").slice(0, 12)}`;
            onChange({
              ...template,
              fields: [
                ...template.fields,
                { id, label: "", type: kind, required: false },
              ],
            });
            setExpanded(id);
          }}
        >
          + Añadir dato
        </button>
        <small className="muted">{template.fields.length}/30 datos</small>
      </div>
    </div>
  );
}
