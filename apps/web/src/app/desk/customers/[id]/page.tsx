import {
  team,
  operations,
  read,
  vocabulary,
} from "../../../../server/container";
import { PageHeading } from "@quilla/ui";
import { ActionForm } from "../../../../components/action-form";
import {
  RequestTable,
  AgreementTable,
  CaseTable,
} from "../../../../components/records";
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await team();
  const nouns = vocabulary(user.workspaceId);
  const { id } = await params;
  const { customer, requests, agreements, cases } = read(() =>
    operations.customer(user, id),
  );
  return (
    <>
      <PageHeading
        eyebrow="Ficha del cliente"
        title={customer.name}
        description={customer.email}
      />
      <div className="split">
        <div className="stack">
          <h2 className="section-title">{nouns.requests}</h2>
          <RequestTable records={requests} base="/desk" nouns={nouns} />
          <h2 className="section-title">{nouns.agreements}</h2>
          <AgreementTable
            requests={requests}
            records={agreements}
            base="/desk"
            nouns={nouns}
          />
          <h2 className="section-title">{nouns.cases} y consultas</h2>
          <CaseTable records={cases} base="/desk" nouns={nouns} />
        </div>
        <aside className="panel">
          <h2>Datos del cliente</h2>
          <ActionForm intent="customer" id={id}>
            <label className="field">
              Empresa
              <input
                name="company"
                defaultValue={customer.company}
                maxLength={120}
              />
            </label>
            <label className="field">
              Notas internas
              <textarea
                name="notes"
                defaultValue={customer.notes}
                rows={8}
                maxLength={5000}
              />
              <small>Solo las ve el equipo.</small>
            </label>
          </ActionForm>
        </aside>
      </div>
    </>
  );
}
