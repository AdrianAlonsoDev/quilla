"use client";

import { useEffect, useState } from "react";

type Theme = "light" | "dark";

const KEY = "quilla-theme";
const OPTIONS: { value: Theme; label: string; icon: string }[] = [
  {
    value: "light",
    label: "claro",
    icon: "M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10Zm0-15v2m0 16v2M2 12h2m16 0h2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4m0-14.2-1.4 1.4M6.3 17.7l-1.4 1.4",
  },
  {
    value: "dark",
    label: "oscuro",
    icon: "M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z",
  },
];

const read = (): Theme =>
  document.documentElement.dataset.theme === "dark" ? "dark" : "light";

/* The selected look comes from html[data-theme] in CSS, so the server render is already correct;
   aria-pressed is filled in after mount to avoid a hydration mismatch. */
export function ThemeToggle({ className }: { className?: string }) {
  const [theme, setTheme] = useState<Theme | null>(null);

  useEffect(() => {
    setTheme(read());
    const observer = new MutationObserver(() => setTheme(read()));
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    const sync = (event: StorageEvent) => {
      const next = event.newValue;
      if (event.key !== KEY || (next !== "light" && next !== "dark")) return;
      document.documentElement.dataset.theme = next;
      document.documentElement.style.colorScheme = next;
    };
    window.addEventListener("storage", sync);
    return () => {
      observer.disconnect();
      window.removeEventListener("storage", sync);
    };
  }, []);

  const choose = (next: Theme) => {
    document.documentElement.dataset.theme = next;
    document.documentElement.style.colorScheme = next;
    try {
      localStorage.setItem(KEY, next);
    } catch {}
    document.cookie = `${KEY}=${next}; path=/; SameSite=Lax; Max-Age=31536000`;
    setTheme(next);
  };

  return (
    <div
      className={["theme-toggle", className].filter(Boolean).join(" ")}
      role="group"
      aria-label="Apariencia"
    >
      {OPTIONS.map((option) => (
        <button
          key={option.value}
          type="button"
          data-value={option.value}
          aria-pressed={theme === option.value}
          aria-label={`Modo ${option.label}`}
          title={`Modo ${option.label}`}
          onClick={() => choose(option.value)}
        >
          <svg
            className="icon"
            viewBox="0 0 24 24"
            aria-hidden="true"
            focusable="false"
          >
            <path d={option.icon} />
          </svg>
        </button>
      ))}
    </div>
  );
}
