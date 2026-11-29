import Link from "next/link";
import { BrandMark, KeelDrawing } from "@quilla/ui";
import {
  productPromise,
  productLimits,
  productScope,
  engineeringClaims,
  quickStart,
} from "../../content/product";
export const metadata = { title: "Para desarrolladores" };
export default function Page() {
  return (
    <main className="handbook">
      <nav className="row between">
        <Link href="/">
          <BrandMark />
        </Link>
        <Link className="button secondary small" href="/login?demo=team">
          Entrar como administrador ↗
        </Link>
      </nav>
      <header>
        <p className="eyebrow">Para desarrolladores</p>
        <h1>Lo que hay debajo, y cómo comprobarlo.</h1>
        <p className="lede">{productPromise}</p>
      </header>
      <KeelDrawing />
      <section id="arranque">
        <h2>Tres comandos.</h2>
        <p>
          Con el repositorio clonado, Node 22 (22.23.3 o posterior de esa línea)
          y pnpm 11.3:
        </p>
        <pre className="proof-observation">
          <code>{quickStart.join("\n")}</code>
        </pre>
        <p>
          <code>pnpm db:setup</code> crea el negocio de ejemplo solo en una
          instalación nueva: un producto marítimo publicado, catorce clientes
          ficticios, pólizas en distintos estados, un siniestro en revisión y
          una consulta sin responder. Una instalación que ya existe no se toca.
        </p>
      </section>
      <section id="garantias">
        <p className="eyebrow">Intenta romperlo</p>
        <h2>Cinco garantías, cinco comprobaciones.</h2>
        <Link className="button" href="/prueba">
          Ejecutar las cinco comprobaciones
        </Link>
        <ul>
          {engineeringClaims.map(([id, title, description]) => (
            <li key={id}>
              <strong>{title}.</strong> {description}
            </li>
          ))}
        </ul>
        <p>
          Se ejecutan en una instalación temporal, con sesiones reales y el
          mismo código de aplicación. En el repositorio:{" "}
          <code>pnpm test -- tests/operations.test.ts</code>. El fallo de pago
          es inyectado y los reintentos son secuenciales: no prueba un proveedor
          de pago ni equivale a una auditoría de seguridad.
        </p>
      </section>
      <section id="arquitectura">
        <h2>Una arquitectura que se puede leer.</h2>
        <div className="architecture-grid">
          {[
            ["domain", "Reglas de negocio, precios y validación de productos."],
            [
              "application",
              "Casos de uso, permisos y contrato de persistencia.",
            ],
            ["database", "SQLite, restricciones y migraciones."],
            ["auth", "Better Auth y almacenamiento de identidad separado."],
            ["ui", "Sistema visual compartido sin acceso a los datos."],
            ["web", "Pantallas Next.js y composición del servidor."],
          ].map(([name, desc]) => (
            <div className="fact" key={name}>
              <strong className="mono">{name}</strong>
              <p>{desc}</p>
            </div>
          ))}
        </div>
        <p>
          Los permisos se resuelven en el servidor. Aceptar un presupuesto
          guarda la póliza, el pago simulado y la auditoría en una única
          transacción. Los importes son enteros. Lo publicado y lo aceptado no
          se reescribe: un cambio de tarifa solo afecta a lo nuevo.
        </p>
      </section>
      <section id="adaptacion">
        <h2>Adaptarlo, y hasta dónde llega.</h2>
        <p>
          En «Adáptalo a tu negocio» el propietario edita el producto publicado
          o añade otro servicio desde una plantilla: el seguro marítimo, un
          taller de bicicletas o un seguro de coche. Cambia preguntas, precios,
          duración, condiciones y nombres; guarda un borrador, lo prueba y lo
          publica. El menú toma sus nombres de lo publicado y vuelve a los
          neutros cuando los productos no comparten vocabulario.
        </p>
        <p>
          También se puede partir de un PDF con texto: sin IA solo se extraen el
          nombre y el resumen, y lo demás se hereda de la plantilla elegida para
          revisarlo. Un negocio con un proceso distinto necesita reglas nuevas
          en el código, no solo otros nombres.
        </p>
        <a className="text-link" href="/examples/camera-care.txt" download>
          Descargar una descripción de ejemplo ↓
        </a>
      </section>
      <section id="metodo">
        <h2>El método.</h2>
        <p>
          Un prototipo hecho con IA sirve para empezar. Para atender clientes de
          verdad hacen falta además decisiones de ingeniería y alguien que las
          dirija y las revise. Quilla se construyó así: un agente implementa,
          otro revisa y una persona decide y autoriza.
        </p>
        <p>
          El repositorio conserva el proceso y los prompts en{" "}
          <code>docs/metodo/</code>, y lo que está comprobado y lo que falta en{" "}
          <code>docs/validation.md</code>.
        </p>
      </section>
      <section id="limites">
        <h2>Límites.</h2>
        <p>
          {productLimits} Los avisos se guardan en una bandeja local y no salen
          del equipo.
        </p>
        <p>{productScope}</p>
      </section>
      <footer className="row between">
        <BrandMark />
        <Link className="button" href="/prueba">
          Intenta romperlo →
        </Link>
      </footer>
    </main>
  );
}
