# Independent first-use exercises

These are fresh-agent exercises, **not human customer research**. They were run before phase 12, against the earlier bicycle-first README; the maritime-first README needs its own exercise. Each agent received an isolated source copy, only the README for instructions, and five tasks. They were told not to inspect implementation/tests or request product hints. Each installed its own dependencies, seeded its own data and used the actual browser. No ordinary installation was reset.

## Tasks

Request and accept a quote as a customer; activate it as administrator; answer a conversation and see the reply as customer; change a price while preserving an old agreement; create/publish another service and request it.

## Round 1

All five tasks completed on an earlier checkpoint. Findings: setup command ambiguity, auth initialization noise and confusion between seeded and newly created records. The README now uses the exact `db:setup` command and asks readers to retain the new agreement reference. Auth schema migration precedes initialization.

## Round 2

All five tasks completed without a product blockage. Installation reused 94 packages from the machine cache and downloaded none: this is a fresh source installation, not evidence of a cold registry download. Sandbox network/listen restrictions required environment authorization; they were not application errors.

The agent observed an accepted 139 € bicycle agreement, team activation for a future start, a shared reply visible to the customer, a new 149 € quote after publication, and an 89 € quote for a newly published scooter-maintenance service. The implementation agent independently opened that fixture's database read-only and verified these records:

| Record        | Observed persisted result                                           |
| ------------- | ------------------------------------------------------------------- |
| AGR-F2F54478  | Activated; period 18 Nov 2026–17 Nov 2027; offer/payment both 139 € |
| REQ-FC6EBCA8  | New quote 149 €                                                     |
| REQ-C970BE7F  | New service `negocio-63960814`, quote 89 €                          |
| CASE-920C0644 | Shared customer question and owner reply                            |

Remaining ambiguities prompted concrete changes: the chooser labels static example bases and says they do not copy current published prices; “Nuevo servicio” and README distinguish a service from a separate workspace; inherited requirements explicitly need review; quote expiry uses Madrid time consistently with activity.

## Round 3

A third fresh agent completed all five tasks from the clarified README without a product blockage, using two browser profiles. It installed 94 cached packages (0 downloaded), seeded its own installation and used a custom loopback port. All task execution was through the UI. The implementation agent independently checked the persisted results afterward:

| Record        | Observed persisted result                                                            |
| ------------- | ------------------------------------------------------------------------------------ |
| AGR-78F8EFC1  | Activated for a future start; offer/payment stay 139 € after publishing a new tariff |
| REQ-6E1F671B  | New quote 149 €                                                                      |
| REQ-093E46C2  | Newly published service `negocio-e834cb34`, quote 89 €                               |
| CASE-A2397880 | Shared customer question and owner response, seen in the customer's browser          |

The agent still had to distinguish seeded records by reference and review inherited category/labels/requirements. These are explicit adaptation responsibilities, not automatic conversion of a business. The README tells the reader to preserve the new reference and review inherited content. Five completed tasks do not establish that every configuration is intuitive.

Later targeted browser regressions verify additional corrections to recovery and customer guidance; the agent exercise is evidence for its source snapshot, not blanket approval of every later edit.

## Limits

These agents can follow technical instructions more readily than a nontechnical person. Successful task completion does not establish demand, customer comprehension, willingness to pay, screen-reader accessibility or deployment readiness. Synthetic screenshots and raw traces were kept locally; cookies and databases are not distributed.
