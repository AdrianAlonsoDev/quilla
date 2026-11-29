import Link from "next/link";
export default function NotFound() {
  return (
    <main className="page auth-sheet">
      <p className="eyebrow">404 · Página no disponible</p>
      <h1>No encontramos esta página.</h1>
      <p>Puede que haya cambiado de dirección o que no tengas acceso.</p>
      <Link className="button" href="/account">
        Volver a tu cuenta
      </Link>
    </main>
  );
}
