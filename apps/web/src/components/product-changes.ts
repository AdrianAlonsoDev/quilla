import { money, type ProductTemplate } from "@quilla/domain";

/** Publication summary compares the actual draft against its published version. */
export function productChanges(
  before: ProductTemplate | undefined,
  after: ProductTemplate,
): string[] {
  if (!before)
    return [
      `Nuevo producto: ${after.name}.`,
      `${after.fields.length} preguntas para el cliente.`,
      after.pricing.kind === "manual"
        ? "El equipo prepara cada presupuesto."
        : `${after.pricing.rules.length} tarifas configuradas.`,
      `${after.conditions.length} condiciones para revisar.`,
    ];
  const changes: string[] = [];
  if (before.name !== after.name)
    changes.push(`Nombre: ${before.name} → ${after.name}.`);
  if (before.summary !== after.summary)
    changes.push("Nueva presentación para tus clientes.");
  const added = after.fields.filter(
    (f) => !before.fields.some((old) => old.id === f.id),
  );
  const removed = before.fields.filter(
    (f) => !after.fields.some((next) => next.id === f.id),
  );
  const edited = after.fields.filter((f) => {
    const old = before.fields.find((old) => old.id === f.id);
    return old && JSON.stringify(old) !== JSON.stringify(f);
  });
  if (added.length)
    changes.push(`Preguntas nuevas: ${added.map((f) => f.label).join(", ")}.`);
  if (removed.length)
    changes.push(
      `Preguntas eliminadas: ${removed.map((f) => f.label).join(", ")}.`,
    );
  if (edited.length)
    changes.push(
      `Preguntas actualizadas: ${edited.map((f) => f.label).join(", ")}.`,
    );
  if (before.pricing.kind !== after.pricing.kind)
    changes.push(
      `Nueva forma de presupuestar: ${after.pricing.kind === "manual" ? "precio a medida" : after.pricing.kind === "per_day" ? "precio por día" : "precio fijo"}.`,
    );
  else if (
    before.pricing.kind !== "manual" &&
    after.pricing.kind !== "manual"
  ) {
    const key = (r: (typeof before.pricing.rules)[number]) =>
      JSON.stringify([
        Object.entries(r.when).sort(([a], [b]) => a.localeCompare(b)),
        r.minDays ?? 1,
        r.maxDays ?? 730,
      ]);
    const old = new Map(
      before.pricing.rules.map((r) => [key(r), r.amountMinor]),
    );
    const nextKeys = new Set(after.pricing.rules.map(key));
    const removedRates = before.pricing.rules.filter(
      (r) => !nextKeys.has(key(r)),
    ).length;
    const modified = after.pricing.rules.filter(
      (r) => old.get(key(r)) !== r.amountMinor,
    );
    for (const r of modified) {
      const name =
        Object.entries(r.when)
          .map(
            ([id, value]) =>
              after.fields
                .find((f) => f.id === id)
                ?.options?.find((o) => o.value === value)?.label ?? value,
          )
          .join(" → ") || "Todas las solicitudes";
      const days =
        r.minDays || r.maxDays
          ? ` · ${r.minDays ?? 1}–${r.maxDays ?? 730} días`
          : "";
      const previous = old.get(key(r));
      changes.push(
        `${name}${days}: ${previous === undefined ? "nueva tarifa" : money(previous)} → ${money(r.amountMinor)}${after.pricing.kind === "per_day" ? " / día" : ""}.`,
      );
    }
    if (removedRates) changes.push(`${removedRates} tarifas eliminadas.`);
  }
  if (JSON.stringify(before.term) !== JSON.stringify(after.term))
    changes.push("La duración o las fechas del servicio han cambiado.");
  if (JSON.stringify(before.conditions) !== JSON.stringify(after.conditions))
    changes.push("Condiciones actualizadas: revísalas antes de publicar.");
  if (
    JSON.stringify(before.requirements) !== JSON.stringify(after.requirements)
  )
    changes.push("Requisitos actualizados.");
  if (JSON.stringify(before.labels) !== JSON.stringify(after.labels))
    changes.push("Nuevos nombres para los documentos y las incidencias.");
  if (
    before.accent !== after.accent ||
    before.icon !== after.icon ||
    before.category !== after.category
  )
    changes.push("Presentación visual o categoría actualizada.");
  return changes.length ? changes : ["Sin cambios en el contenido publicado."];
}
