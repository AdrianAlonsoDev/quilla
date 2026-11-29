import type { CSSProperties, ReactNode } from "react";
import { ThemeToggle } from "./theme-toggle";
import { AccountMenu } from "./account-menu";
import { NavigationMenu } from "./navigation-menu";

export { ThemeToggle };

type Role = "owner" | "staff" | "customer";
type Counts = { inbox: number; cases: number; drafts: number; outbox: number };
/** What this business calls its three lists and its customers' main action. */
export type ShellLabels = {
  requests: string;
  agreements: string;
  cases: string;
  start: string;
  startShort: string;
};
const NEUTRAL_LABELS: ShellLabels = {
  requests: "Solicitudes",
  agreements: "Acuerdos",
  cases: "Incidencias",
  start: "Nueva solicitud",
  startShort: "Solicitar",
};

const ICONS = {
  inbox: "M4 13l2.5-7h11L20 13v5H4v-5Zm0 0h5l1 2h4l1-2h5",
  requests: "M7 4h7l4 4v12H7V4Zm7 0v4h4M10 13h5M10 16h5",
  agreements: "M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6l7-3Zm-3 9l2 2 4-4",
  cases: "M9 4h6l2 3h3v13H4V7h3l2-3ZM4 11h16M10 15h4",
  messages: "M5 5h14v10H10l-5 4V5Z",
  customers:
    "M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm-5 8c0-3 2.2-5 5-5s5 2 5 5m2-13.5a3 3 0 0 1 0 5.5m1 3c2 .5 3 2.3 3 5",
  outbox: "M4 12l16-7-6 15-3-6-7-2Z",
  brand: "M12 3c3 4 6 7 6 10.5a6 6 0 0 1-12 0C6 10 9 7 12 3Z",
  templates: "M4 4h7v7H4V4Zm9 0h7v7h-7V4ZM4 13h7v7H4v-7Zm9 0h7v7h-7v-7Z",
  prices: "M5 5h14v14H5V5Zm0 5h14M10 5v14M14 14h2M14 17h2",
  import: "M12 4v10m0 0l-4-4m4 4l4-4M5 18h14",
  review: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm-4-9l3 3 5-6",
  home: "M4 11l8-7 8 7v9h-5v-6H9v6H4v-9Z",
  plus: "M12 5v14M5 12h14",
} as const;

type IconName = keyof typeof ICONS;
type NavItem = { href: string; label: string; icon: IconName; count?: number };

function Icon({ name }: { name: IconName }) {
  return (
    <svg
      className="icon"
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
    >
      <path d={ICONS[name]} />
    </svg>
  );
}

export function BrandMark({
  name = "Quilla",
  compact = false,
}: {
  name?: string;
  compact?: boolean;
}) {
  return (
    <span className="brand-mark">
      <svg
        viewBox="0 0 24 24"
        fill="none"
        strokeWidth="2.4"
        strokeLinecap="round"
        role={compact ? "img" : undefined}
        aria-label={compact ? name : undefined}
        aria-hidden={compact ? undefined : true}
        focusable="false"
      >
        <circle cx="12" cy="10" r="7" stroke="currentColor" />
        <path className="brand-keel" d="M4 20c5 3 11 3 16-2" />
      </svg>
      {!compact && <span>{name}</span>}
    </span>
  );
}

/* Decorative brand illustration: a small sky tile with a boat or a bicycle. */
export function KeelDrawing({
  variant = "maritime",
  className,
}: {
  variant?: "maritime" | "bicycle";
  className?: string;
}) {
  return (
    <svg
      className={["keel-drawing", className].filter(Boolean).join(" ")}
      viewBox="0 0 320 200"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <circle cx="258" cy="48" r="20" fill="#FFE08A" stroke="none" />
      <g fill="#fff" stroke="none" opacity=".9">
        <ellipse cx="68" cy="54" rx="30" ry="11" />
        <ellipse cx="90" cy="46" rx="20" ry="11" />
        <ellipse cx="276" cy="98" rx="24" ry="8" opacity=".6" />
      </g>
      {variant === "bicycle" ? (
        <>
          <path d="M24 176h272" opacity=".5" />
          <circle cx="110" cy="140" r="34" />
          <circle cx="214" cy="140" r="34" />
          <path d="M110 140l34-50h54l16 50M144 90l22 50h-56M166 140l32-50M144 90V78M134 78h22M198 90l-4-16M186 74h16" />
          <circle cx="166" cy="140" r="5" fill="currentColor" />
        </>
      ) : (
        <>
          <path d="M160 38v94" />
          <path d="M168 48l46 78h-46z" fill="#fff" />
          <path d="M152 62l-32 64h32z" fill="#fff" fillOpacity=".7" />
          <path
            d="M100 138h124c-6 20-26 28-62 28s-54-8-62-28z"
            fill="#0E0F12"
            stroke="none"
          />
          <path
            d="M10 168q15-10 30 0t30 0 30 0 30 0 30 0 30 0 30 0 30 0 30 0 30 0"
            opacity=".8"
          />
        </>
      )}
    </svg>
  );
}

const STAGES = ["Solicitud", "Presupuesto", "Contrato", "Atención al cliente"];

export function KeelLine({
  stage,
  agreementLabel = "Contrato",
}: {
  stage: number;
  agreementLabel?: string;
}) {
  const stages = STAGES.map((label, i) => (i === 2 ? agreementLabel : label));
  const current = Math.min(Math.max(Math.round(stage), 0), stages.length - 1);
  return (
    <ol className="keel-line" aria-label="Progreso de la contratación">
      {stages.map((label, i) => (
        <li
          key={label}
          className={
            i < current ? "done" : i === current ? "current" : undefined
          }
          aria-current={i === current ? "step" : undefined}
        >
          {i < current && <span className="sr-only">Completado: </span>}
          {label}
        </li>
      ))}
    </ol>
  );
}

const TONES: Record<string, string> = {
  active: "ok",
  approved: "ok",
  accepted: "ok",
  resolved: "ok",
  published: "ok",
  paid: "ok",
  succeeded: "ok",
  sent: "sky",
  submitted: "sky",
  offered: "sky",
  quoted: "sky",
  open: "sky",
  new: "sky",
  pending: "warn",
  waiting: "warn",
  in_review: "warn",
  urgent: "warn",
  draft: "lilac",
  internal: "lilac",
  failed: "danger",
  cancelled: "danger",
  declined: "danger",
  rejected: "danger",
};

export function statusLabel(value: string): string {
  const labels: Record<string, string> = {
    active: "En vigor",
    scheduled: "Programado",
    accepted: "Aceptado",
    resolved: "Cerrado",
    approved: "Aprobado",
    rejected: "Rechazado",
    sent: "Presupuesto listo",
    submitted: "Recibida",
    quoted: "Presupuesto listo",
    open: "Recibido",
    pending: "Pendiente de activación",
    waiting: "Falta información",
    in_review: "En revisión",
    urgent: "Urgente",
    normal: "Normal",
    low: "Baja",
    high: "Alta",
    cancelled: "Cancelada",
    expired: "Caducado",
    ended: "Finalizada",
    closed: "Completada",
    succeeded: "Pago simulado",
    draft: "Borrador",
  };
  return labels[value] ?? value.replaceAll("_", " ");
}

export function Status({ value }: { value: string }) {
  const text = statusLabel(value);
  return (
    <span className={`status status-${TONES[value] ?? "neutral"}`}>
      <span className="status-dot" aria-hidden="true" />
      {text.charAt(0).toUpperCase() + text.slice(1)}
    </span>
  );
}

export function PageHeading({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <header className="page-heading">
      <div className="page-heading-text">
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1>{title}</h1>
        {description && <p className="page-heading-desc">{description}</p>}
      </div>
      {action && <div className="page-heading-action">{action}</div>}
    </header>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="empty-state">
      <h2>{title}</h2>
      <p>{description}</p>
      {action && <div>{action}</div>}
    </div>
  );
}

const isAt = (path: string, href: string) =>
  path === href || path.startsWith(href + "/");

const longestMatch = (path: string, hrefs: string[]) =>
  hrefs
    .filter((href) => isAt(path, href))
    .sort((a, b) => b.length - a.length)[0];

const initials = (name: string) =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join("");

function NavList({ items, current }: { items: NavItem[]; current?: string }) {
  return (
    <ul className="nav-list">
      {items.map((item) => (
        <li key={item.href}>
          <a
            className="nav-link"
            href={item.href}
            aria-current={item.href === current ? "page" : undefined}
          >
            <Icon name={item.icon} />
            <span className="nav-text">{item.label}</span>
            {item.count ? <span className="badge">{item.count}</span> : null}
          </a>
        </li>
      ))}
    </ul>
  );
}

export function AppShell({
  children,
  active,
  brand,
  actor,
  unreadCount = 0,
  mode,
  counts,
  labels = NEUTRAL_LABELS,
  cardPayments = false,
}: {
  children: ReactNode;
  unreadCount?: number;
  active: string;
  brand: { name: string; monogram: string; accent: string };
  actor: { name: string; email: string; role?: Role };
  mode: "desk" | "portal";
  counts?: Counts;
  labels?: ShellLabels;
  /** True when payments are collected by card instead of simulated. */
  cardPayments?: boolean;
}) {
  const desk = mode === "desk";
  const owner = actor.role === "owner";
  const configure = active.startsWith("/studio");
  // Daily work follows the life of a contract: quote, agreement, claim, conversation.
  const pending: NavItem = {
    href: "/desk",
    label: "Pendientes",
    icon: "inbox",
    count: counts?.inbox,
  };
  const lists = (base: "/desk" | "/portal"): NavItem[] => [
    { href: `${base}/requests`, label: labels.requests, icon: "requests" },
    {
      href: `${base}/agreements`,
      label: labels.agreements,
      icon: "agreements",
    },
    { href: `${base}/cases`, label: labels.cases, icon: "cases" },
    {
      href: `${base}/messages`,
      label: "Mensajes",
      icon: "messages",
      count: unreadCount,
    },
  ];
  const customers: NavItem = {
    href: "/desk/customers",
    label: "Clientes",
    icon: "customers",
  };
  const work: NavItem[] = [pending, ...lists("/desk"), customers];
  // A narrow screen keeps four destinations in view; the rest open from «Más».
  const workTabs = work.filter(
    (item) => !["/desk/cases", "/desk/customers"].includes(item.href),
  );
  const workMore = work.filter((item) => !workTabs.includes(item));
  const studio: NavItem[] = [
    { href: "/studio", label: "Productos", icon: "templates" },
    { href: "/studio?view=brand", label: "Marca", icon: "brand" },
    {
      href: "/studio?view=publish",
      label: "Publicar",
      icon: "review",
      count: counts?.drafts,
    },
  ];
  const portal: NavItem[] = [
    { href: "/portal", label: "Inicio", icon: "home" },
    ...lists("/portal"),
  ];
  const main = configure ? studio : desk ? work : portal;
  const configuration: NavItem = {
    href: "/studio",
    label: "Adáptalo a tu negocio",
    icon: "templates",
    count: counts?.drafts,
  };
  const current = configure
    ? active.includes("view=brand")
      ? "/studio?view=brand"
      : active.includes("view=publish")
        ? "/studio?view=publish"
        : "/studio"
    : longestMatch(active, [
        ...main.map((item) => item.href),
        "/portal/new",
        "/account",
        "/desk/outbox",
      ]);
  const org = (
    <a className="rail-head" href={desk ? "/desk" : "/portal"}>
      <span className="org-avatar" aria-hidden="true">
        {brand.monogram}
      </span>
      <span className="org-text">
        <strong>{brand.name}</strong>
        <small>Negocio de ejemplo</small>
      </span>
    </a>
  );
  // The desk is only rendered for the team; the notices page checks it again.
  const developers = (
    <details className="demo-note">
      <summary>Para desarrolladores</summary>
      <div>
        <p>
          {cardPayments
            ? "Datos ficticios. Los pagos se cobran con tarjeta a través de Stripe y los avisos no salen de este equipo."
            : "Datos ficticios. Los pagos son simulados y los avisos no salen de este equipo."}
        </p>
        <a href="/prueba">Intenta romperlo</a>
        <a href="/handbook#garantias">Las cinco garantías</a>
        <a href="/handbook#arquitectura">Arquitectura</a>
        <a href="/handbook#metodo">Método</a>
        {desk && <a href="/desk/outbox">Avisos preparados</a>}
      </div>
    </details>
  );
  const account = (
    <AccountMenu>
      <summary className="rail-card">
        <span className="avatar" aria-hidden="true">
          {initials(actor.name)}
        </span>
        <span className="account-text">
          <span>{actor.name}</span>
          <small>
            {actor.role === "owner"
              ? desk
                ? "Propietario"
                : "Propietario · como cliente"
              : desk
                ? "Equipo"
                : "Cliente"}
          </small>
        </span>
        <span className="account-chevron" aria-hidden="true">
          ⌃
        </span>
        <span className="sr-only">Abrir opciones de cuenta</span>
      </summary>
      <div className="account-options">
        <a href="/account">Mi cuenta y sesión</a>
        {!desk && actor.role !== "customer" && (
          <a href="/desk">Ir al espacio de trabajo</a>
        )}
        <div className="row between">
          <span>Apariencia</span>
          <ThemeToggle />
        </div>
        {!desk && developers}
      </div>
    </AccountMenu>
  );
  const mobileItems = configure ? studio : desk ? workTabs : portal;
  return (
    <div
      className={`app-shell mode-${mode}${configure ? " mode-configure" : ""}`}
      style={{ "--brand-accent": brand.accent } as CSSProperties}
    >
      <a className="skip-link" href="#main">
        Saltar al contenido
      </a>
      {desk ? (
        <aside className="rail">
          <div>
            {org}
            {configure && (
              <a className="back-to-work" href="/desk">
                ← Volver al trabajo
              </a>
            )}
          </div>
          <nav
            className="rail-nav"
            aria-label={
              configure ? "Adáptalo a tu negocio" : "Navegación principal"
            }
          >
            <p className="nav-label">
              {configure ? "Adáptalo a tu negocio" : "Cada día"}
            </p>
            <NavList items={main} current={current} />
          </nav>
          <div className="rail-foot">
            {owner && !configure && (
              <NavList items={[configuration]} current={current} />
            )}
            {developers}
            {account}
            <div className="rail-credit">
              <BrandMark />
            </div>
          </div>
        </aside>
      ) : (
        <header className="topbar">
          {org}
          <nav aria-label="Navegación principal">
            <NavList items={portal} current={current} />
          </nav>
          <div className="topbar-end">
            <a className="button small" href="/portal/new">
              {labels.start}
            </a>
            {account}
          </div>
        </header>
      )}
      <header className="mobile-head">
        {configure ? (
          <a className="back-to-work" href="/desk">
            ← Trabajo
          </a>
        ) : (
          org
        )}
        <div className="mobile-head-end">
          {!desk && (
            <a className="button small" href="/portal/new">
              {labels.startShort}
            </a>
          )}
          {account}
        </div>
      </header>
      <main id="main" className="shell-main" tabIndex={-1}>
        {children}
      </main>
      <nav
        className="mobile-tabs"
        aria-label={
          configure ? "Adáptalo a tu negocio" : "Navegación principal"
        }
      >
        <NavList items={mobileItems} current={current} />
        {desk && !configure && (
          <NavigationMenu
            active={active}
            current={workMore.some((item) => current === item.href)}
          >
            <div>
              <NavList
                items={[...workMore, ...(owner ? [configuration] : [])]}
                current={current}
              />
            </div>
            {developers}
          </NavigationMenu>
        )}
      </nav>
    </div>
  );
}
