import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { BrandMark, ThemeToggle } from "@quilla/ui";
import type { Answers, ProductTemplate } from "@quilla/domain";
import {
  coverFacts,
  demoNotice,
  deskGlance,
  heroPoints,
  productLimits,
  productOrigin,
  productPromise,
  productScope,
  quickStart,
  repositoryUrl,
  siteHeadline,
  siteLede,
} from "../content/product";
import type { RateTable } from "../content/quote";
import { QuoteCalculator } from "./quote-calculator";
import { ScreensShowcase } from "./screens-showcase";
import "./landing.css";

type Capture = {
  file: string;
  title: string;
  caption: string;
  alt: string;
  src: string | null;
};
const customerEntry = "/login?demo=customer";
const teamEntry = "/login?demo=team";
const scene = (name: string) => ({
  backgroundImage: `url('/scenes/${name}.png')`,
});
/** Every section opens the same way: a marked label and a title on the left,
 * one quiet paragraph on the right. */
function Head({
  tag,
  title,
  level = 2,
  children,
}: {
  tag: string;
  title: string;
  level?: 1 | 2;
  children?: ReactNode;
}) {
  const Title = level === 1 ? "h1" : "h2";
  return (
    <div className="l-head">
      <div>
        <p className="l-tag">
          <i aria-hidden="true" />
          {tag}
        </p>
        <Title>{title}</Title>
      </div>
      {children && <p className="l-head__aside">{children}</p>}
    </div>
  );
}

/** The public website of the example insurer. What the software is and how to
 * adapt it lives in the README and behind «Para desarrolladores». */
export function Landing({
  template,
  quote,
  rates,
  captures,
  cardPayments = false,
}: {
  /** True when payments are collected by card instead of simulated. */
  cardPayments?: boolean;
  template: ProductTemplate;
  quote: { initial: Answers; today: string; href: string };
  rates?: RateTable;
  captures: Capture[];
}) {
  return (
    <div className="landing" lang="es">
      <p className="l-demo">
        <span>
          {cardPayments
            ? demoNotice.replace("pago simulado", "pago con tarjeta")
            : demoNotice}
        </span>
        <Link href={teamEntry}>
          Entrar como administrador <ArrowRight size={13} aria-hidden="true" />
        </Link>
      </p>
      <header className="l-nav">
        <BrandMark name="Quilla" />
        <nav className="l-nav__links" aria-label="Secciones">
          <a href="#seguro">Qué cubre</a>
          {rates && <a href="#tarifas">Tarifas</a>}
          <a href="#como-funciona">Cómo funciona</a>
          <a href="#codigo">Código abierto</a>
        </nav>
        <div className="l-nav__end">
          <ThemeToggle />
          <Link className="l-btn l-btn--primary l-btn--sm" href={customerEntry}>
            Área de cliente
          </Link>
        </div>
      </header>
      <main>
        <section className="l-section l-hero">
          <Head tag={template.category} title={siteHeadline} level={1}>
            {siteLede}
          </Head>
          <div className="l-frame l-split">
            <ol className="l-index l-index--plain">
              {heroPoints.map(([title, text], index) => (
                <li key={title}>
                  <div>
                    <span className="l-index__n">0{index + 1}</span>
                    <span className="l-index__title">{title}</span>
                  </div>
                  <p>
                    {index === 0 && rates
                      ? `Desde ${rates.from} al día. ${text}`
                      : text}
                  </p>
                </li>
              ))}
            </ol>
            <div className="l-scene l-hero__scene" style={scene("open-sky")}>
              <QuoteCalculator
                template={template}
                initial={quote.initial}
                today={quote.today}
                href={quote.href}
                cardPayments={cardPayments}
              />
            </div>
          </div>
        </section>

        <section className="l-section" id="seguro">
          <Head
            tag="Qué cubre"
            title="Un seguro para quien sube al barco a trabajar."
          />
          <div className="l-frame l-thirds">
            {coverFacts.map(([title, text], index) => (
              <article key={title}>
                <span className="l-index__n">0{index + 1}</span>
                <h3>{title}</h3>
                <p>{text}</p>
              </article>
            ))}
          </div>
        </section>

        {rates && (
          <section className="l-section" id="tarifas">
            <Head
              tag="Tarifas"
              title="El precio depende de la ruta y de los días."
            >
              Precio por día y por profesional. Cuanto más largo es el viaje,
              menos cuesta cada día.
            </Head>
            <div className="l-frame">
              <div className="l-rates">
                <table>
                  <thead>
                    <tr>
                      <th scope="col">Ruta</th>
                      {rates.tiers.map((tier) => (
                        <th scope="col" key={tier}>
                          {tier}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {rates.rows.map((row) => (
                      <tr key={row.label}>
                        <th scope="row">{row.label}</th>
                        {row.amounts.map((amount, index) => (
                          <td key={index}>
                            {amount} <span>/ día</span>
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            <p className="l-fine">
              Tarifas de ejemplo. Son las mismas que usa la calculadora de
              arriba y el presupuesto que recibes al contratar.
            </p>
          </section>
        )}

        <section className="l-section" id="como-funciona">
          <Head
            tag="Cómo funciona"
            title="Tu póliza, tu equipo y tus siniestros en un mismo sitio."
          />
          <ScreensShowcase captures={captures} />
        </section>

        <section className="l-section" id="aseguradora">
          <Head
            tag="Para la aseguradora"
            title="El otro lado: el panel del administrador."
          >
            El negocio de un vistazo y, debajo, lo que espera al equipo: activar
            una póliza, revisar un siniestro, contestar a un cliente.
          </Head>
          <div className="l-frame">
            <div className="l-scene l-desk" style={scene("harbour")}>
              <div className="l-glass l-desk__card">
                <p className="l-mono">Al entrar</p>
                <ul>
                  {deskGlance.map((line) => (
                    <li key={line}>
                      <i aria-hidden="true" />
                      {line}
                    </li>
                  ))}
                </ul>
                <Link className="l-btn l-btn--white" href={teamEntry}>
                  Entrar como administrador{" "}
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        <section className="l-section" id="codigo">
          <Head tag="Código abierto" title={productOrigin}>
            {productPromise}
          </Head>
          <div className="l-frame l-split l-code">
            <pre>
              <code>
                {quickStart.map((command) => `$ ${command}`).join("\n")}
              </code>
            </pre>
            <div className="l-code__links">
              <a href={repositoryUrl}>
                Ver el código en GitHub{" "}
                <ArrowUpRight size={18} aria-hidden="true" />
              </a>
              <Link href="/handbook">
                Para desarrolladores <ArrowRight size={18} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>

        <section className="l-section l-close">
          <div className="l-frame">
            <div className="l-scene l-close__scene" style={scene("open-sky")}>
              <div className="l-glass l-close__card">
                <h2>Pruébalo desde los dos lados.</h2>
                <p>{productLimits}</p>
                <div className="l-close__cta">
                  <Link className="l-btn l-btn--white" href={customerEntry}>
                    Entrar como cliente{" "}
                    <ArrowRight size={16} aria-hidden="true" />
                  </Link>
                  <Link className="l-btn l-btn--glass" href={teamEntry}>
                    Entrar como administrador{" "}
                    <ArrowRight size={16} aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>
      <footer className="l-foot">
        <p>{productScope} Código abierto con licencia MIT.</p>
        <nav aria-label="Pie de página">
          <Link href="/handbook">Para desarrolladores</Link>
          <a href={repositoryUrl}>GitHub</a>
          <Link href="/register">Crear una cuenta de cliente</Link>
          <Link href="/privacidad">Privacidad</Link>
          <Link href="/condiciones">Condiciones</Link>
        </nav>
      </footer>
    </div>
  );
}
