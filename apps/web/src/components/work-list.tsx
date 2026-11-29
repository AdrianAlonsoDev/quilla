import Link from "next/link";
import {
  FileCheck2,
  FileText,
  MessageCircle,
  LifeBuoy,
  ArrowRight,
} from "lucide-react";
import { Status } from "@quilla/ui";
import type { WorkItem } from "@quilla/application";
import { entryLabel } from "./format";
const kinds = {
  activation: {
    label: "Activación",
    action: "Revisar activación",
    path: "agreements",
    Icon: FileCheck2,
  },
  quote: {
    label: "Presupuesto",
    action: "Preparar presupuesto",
    path: "requests",
    Icon: FileText,
  },
  case: {
    label: "Incidencia",
    action: "Revisar incidencia",
    path: "cases",
    Icon: LifeBuoy,
  },
  message: {
    label: "Consulta",
    action: "Abrir conversación",
    path: "messages",
    Icon: MessageCircle,
  },
};
export function workHref(item: WorkItem) {
  return `/desk/${kinds[item.kind].path}/${item.id}`;
}
export function WorkList({
  items,
  waiting = false,
  caseNoun = kinds.case.label,
}: {
  items: WorkItem[];
  waiting?: boolean;
  /** What this business calls a claim, e.g. «Siniestro». */
  caseNoun?: string;
}) {
  return (
    <ul className="work-list">
      {items.map((item, index) => {
        const kind =
          item.kind === "case"
            ? {
                ...kinds.case,
                label: caseNoun,
                action: `Revisar ${caseNoun.toLocaleLowerCase("es")}`,
              }
            : kinds[item.kind];
        const action = waiting
          ? item.kind === "quote"
            ? "Ver presupuesto"
            : "Ver conversación"
          : item.unread
            ? "Leer conversación"
            : kind.action;
        return (
          <li
            key={`${item.kind}-${item.id}`}
            className={`work-item work-${item.kind}`}
          >
            <span className="work-icon" aria-hidden="true">
              <kind.Icon size={19} />
            </span>
            <div className="work-subject">
              <div className="work-meta">
                <span>{kind.label}</span>
                {!(item.kind === "activation" && item.status === "pending") &&
                  !(item.kind === "message" && item.status === "open") && (
                    <Status value={item.status} />
                  )}
                {item.unread > 0 && (
                  <span className="unread-pill">{item.unread} sin leer</span>
                )}
              </div>
              <strong>{item.title}</strong>
              <div className="work-context">
                <Link
                  className="work-customer"
                  href={`/desk/customers/${item.customerId}`}
                >
                  {item.customerName}
                </Link>
                <span>· {item.reference}</span>
              </div>
            </div>
            <time dateTime={item.since}>{entryLabel(item.since)}</time>
            <Link
              className={`button${index === 0 && !waiting ? "" : " secondary"} small work-action`}
              href={workHref(item)}
              aria-label={`${action}: ${item.title}`}
            >
              {action}
              <ArrowRight size={14} />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
