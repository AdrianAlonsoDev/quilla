import Link from "next/link";
import { BrandMark } from "@quilla/ui";
import { ProofWorkbench } from "../../components/proof-workbench";
export default function ProofPage() {
  return (
    <main className="proof-page">
      <nav className="row between">
        <Link href="/">
          <BrandMark />
        </Link>
        <Link className="button secondary" href="/handbook">
          Para desarrolladores
        </Link>
      </nav>
      <header>
        <p className="eyebrow">La ingeniería, a la vista</p>
        <h1>Intenta romperlo.</h1>
        <p className="lede">
          Lo importante también es lo que el sistema se niega a hacer: duplicar
          una solicitud, cambiar lo que aceptaste o permitir que otra persona
          actúe por ti.
        </p>
      </header>
      <ProofWorkbench />
      <section className="proof-boundaries">
        <h2>Qué demuestra y qué no</h2>
        <p>
          Son intentos concretos sobre sesiones y datos temporales, con el mismo
          código de aplicación. No son una auditoría de seguridad, una prueba de
          carga ni una garantía de funcionamiento en producción.
        </p>
        <details>
          <summary>Cómo repetirlo y comprobar las pruebas</summary>
          <p>
            Las peticiones HTTP se comprueban por separado en la suite de
            navegador. Los controles negativos introducen errores deliberados
            para comprobar que las pruebas pueden fallar.
          </p>
          <p>
            Desde el repositorio:{" "}
            <code>pnpm exec vitest run tests/proof.test.ts</code>. Para el
            navegador: <code>pnpm test:e2e</code>.
          </p>
        </details>
      </section>
    </main>
  );
}
