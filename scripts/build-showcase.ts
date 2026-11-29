/** Builds the static showcase site into dist/showcase.
 * The page itself lives in showcase/; this script adds what must stay in one
 * place in the repository: the real captures, the method PDF, the published
 * maritime rates (so the calculator uses the same rules as the app) and the
 * starter templates offered as downloads. */
import { cpSync, mkdirSync, rmSync, writeFileSync, existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { maritimeCountries, starterTemplates } from "@quilla/domain";

const root = fileURLToPath(new URL("../", import.meta.url));
const out = resolve(root, "dist/showcase");
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

cpSync(resolve(root, "showcase"), out, { recursive: true });

const assets = join(out, "assets");
mkdirSync(assets, { recursive: true });
for (const file of [
  "docs/readme/portada.png",
  "docs/screenshots/maritime/customer-review.png",
  "docs/screenshots/maritime/team-pending.png",
  "docs/screenshots/maritime/claim-conversation.png",
  "apps/web/public/scenes/open-sky.png",
])
  cpSync(resolve(root, file), join(assets, file.split("/").at(-1)!));

const kit = join(out, "kit");
mkdirSync(kit, { recursive: true });
cpSync(
  resolve(root, "docs/metodo/quilla-metodo.pdf"),
  join(kit, "quilla-metodo.pdf"),
);
writeFileSync(
  join(kit, "plantillas-de-negocio.json"),
  JSON.stringify(starterTemplates, null, 2) + "\n",
);

const maritime = starterTemplates.find(
  (template) => template.id === "maritime",
)!;
if (maritime.pricing.kind !== "per_day")
  throw new Error("The showcase calculator expects per-day pricing");
writeFileSync(
  join(out, "rates.json"),
  JSON.stringify(
    {
      countries: maritimeCountries.map(({ value, label }) => ({
        value,
        label,
      })),
      maxDays:
        maritime.term.kind === "date_range" ? maritime.term.maxDays : 365,
      rules: maritime.pricing.rules,
    },
    null,
    2,
  ) + "\n",
);

if (!existsSync(join(out, "index.html")))
  throw new Error("showcase/index.html is missing");
console.log(`Showcase built in ${out}`);
