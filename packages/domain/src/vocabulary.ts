import type { ProductTemplate } from "./template";

/** The nouns a business uses every day, read from what it has published. */
export type Vocabulary = {
  request: string;
  requests: string;
  agreement: string;
  agreements: string;
  case: string;
  cases: string;
  /** The customer's main action, with a short form for narrow screens. */
  start: string;
  startShort: string;
};
export const neutralVocabulary: Vocabulary = {
  request: "Solicitud",
  requests: "Solicitudes",
  agreement: "Acuerdo",
  agreements: "Acuerdos",
  case: "Incidencia",
  cases: "Incidencias",
  start: "Nueva solicitud",
  startShort: "Solicitar",
};

const lower = (text: string) => text.toLocaleLowerCase("es");
const plain: Record<string, string> = {
  á: "a",
  é: "e",
  í: "i",
  ó: "o",
  ú: "u",
  Á: "A",
  É: "E",
  Í: "I",
  Ó: "O",
  Ú: "U",
};
const accented = Object.fromEntries(
  Object.entries(plain).map(([mark, vowel]) => [vowel, mark]),
);
/** Words after one of these describe the noun and keep their number. */
const connectors = new Set([
  "a",
  "al",
  "con",
  "de",
  "del",
  "en",
  "entre",
  "para",
  "por",
  "sin",
  "sobre",
]);

function pluralWord(word: string): string {
  if (!/^\p{L}+$/u.test(word)) return word;
  const text = lower(word);
  const groups = text.match(/[aeiouáéíóú]+/g) ?? [];
  if (/[aeiouáéó]$/.test(text)) return `${word}s`;
  if (/[íú]$/.test(text)) return `${word}s`;
  if (text.endsWith("z")) return `${word.slice(0, -1)}ces`;
  const stressedEnding = /[áéíóú][ns]$/.test(text);
  if (/[sx]$/.test(text) && !stressedEnding && groups.length > 1) return word;
  if (stressedEnding) {
    // «país» keeps its accent to hold the hiatus; «reparación» and «interés» lose theirs.
    const hiatus = /[aeo]í[ns]$/.test(text);
    const stem = word.slice(0, -2);
    const vowel = word.at(-2)!;
    return `${stem}${hiatus ? vowel : plain[vowel]}${word.at(-1)}es`;
  }
  if (
    text.endsWith("n") &&
    groups.length > 1 &&
    !/[áéíóú]/.test(text) &&
    groups.at(-2)!.length === 1
  ) {
    // «orden» → «órdenes»: the stress stays put, so it now needs a written accent.
    const index = text.lastIndexOf(
      groups.at(-2)!,
      text.lastIndexOf(groups.at(-1)!) - 1,
    );
    return `${word.slice(0, index)}${accented[word[index]!]}${word.slice(index + 1)}es`;
  }
  return `${word}es`;
}

const conjunctions = new Set(["y", "e", "o", "u", "ni"]);

/** Spanish plural of a short label such as «Póliza» or «Plan de mantenimiento».
 * Regular nouns only. A label that joins two things («Seguro y asistencia»)
 * is returned as written rather than guessed. */
export function pluralize(label: string): string {
  const words = label.trim().split(/\s+/);
  if (words.some((word) => conjunctions.has(lower(word)))) return label.trim();
  const stop = words.findIndex((word) => connectors.has(lower(word)));
  const head = stop === -1 ? words.length : stop;
  return words
    .map((word, index) => (index < head ? pluralWord(word) : word))
    .join(" ");
}

const capitalize = (text: string) =>
  text.charAt(0).toLocaleUpperCase("es") + text.slice(1);

/** Navigation speaks the published products' own language when they agree on it.
 * A catalogue that mixes different nouns keeps the neutral ones. */
export function businessVocabulary(
  templates: readonly Pick<ProductTemplate, "labels" | "pricing">[],
): Vocabulary {
  const shared = (key: "agreement" | "case") => {
    const first = templates[0]?.labels[key].trim();
    return first &&
      templates.every(
        (template) => lower(template.labels[key].trim()) === lower(first),
      )
      ? capitalize(first)
      : undefined;
  };
  const agreement = shared("agreement");
  const claim = shared("case");
  if (!agreement || !claim) return neutralVocabulary;
  // With published rates every request is born with its quote.
  const quoted = templates.every(
    (template) => template.pricing.kind !== "manual",
  );
  // «Contratar» only when the price is immediate; a manual quote is still a request.
  const contract = quoted && lower(agreement) === "póliza";
  return {
    request: quoted ? "Presupuesto" : neutralVocabulary.request,
    requests: quoted ? "Presupuestos" : neutralVocabulary.requests,
    agreement,
    agreements: pluralize(agreement),
    case: claim,
    cases: pluralize(claim),
    start: contract ? "Contratar seguro" : neutralVocabulary.start,
    startShort: contract ? "Contratar" : neutralVocabulary.startShort,
  };
}
