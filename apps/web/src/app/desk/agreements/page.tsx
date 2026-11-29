import { actor, operations, vocabulary } from "../../../server/container";
import { PageHeading, statusLabel } from "@quilla/ui";
import { AgreementTable } from "../../../components/records";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string }>;
}) {
  const user = await actor();
  const nouns = vocabulary(user.workspaceId);
  const { q = "", status = "" } = await searchParams;
  const overview = operations.overview(user);
  const data = overview.agreements;
  const byRequest = new Map(overview.requests.map((r) => [r.id, r]));
  const records = data.filter(
    (r) =>
      (!status || r.status === status) &&
      `${r.reference} ${byRequest.get(r.requestId)?.customerName ?? ""} ${byRequest.get(r.requestId)?.productName ?? ""}`
        .toLocaleLowerCase()
        .includes(q.toLocaleLowerCase()),
  );
  return (
    <>
      <PageHeading
        eyebrow="Administración"
        title={nouns.agreements}
        description="Lo contratado por tus clientes: vigencia, estado y documento. Lo que falta por activar también aparece en Pendientes."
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
      <AgreementTable
        requests={overview.requests}
        records={records}
        base="/desk"
        nouns={nouns}
      />
    </>
  );
}
