import { describeTemplate, type ProductTemplate } from "@quilla/domain";
export function BusinessRecipe({
  template,
  embedded = false,
}: {
  template: ProductTemplate;
  embedded?: boolean;
}) {
  const recipe = describeTemplate(template);
  return (
    <section className="panel stack">
      {!embedded && <h3>Así funcionará tu servicio</h3>}
      <dl className="facts">
        {[
          ["El cliente cuenta", recipe.request],
          ["El precio", recipe.price],
          ["La duración", recipe.duration],
          ["El acuerdo", recipe.agreement],
          ["Después", recipe.followup],
        ].map(([label, value]) => (
          <div className="fact" key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <p className="muted">
        Guardar crea un borrador. Los clientes verán estos cambios cuando los
        revises y publiques.
      </p>
    </section>
  );
}
