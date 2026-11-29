// Showcase behaviour: the launch video slot, the screen tabs and the price
// calculator, which reads the same published rates as the app (rates.json,
// generated from the maritime starter template at build time).

fetch("historia/acuerdo.png", { method: "HEAD" })
  .then((response) => {
    if (response.ok) document.getElementById("proof").hidden = false;
  })
  .catch(() => {});

const tabs = document.querySelectorAll(".tabs button");
const shots = document.querySelectorAll(".shot");
tabs.forEach((tab) =>
  tab.addEventListener("click", () => {
    tabs.forEach((other) =>
      other.setAttribute("aria-selected", String(other === tab)),
    );
    shots.forEach((shot) => {
      shot.hidden = shot.dataset.shot !== tab.dataset.shot;
    });
  }),
);

const money = (minor) =>
  new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR" }).format(
    minor / 100,
  );
const day = (offset) => {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  return date.toISOString().slice(0, 10);
};
const field = (id) => document.getElementById(id);

fetch("rates.json")
  .then((response) => response.json())
  .then(({ countries, rules, maxDays }) => {
    for (const id of ["origin", "destination"])
      field(id).innerHTML = countries
        .map((c) => `<option value="${c.value}">${c.label}</option>`)
        .join("");
    field("start").value = day(1);
    field("end").value = day(5);
    field("start").min = day(0);
    const update = () => {
      const start = Date.parse(field("start").value + "T12:00:00Z");
      const end = Date.parse(field("end").value + "T12:00:00Z");
      const days = Math.round((end - start) / 86400000) + 1;
      const rule =
        days >= 1 && days <= maxDays
          ? rules.find(
              (r) =>
                r.when.origin === field("origin").value &&
                r.when.destination === field("destination").value &&
                days >= (r.minDays ?? 1) &&
                days <= (r.maxDays ?? 730),
            )
          : undefined;
      field("price").textContent = rule
        ? money(rule.amountMinor * days)
        : "Revisa las fechas";
      field("days").textContent = rule ? String(days) : "…";
      field("perday").textContent = rule ? money(rule.amountMinor) : "…";
    };
    document.getElementById("calc").addEventListener("input", update);
    update();
  })
  .catch(() => {
    field("price").textContent = "…";
  });
