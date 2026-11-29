"use client";
import { useCallback, useId, useRef, useState } from "react";
import { ActionForm } from "./action-form";

export function MessageComposer({ id, staff }: { id: string; staff: boolean }) {
  const [visibility, setVisibility] = useState<"shared" | "internal">("shared");
  const [body, setBody] = useState("");
  const submittedBody = useRef("");
  const clear = useCallback(
    () =>
      setBody((current) => (current === submittedBody.current ? "" : current)),
    [],
  );
  const help = useId();
  const internal = staff && visibility === "internal";
  return (
    <div className={`message-composer${internal ? " is-internal" : ""}`}>
      {staff && (
        <div
          className="tabs"
          role="group"
          aria-label="Destinatario del mensaje"
        >
          <button
            type="button"
            className={`tab${!internal ? " active" : ""}`}
            aria-pressed={!internal}
            onClick={() => setVisibility("shared")}
          >
            Mensaje al cliente
          </button>
          <button
            type="button"
            className={`tab${internal ? " active" : ""}`}
            aria-pressed={internal}
            onClick={() => setVisibility("internal")}
          >
            Nota interna
          </button>
        </div>
      )}
      <ActionForm
        intent="message"
        id={id}
        label={internal ? "Guardar nota interna" : "Enviar mensaje"}
        onSuccess={clear}
        onSubmit={(data) => {
          submittedBody.current = String(data.get("body") ?? "");
        }}
      >
        <input
          type="hidden"
          name="visibility"
          value={internal ? "internal" : "shared"}
        />
        <label className="field">
          {internal ? "Nota para el equipo" : "Tu respuesta"}
          <textarea
            name="body"
            value={body}
            onChange={(event) => setBody(event.target.value)}
            required
            maxLength={5000}
            rows={4}
            aria-describedby={staff ? help : undefined}
            placeholder={internal ? "Solo la verá tu equipo…" : "Escribe aquí…"}
          />
        </label>
        {staff && (
          <small id={help} className="muted">
            {internal
              ? "Privado · el cliente no recibirá esta nota."
              : "Este mensaje será visible para el cliente."}
          </small>
        )}
      </ActionForm>
    </div>
  );
}
