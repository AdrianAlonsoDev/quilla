"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

type Capture = {
  file: string;
  title: string;
  caption: string;
  alt: string;
  src: string | null;
};
const doors = [
  { label: "Entrar como cliente", href: "/login?demo=customer" },
  { label: "Entrar como administrador", href: "/login?demo=team" },
];

/** The three screens as an index on the left and the chosen capture on the
 * right. Every capture stays in the page; only the chosen one is shown. */
export function ScreensShowcase({ captures }: { captures: Capture[] }) {
  const [open, setOpen] = useState(0);
  return (
    <div className="l-frame l-split l-screens">
      <ol className="l-index">
        {captures.map((capture, index) => (
          <li key={capture.file} data-open={open === index || undefined}>
            <button
              type="button"
              aria-expanded={open === index}
              onClick={() => setOpen(index)}
            >
              <span className="l-index__n">0{index + 1}</span>
              <span className="l-index__title">{capture.title}</span>
              <i aria-hidden="true" />
            </button>
            <div className="l-index__body" hidden={open !== index}>
              <p>{capture.caption}</p>
              {doors[index] && (
                <Link className="l-link" href={doors[index].href}>
                  {doors[index].label}{" "}
                  <ArrowRight size={15} aria-hidden="true" />
                </Link>
              )}
            </div>
          </li>
        ))}
      </ol>
      <div className="l-scene l-screens__scene">
        {captures.map((capture, index) =>
          capture.src ? (
            <a
              className="l-shot"
              key={capture.file}
              href={capture.src}
              target="_blank"
              rel="noreferrer"
              hidden={open !== index}
            >
              {/* A capture of the running application, shown as it was taken. */}
              <img
                src={capture.src}
                alt={capture.alt}
                width={1200}
                height={900}
              />
            </a>
          ) : null,
        )}
      </div>
    </div>
  );
}
