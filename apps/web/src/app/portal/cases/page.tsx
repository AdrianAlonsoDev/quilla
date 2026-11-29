import { actor, operations, vocabulary } from "../../../server/container";
import { PageHeading, statusLabel } from "@quilla/ui";
import { CaseTable } from "../../../components/records";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string }>;
}) {
  const user = await actor();
  const nouns = vocabulary(user.workspaceId);
  const { q = "", status = "" } = await searchParams;
  const data = operations
    .overview(user)
    .cases.filter((c) => c.kind === "claim");
  const records = data.filter(
    (r) =>
      (!status || r.status === status) &&
      JSON.stringify(r).toLowerCase().includes(q.toLowerCase()),
  );
  return (
    <>
      <PageHeading
        eyebrow="Área de cliente"
        title={nouns.cases}
        description="Consulta el estado, aporta documentos y habla con el equipo."
      />
      <form className="toolbar">
        <label className="field">
          Buscar
          <input
            name="q"
            defaultValue={q}
            placeholder="Referencia, nombre o detalle…"
          />
        </label>
        <label className="field">
          Estado
          <select name="status" defaultValue={status}>
            <option value="">Todos los estados</option>
            {Array.from(new Set(data.map((r) => r.status))).map((s) => (
              <option key={s} value={s}>
                {statusLabel(s)}
              </option>
            ))}
          </select>
        </label>
        <button className="button secondary">Filtrar</button>
      </form>
      <CaseTable records={records} base="/portal" nouns={nouns} />
    </>
  );
}
