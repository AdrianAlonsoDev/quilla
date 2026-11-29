# Evidence and limits

This page records executed checks, not a blanket quality or security certification. All business data used for validation is synthetic. The ordinary installation is kept separate from automated fixtures.

**Phase 12 (maritime first)** changed the default example, the menu nouns, the setup scene and the browser journeys. Every count and run below predates it and describes the earlier bicycle-first presentation. No phase 12 result is claimed here.

## Reproduce the checks

```sh
pnpm install --frozen-lockfile
pnpm format:check
pnpm check
pnpm templates:validate
pnpm exec playwright install chromium
pnpm test:e2e
```

`test:e2e` builds the application, seeds a disposable installation and runs Chromium against a loopback server on port 3320. It refuses to reuse an existing server. Test data is deleted when that server exits; the normal `.data/` directory is never reset. Failure traces, screenshots and the HTML report are written under ignored `output/`. CI uses the same commands. Hosted execution records and their inspected results appear below.

## Engineering guarantees

| Guarantee              | Automatic evidence                                                                                                                   | Observable demonstration                                                                                                      |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------- |
| Server permissions     | Real auth sessions, workspace/customer scope, owner-only publication, staff-only internal notes, cross-customer attachment rejection | A second customer cannot read or accept the first customer's request; the staff member cannot accept on the customer's behalf |
| Atomic acceptance      | Failure after offer/agreement writes, then rollback and successful retry                                                             | No partial agreement, payment, audit or notification remains after the injected payment failure                               |
| Historical terms       | Old/new quote assertions, independent hashes and direct SQL update/delete attempts                                                   | A new quote changes to 159 € while the accepted 139 € agreement and its payment remain unchanged                              |
| Idempotent submissions | Replayed token, conflicting answers, complete side-effect observations and the unique database constraint                            | One request and no repeated offer, audit, message or notice                                                                   |
| Concurrent editing     | Draft revision checks on save/publish/discard; stale generation handling in the editor                                               | The second session cannot overwrite or publish the first session's newer revision                                             |

`tests/proof.test.ts` contains deliberately broken controls: removed token lookup/index, removed ownership guard, wrong resolved identity, missing transaction, stale revision fabrication and removed immutable offer, agreement-period, payment-delete and offer-delete protections. A positive check alone is insufficient: the corresponding broken control must be detected. Pre-aborted or failed fixture execution is reported as unverified. A sentinel-directory test checks that proof composition does not open the normal installation.

`tests/proof-runner.test.ts` checks single-flight exclusion, reset after failure, temporary-directory removal, preservation of results when cleanup fails, and matching or rejected Host/Origin pairs. `/prueba` invokes the same authentication factory, actor resolver and command dispatcher as the application, with an independent read-only observer. These attempts run inside the server, sequentially. Browser tests exercise the HTTP boundary separately. Payment failure is injected; no provider is contacted.

## Executed scope at this checkpoint

The application at this checkpoint is the reviewed phase 09 implementation. The browser-test synchronization correction found by hosted CI came in phase 11. Phase 11 changes documentation, captures, the PDF generator and that browser-test navigation gate; any later application change requires a new check record.

- 126 unit/integration checks across 18 files and strict types pass after the source split and proof corrections.
- Twenty Chromium journeys passed together on a production build (30.5 seconds after the final review 38 assertion improvements; an earlier retained-trace run took 36.5 seconds; Node 22.23.3, macOS, Chromium). They cover the full customer/team flow, shared and internal messages, private documents, new/old prices, another service, per-day maritime pricing, both landing themes, network recovery, empty-account navigation, pending-save recovery and the public proof's failure/retry states.
- Landing controls were measured at seven sizes (320–1440 px), including a 720×450 viewport. Both examples' four steps were captured at 320 and 390 px in both themes. These are geometry and scoped visual checks, not a complete accessibility audit.
- CSS scaling at 200% checks reachable editor controls. This is not native browser zoom.
- Consolidated desk/portal CSS produced zero computed-style differences across 12 page/theme/viewport combinations. The shared cascade and file ownership are documented in `docs/styles.md`.
- A fresh installation now migrates auth before initializing it; setup succeeds without the earlier missing-table error. Node 22's SQLite experimental warning remains.
- Owner checks include a 30-day manual quote accepted at 87.50 €, incremental decimal typing, an unpublished per-day route edited to 9.50 € and retained after reload, and an invalid PDF followed by a real PDF with four required reviews.
- Three recovery defects were reproduced before fixes: navigation during an in-flight save, a committed save with a lost response and stale edits to a never-published service. Passing browser regressions also cover cancelling navigation and failed saves. E2b reproduced a second save before the lost-response refresh completes: it found one draft, so the existing replay contract needed no additional implementation change.
- Proof presentation checks never-run/passed/broken/unverified states, expansion, height limits at 1440/390 px, all five expanded rows and technical tables (including long IDs/hashes), and no root overflow at 320 px. The failed/unverified presentation uses a browser-intercepted response; the actual five successful scenarios execute against temporary databases.

## Hosted Linux validation · 17 November 2026

A hosted GitHub Actions run succeeded on 17 November 2026, on a revision that predates this repository's published history. Its log and commit cannot be opened from here, so this section stands as a written record and not as a link. The runner reported Ubuntu 26.04.1, Node 22.23.3 and pnpm 11.3.0. Installation used the committed lockfile; formatting, strict types, all 126 unit/integration tests, all three supplied template scenarios, the production build and all 20 Chromium journeys passed. The browser phase took 1.2 minutes; the job took 2m48s.

There were two earlier hosted failures: README promise drift and an early URL snapshot in the two-tab test. The README was aligned with the application; the browser test now waits for the draft URL and confirms both starting values. The app code, dependency lockfile and protection assertions were unchanged. Fable reviewed the test diff. Local verification after that correction: five focused repetitions and the complete 20-journey production-build suite (32.5 s).

The runner also emitted a deprecation annotation for the JavaScript runtime declared by `pnpm/action-setup@v4`, which GitHub executed under Node 24. Application/test Node remained 22.23.3. This does not fail the run, but workflow dependency maintenance remains necessary. The moving `ubuntu-latest` image is evidence for the reported image, not every Linux distribution.

This record refers to that earlier revision only. Later commits do not inherit its result; consult [Actions](https://github.com/AdrianAlonsoDev/quilla/actions) for the runs of the same workflow on the current history. A green run is not production or cross-browser certification.

## Review and first use

Actual Fable 5.2 Very High reviews include source and, where stated, actual screenshots. Review 34 found vacuous proof assertions; they were corrected rather than treated as approval. Review 35 approved the supplied structural refactor scope but blocked proof presentation and requested two recovery reproductions. Review 36 required two wording corrections and another replay timing check; all are implemented and covered in the twenty-case run. Review 37 closed those blockers conditionally. Review 38 accepted the supplied local-demo source-release scope, with source auditing and final reruns still required. Its further assertion suggestions were implemented, and both commands were rerun successfully. The reviewer did not execute the tests.

The first independent agent installed an isolated earlier checkpoint and completed all five tasks, while identifying command ambiguity, auth initialization noise and confusing seeded records. Those findings prompted corrections. A second agent completed all five tasks without a product blockage; the implementation agent independently checked its persisted agreement, prices and shared reply. A third fresh round also completed all five tasks without a product blockage; its persisted results were independently checked. See [first-use evidence](first-use.md). These exercises are not human usability studies.

## Not established

Safari/Firefox compatibility, native browser zoom, screen-reader usability, actual customer comprehension/adoption, external AI provider behavior, real payments, email delivery, production hosting, operational recovery and an independent security audit are not established by these checks. Document extraction has a cooperative between-page budget, not hard preemption within a pathological page. See `docs/security.md` for proof endpoint and deployment boundaries.

Earlier phase reviews and acceptance records are historical evidence. Their prices, test counts and screenshots may belong to older immutable product versions. They are not current configuration instructions.

The ordinary installation was updated without reset. Read-only comparisons before and after setup verified that the original 11 offers, 8 agreements and 8 payments were unchanged, field for field. New shipped product definitions append version 4; previously accepted versions remain available.
