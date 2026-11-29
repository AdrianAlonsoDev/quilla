import Link from "next/link";
import { workQueue } from "@quilla/application";
import { money } from "@quilla/domain";
import { PageHeading, EmptyState } from "@quilla/ui";
import { team, operations, vocabulary } from "../../server/container";
import { WorkList } from "../../components/work-list";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ view?: string }>;
}) {
  const user = await team();
  const nouns = vocabulary(user.workspaceId);
  const { view: requested } = await searchParams;
  const view = ["activation", "quote", "message", "case", "waiting"].includes(
    requested ?? "",
  )
    ? requested
    : "all";
  const data = operations.overview(user);
  const conversations = operations.conversations(user);
  const figures = operations.figures(user);
  const { attention, waiting } = workQueue({ ...data, conversations });
  const records =
    view === "waiting"
      ? waiting
      : attention.filter((item) => view === "all" || item.kind === view);
  const filters = [
    { key: "all", label: "Te toca", count: attention.length },
    {
      key: "activation",
      label: "Activaciones",
      count: attention.filter((i) => i.kind === "activation").length,
    },
    {
      key: "quote",
      label: "Presupuestos",
      count: attention.filter((i) => i.kind === "quote").length,
    },
    {
      key: "message",
      label: "Consultas",
      count: attention.filter((i) => i.kind === "message").length,
    },
    {
      key: "case",
      label: nouns.cases,
      count: attention.filter((i) => i.kind === "case").length,
    },
    { key: "waiting", label: "Espera al cliente", count: waiting.length },
  ];
  return (
    <>
      <PageHeading
        title="Pendientes"
        description={
          attention.length
            ? "Lo que espera una acción del equipo. Más antiguos primero."
            : "Todo atendido. Aquí aparecerá lo próximo que necesite al equipo."
        }
      />
      <section className="desk-figures" aria-label="El negocio hoy">
        <Link className="desk-figure" href="/desk/agreements?status=active">
          <span>{nouns.agreements} en vigor</span>
          <strong>{figures.activeAgreements}</strong>
          <small>
            {figures.scheduledAgreements
              ? `Y ${figures.scheduledAgreements} con inicio programado`
              : "Sin inicios programados"}
          </small>
        </Link>
        <Link className="desk-figure" href="/desk/agreements">
          <span>Cobrado</span>
          <strong>{money(figures.collectedMinor)}</strong>
          <small>En los últimos {figures.collectedDays} días</small>
        </Link>
        <Link className="desk-figure" href="/desk/cases">
          <span>{nouns.cases} en curso</span>
          <strong>{figures.openClaims}</strong>
          <small>
            {figures.openClaims ? "Sin cerrar todavía" : "Todo cerrado"}
          </small>
        </Link>
      </section>
      <section className="work-board" aria-label="Trabajo pendiente">
        <nav className="work-filters" aria-label="Filtrar trabajo pendiente">
          {filters
            .filter(
              (filter) =>
                filter.count > 0 || view === filter.key || filter.key === "all",
            )
            .map((filter) => (
              <Link
                key={filter.key}
                href={
                  filter.key === "all" ? "/desk" : `/desk?view=${filter.key}`
                }
                className={`work-filter${view === filter.key ? " active" : ""}`}
                aria-current={view === filter.key ? "page" : undefined}
              >
                {filter.label}
                <span>{filter.count}</span>
              </Link>
            ))}
        </nav>
        {view === "waiting" && (
          <p className="work-board-note">
            Presupuestos pendientes de aceptar y conversaciones a la espera de
            información. Una respuesta del cliente reactiva la revisión.
          </p>
        )}
        {records.length ? (
          <WorkList
            items={records}
            waiting={view === "waiting"}
            caseNoun={nouns.case}
          />
        ) : (
          <EmptyState
            title={
              view === "all"
                ? "Tu equipo está al día"
                : "No hay pendientes en esta vista"
            }
            description={
              view === "all"
                ? "Las próximas activaciones, consultas y conversaciones aparecerán aquí."
                : "Puedes volver a Todo para revisar el resto del trabajo."
            }
            action={
              view !== "all" && (
                <Link className="button secondary" href="/desk">
                  Ver todo el trabajo
                </Link>
              )
            }
          />
        )}
      </section>
    </>
  );
}
