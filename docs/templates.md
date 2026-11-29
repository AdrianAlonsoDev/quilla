# Adapt Quilla to another business

Quilla starts as a maritime insurance business. Adapting it means editing that product or adding another service; a new service joins the same business and does not create a separate workspace or retire the existing one.

A good fit has a customer request, an offer, a bounded service period and follow-up work. Another line of insurance, equipment service plans, bicycle maintenance and professional assistance are plausible. A warehouse or a restaurant POS is not a template change: its stock and fulfillment rules need new domain capabilities.

## The menu follows what you publish

Each product carries three nouns in `labels`: what it is about, what a customer contracts and what a customer reports. The daily menu reads them from the published products (`businessVocabulary` in `packages/domain`):

| Published catalogue                             | Menu                                                               |
| ----------------------------------------------- | ------------------------------------------------------------------ |
| Maritime insurance only (or with car insurance) | Presupuestos · Pólizas · Siniestros                                |
| Bicycle workshop only                           | Presupuestos · Planes de mantenimiento · Solicitudes de reparación |
| Products with different nouns                   | Solicitudes · Acuerdos · Incidencias                               |

The first list is called Presupuestos only when every product prices automatically, so each request is born with its quote; with team-prepared prices it stays Solicitudes. Plurals come from a small Spanish rule set for regular nouns; a label that joins two things ("Seguro y asistencia") is shown as written. Each record keeps the nouns of the product version it was contracted with, whatever the menu says later. Published products cannot be retired from the application, so a catalogue with only another business exists when an installation is seeded with it or when the maritime product's own nouns are edited.

## Start with a working version

In **Adáptalo a tu negocio → Productos**, edit an existing product or choose Nuevo servicio and a starter (maritime insurance, bicycle workshop or car insurance). Use the visual controls to change its name, summary, requested fields and conditions. IDs and versions are assigned automatically. Precios provides a visual table sharing the same saved draft. The collapsed advanced section is reserved for contributors who need the full definition.

The template defines:

| Key                           | Purpose                                                |
| ----------------------------- | ------------------------------------------------------ |
| `name`, `summary`, `category` | Customer-facing language                               |
| `labels`                      | Subject, agreement and case terminology                |
| `fields`                      | Text, email, number, date and select inputs            |
| `pricing`                     | Fixed, per-day or manual EUR price                     |
| `term`                        | Inclusive date range or a fixed number of days         |
| `requirements`, `conditions`  | Displayed requirements and agreed conditions           |
| `scenarios`                   | Valid input examples with expected integer-cent prices |

Price predicates only match options of required select fields. Rules must not overlap. A selection must match exactly one rule at runtime; unsupported selections fail clearly. Scenarios illustrate expected results. Publication separately proves coverage of every enabled option/duration combination using symbolic cardinality over disjoint rule regions. Add examples that help people understand important options and boundaries.

For manual pricing, use `{ "kind": "manual", "currency": "EUR" }` and scenario `expectedMinor: null`. The request waits for a team-prepared amount. The customer must still accept the offer; staff cannot accept on their behalf.

## Safe publication

1. Edit and rehearse the customer price by changing dates and options.
2. Check each price scenario and all conditions.
3. Save a reviewed draft.
4. Review actual changes against the published version, then inspect questions, prices and conditions. Exact JSON is optional under advanced details.
5. Publish as the workspace owner.

Publication checks both product version and draft revision inside a transaction. A stale editor cannot overwrite or publish newer saved content. If the customer form changes, compatible answers remain in memory and the customer reviews the new options before submitting. Historical offers and agreements retain their snapshots.

## Documents and AI

Upload a readable PDF or plain text document, or paste a brief. Limits: 2 MB, 30 PDF pages, 30,000 extracted characters. Scanned PDFs need OCR elsewhere. Extraction never executes embedded PDF scripts.

The offline assistant extracts a title and summary and inherits the selected base template's fields, rules and conditions. It explicitly calls out those assumptions. It is not an AI model and does not claim to understand an arbitrary contract.

For the optional Anthropic adapter, put `ANTHROPIC_API_KEY` and a supported `ANTHROPIC_MODEL` in `apps/web/.env.local` (never commit it). A user must select AI mode and explicitly consent to sending the document text. The adapter has no tools, no access to customer records and no publishing capability. Output must pass the same strict schema and scenario validation. Timeout, refusal, truncation and invalid JSON become recoverable errors.

The adapter follows the [Anthropic Messages API](https://platform.claude.com/docs/en/api/messages). It is optional and requires separate credentials; the default demo works offline after dependencies are installed. Live external-provider behavior requires validation with your selected model and account.

## Extend the core when the business needs it

Add business invariants to `packages/domain`, orchestrate through `packages/application`, implement persistence in `packages/database`, and expose a focused screen/action in `apps/web`. Add a regression test for the behavior. A template cannot change authentication, authorization, database schema or execute arbitrary logic.

## Visual owner workflow

The default owner experience is **Adáptalo a tu negocio → Productos**, a visual editor. Pick a business starter, name the product, adjust its form, prices and conditions, save a draft and review before publishing. Raw JSON and export belong to the advanced disclosure only. The document importer returns to that visual editor.

**Precios** is the dedicated operational editor for route matrices. EUR values are converted to integer cents. Daily rules may include `minDays` / `maxDays` (inclusive); rules conflict only when both their option predicates and duration intervals overlap. Optional `disabled` flags on select options prevent new requests while retaining the route rates so the owner can re-enable a country. Existing snapshots remain unchanged. Disabled options cannot leave a required select without an enabled choice.

The maritime starter uses version 5: the same fields and route/duration tiers as version 4, with insurance nouns (Póliza, Siniestro) and wording. It covers one professional on a working trip, not a hull or cargo. `pnpm db:setup` publishes it only in a new installation; an existing installation keeps the versions it has, and earlier local versions remain readable and are never overwritten. The automobile starter uses an annual fixed price. Pricing examples are recalculated for a draft after intentional edits; the visual review shows those examples and requires owner confirmation. They are examples, not proof of actuarial validity; complete enabled-option/duration coverage is checked separately by the domain validator.

## Guardar sin perder el trabajo

El editor conserva un único borrador cuando vuelves a editarlo. Los cambios locales deben guardarse o descartarse antes de publicar; la confirmación de publicación está separada. Los campos de fechas y los que intervienen en tarifas no se pueden eliminar mientras se usan. Si cambias a presupuesto manual y después recuperas la tarifa, sus campos vuelven a ser obligatorios. Los importes incompletos impiden guardar.

La importación vuelve al editor con cuatro secciones (datos, precio, duración y condiciones) marcadas para revisar. El aviso distingue lo extraído del documento de las reglas heredadas. Los cambios técnicos avanzados se aplican o descartan antes de volver a los controles visuales. El texto íntegro del documento no se guarda con el borrador; sí se conserva su aviso de procedencia.
