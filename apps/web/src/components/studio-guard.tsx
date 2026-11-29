"use client";
import { createContext, useContext, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ActionForm } from "./action-form";

const StudioGuard = createContext<{
  dirty: boolean;
  setDirty: (dirty: boolean) => void;
}>({ dirty: false, setDirty: () => {} });
export function StudioGuardProvider({ children }: { children: ReactNode }) {
  const [dirty, setDirty] = useState(false);
  return (
    <StudioGuard.Provider value={{ dirty, setDirty }}>
      {children}
    </StudioGuard.Provider>
  );
}
export const useStudioGuard = () => useContext(StudioGuard);

export function DraftActions({
  id,
  revision,
  changeCount,
}: {
  id: string;
  revision: number;
  changeCount?: number;
}) {
  const router = useRouter();
  const { dirty } = useStudioGuard();
  const [confirmed, setConfirmed] = useState(false);
  return (
    <>
      {dirty && (
        <p className="notice">
          Guarda o descarta los cambios del editor antes de publicar o eliminar
          un borrador.
        </p>
      )}
      <fieldset disabled={dirty} className="stack">
        <legend className="sr-only">Revisión del borrador</legend>
        <ActionForm
          onError={() => {
            setConfirmed(false);
            router.refresh();
          }}
          intent="publish"
          id={id}
          label="Publicar estos cambios"
          disabled={dirty || !confirmed}
        >
          <input type="hidden" name="revision" value={revision} />
          <label className="check-label">
            <input
              type="checkbox"
              name="confirm"
              required
              checked={confirmed}
              onChange={(event) => setConfirmed(event.target.checked)}
            />
            {changeCount
              ? changeCount === 1
                ? "He revisado este cambio."
                : `He revisado estos ${changeCount} cambios.`
              : "He revisado los campos, los precios y las condiciones."}
          </label>
        </ActionForm>
        <details>
          <summary>Eliminar borrador</summary>
          <ActionForm
            onError={() => router.refresh()}
            intent="discard-draft"
            id={id}
            label="Eliminar borrador"
            secondary
            disabled={dirty}
          >
            <input type="hidden" name="revision" value={revision} />
            <label className="check-label">
              <input type="checkbox" name="confirm" required />
              Descartar estos cambios sin publicar. El producto actual se
              conservará.
            </label>
          </ActionForm>
        </details>
      </fieldset>
    </>
  );
}
