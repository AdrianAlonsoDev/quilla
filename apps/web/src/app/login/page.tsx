import { BrandMark, KeelDrawing } from "@quilla/ui";
import { installationId } from "@quilla/database";
import { repository } from "../../server/container";
import { AuthForm } from "../../components/auth-form";
/** The door shows the business behind it; before setup there is none to show. */
function business() {
  try {
    return repository.brand(installationId);
  } catch {
    return undefined;
  }
}
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ demo?: string; journey?: string }>;
}) {
  const { demo, journey } = await searchParams;
  const brand = business();
  return (
    <main className="auth-page">
      <section className="auth-aside">
        <a href="/">
          <BrandMark />
        </a>
        <KeelDrawing />
        <h2>{brand?.name ?? "Tu negocio, tus clientes y tu equipo."}</h2>
        <p>
          {brand?.tagline ??
            "Lo contratado y cada conversación, en un mismo lugar."}
        </p>
        <small>Negocio de ejemplo · datos ficticios · pago simulado</small>
      </section>
      <section className="auth-sheet">
        <p className="eyebrow">Bienvenido a Quilla</p>
        <h1>Entra en tu cuenta</h1>
        <AuthForm demo={demo} journey={journey} />
      </section>
    </main>
  );
}
