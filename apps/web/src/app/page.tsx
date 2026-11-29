import { headers } from "next/headers";
import { maritimeCover, type Answers } from "@quilla/domain";
import { installationId } from "@quilla/database";
import { Landing } from "../components/landing";
import { quoteDefaults, rateTable } from "../content/quote";
import { landingCaptures } from "../server/captures";
import { payments, repository, resolveActor } from "../server/container";
export const dynamic = "force-dynamic";
/** The published maritime product, so an owner's new rates show on the cover.
 * Before setup, or without it in the catalogue, the starter template stands in. */
function published() {
  try {
    return (
      repository
        .products(installationId)
        .find((product) => product.id === maritimeCover.id)?.template ??
      maritimeCover
    );
  } catch {
    return maritimeCover;
  }
}
/** A customer who is already signed in goes straight to the contract form. */
async function contractHref(productId: string) {
  const product = encodeURIComponent(productId);
  try {
    if ((await resolveActor(await headers()))?.role === "customer")
      return `/portal/new?product=${product}`;
  } catch {}
  return `/login?demo=customer&journey=${product}`;
}
export default async function Page() {
  const template = published();
  const { today, startDate, endDate } = quoteDefaults();
  const initial: Answers = {
    ...(template.fields.some((field) => field.id === "origin")
      ? { origin: "es", destination: "es" }
      : {}),
    [template.term.startField]: startDate,
    ...(template.term.kind === "date_range"
      ? { [template.term.endField]: endDate }
      : {}),
  };
  return (
    <Landing
      template={template}
      quote={{ initial, today, href: await contractHref(template.id) }}
      rates={rateTable(template)}
      captures={landingCaptures()}
      cardPayments={payments.provider === "stripe"}
    />
  );
}
