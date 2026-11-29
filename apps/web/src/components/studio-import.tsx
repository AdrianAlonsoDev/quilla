"use client";
import { useState } from "react";
import {
  validateTemplate,
  type Product,
  type ProductTemplate,
} from "@quilla/domain";
import { FilePicker } from "./file-picker";
export function StudioImport({
  products,
  aiAvailable,
  onImport,
}: {
  products: Product[];
  aiAvailable: boolean;
  onImport: (
    template: ProductTemplate,
    source: string,
    notes: string,
    origin: "offline" | "ai",
  ) => void;
}) {
  const [ai, setAI] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return (
    <section className="sheet stack" id="import">
      <p className="eyebrow">Un documento como punto de partida</p>
      <h2>Cuéntanos qué quieres ofrecer.</h2>
      <p>
        Sin IA, solo extraemos el nombre y el resumen. Los datos, precios y
        condiciones se toman del producto base para que los revises y adaptes.
      </p>
      {!products.length ? (
        <p className="notice">
          Crea y publica primero un producto para usarlo como base.
        </p>
      ) : (
        <form
          className="stack"
          onSubmit={async (event) => {
            event.preventDefault();
            if (busy) return;
            setBusy(true);
            setError("");
            const data = new FormData(event.currentTarget);
            const file = data.get("file");
            try {
              if (file instanceof File && file.size > 2 * 1024 * 1024)
                throw new Error("El archivo supera el máximo de 2 MB.");
              const response = await fetch("/api/studio/import", {
                method: "POST",
                body: data,
              });
              const result = await response.json().catch(() => {
                throw new Error(
                  "No se ha podido leer la respuesta. Inténtalo de nuevo.",
                );
              });
              if (!response.ok)
                throw new Error(
                  result.error || "No se ha podido leer el documento.",
                );
              onImport(
                validateTemplate(result.template),
                String(result.source || ""),
                String(result.notes || ""),
                ai ? "ai" : "offline",
              );
            } catch (cause) {
              setError(
                cause && typeof cause === "object" && "issues" in cause
                  ? "El documento no ha producido un borrador válido. Prueba con un texto más claro."
                  : cause instanceof Error
                    ? cause.message
                    : "No se ha podido leer el documento.",
              );
            } finally {
              setBusy(false);
            }
          }}
        >
          <label className="field">
            Producto base
            <select
              name="base"
              defaultValue={
                products.find((product) => product.id === "bicycle")?.id ??
                products[0]?.id
              }
            >
              {products.map((product) => (
                <option key={product.id} value={product.id}>
                  {product.template.name}
                </option>
              ))}
            </select>
          </label>
          <div className="field file-drop">
            <span>PDF o texto · máximo 2 MB y 30 páginas</span>
            <FilePicker accept=".pdf,.txt" />
          </div>
          <label className="field">
            O pega la descripción
            <textarea
              name="source"
              rows={6}
              maxLength={30000}
              placeholder={
                "Nombre: Cuidado de cámaras\nResumen: Mantenimiento anual para equipos fotográficos."
              }
            />
          </label>
          <input type="hidden" name="mode" value={ai ? "ai" : "offline"} />
          {aiAvailable && (
            <label className="check-label">
              <input
                type="checkbox"
                name="consent"
                value="yes"
                checked={ai}
                onChange={(event) => setAI(event.target.checked)}
              />
              <span>
                Usar IA para proponer el contenido. Autorizo enviar el texto y
                el producto base al proveedor de IA configurado.
              </span>
            </label>
          )}
          {error && (
            <p className="notice error" role="alert">
              {error}
            </p>
          )}
          <button className="button" disabled={busy}>
            {busy ? "Leyendo documento…" : "Leer documento"}
          </button>
          <a className="text-link" href="/examples/camera-care.txt" download>
            Descargar una descripción de ejemplo ↓
          </a>
        </form>
      )}
    </section>
  );
}
