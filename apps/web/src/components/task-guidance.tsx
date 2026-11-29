import { nextStep, type TaskState } from "@quilla/domain";
export function TaskGuidance({ state }: { state: TaskState }) {
  const step = nextStep(state);
  return (
    <section
      className="notice task-guidance"
      aria-label="Qué falta y quién continúa"
    >
      <strong>
        {step.actor === "Nadie"
          ? "Nada pendiente"
          : step.actor === "Cliente"
            ? "Le toca al cliente"
            : "Le toca al equipo"}
      </strong>
      <p>{step.missing}</p>
      <small>Después: {step.after}</small>
    </section>
  );
}
