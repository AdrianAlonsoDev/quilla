"use client";
import { useEffect, useId, useRef, useState } from "react";

export function FilePicker({
  accept,
  required = false,
}: {
  accept: string;
  required?: boolean;
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [name, setName] = useState("");
  useEffect(() => {
    const form = input.current?.form;
    const reset = () => setName("");
    form?.addEventListener("reset", reset);
    return () => form?.removeEventListener("reset", reset);
  }, []);
  return (
    <div className="file-picker">
      <label htmlFor={id} className="button secondary small">
        Elegir archivo
      </label>
      <input
        ref={input}
        id={id}
        type="file"
        name="file"
        accept={accept}
        required={required}
        onChange={(event) => setName(event.target.files?.[0]?.name ?? "")}
      />
      <span className="file-name muted" aria-live="polite">
        {name || "Ningún archivo seleccionado"}
      </span>
    </div>
  );
}
