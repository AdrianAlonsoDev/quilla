import {
  actor,
  payments,
  repository,
  vocabulary,
} from "../../server/container";
import { PageHeading } from "@quilla/ui";
import { Shell as AppShell } from "../../components/shell";
import { SignOut } from "../../components/auth-form";
import Link from "next/link";
export default async function Page() {
  const user = await actor();
  const home = user.role === "customer" ? "/portal" : "/desk";
  return (
    <AppShell
      cardPayments={payments.provider === "stripe"}
      actor={user}
      brand={repository.brand(user.workspaceId)}
      labels={vocabulary(user.workspaceId)}
      active="account"
      mode={user.role === "customer" ? "portal" : "desk"}
    >
      <PageHeading
        eyebrow="Tu cuenta"
        title={`Hola, ${user.name.split(" ")[0]}.`}
        description="Estos son tus datos de acceso al negocio."
      />
      <div className="sheet stack">
        <dl className="facts">
          <div className="fact">
            <dt>Email</dt>
            <dd>{user.email}</dd>
          </div>
          <div className="fact">
            <dt>Acceso</dt>
            <dd>
              {
                { owner: "Propietario", staff: "Equipo", customer: "Cliente" }[
                  user.role
                ]
              }
            </dd>
          </div>
        </dl>
        <div className="row">
          <Link className="button" href={home}>
            {user.role === "customer"
              ? "Ir a mi área de cliente"
              : "Ir a administración"}{" "}
            →
          </Link>
          <SignOut />
        </div>
      </div>
    </AppShell>
  );
}
