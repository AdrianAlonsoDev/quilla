import Link from "next/link";
import { ArrowRight, Plus, MessageCircle } from "lucide-react";
import { actor, operations, vocabulary } from "../../server/container";
import { PageHeading, Status } from "@quilla/ui";
import { RequestTable, CaseTable } from "../../components/records";
import { FirstCustomerGuide } from "../../components/first-customer-guide";
import { Period } from "../../components/period";

export default async function Page() {
  const user = await actor();
  const nouns = vocabulary(user.workspaceId);
  const lower = (text: string) => text.toLocaleLowerCase("es");
  const data = operations.overview(user);
  const conversations = operations.conversations(user);
  const current = data.agreements.filter((a) =>
    ["active", "scheduled", "pending"].includes(a.status),
  );
  const ready = data.requests.find((r) => r.status === "quoted");
  const waiting = data.cases.find((c) => c.status === "waiting");
  const unread = conversations.find((c) => c.unread > 0);
  const next = ready
    ? {
        title: "Tu presupuesto está listo",
        description: ready.productName,
        href: `/portal/requests/${ready.id}`,
        action: "Revisar presupuesto",
      }
    : waiting
      ? {
          title: "El equipo necesita un dato",
          description: waiting.title,
          href: `/portal/messages/${waiting.id}`,
          action: "Responder al equipo",
        }
      : unread
        ? {
            title: "Tienes una respuesta del equipo",
            description: unread.title,
            href: `/portal/messages/${unread.id}`,
            action: "Leer mensaje",
          }
        : undefined;
  const tracked = data.cases.filter(
    (c) =>
      c.kind === "claim" &&
      !["approved", "rejected", "resolved"].includes(c.status),
  );
  const closed = data.requests.filter((request) => request.status === "closed");
  return (
    <>
      <PageHeading
        title={`Hola, ${user.name.split(" ")[0]}.`}
        action={
          <Link className="button secondary" href="/portal/new">
            <Plus size={17} /> {nouns.start}
          </Link>
        }
      />
      {!next && (
        <FirstCustomerGuide
          requests={data.requests}
          agreements={data.agreements}
          nouns={nouns}
        />
      )}
      {next && (
        <section className="customer-next">
          <div>
            <p className="eyebrow">Tu siguiente paso</p>
            <h2>{next.title}</h2>
            <p>{next.description}</p>
          </div>
          <Link className="button" href={next.href}>
            {next.action}
            <ArrowRight size={16} />
          </Link>
        </section>
      )}
      {data.requests.some((request) => request.status !== "closed") && (
        <section className="stack">
          <div className="row between">
            <h2 className="section-title">Tus {lower(nouns.requests)}</h2>
            <Link className="text-link" href="/portal/requests">
              Ver {lower(nouns.requests)} →
            </Link>
          </div>
          <RequestTable
            records={data.requests
              .filter((request) => request.status !== "closed")
              .slice(0, 5)}
            base="/portal"
            nouns={nouns}
          />
        </section>
      )}
      {tracked.length > 0 && (
        <section className="stack">
          <div className="row between">
            <h2 className="section-title">{nouns.cases} en seguimiento</h2>
            <Link className="text-link" href="/portal/cases">
              Ver {lower(nouns.cases)} →
            </Link>
          </div>
          <CaseTable records={tracked} base="/portal" nouns={nouns} />
        </section>
      )}
      {current.length > 0 && (
        <section className="stack">
          <div className="row between">
            <h2 className="section-title">Lo que has contratado</h2>
            <Link className="text-link" href="/portal/agreements">
              Ver {lower(nouns.agreements)} →
            </Link>
          </div>
          <div className="portal-bento">
            {current.slice(0, 4).map((agreement) => {
              const { offer } = operations.agreement(user, agreement.id);
              return (
                <article className="plan-card" key={agreement.id}>
                  <div>
                    <div className="row between">
                      <span className="eyebrow">
                        {offer.snapshot.labels.agreement}
                      </span>
                      <Status value={agreement.status} />
                    </div>
                    <h2>{offer.snapshot.name}</h2>
                    <p className="mono muted">{agreement.reference}</p>
                  </div>
                  <Period
                    pending={agreement.status === "pending"}
                    start={agreement.startsOn}
                    end={agreement.endsOn}
                  />
                  {agreement.status === "pending" && (
                    <p className="notice">
                      El equipo está revisando los datos para confirmar la
                      activación. De momento no tienes que hacer nada.
                    </p>
                  )}
                  <div className="plan-actions">
                    <Link
                      className="button secondary small"
                      href={`/portal/agreements/${agreement.id}`}
                    >
                      Ver documento
                    </Link>
                    <Link
                      href={`/portal/messages/new?agreement=${agreement.id}`}
                    >
                      Preguntar
                    </Link>
                    <Link
                      href={`/portal/messages/new?agreement=${agreement.id}&kind=claim`}
                    >
                      Abrir {offer.snapshot.labels.case.toLocaleLowerCase()}
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}
      {closed.length > 0 && (
        <Link className="text-link" href="/portal/requests">
          {nouns.requests} anteriores ({closed.length}) →
        </Link>
      )}
      {!data.agreements.length && (
        <div className="workspace-shortcuts">
          <Link href="/portal/messages">
            <MessageCircle size={21} />
            <span>
              <strong>Habla con el equipo</strong>
              <small>Puedes preguntar antes de contratar.</small>
            </span>
            <ArrowRight size={18} />
          </Link>
        </div>
      )}
    </>
  );
}
