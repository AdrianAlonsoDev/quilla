import { Bike, Sailboat, Briefcase } from "lucide-react";
import Link from "next/link";
import {
  actor,
  payments,
  repository,
  vocabulary,
} from "../../../server/container";
import { PageHeading } from "@quilla/ui";
import { RequestForm } from "../../../components/request-form";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ product?: string }>;
}) {
  const user = await actor();
  const products = repository.products(user.workspaceId);
  const { product: id } = await searchParams;
  // A business with a single product has nothing to choose: go straight to it.
  const product =
    products.find((p) => p.id === id) ??
    (products.length === 1 ? products[0] : undefined);
  return (
    <>
      <PageHeading
        eyebrow={vocabulary(user.workspaceId).start}
        title={product ? product.template.name : "¿Qué servicio necesitas?"}
        description={
          product
            ? product.template.summary
            : "Elige un producto para consultar sus condiciones y solicitar un presupuesto."
        }
      />
      {product ? (
        <>
          {products.length > 1 && (
            <Link className="text-link" href="/portal/new">
              ← Elegir otro producto
            </Link>
          )}
          <RequestForm
            key={product.id}
            product={product}
            user={user}
            payment={payments.provider}
          />
        </>
      ) : (
        <div className="product-grid">
          {products.map((p) => (
            <Link
              className="product-choice"
              href={`/portal/new?product=${p.id}`}
              key={p.id}
            >
              <span className="eyebrow">{p.template.category}</span>
              <div className="product-illustration" aria-hidden="true">
                {p.template.icon === "bike" ? (
                  <Bike size={76} strokeWidth={1} />
                ) : p.template.icon === "sailboat" ? (
                  <Sailboat size={76} strokeWidth={1} />
                ) : (
                  <Briefcase size={76} strokeWidth={1} />
                )}
              </div>
              <h2>{p.template.name}</h2>
              <p>{p.template.summary}</p>
              <span className="text-link">Solicitar presupuesto ↗</span>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
