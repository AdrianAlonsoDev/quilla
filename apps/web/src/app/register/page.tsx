import Link from "next/link";
import { BrandMark, KeelDrawing } from "@quilla/ui";
import { AuthForm } from "../../components/auth-form";
export default function Page() {
  return (
    <main className="auth-page">
      <section className="auth-aside">
        <a href="/">
          <BrandMark />
        </a>
        <KeelDrawing variant="bicycle" />
        <h2>
          Tu próxima aventura
          <br />
          empieza aquí.
        </h2>
        <p>
          Crea una cuenta de cliente para solicitar un presupuesto y hablar con
          el equipo.
        </p>
      </section>
      <section className="auth-sheet">
        <p className="eyebrow">Tu área de cliente</p>
        <h1>Tu próxima solicitud empieza aquí.</h1>
        <AuthForm register />
        <p className="muted">
          Al crear tu cuenta aceptas las{" "}
          <Link href="/condiciones">condiciones del servicio</Link> y conoces la{" "}
          <Link href="/privacidad">política de privacidad</Link>.
        </p>
      </section>
    </main>
  );
}
