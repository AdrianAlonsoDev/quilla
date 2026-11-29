import { BusinessRecipe } from "../../components/business-recipe";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Plus, ArrowUpRight } from "lucide-react";
import { owner, repository, vocabulary } from "../../server/container";
import { PageHeading, EmptyState } from "@quilla/ui";
import { money } from "@quilla/domain";
import { Shell } from "../../components/shell";
import { ActionForm } from "../../components/action-form";
import { StudioEditor } from "../../components/studio-editor";
import { ProductIcon } from "../../components/studio-panels";
import {
  DraftActions,
  StudioGuardProvider,
} from "../../components/studio-guard";
import { productChanges } from "../../components/product-changes";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{
    view?: string;
    product?: string;
    new?: string;
    tab?: string;
    draft?: string;
  }>;
}) {
  const query = await searchParams;
  const user = await owner();
  const brand = repository.brand(user.workspaceId);
  const products = repository.products(user.workspaceId);
  const drafts = repository.drafts(user.workspaceId);
  const view = ["brand", "publish"].includes(query.view ?? "")
    ? query.view
    : "products";
  const editing =
    view === "products" &&
    Boolean(
      query.product || query.new || query.draft || query.tab === "import",
    );
  if (query.product && !products.some((p) => p.id === query.product))
    notFound();
  const missingDraft = Boolean(
    query.draft && !drafts.some((d) => d.id === query.draft),
  );
  return (
    <Shell
      actor={user}
      brand={brand}
      labels={vocabulary(user.workspaceId)}
      active={view === "products" ? "/studio" : `/studio?view=${view}`}
      mode="desk"
      counts={repository.workbenchCounts(user.workspaceId)}
    >
      {view === "brand" ? (
        <>
          <PageHeading
            eyebrow="Adáptalo a tu negocio"
            title="Tu marca"
            description="El nombre y la presentación que ven tus clientes."
          />
          <section className="sheet narrow">
            <ActionForm intent="brand" label="Guardar marca">
              <div className="form-grid">
                <label className="field">
                  Nombre del negocio
                  <input
                    name="name"
                    defaultValue={brand.name}
                    required
                    minLength={2}
                    maxLength={50}
                  />
                </label>
                <label className="field">
                  Iniciales
                  <input
                    name="monogram"
                    defaultValue={brand.monogram}
                    required
                    maxLength={2}
                  />
                </label>
                <label className="field full">
                  Frase de presentación
                  <input
                    name="tagline"
                    defaultValue={brand.tagline}
                    required
                    minLength={5}
                    maxLength={120}
                  />
                </label>
                <label className="field">
                  Color de marca
                  <input
                    name="accent"
                    type="color"
                    defaultValue={brand.accent}
                  />
                  <small>
                    El texto conserva el contraste necesario para leerlo.
                  </small>
                </label>
              </div>
            </ActionForm>
          </section>
        </>
      ) : view === "publish" ? (
        <>
          <PageHeading
            eyebrow="Adáptalo a tu negocio"
            title="Revisar y publicar"
            description="Comprueba qué cambia antes de publicar."
          />
          <StudioGuardProvider>
            {drafts.map((draft) => {
              const before = products.find(
                (p) => p.id === draft.productId,
              )?.template;
              const changes = productChanges(before, draft.template);
              return (
                <article className="sheet publish-card stack" key={draft.id}>
                  <div className="row between">
                    <div>
                      <span className="tag">
                        {changes.length}{" "}
                        {changes.length === 1 ? "cambio" : "cambios"} sin
                        publicar
                      </span>
                      <h2>{draft.template.name}</h2>
                    </div>
                    <Link
                      className="button secondary small"
                      href={`/studio?draft=${draft.id}`}
                    >
                      Seguir editando
                    </Link>
                  </div>
                  <BusinessRecipe template={draft.template} />
                  <section className="change-summary">
                    <h3>Qué cambia</h3>
                    <ul>
                      {changes.map((change) => (
                        <li key={change}>{change}</li>
                      ))}
                    </ul>
                  </section>
                  <details>
                    <summary>Revisar preguntas, precios y condiciones</summary>
                    <div className="form-grid">
                      <section>
                        <h3>Preguntas al cliente</h3>
                        <ul>
                          {draft.template.fields.map((f) => (
                            <li key={f.id}>
                              {f.label}
                              {f.required ? " · obligatorio" : ""}
                            </li>
                          ))}
                        </ul>
                      </section>
                      <section>
                        <h3>Precios de ejemplo</h3>
                        {draft.template.scenarios.map((s) => (
                          <div className="fact" key={s.name}>
                            <span>{s.name}</span>
                            <strong>{money(s.expectedMinor)}</strong>
                          </div>
                        ))}
                        <h3>Condiciones</h3>
                        <ul>
                          {draft.template.conditions.map((c) => (
                            <li key={c}>{c}</li>
                          ))}
                        </ul>
                      </section>
                    </div>
                  </details>
                  {draft.notes && (
                    <details>
                      <summary>Procedencia de estos cambios</summary>
                      <p>{draft.notes}</p>
                    </details>
                  )}
                  <p className="notice">
                    Se aplica a las solicitudes nuevas. Los presupuestos ya
                    emitidos y contratos anteriores conservan sus condiciones.
                  </p>
                  <DraftActions
                    key={`${draft.id}.${draft.revision}`}
                    id={draft.id}
                    revision={draft.revision}
                    changeCount={changes.length}
                  />
                </article>
              );
            })}
            {!drafts.length && (
              <EmptyState
                title="Todo está publicado"
                description="Los cambios que guardes en tus productos aparecerán aquí antes de mostrarse a los clientes."
                action={
                  <Link className="button" href="/studio">
                    Ver productos
                  </Link>
                }
              />
            )}
          </StudioGuardProvider>
        </>
      ) : editing ? (
        <>
          {missingDraft && (
            <p className="notice">
              Este borrador ya no está disponible. Si estabas editándolo, tus
              cambios locales siguen en el editor; puedes guardarlos como un
              nuevo borrador.
            </p>
          )}
          <nav className="resource-navigation" aria-label="Configuración">
            <Link href="/studio">← Productos</Link>
            {drafts.length > 0 && (
              <Link href="/studio?view=publish">
                Cambios pendientes ({drafts.length})
              </Link>
            )}
          </nav>
          <StudioGuardProvider>
            <StudioEditor
              key={`${query.product ?? query.draft ?? "new"}:${query.tab ?? "editor"}`}
              products={products}
              drafts={drafts}
              initialProductId={query.product}
              initialDraftId={query.draft}
              initialMode={query.new || missingDraft ? "choose" : undefined}
              initialTab={query.tab === "import" ? "document" : "editor"}
              aiAvailable={Boolean(
                process.env.ANTHROPIC_API_KEY && process.env.ANTHROPIC_MODEL,
              )}
            />
          </StudioGuardProvider>
        </>
      ) : (
        <>
          <PageHeading
            eyebrow="Adáptalo a tu negocio"
            title="Lo que ofreces"
            description="Cada producto reúne sus preguntas, precios y condiciones. Edita el publicado o añade otro servicio a partir de una base."
            action={
              <Link className="button" href="/studio?new=1">
                <Plus size={17} /> Nuevo servicio
              </Link>
            }
          />
          <div className="product-catalog">
            {products.map((product) => {
              const draft = drafts.find((d) => d.productId === product.id);
              const t = product.template;
              return (
                <article className="catalog-product" key={product.id}>
                  <div className="catalog-icon">
                    <ProductIcon icon={t.icon} />
                  </div>
                  <div className="catalog-copy">
                    <span className="eyebrow">{t.category}</span>
                    <h2>
                      <Link href={`/studio?product=${product.id}`}>
                        {t.name}
                      </Link>
                    </h2>
                    <p>{t.summary}</p>
                    <div className="row">
                      <span className={`tag${draft ? " lilac" : ""}`}>
                        {draft ? "Cambios sin publicar" : "Publicado"}
                      </span>
                      <small>
                        {t.pricing.kind === "manual"
                          ? "Presupuesto a medida"
                          : `Desde ${money(Math.min(...t.pricing.rules.map((r) => r.amountMinor)))}${t.pricing.kind === "per_day" ? " / día" : ""}`}
                      </small>
                    </div>
                  </div>
                  <div className="catalog-actions">
                    <Link
                      className="button secondary small"
                      href={`/studio?product=${product.id}`}
                    >
                      {draft ? "Seguir editando" : "Editar"}{" "}
                      <ArrowUpRight size={14} />
                    </Link>
                    <Link
                      className="text-link"
                      href={`/studio/prices?product=${product.id}`}
                    >
                      Precios
                    </Link>
                  </div>
                </article>
              );
            })}
            {drafts
              .filter((d) => !products.some((p) => p.id === d.productId))
              .map((draft) => (
                <article className="catalog-product" key={draft.id}>
                  <div className="catalog-icon">
                    <ProductIcon icon={draft.template.icon} />
                  </div>
                  <div className="catalog-copy">
                    <span className="tag lilac">Nuevo · sin publicar</span>
                    <h2>{draft.template.name}</h2>
                    <p>{draft.template.summary}</p>
                  </div>
                  <Link
                    className="button secondary small"
                    href={`/studio?draft=${draft.id}`}
                  >
                    Continuar
                  </Link>
                </article>
              ))}
          </div>
          <div className="owner-guide">
            <strong>Así se adapta</strong>
            <ol>
              <li>
                Edita un producto: nombre, preguntas, precios y condiciones.
              </li>
              <li>
                O añade otro servicio desde una base: el seguro marítimo, un
                taller de bicicletas o un seguro de coche.
              </li>
              <li>
                Prueba un presupuesto, revisa los cambios y publica. El menú
                toma sus nombres de lo publicado.
              </li>
            </ol>
            <p>
              <Link href="/studio?new=1">Elegir una base</Link> ·{" "}
              <Link href="/studio?tab=import">Partir de un documento</Link>
            </p>
            <p>
              Un servicio nuevo se suma a este negocio; no crea otro espacio. El
              trabajo de cada día sigue en <Link href="/desk">Pendientes</Link>.
            </p>
          </div>
        </>
      )}
    </Shell>
  );
}
