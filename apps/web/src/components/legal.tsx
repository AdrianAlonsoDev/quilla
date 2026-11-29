import type { ReactNode } from "react";
import Link from "next/link";
import { BrandMark } from "@quilla/ui";
import { installationId } from "@quilla/database";
import { repository } from "../server/container";
import "./legal.css";

export type LegalSection = {
  title: string;
  /** Paragraphs, or a list when given as an array of strings. */
  body: (string | string[])[];
};

/** The legal text names the business; before setup there is none, so the product name stands in. */
export function businessName() {
  try {
    return repository.brand(installationId).name;
  } catch {
    return "Quilla";
  }
}

/** Shared frame of /privacidad and /condiciones. These are template texts,
 * and the page says so before anything else. */
export function LegalPage({
  title,
  intro,
  sections,
  other,
}: {
  title: string;
  intro: ReactNode;
  sections: LegalSection[];
  other: { href: string; label: string };
}) {
  const name = businessName();
  return (
    <main className="legal">
      <div className="legal__bar">
        <Link href="/" aria-label={`${name}, inicio`}>
          <BrandMark />
        </Link>
        <nav aria-label="Textos legales">
          <Link href={other.href}>{other.label}</Link>
          <Link href="/">Volver al inicio</Link>
        </nav>
      </div>
      <header>
        <h1>{title}</h1>
        <p className="legal__date">{name} · Texto de ejemplo</p>
      </header>
      <p className="legal__template" role="note">
        <strong>Plantilla de ejemplo.</strong> Este texto es un modelo para un
        negocio como {name}, no asesoramiento jurídico. Debe revisarlo y
        adaptarlo un abogado antes de usarlo con clientes reales. Los datos
        entre corchetes están por completar.
      </p>
      <p>{intro}</p>
      <ol className="legal__sections">
        {sections.map((section) => (
          <li key={section.title}>
            <div>
              <h2>{section.title}</h2>
              {section.body.map((block, index) =>
                typeof block === "string" ? (
                  <p key={index}>{block}</p>
                ) : (
                  <ul key={index}>
                    {block.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                ),
              )}
            </div>
          </li>
        ))}
      </ol>
      <footer>
        <p>
          Negocio de ejemplo · datos ficticios · pago simulado. Quilla es
          software de código abierto con licencia MIT.
        </p>
      </footer>
    </main>
  );
}
