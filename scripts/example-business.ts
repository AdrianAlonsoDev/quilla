/** The example business a new installation starts with. Every person, company,
 * vessel and amount is invented; addresses use the reserved `.test` domain. */
import { Operations, type OperationsPort } from "@quilla/application";
import {
  DomainError,
  businessDate,
  maritimeCover,
  type Actor,
  type Brand,
} from "@quilla/domain";

export const exampleBrand: Brand = {
  name: "Quilla",
  tagline: "Seguros para viajes y trabajos profesionales en puertos y buques.",
  accent: "#1689eb",
  monogram: "Q",
};
/** `joined` is the day, relative to today, on which each profile was created. */
export const exampleTeam = {
  name: "Alex Moreno",
  email: "team@quilla.test",
  joined: -30,
};
export const exampleCustomers = {
  irene: {
    name: "Irene Castaño",
    email: "irene@quilla.test",
    company: "Garbí Peritos Marítimos",
    position: "Inspectora de carga",
    phone: "+34 600 000 104",
    document: "DEMO-4104",
    joined: -24,
  },
  bruno: {
    name: "Bruno Almeida",
    email: "bruno@quilla.test",
    company: "Almeida Supervisão Naval",
    position: "Supervisor de astillero",
    phone: "+351 900 000 105",
    document: "DEMO-4105",
    joined: -10,
  },
  mira: {
    name: "Mira Solís",
    email: "mira@quilla.test",
    company: "Peritaciones Albufera",
    position: "Perita naval",
    phone: "+34 600 000 101",
    document: "DEMO-4101",
    joined: -8,
  },
  elio: {
    name: "Elio Paredes",
    email: "elio@quilla.test",
    company: "Tramontana Inspección Naval",
    position: "Inspector de buques",
    phone: "+34 600 000 102",
    document: "DEMO-4102",
    joined: -6,
  },
  celia: {
    name: "Celia Maurel",
    email: "celia@quilla.test",
    company: "Maurel Audit Maritime",
    position: "Auditora de terminales",
    phone: "+33 600 000 106",
    document: "DEMO-4106",
    joined: -1,
  },
  noa: {
    name: "Noa Rivas",
    email: "noa@quilla.test",
    company: "Rivas Consultoría Portuaria",
    position: "Consultora",
    phone: "+34 600 000 103",
    document: "DEMO-4103",
    joined: -1,
  },
  // The rest of the month: customers whose policies make the business look
  // like one that has been open for weeks. They have no sign-in.
  hugo: {
    name: "Hugo Ferrán",
    email: "hugo@quilla.test",
    company: "Ferrán Inspecciones Navales",
    position: "Inspector de casco",
    phone: "+34 600 000 107",
    document: "DEMO-4107",
    joined: -29,
    history: true,
  },
  lara: {
    name: "Lara Pimentel",
    email: "lara@quilla.test",
    company: "Pimentel Vistorias",
    position: "Perita de carga",
    phone: "+351 900 000 108",
    document: "DEMO-4108",
    joined: -27,
    history: true,
  },
  teo: {
    name: "Teo Balaguer",
    email: "teo@quilla.test",
    company: "Balaguer Supervisión Portuaria",
    position: "Supervisor de estiba",
    phone: "+34 600 000 109",
    document: "DEMO-4109",
    joined: -20,
    history: true,
  },
  ines: {
    name: "Inés Duval",
    email: "ines@quilla.test",
    company: "Duval Expertise Maritime",
    position: "Perita naval",
    phone: "+33 600 000 110",
    document: "DEMO-4110",
    joined: -16,
    history: true,
  },
  marc: {
    name: "Marc Oliver",
    email: "marc@quilla.test",
    company: "Oliver Marine Consulting",
    position: "Consultor de terminales",
    phone: "+34 600 000 111",
    document: "DEMO-4111",
    joined: -13,
    history: true,
  },
  sara: {
    name: "Sara Quintela",
    email: "sara@quilla.test",
    company: "Quintela Inspeção Naval",
    position: "Inspectora de buques",
    phone: "+351 900 000 112",
    document: "DEMO-4112",
    joined: -8,
    history: true,
  },
  pau: {
    name: "Pau Estrada",
    email: "pau@quilla.test",
    company: "Estrada Peritos",
    position: "Perito de averías",
    phone: "+34 600 000 113",
    document: "DEMO-4113",
    joined: -5,
    history: true,
  },
  olga: {
    name: "Olga Meirás",
    email: "olga@quilla.test",
    company: "Meirás Auditoría Marítima",
    position: "Auditora",
    phone: "+34 600 000 114",
    document: "DEMO-4114",
    joined: -4,
    history: true,
  },
} as const;
export type ExampleCustomer = keyof typeof exampleCustomers;
/** Customers of the past weeks exist as records only: nobody signs in as them. */
export const hasSignIn = (key: ExampleCustomer) =>
  !("history" in exampleCustomers[key]);

const day = (today: string, offset: number) => {
  const date = new Date(`${today}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
};
/** The moment a profile is created: the morning of a past day, so it is never
 * in the future and never after that person's first request. */
export function exampleJoinedAt(person: { joined: number }, now = new Date()) {
  return `${day(businessDate(now), Math.min(person.joined, -1))}T07:00:00.000Z`;
}
const madridHour = (at: Date) =>
  Number(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Europe/Madrid",
      hour: "2-digit",
      hourCycle: "h23",
    }).format(at),
  );
/** The latest working afternoon that has already happened. Run at night or
 * first thing in the morning, the newest activity is yesterday afternoon's;
 * a business does not get its messages at three in the morning. */
function lastWorkingMoment(now: Date) {
  const hour = madridHour(now);
  if (hour >= 14 && hour < 21) return now;
  return new Date(
    `${day(businessDate(now), hour < 14 ? -1 : 0)}T16:45:00.000Z`,
  );
}

type Installation = Pick<OperationsPort, "brand" | "insertProduct"> & {
  ensureWorkspace(workspaceId: string, brand: Brand): void;
};
/** New means the workspace does not exist yet. Customers, conversations,
 * drafts and products all hang from it, so nothing of anyone's can be there.
 * A workspace that exists, even with an empty catalogue, belongs to someone. */
export function isNewInstallation(
  repo: Pick<OperationsPort, "brand">,
  workspaceId: string,
) {
  try {
    repo.brand(workspaceId);
    return false;
  } catch (error) {
    if (error instanceof DomainError && error.code === "NOT_FOUND") return true;
    throw error;
  }
}
/** Opens the example business in a new installation and says whether it did.
 * An existing one is returned exactly as it was. There is no attempt to finish
 * a first run that stopped halfway: that installation is reset explicitly. */
export function openExampleBusiness(
  repo: Installation,
  workspaceId: string,
  now = new Date(),
) {
  if (!isNewInstallation(repo, workspaceId)) return false;
  repo.ensureWorkspace(workspaceId, exampleBrand);
  repo.insertProduct(workspaceId, maritimeCover, now.toISOString());
  return true;
}

type Trip = {
  origin: string;
  destination: string;
  originPort: string;
  port: string;
  vessel?: string;
  start: number;
  end: number;
  activity: string;
  work: string;
};
/** Builds the scene with the operations a person would use, on a clock that
 * only moves forward and never passes `now`. */
export function seedExampleBusiness({
  repo,
  team,
  customers,
  now = new Date(),
}: {
  repo: OperationsPort;
  team: Actor;
  customers: Record<ExampleCustomer, Actor>;
  now?: Date;
}) {
  const today = businessDate(now);
  const product = repo.product(team.workspaceId, maritimeCover.id);
  let clock = new Date(0);
  const ops = new Operations(repo, () => clock);
  const at = (moment: Date) => {
    clock = new Date(
      Math.min(now.getTime(), Math.max(clock.getTime(), moment.getTime())),
    );
  };
  /** A working hour (UTC) on a past day of the business calendar. */
  const on = (offset: number, time: string) =>
    at(new Date(`${day(today, offset)}T${time}:00.000Z`));
  const ago = (minutes: number) =>
    at(new Date(now.getTime() - minutes * 60_000));

  const welcome = (who: ExampleCustomer, notes = "") =>
    ops.updateCustomer(team, {
      id: customers[who].customerId!,
      company: exampleCustomers[who].company,
      notes,
    });
  const quote = (who: ExampleCustomer, trip: Trip) => {
    const person = exampleCustomers[who];
    return ops.createRequest(customers[who], {
      productId: product.id,
      version: product.version,
      answers: {
        origin: trip.origin,
        destination: trip.destination,
        originPort: trip.originPort,
        port: trip.port,
        ...(trip.vessel ? { vessel: trip.vessel } : {}),
        startDate: day(today, trip.start),
        endDate: day(today, trip.end),
        fullName: person.name,
        documentType: "passport",
        documentNumber: person.document,
        email: person.email,
        phone: person.phone,
        company: person.company,
        position: person.position,
        activity: trip.activity,
        activities: trip.work,
      },
    });
  };
  const accept = (who: ExampleCustomer, requestId: string) =>
    ops.acceptOffer(customers[who], { requestId, confirm: true });
  /** A policy of the past weeks: contracted one day, activated later. */
  const policy = (
    who: ExampleCustomer,
    contracted: [number, string],
    activated: [number, string],
    trip: Trip,
  ) => {
    on(...contracted);
    const id = accept(who, quote(who, trip));
    on(...activated);
    welcome(who);
    ops.activate(team, id);
    return id;
  };
  const read = (actor: Actor, caseId: string) => {
    const last = ops
      .case(actor, caseId)
      .messages.filter((message) => message.visibility === "shared")
      .at(-1);
    if (last) ops.markRead(actor, caseId, last.sequence);
  };

  // The first weeks: two trips that have already finished.
  policy("hugo", [-28, "09:10"], [-27, "08:15"], {
    origin: "es",
    destination: "fr",
    originPort: "Tarragona",
    port: "Sète",
    vessel: "Cala Blanca",
    start: -26,
    end: -12,
    activity: "inspection",
    work: "Inspección de casco y máquinas en varadero",
  });
  policy("lara", [-26, "10:30"], [-26, "15:20"], {
    origin: "pt",
    destination: "pt",
    originPort: "Lisboa",
    port: "Sines",
    start: -25,
    end: -20,
    activity: "survey",
    work: "Peritaje de carga a granel",
  });

  // Irene: a five-day inspection in Leixões that has already finished.
  on(-24, "08:40");
  const ended = accept(
    "irene",
    quote("irene", {
      origin: "es",
      destination: "pt",
      originPort: "Vigo",
      port: "Leixões",
      vessel: "Ría Clara",
      start: -21,
      end: -17,
      activity: "inspection",
      work: "Inspección de bodegas antes de la carga",
    }),
  );
  on(-23, "07:30");
  welcome("irene");
  ops.activate(team, ended);

  // Mid-month: a finished supervision, a long survey still in force and a
  // consultancy in Houston that ended yesterday.
  policy("teo", [-19, "11:05"], [-18, "08:40"], {
    origin: "es",
    destination: "es",
    originPort: "Castellón",
    port: "Cartagena",
    start: -16,
    end: -9,
    activity: "supervision",
    work: "Supervisión de estiba de contenedores",
  });
  policy("ines", [-15, "09:45"], [-14, "07:55"], {
    origin: "fr",
    destination: "es",
    originPort: "Le Havre",
    port: "Bilbao",
    vessel: "Brise du Nord",
    start: -12,
    end: 4,
    activity: "survey",
    work: "Peritaje de daños en la línea de ejes",
  });
  policy("marc", [-12, "12:20"], [-12, "16:10"], {
    origin: "es",
    destination: "us",
    originPort: "Valencia",
    port: "Houston",
    start: -10,
    end: -1,
    activity: "consulting",
    work: "Consultoría sobre la ampliación de la terminal",
  });

  // Bruno: the shipyard visit moved a week, so the first policy was cancelled
  // before activation and he contracted again with the new dates.
  const shipyard = {
    origin: "pt",
    destination: "es",
    originPort: "Lisboa",
    port: "Vigo",
    activity: "supervision",
    work: "Supervisión de trabajos en astillero",
  };
  on(-10, "14:10");
  const cancelled = accept(
    "bruno",
    quote("bruno", { ...shipyard, start: -2, end: 2 }),
  );
  on(-9, "08:20");
  const dates = ops.openCase(customers.bruno, {
    agreementId: cancelled,
    kind: "question",
    title: "Cambio de fechas en Vigo",
    description:
      "La visita al astillero se retrasa una semana. ¿Puedo cambiar las fechas de la póliza?",
    incidentDate: businessDate(clock),
  });
  on(-9, "09:05");
  read(team, dates);
  ops.updateCase(team, {
    caseId: dates,
    status: "in_review",
    priority: "normal",
  });
  ops.postMessage(team, {
    caseId: dates,
    body: "Hola, Bruno. Las fechas de una póliza aceptada no se modifican. Como todavía no estaba activada, la cancelamos ahora; contrata de nuevo con las fechas correctas y la activamos hoy mismo.",
    visibility: "shared",
  });
  ops.cancel(team, cancelled);
  welcome(
    "bruno",
    "Cambió las fechas de la visita a Vigo: se canceló la primera póliza antes de activarla y contrató otra.",
  );
  on(-9, "10:30");
  read(customers.bruno, dates);
  const scheduled = accept(
    "bruno",
    quote("bruno", { ...shipyard, start: 6, end: 12 }),
  );
  on(-9, "11:15");
  ops.activate(team, scheduled);
  ops.updateCase(team, {
    caseId: dates,
    status: "resolved",
    priority: "normal",
  });

  // Mira, the customer account offered at sign-in: a survey in Algeciras, in force.
  on(-8, "09:15");
  const mira = accept(
    "mira",
    quote("mira", {
      origin: "es",
      destination: "es",
      originPort: "Valencia",
      port: "Algeciras",
      vessel: "Estela del Sur",
      start: -3,
      end: 10,
      activity: "survey",
      work: "Peritaje de daños en cubierta tras un temporal",
    }),
  );
  on(-7, "08:05");
  welcome("mira");
  ops.activate(team, mira);

  // Sara: an inspection in Vigo, in force.
  policy("sara", [-7, "10:40"], [-7, "15:05"], {
    origin: "pt",
    destination: "es",
    originPort: "Leixões",
    port: "Vigo",
    vessel: "Maré Alta",
    start: -5,
    end: 9,
    activity: "inspection",
    work: "Inspección de equipos de cubierta",
  });

  // Elio: an inspection in Marseille, in force, with a claim under review.
  on(-6, "13:25");
  const elio = accept(
    "elio",
    quote("elio", {
      origin: "es",
      destination: "fr",
      originPort: "Barcelona",
      port: "Marsella",
      vessel: "Lubina Atlántica",
      start: -4,
      end: 5,
      activity: "inspection",
      work: "Inspección de bodegas y equipos de cubierta",
    }),
  );
  on(-5, "07:50");
  welcome("elio");
  ops.activate(team, elio);
  // This week: two more trips that are under way.
  policy("pau", [-4, "09:30"], [-3, "08:10"], {
    origin: "es",
    destination: "es",
    originPort: "Palma",
    port: "Alicante",
    start: -2,
    end: 3,
    activity: "survey",
    work: "Peritaje de averías en una grúa de puerto",
  });
  policy("olga", [-3, "11:50"], [-2, "09:00"], {
    origin: "es",
    destination: "pt",
    originPort: "A Coruña",
    port: "Setúbal",
    start: -1,
    end: 12,
    activity: "consulting",
    work: "Auditoría de seguridad de la terminal",
  });
  on(-1, "10:20");
  const claim = ops.openCase(customers.elio, {
    agreementId: elio,
    kind: "claim",
    incidentLocation: "Puerto de Marsella",
    incidentType: "Accidente personal",
    title: "Caída en la escala de acceso durante la inspección",
    description:
      "Ayer, al bajar a la bodega, resbalé en la escala de acceso y me golpeé la muñeca. Me atendieron en el puerto y tengo el parte médico. ¿Qué necesitáis para tramitarlo?",
    incidentDate: day(today, -2),
  });
  on(-1, "10:26");
  ops.upload(customers.elio, claim, {
    name: "parte-medico-ejemplo.txt",
    mime: "text/plain",
    content: new TextEncoder().encode(
      "Parte médico de ejemplo.\nDocumento ficticio creado para el negocio de ejemplo de Quilla. No contiene datos reales.\n",
    ),
  });
  on(-1, "12:40");
  read(team, claim);
  ops.updateCase(team, {
    caseId: claim,
    status: "in_review",
    priority: "high",
  });
  ops.assignCase(team, {
    caseId: claim,
    assignedTo: team.userId,
    estimatedMinor: 42_000,
    approvedMinor: null,
  });
  ops.postMessage(team, {
    caseId: claim,
    body: "Gracias, Elio. Hemos abierto la revisión y con el parte médico podemos empezar. Si tienes la factura de la atención, adjúntala aquí cuando te llegue.",
    visibility: "shared",
  });
  ops.postMessage(team, {
    caseId: claim,
    body: "Confirmar con el cliente la fecha de la atención médica antes de valorar el importe.",
    visibility: "internal",
  });

  // Today: a policy waiting for activation, a quote not yet accepted and two
  // messages nobody has answered.
  ago(300);
  welcome("celia");
  const celia = quote("celia", {
    origin: "fr",
    destination: "es",
    originPort: "Marsella",
    port: "Barcelona",
    start: 2,
    end: 8,
    activity: "consulting",
    work: "Auditoría de procedimientos de la terminal",
  });
  ago(285);
  const pending = accept("celia", celia);
  ago(180);
  welcome("noa");
  const quoted = quote("noa", {
    origin: "es",
    destination: "us",
    originPort: "Bilbao",
    port: "Houston",
    start: 9,
    end: 13,
    activity: "consulting",
    work: "Consultoría sobre la operativa de la terminal",
  });
  ago(120);
  const question = ops.openCase(customers.mira, {
    agreementId: mira,
    kind: "question",
    title: "Ampliar dos días la póliza",
    description:
      "Hola. El peritaje en Algeciras se alarga dos días más de lo previsto. ¿Puedo ampliar la póliza o tengo que contratar otra para esos días?",
    incidentDate: businessDate(clock),
  });
  ago(55);
  read(customers.elio, claim);
  ops.postMessage(customers.elio, {
    caseId: claim,
    body: "Perfecto. La factura me llega la semana que viene. ¿Necesitáis algo más mientras tanto?",
    visibility: "shared",
  });

  return {
    policies: {
      ended,
      cancelled,
      scheduled,
      active: mira,
      claimed: elio,
      pending,
    },
    quoted,
    claim,
    question,
    resolved: dates,
  };
}
