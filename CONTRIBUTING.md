# Working on Quilla

Read [AGENTS.md](AGENTS.md), the [architecture](docs/architecture.md) and the [template guide](docs/templates.md). Keep changes small enough to review as a complete behavior.

1. Branch from `main`.
2. Describe the user-visible problem and the resulting behavior.
3. Keep pure business rules in domain, orchestration in application, SQL in database and request/session handling in web.
4. Add meaningful regression coverage for an invariant or failure path. Avoid tests that only mirror implementation.
5. Run `pnpm format:check`, `pnpm check`, `pnpm templates:validate` and `pnpm test:e2e`. Install Chromium once with `pnpm exec playwright install chromium`. The last command includes a production build and disposable browser fixture; inspect the failure report under `output/` if it fails.
6. Record material review findings and their disposition. Do not present static checks as browser validation.

Never add production secrets, real customer information, generated databases or unreviewed executable code in templates. Do not introduce networking into a transaction. Preserve old product snapshots when changing a template.

The hosted repository is [AdrianAlonsoDev/quilla](https://github.com/AdrianAlonsoDev/quilla). Open a pull request against `main`.

## What makes a useful contribution

Describe the person, task and observable outcome first. Include the failing case and the result after the change. For a bug report, include Node/OS/browser versions, exact reproduction steps and redacted evidence; never include a database, auth cookie or customer document. A proposed new business should explain how it fits request → quote → accepted period → follow-up, and which rules need new domain behavior rather than a label change.

Tests should attack the guarantee: another authenticated customer, an old revision, a replay, a failure between writes, or a previously accepted document. A green screenshot is not permission evidence. Keep editor presentation separate from reconciliation and recovery; keep transactions synchronous.

The project uses MIT for its original source and generated assets; dependency licenses remain their own. Report security findings through a private GitHub security advisory in this repository (the **Security** tab, then **Report a vulnerability**). Do not post sensitive proof data in a public issue.
