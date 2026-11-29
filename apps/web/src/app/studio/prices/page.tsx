import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { owner, repository, vocabulary } from "../../../server/container";
import { Shell } from "../../../components/shell";
import { PageHeading } from "@quilla/ui";
import { PricingEditor } from "../../../components/pricing-editor";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ product?: string }>;
}) {
  const user = await owner();
  const { product: id } = await searchParams;
  if (!id) redirect("/studio");
  const product = repository
    .products(user.workspaceId)
    .find((p) => p.id === id);
  if (!product) notFound();
  const drafts = repository
    .drafts(user.workspaceId)
    .filter(
      (d) =>
        d.productId === product.id &&
        d.template.version === product.version + 1,
    );
  return (
    <Shell
      actor={user}
      brand={repository.brand(user.workspaceId)}
      labels={vocabulary(user.workspaceId)}
      active="/studio/prices"
      mode="desk"
      counts={repository.workbenchCounts(user.workspaceId)}
    >
      <nav className="resource-navigation" aria-label="Configuración">
        <Link href="/studio">← Productos</Link>
        <Link href={`/studio?product=${product.id}`}>
          Preguntas y condiciones
        </Link>
      </nav>
      <PageHeading
        title="Precios"
        description={drafts[0]?.template.name ?? product.template.name}
      />
      {drafts.length > 1 && (
        <p className="notice">
          Hay varios borradores anteriores de este producto. Se abre el más
          reciente.{" "}
          <Link href="/studio?view=publish">
            Revisa y descarta los que no necesites.
          </Link>
        </p>
      )}
      <PricingEditor key={product.id} product={product} draft={drafts[0]} />
    </Shell>
  );
}
