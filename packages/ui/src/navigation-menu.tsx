"use client";

import { useEffect, useRef, type ReactNode } from "react";

/** Native modal contains focus and restores it to the trigger on close.
 * No manual body overflow mutation, including on navigation/unmount. */
export function NavigationMenu({
  active,
  current,
  children,
}: {
  active: string;
  current?: boolean;
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    dialog.current?.close();
  }, [active]);
  return (
    <>
      <button
        className={`mobile-more${current ? " active" : ""}`}
        type="button"
        aria-haspopup="dialog"
        onClick={() => dialog.current?.showModal()}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 6h16M4 12h16M4 18h16" />
        </svg>
        Más
      </button>
      <dialog
        className="navigation-dialog"
        ref={dialog}
        aria-labelledby="more-navigation-title"
        onClick={(event) => {
          if (event.target === dialog.current) dialog.current.close();
        }}
      >
        <div className="row between">
          <h2 id="more-navigation-title">Más secciones</h2>
          <button
            className="button secondary small"
            type="button"
            onClick={() => dialog.current?.close()}
          >
            Cerrar
          </button>
        </div>
        {children}
      </dialog>
    </>
  );
}
