import {
  DomainError,
  validateTemplate,
  type ProductTemplate,
} from "@quilla/domain";
/** Offline drafting is deliberately conservative: inherited rules are called out, never presented as extracted facts. */
export function draftFromText(source: string, base: ProductTemplate) {
  const text = source.trim();
  if (text.length < 30 || text.length > 30000)
    throw new DomainError(
      "Usa un documento con entre 30 y 30.000 caracteres de texto legible.",
    );
  const lines = text
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);
  const title =
    lines
      .find((s) => /^(?:name|nombre)\s*:/i.test(s))
      ?.replace(/^(?:name|nombre)\s*:\s*/i, "") || lines[0]!;
  const summary =
    lines
      .find((s) => /^(?:summary|resumen)\s*:/i.test(s))
      ?.replace(/^(?:summary|resumen)\s*:\s*/i, "") ||
    lines.slice(1).join(" ").slice(0, 300);
  const slug = title
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 43)
    .replace(/^-|-$/g, "");
  if (!/^[a-z][a-z0-9-]{1,49}$/.test(slug))
    throw new DomainError(
      "Empieza el documento con un nombre de negocio que comience por una letra.",
    );
  const template = validateTemplate({
    ...structuredClone(base),
    id: slug === base.id ? `${slug}-draft` : slug,
    version: 1,
    name: title.slice(0, 100),
    summary: summary.length >= 10 ? summary.slice(0, 300) : base.summary,
  });
  return {
    template,
    notes: `Borrador sin IA. Solo el nombre y el resumen proceden del documento. Los datos solicitados, precios, duración, requisitos, condiciones y ejemplos se han HEREDADO de ${base.name}; no se han extraído del documento. Revisa y adapta todo antes de publicar.`,
    evidence: lines.slice(0, 6),
  };
}
export function parseAIProposal(raw: string) {
  const cleaned = raw
    .trim()
    .replace(/^```(?:json)?\s*/, "")
    .replace(/\s*```$/, "");
  return validateTemplate(JSON.parse(cleaned));
}
