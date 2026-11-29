import { actorResolver } from "./session";
import { createDispatcher } from "./dispatch";
import "server-only";
import { headers } from "next/headers";
import { redirect, notFound } from "next/navigation";
import { auth } from "@quilla/auth";
import { getDatabase, Repository } from "@quilla/database";
import {
  InvoiceDispatcher,
  NoticeDispatcher,
  Operations,
  mailProviderFromEnv,
  requireStaff,
  requireOwner,
} from "@quilla/application";
import { cache } from "react";
import { createPaymentsRuntime } from "./payments/runtime";
import { invoicingProviderFromEnv } from "./invoicing/runtime";
import { DomainError, businessVocabulary } from "@quilla/domain";
export const repository = new Repository(getDatabase());
/** Validated once when the server starts. See docs/payments.md. */
export const payments = createPaymentsRuntime(process.env);
/** INVOICING_PROVIDER picks who issues invoices: nobody (default) or BeeL. See docs/invoicing.md. */
const invoicing = invoicingProviderFromEnv(process.env);
export const operations = new Operations(
  repository,
  undefined,
  payments.port,
  invoicing !== undefined,
);
export const invoices =
  invoicing && new InvoiceDispatcher(repository, invoicing);
/** The nouns of the published catalogue, read once per request. */
export const vocabulary = cache((workspaceId: string) =>
  businessVocabulary(
    repository.products(workspaceId).map((product) => product.template),
  ),
);
export const resolveActor = actorResolver(auth, repository);
/** EMAIL_PROVIDER picks where notices go: the server console (default) or Resend. */
export const notices = new NoticeDispatcher(
  repository,
  mailProviderFromEnv(process.env),
  process.env,
);
export const dispatch = createDispatcher({
  resolveActor,
  operations,
  repository,
  payments,
  notices,
  invoices,
});
export async function actor() {
  const user = await resolveActor(await headers());
  if (!user) redirect("/login");
  return user;
}
export async function team() {
  const user = await actor();
  if (user.role === "customer") redirect("/portal");
  requireStaff(user);
  return user;
}
export async function owner() {
  const user = await team();
  if (user.role !== "owner") redirect("/desk");
  requireOwner(user);
  return user;
}
export function read<T>(fn: () => T): T {
  try {
    return fn();
  } catch (error) {
    if (
      (error instanceof DomainError && error.code === "NOT_FOUND") ||
      (error instanceof Error && error.name === "ZodError")
    )
      notFound();
    throw error;
  }
}
