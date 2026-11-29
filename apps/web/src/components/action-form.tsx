"use client";
import { useActionState, useEffect, useRef, type ReactNode } from "react";
import { mutate, type ActionState } from "../server/actions";
export function ActionForm({
  intent,
  id,
  children,
  label = "Guardar cambios",
  className = "stack",
  secondary = false,
  onSuccess,
  disabled = false,
  formId,
  onPendingChange,
  onError,
  onSubmit,
  quiet = false,
}: {
  intent: string;
  id?: string;
  children?: ReactNode;
  label?: string;
  className?: string;
  secondary?: boolean;
  onSuccess?: (state: ActionState) => void;
  disabled?: boolean;
  formId?: string;
  onPendingChange?: (pending: boolean) => void;
  onError?: (message: string) => void;
  onSubmit?: (data: FormData) => void | boolean;
  quiet?: boolean;
}) {
  const [state, action, pending] = useActionState(
    async (previous: ActionState, data: FormData) => {
      // These intents never redirect. Preserve controlled edits on transport failures.
      if (intent !== "draft" && intent !== "message")
        return mutate(previous, data);
      try {
        return await mutate(previous, data);
      } catch {
        return {
          error:
            intent === "message"
              ? "No pudimos confirmar el envío. Tu mensaje sigue aquí; busca mensajes nuevos antes de reintentarlo."
              : "No se pudo guardar. Tus cambios siguen aquí. Inténtalo de nuevo.",
        };
      }
    },
    {},
  );
  const form = useRef<HTMLFormElement>(null);
  const handled = useRef<ActionState | null>(null);
  useEffect(() => {
    onPendingChange?.(pending);
  }, [pending, onPendingChange]);
  useEffect(() => {
    if (state.error && handled.current !== state) {
      handled.current = state;
      onError?.(state.error);
    }
    if (state.success && handled.current !== state) {
      handled.current = state;
      if (intent === "upload") form.current?.reset();
      onSuccess?.(state);
    }
  }, [state, intent, onSuccess, onError]);
  return (
    <form
      ref={form}
      id={formId}
      action={action}
      className={className}
      onSubmit={(event) => {
        if (onSubmit?.(new FormData(event.currentTarget)) === false)
          event.preventDefault();
      }}
    >
      <input type="hidden" name="intent" value={intent} />
      {id && <input type="hidden" name="id" value={id} />}
      {children}
      {state.error && (
        <p className="notice error" role="alert">
          {state.error}
        </p>
      )}
      {state.success && !quiet && (
        <p className="notice success" role="status">
          {state.success}
        </p>
      )}
      <div className="form-actions">
        <button
          className={`button${secondary ? " secondary" : ""}`}
          disabled={pending || disabled}
        >
          {pending
            ? intent === "message"
              ? "Enviando…"
              : "Guardando…"
            : label}
        </button>
      </div>
    </form>
  );
}
export function PrintButton() {
  return (
    <button className="button secondary small" onClick={() => window.print()}>
      Imprimir / guardar PDF
    </button>
  );
}
