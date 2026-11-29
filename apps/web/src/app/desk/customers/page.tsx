import Link from "next/link";
import { team, operations, vocabulary } from "../../../server/container";
import { PageHeading } from "@quilla/ui";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const user = await team();
  const nouns = vocabulary(user.workspaceId);
  const { q = "" } = await searchParams;
  const customers = operations
    .customers(user)
    .filter((c) =>
      `${c.name} ${c.email} ${c.company}`
        .toLowerCase()
        .includes(q.toLowerCase()),
    );
  return (
    <>
      <PageHeading
        eyebrow="Relación con tus clientes"
        title="Clientes"
        description={`${nouns.requests}, ${nouns.agreements.toLocaleLowerCase("es")} y conversaciones de cada cliente en un mismo lugar.`}
      />
      <form className="toolbar">
        <label className="field">
          Buscar un cliente
          <input
            name="q"
            defaultValue={q}
            placeholder="Nombre, empresa o correo"
          />
        </label>
        <button className="button secondary">Buscar</button>
      </form>
      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Cliente</th>
              <th>Email</th>
              <th>Empresa</th>
              <th>Alta</th>
            </tr>
          </thead>
          <tbody>
            {customers.map((c) => (
              <tr key={c.id}>
                <td>
                  <Link
                    className="record-link"
                    href={`/desk/customers/${c.id}`}
                  >
                    {c.name} ↗
                  </Link>
                </td>
                <td>{c.email}</td>
                <td>{c.company || "—"}</td>
                <td className="mono">{c.createdAt.slice(0, 10)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!customers.length && (
          <p className="notice">
            No hay clientes que coincidan con la búsqueda.
          </p>
        )}
      </div>
    </>
  );
}
