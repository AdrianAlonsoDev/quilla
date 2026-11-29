"use client";
import { useEffect, useRef, useState } from "react";

export function UnsavedNavigation({
  dirty,
  onDiscard,
}: {
  dirty: boolean;
  onDiscard: () => void;
}) {
  const [destination, setDestination] = useState<string>();
  const dialog = useRef<HTMLDialogElement>(null);
  const leaving = useRef(false);
  useEffect(() => {
    if (!dirty) return;
    const unload = (event: BeforeUnloadEvent) => {
      if (leaving.current) return;
      event.preventDefault();
      event.returnValue = "";
    };
    const click = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        event.altKey
      )
        return;
      const link = (event.target as Element).closest<HTMLAnchorElement>(
        "a[href]",
      );
      if (!link || link.target === "_blank" || link.hasAttribute("download"))
        return;
      const url = new URL(link.href, location.href);
      if (
        !/^https?:$/.test(url.protocol) ||
        (url.pathname === location.pathname && url.search === location.search)
      )
        return;
      event.preventDefault();
      event.stopPropagation();
      setDestination(url.href);
    };
    addEventListener("beforeunload", unload);
    document.addEventListener("click", click, true);
    return () => {
      removeEventListener("beforeunload", unload);
      document.removeEventListener("click", click, true);
    };
  }, [dirty]);
  useEffect(() => {
    if (destination) dialog.current?.showModal();
    else dialog.current?.close();
  }, [destination]);
  return (
    <dialog
      ref={dialog}
      className="studio-dialog"
      aria-labelledby="pricing-leave-title"
      onCancel={() => setDestination(undefined)}
    >
      <h2 id="pricing-leave-title">Tienes cambios sin guardar</h2>
      <p>Puedes seguir editando y guardarlos, o salir sin conservarlos.</p>
      <div className="row">
        <button
          type="button"
          className="button"
          onClick={() => setDestination(undefined)}
        >
          Seguir editando
        </button>
        <button
          type="button"
          className="button secondary"
          onClick={() => {
            if (destination) {
              onDiscard();
              leaving.current = true;
              location.assign(destination);
            }
          }}
        >
          Descartar y salir
        </button>
      </div>
    </dialog>
  );
}
