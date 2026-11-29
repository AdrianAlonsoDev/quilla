"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="page">
      <h1>No se ha podido cargar la página.</h1>
      <p>
        Tus datos guardados se conservan. Prueba a cargar la página de nuevo.
      </p>
      <button className="button" onClick={reset}>
        Volver a intentar
      </button>
    </main>
  );
}
