# Account Brief

Account Brief helps sales, consultants and managed services translate account information into an executive decision. In the hypothetical Accenture scenario, a Client Account Lead prepares an Accenture Managing Director to meet the CIO of NoahBankLLC, a fictional client. The records and customer infrastructure are simulated.

[Hosted workspace](https://accountbriefsapp.vercel.app/strategic-accounts) · [Architecture](docs/ARCHITECTURE.md) · [Validation](docs/VALIDATION.md)

## Try the briefing

Open `/strategic-accounts` and enter the access code if prompted. In **New briefing**, edit the meeting objective and click **Create briefing**. Keep the page open while the app checks three records and drafts the briefing. Review the citations, select the executive ask and click **Approve briefing**. **Previous briefings** lists saved drafts, approvals and blocked attempts for this browser. Open **Demo scenarios** only to simulate an outage.

## Run locally

Use Node 24 and the pinned pnpm version. Run `pnpm install --frozen-lockfile`. Start the separate HTTP mock with `MOCK_LOCAL=1 node mock-enterprise/server.mjs`. In another terminal, run `pnpm dev` and open [the local workspace](http://127.0.0.1:3000/strategic-accounts). Local mode defaults to a file database, local Workflow runtime, a bundled engineering note and deterministic generation. Set `ACCOUNT_BRIEF_DATA_DIR` and `WORKFLOW_LOCAL_DATA_DIR` to fresh paths for isolated testing.

Run `pnpm typecheck`, `pnpm test` and `pnpm build`. To exercise the production build, start it with `pnpm start -p 4100` alongside the mock, then run `node scripts/smoke-preparation.mjs`. Supply `APP_URL` if it differs. For a protected deployment, set `DEMO_ACCESS_SECRET` in the smoke-test process without printing it.

## Hosted configuration

- Link the main repo root to an Account Brief Vercel project. Use separate preview data. Keep the Neon or Postgres integration and apply [the base migration](migrations/001_state.sql) if the table is missing. Preparation records are an additive field in the existing JSON payload.
- Deploy `mock-enterprise/` as a separate project with the Other framework preset. It uses its own HTTPS host and accepts authenticated reads on `/api/opportunity` and `/api/incident`.
- Set `ENTERPRISE_API_URL` to the mock HTTPS origin and configure a matching bearer key on the integration service. For the hosted reference origin, link the app-mode Connect API key connector with UID `account-brief-enterprise-mock.vercel.app/account-integration` to the application project. Local or alternative fixture origins use the configured `ENTERPRISE_API_TOKEN`. Never commit credential values. The hosted default uses the checked-in public pin in `workflows/prepare-account.ts`. To override it, set `PREPARATION_NOTES_PATH`, `PREPARATION_NOTES_REPO` and `PREPARATION_NOTES_SHA` together. The scenario policy expects the supplied synthetic evidence. For a private repo, provide a restricted read-only `GITHUB_TOKEN` scoped to this branch. For preview testing without GitHub access, set `PREPARATION_NOTES_MODE=bundled`. The evidence card identifies the bundled synthetic note and the two enterprise sources still use the separate HTTPS service.
- Set `POSTGRES_URL` and `DEMO_ACCESS_SECRET` in the main project. Share the reviewer credential privately. Set `AI_PRIMARY_MODEL` for a tested structured-output model if using live inference. Optional `AI_FALLBACK_MODEL` configures fallback. Hosted AI Gateway uses Vercel OIDC or an explicit Gateway key. The separate deterministic mode makes zero model calls. See [environment variable names](.env.example).
- Deploy after changes to environment configuration. Run the smoke test from a clean session and check the Workflow trace. Reviewers need both application access and any deployment protection access that applies to the URL.

The current database design is a synthetic single-account sandbox. A real deployment needs identity, entitlements, retention and downstream authorization controls.
