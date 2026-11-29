export const productPromise =
  "Quilla es un CRM de código abierto: presupuestos, contratos, incidencias y chat con tus clientes, listo para adaptarlo a tu negocio.";
export const productSubtitle =
  "Seguros para viajes y trabajos profesionales en puertos y buques. El cliente contrata por pasos; el equipo gestiona presupuestos, pólizas, siniestros y mensajes.";
/** What a visitor reads first: the insurer's own offer, not a description of the software. */
export const siteHeadline = "Asegura tu viaje de trabajo a puerto.";
export const siteLede =
  "Seguro por días para peritos, inspectores y supervisores que trabajan en puertos y buques. Pon tu viaje y ve el precio antes de dar un solo dato.";
export const demoNotice =
  "Negocio de ejemplo · datos ficticios · pago simulado";
export const repositoryUrl = "https://github.com/AdrianAlonsoDev/quilla";
/** The cover in three answers, in the words of the published conditions. */
export const coverFacts = [
  [
    "A quién cubre",
    "A un profesional que viaja para inspeccionar o supervisar trabajos en puertos y buques.",
  ],
  [
    "Qué no cubre",
    "No es un seguro del casco del barco ni de mercancías. No incluye tareas de tripulación ni manipulación directa de carga.",
  ],
  [
    "Si pasa algo",
    "Comunicas el siniestro desde tu área de cliente, aportas los documentos y hablas con el equipo en el mismo hilo.",
  ],
] as const;
/** The cover in three lines, each one something the application really does. */
export const heroPoints = [
  [
    "Precio al momento",
    "La calculadora usa las tarifas publicadas y no pide ningún dato personal.",
  ],
  [
    "Contratas en cinco pasos",
    "Viaje, profesional, resumen, presupuesto y pago simulado.",
  ],
  [
    "Hablas con el equipo",
    "Siniestros y dudas por chat, con sus documentos en el mismo hilo.",
  ],
] as const;
/** What the team's home shows on entry, in its order. */
export const deskGlance = [
  "Pólizas en vigor",
  "Cobrado en los últimos 30 días",
  "Siniestros en curso",
  "Pendientes del equipo",
] as const;
export const productOrigin = "Nació de un proyecto real.";
export const productLimits =
  "Negocio de ejemplo con datos ficticios y pago simulado. No emite seguros reales ni cobra dinero.";
export const productScope =
  "Pagos reales, envío de correo, firma electrónica, renovaciones y operación en producción requieren desarrollo adicional.";
/** The three screens the landing and the README show, in the same order. */
export const productCaptures = [
  {
    file: "customer-review.png",
    title: "El cliente contrata",
    caption:
      "Viaje, profesional y resumen, con el precio a la vista antes de pedir el presupuesto.",
    alt: "Área de cliente: resumen de un viaje profesional entre dos países, con puerto, buque, fechas y el precio estimado",
  },
  {
    file: "team-pending.png",
    title: "El administrador gestiona",
    caption:
      "Arriba, el negocio de un vistazo. Debajo, lo que espera al equipo: una póliza por activar, un siniestro y una consulta.",
    alt: "Espacio del equipo en tema oscuro: menú con Pendientes, Presupuestos, Pólizas, Siniestros, Mensajes y Clientes, las cifras del negocio y la cola de trabajo pendiente",
  },
  {
    file: "claim-conversation.png",
    title: "El chat",
    caption:
      "Cada siniestro conserva su conversación, sus documentos y las notas que solo ve el equipo.",
    alt: "Conversación de un siniestro: mensaje del cliente, respuesta del equipo, nota interna y un último mensaje sin contestar, junto a la póliza y los documentos",
  },
] as const;
export const customerJourney = [
  ["Viaje", "Países, puertos, buque y fechas del desplazamiento."],
  ["Profesional", "Quién viaja, cómo localizarlo y qué va a hacer."],
  ["Resumen", "Los datos y las condiciones, antes de pedir precio."],
  ["Presupuesto", "Precio según ruta y días, válido durante 24 horas."],
  [
    "Pago simulado",
    "Se acepta sin tarjeta; la póliza espera la activación del equipo.",
  ],
] as const;
export const teamMenu = [
  [
    "Pendientes",
    "Lo que espera una acción del equipo, lo más antiguo primero.",
  ],
  ["Presupuestos", "Lo que piden los clientes, con su precio y su estado."],
  ["Pólizas", "Por activar, programadas, en vigor, finalizadas y canceladas."],
  ["Siniestros", "Estado, prioridad, responsable e importes orientativos."],
  ["Mensajes", "Consultas y siniestros en hilos, con documentos y notas."],
  ["Clientes", "La ficha de cada cliente con todo lo suyo."],
] as const;
export const engineeringClaims = [
  [
    "requests",
    "Una solicitud, aunque pulses dos veces",
    "El mismo envío vuelve al registro que ya existe.",
  ],
  [
    "permissions",
    "Cada cliente ve lo suyo",
    "Los permisos se comprueban en el servidor.",
  ],
  [
    "atomicity",
    "Todo se guarda o nada se guarda",
    "Un fallo intermedio revierte la aceptación completa.",
  ],
  [
    "revisions",
    "Dos ediciones no se pisan",
    "Una revisión antigua no puede sobrescribir la nueva.",
  ],
  [
    "history",
    "Lo aceptado conserva su precio",
    "Cambiar las tarifas deja intacto lo que ya se aceptó.",
  ],
] as const;
export const quickStart = [
  "git clone https://github.com/AdrianAlonsoDev/quilla.git && cd quilla",
  "pnpm install --frozen-lockfile",
  "pnpm db:setup",
  "pnpm dev",
] as const;
