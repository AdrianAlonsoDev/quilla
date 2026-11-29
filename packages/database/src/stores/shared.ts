import { randomUUID } from "node:crypto";
import { type RequestRecord, type Offer } from "@quilla/domain";

export type RequestRow = Omit<RequestRecord, "answers"> & { answers: string };
export type OfferRow = Omit<Offer, "snapshot" | "answers"> & {
  snapshot: string;
  answers: string;
  brandSnapshot: string;
};
export const installationId = "quilla-demo";
export const newId = () => randomUUID();
export const reference = (prefix: string) =>
  `${prefix}-${randomUUID().slice(0, 8).toUpperCase()}`;
export const requestSelect = `SELECT r.id,r.reference,r.customer_id AS customerId,r.product_id AS productId,r.product_version AS productVersion,r.answers,r.status,r.created_at AS createdAt,c.name AS customerName,json_extract(p.definition,'$.name') AS productName FROM requests r JOIN customers c ON c.id=r.customer_id JOIN product_versions p ON p.workspace_id=r.workspace_id AND p.product_id=r.product_id AND p.version=r.product_version`;
export const agreementSelect = `SELECT id,reference,request_id AS requestId,offer_id AS offerId,customer_id AS customerId,status,starts_on AS startsOn,ends_on AS endsOn,activated_at AS activatedAt,created_at AS createdAt FROM agreements`;
export const caseSelect = `SELECT x.id,x.reference,x.agreement_id AS agreementId,x.customer_id AS customerId,x.title,x.description,x.incident_date AS incidentDate,x.status,x.priority,x.kind,x.incident_location AS incidentLocation,x.incident_type AS incidentType,x.assigned_to AS assignedTo,x.estimated_minor AS estimatedMinor,x.approved_minor AS approvedMinor,x.created_at AS createdAt,c.name AS customerName FROM cases x JOIN customers c ON c.id=x.customer_id`;
