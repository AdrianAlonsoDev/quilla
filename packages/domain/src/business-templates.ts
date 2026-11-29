import { validateTemplate } from "./template";
import { maritime as legacyMaritime, bicycle } from "./templates";

export const maritimeCountries = [
  { value: "es", label: "España", region: "Europa" },
  { value: "fr", label: "Francia", region: "Europa" },
  { value: "pt", label: "Portugal", region: "Europa" },
  { value: "us", label: "Estados Unidos", region: "Norteamérica" },
];
const countryOptions = maritimeCountries.map(({ value, label }) => ({
  value,
  label,
}));
const tiers = [
  { minDays: 1, maxDays: 7, discount: 0 },
  { minDays: 8, maxDays: 30, discount: 100 },
  { minDays: 31, maxDays: 365, discount: 200 },
];
/** Entirely fictional demonstration rates; never copied from a live insurer. */
const routes = maritimeCountries.flatMap((origin) =>
  maritimeCountries.flatMap((destination) =>
    tiers.map(({ minDays, maxDays, discount }) => ({
      when: { origin: origin.value, destination: destination.value },
      minDays,
      maxDays,
      amountMinor:
        (origin.value === "es" && destination.value === "es"
          ? 790
          : origin.value === destination.value
            ? 850
            : origin.region === destination.region
              ? 990
              : 1490) - discount,
    })),
  ),
);
export const maritimeCover = validateTemplate({
  ...legacyMaritime,
  version: 5,
  name: "Seguro marítimo para viajes profesionales",
  summary:
    "Seguro por días para un profesional que viaja a trabajar en puertos y buques: peritajes, inspecciones y supervisión. El precio depende de la ruta y la duración. Producto de ejemplo con tarifas ficticias.",
  category: "Seguros marítimos",
  accent: "#1689eb",
  labels: {
    subject: "Viaje profesional",
    agreement: "Póliza",
    case: "Siniestro",
  },
  fields: [
    {
      id: "origin",
      label: "País de origen",
      type: "select",
      required: true,
      options: countryOptions,
    },
    {
      id: "destination",
      label: "País de destino",
      type: "select",
      required: true,
      options: countryOptions,
    },
    {
      id: "originPort",
      label: "Puerto de origen",
      type: "text",
      required: false,
    },
    { id: "port", label: "Puerto de destino", type: "text", required: true },
    { id: "vessel", label: "Nombre del buque", type: "text", required: false },
    {
      id: "imo",
      label: "Número IMO",
      type: "text",
      required: false,
      help: "Identificador del buque, si lo conoces.",
    },
    {
      id: "startDate",
      label: "Inicio del viaje",
      type: "date",
      required: true,
    },
    { id: "endDate", label: "Fin del viaje", type: "date", required: true },
    {
      id: "fullName",
      label: "Nombre y apellidos",
      type: "text",
      required: true,
    },
    {
      id: "documentType",
      label: "Tipo de documento",
      type: "select",
      required: true,
      options: [
        { value: "dni", label: "DNI" },
        { value: "nie", label: "NIE" },
        { value: "passport", label: "Pasaporte" },
      ],
    },
    {
      id: "documentNumber",
      label: "Número de documento",
      type: "text",
      required: true,
      help: "Usa datos inventados en esta demostración.",
    },
    { id: "email", label: "Correo de contacto", type: "email", required: true },
    {
      id: "phone",
      label: "Teléfono de contacto",
      type: "text",
      required: true,
    },
    { id: "company", label: "Empresa", type: "text", required: false },
    { id: "position", label: "Puesto", type: "text", required: false },
    {
      id: "activity",
      label: "Actividad profesional",
      type: "select",
      required: true,
      options: [
        { value: "survey", label: "Peritaje marítimo" },
        { value: "inspection", label: "Inspección de buques o puertos" },
        { value: "supervision", label: "Supervisión de operaciones" },
        { value: "consulting", label: "Consultoría o auditoría" },
      ],
    },
    {
      id: "activities",
      label: "Descripción del trabajo",
      type: "text",
      required: false,
    },
  ],
  pricing: { kind: "per_day", currency: "EUR", rules: routes },
  term: {
    kind: "date_range",
    startField: "startDate",
    endField: "endDate",
    maxDays: 365,
  },
  requirements: [
    "Países, puertos y fechas del viaje",
    "Identificación y contacto del profesional",
    "Actividad de inspección o supervisión",
  ],
  conditions: [
    "Ejemplo: no se emite un seguro real ni se realiza ningún cobro.",
    "Cubre a un profesional que viaja para inspeccionar o supervisar trabajos en puertos y buques.",
    "No es un seguro del casco del barco ni de mercancías, y no incluye tareas de tripulación ni manipulación directa de carga.",
    "El precio depende de la ruta y la duración. Se cuentan el primer y el último día.",
    "Tras el pago simulado, el equipo revisa los datos y activa la póliza.",
    "Puedes comunicar un siniestro, aportar documentos y hablar con el equipo desde tu área de cliente.",
  ],
  scenarios: [
    {
      name: "Cinco días en España",
      input: {
        origin: "es",
        destination: "es",
        port: "Valencia",
        startDate: "2027-01-10",
        endDate: "2027-01-14",
        fullName: "Mira Sol",
        documentType: "passport",
        documentNumber: "DEMO-100",
        email: "mira@quilla.test",
        phone: "+34 600000000",
        activity: "inspection",
      },
      expectedMinor: 3950,
    },
  ],
});
export const automobile = validateTemplate({
  schemaVersion: 1,
  id: "automobile",
  version: 1,
  name: "Seguro de coche",
  summary:
    "Solicitud, póliza anual y atención de siniestros para un vehículo. Un segundo negocio de seguros con tarifas de demostración.",
  category: "Seguros de coche",
  accent: "#576be8",
  icon: "briefcase",
  labels: { subject: "Vehículo", agreement: "Póliza", case: "Siniestro" },
  fields: [
    { id: "registration", label: "Matrícula", type: "text", required: true },
    { id: "make", label: "Marca", type: "text", required: true },
    { id: "model", label: "Modelo", type: "text", required: true },
    {
      id: "year",
      label: "Año de matriculación",
      type: "number",
      required: true,
      min: 1950,
      max: 2035,
    },
    {
      id: "plan",
      label: "Modalidad",
      type: "select",
      required: true,
      options: [
        { value: "third_party", label: "Terceros" },
        { value: "comprehensive", label: "Todo riesgo" },
      ],
    },
    { id: "startDate", label: "Fecha de inicio", type: "date", required: true },
    {
      id: "fullName",
      label: "Nombre del conductor",
      type: "text",
      required: true,
    },
    { id: "email", label: "Correo de contacto", type: "email", required: true },
    { id: "phone", label: "Teléfono", type: "text", required: true },
  ],
  pricing: {
    kind: "fixed",
    currency: "EUR",
    rules: [
      { when: { plan: "third_party" }, amountMinor: 28000 },
      { when: { plan: "comprehensive" }, amountMinor: 65000 },
    ],
  },
  term: { kind: "fixed_days", startField: "startDate", days: 365 },
  requirements: ["Datos del vehículo", "Datos de contacto del conductor"],
  conditions: [
    "Ejemplo ficticio: no emite seguros ni cobra dinero.",
    "Las modalidades y tarifas son ilustrativas. No representan condiciones de una aseguradora.",
    "Duración de 365 días. El equipo revisa la póliza antes de activarla.",
  ],
  scenarios: [
    {
      name: "Turismo a terceros",
      input: {
        registration: "DEMO-123",
        make: "Ejemplo",
        model: "Urbano",
        year: 2024,
        plan: "third_party",
        startDate: "2027-01-10",
        fullName: "Mira Sol",
        email: "mira@quilla.test",
        phone: "600000000",
      },
      expectedMinor: 28000,
    },
  ],
});
export const bicycleCare = validateTemplate({
  ...bicycle,
  version: 4,
  name: "Plan anual de mantenimiento de bicicleta",
  category: "Servicios para bicicletas",
  summary:
    "Un plan anual de mantenimiento para tu bicicleta, con consultas y seguimiento de reparaciones. Servicio de demostración.",
  labels: {
    subject: "Bicicleta",
    agreement: "Plan de mantenimiento",
    case: "Solicitud de reparación",
  },
  fields: bicycle.fields
    .filter((f) => f.id !== "purchaseValue")
    .map((f) => ({
      ...f,
      ...(f.id === "serial"
        ? {
            required: false,
            help: "Puedes añadirlo después en una conversación con el taller.",
          }
        : {}),
      label:
        (
          {
            make: "Marca de la bicicleta",
            model: "Modelo",
            serial: "Número de cuadro",
            plan: "Modalidad",
            startDate: "Fecha de inicio",
          } as Record<string, string>
        )[f.id] ?? f.label,
      ...(f.id === "plan"
        ? {
            options: [
              { value: "essential", label: "Esencial" },
              { value: "complete", label: "Completo" },
            ],
          }
        : {}),
    })),
  requirements: [
    "Marca y modelo de tu bicicleta",
    "Fotografías al solicitar una reparación",
  ],
  conditions: [
    "Demostración: no se contrata ni se cobra un servicio real.",
    "La duración y las fechas aparecen en el presupuesto y en el acuerdo.",
    "El equipo revisa las reparaciones en una conversación compartida.",
    "Este ejemplo no gestiona citas de taller, inventario ni pagos recurrentes.",
  ],
  scenarios: bicycle.scenarios.map((s, index) => {
    const { purchaseValue: _unused, ...input } = s.input;
    return { ...s, input, name: index === 0 ? "Plan anual esencial" : s.name };
  }),
});
/** The example business publishes the first; the others are bases for adapting it. */
export const starterTemplates = [maritimeCover, bicycleCare, automobile];
