import { starterTemplates, validateTemplate } from "@quilla/domain";
for (const template of starterTemplates) {
  validateTemplate(template);
  console.log(
    `✓ ${template.id}@${template.version}: ${template.scenarios.length} scenario(s)`,
  );
}
