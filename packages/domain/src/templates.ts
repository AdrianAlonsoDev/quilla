import { validateTemplate } from "./template";

export const maritime = validateTemplate({
  schemaVersion: 1,
  id: "maritime",
  version: 1,
  name: "Maritime field cover",
  summary:
    "Temporary cover for professionals working around ports and vessels. A fictional product to explore the complete journey.",
  category: "Maritime",
  accent: "#326858",
  icon: "sailboat",
  labels: { subject: "Assignment", agreement: "Coverage", case: "Incident" },
  fields: [
    {
      id: "origin",
      label: "Home country",
      type: "select",
      required: true,
      options: [
        { value: "es", label: "Spain" },
        { value: "fr", label: "France" },
        { value: "pt", label: "Portugal" },
      ],
    },
    {
      id: "destination",
      label: "Assignment country",
      type: "select",
      required: true,
      options: [
        { value: "es", label: "Spain" },
        { value: "fr", label: "France" },
        { value: "pt", label: "Portugal" },
      ],
    },
    { id: "startDate", label: "First day", type: "date", required: true },
    { id: "endDate", label: "Last day", type: "date", required: true },
    {
      id: "activity",
      label: "Professional activity",
      type: "select",
      required: true,
      options: [
        { value: "survey", label: "Marine survey" },
        { value: "inspection", label: "Cargo inspection" },
        { value: "maintenance", label: "Vessel maintenance" },
      ],
    },
    {
      id: "port",
      label: "Destination port",
      type: "text",
      required: true,
      help: "Where will the assignment take place?",
    },
    { id: "vessel", label: "Vessel name", type: "text", required: false },
  ],
  pricing: {
    kind: "per_day",
    currency: "EUR",
    rules: [
      { when: { destination: "es" }, amountMinor: 790 },
      { when: { destination: "fr" }, amountMinor: 890 },
      { when: { destination: "pt" }, amountMinor: 790 },
    ],
  },
  term: {
    kind: "date_range",
    startField: "startDate",
    endField: "endDate",
    maxDays: 90,
  },
  requirements: ["Assignment details", "Incident evidence when opening a case"],
  conditions: [
    "Demonstration only. No insurance is issued and no money is charged.",
    "Both the first and last day are included in the quoted period.",
    "A team member reviews activation after the simulated payment.",
    "An incident can be reported after the period ends; the team reviews when it occurred.",
  ],
  scenarios: [
    {
      name: "Five days in Spain",
      input: {
        origin: "es",
        destination: "es",
        startDate: "2027-01-10",
        endDate: "2027-01-14",
        activity: "survey",
        port: "Valencia",
      },
      expectedMinor: 3950,
    },
  ],
});
export const bicycle = validateTemplate({
  schemaVersion: 1,
  id: "bicycle",
  version: 1,
  name: "Bicycle care plan",
  summary:
    "A year of care for a much-loved bicycle. A different business, running on the same underlying structure.",
  category: "Bicycle care",
  accent: "#A94E32",
  icon: "bike",
  labels: {
    subject: "Bicycle",
    agreement: "Care plan",
    case: "Repair request",
  },
  fields: [
    { id: "make", label: "Bicycle brand", type: "text", required: true },
    { id: "model", label: "Model", type: "text", required: true },
    {
      id: "serial",
      label: "Frame serial number",
      type: "text",
      required: true,
    },
    {
      id: "plan",
      label: "Care level",
      type: "select",
      required: true,
      options: [
        { value: "essential", label: "Essential · annual care" },
        { value: "complete", label: "Complete · extended care" },
      ],
    },
    { id: "startDate", label: "Plan starts", type: "date", required: true },
    {
      id: "purchaseValue",
      label: "Purchase value (€)",
      type: "number",
      required: true,
      min: 100,
      max: 15000,
    },
  ],
  pricing: {
    kind: "fixed",
    currency: "EUR",
    rules: [
      { when: { plan: "essential" }, amountMinor: 13900 },
      { when: { plan: "complete" }, amountMinor: 22900 },
    ],
  },
  term: { kind: "fixed_days", startField: "startDate", days: 365 },
  requirements: ["Bicycle identification", "Photos when requesting a repair"],
  conditions: [
    "Demonstration only. No actual service or insurance is purchased.",
    "The plan runs for 365 calendar days from the selected start date.",
    "Repairs are reviewed by the team through a shared case conversation.",
    "Appointments, inventory and recurring payments are not part of this template.",
  ],
  scenarios: [
    {
      name: "Essential annual plan",
      input: {
        make: "Example Cycles",
        model: "City One",
        serial: "DEMO-1024",
        plan: "essential",
        startDate: "2027-01-10",
        purchaseValue: 2400,
      },
      expectedMinor: 13900,
    },
  ],
});
