# Validation

Run `pnpm typecheck`, `pnpm test`, and `pnpm build`. With the app and mock service running, use [the smoke runner](../scripts/smoke-preparation.mjs). Set `APP_URL` for an alternate host and pass the application access code privately via `DEMO_ACCESS_SECRET` when needed. Optional `TEST_LIVE=1` checks live inference. Optional `EXPECT_PIN` checks the configured source revision.

| Case | Expected outcome |
|---|---|
| Source reads succeed | All three records collected on the first attempt. Drafting available. |
| Incident source temporarily unavailable | Two 503 responses, incident retrieved on attempt three, other sources complete once. |
| Incident source persistently unavailable | Four attempts, preparation blocked; neither drafting nor approval is allowed. |
| Unsupported monetary figure | Affected summary uses labeled source-based text. |
| Unapproved delivery date | Allowed actions and delivery commitment defer the date. |
| Approve and reopen | Original source snapshot, draft, and approved wording remain available. |
| Separate reviewer session | Cannot read or approve another reviewer's preparation. |

The public reference suite has nine tests. Historical hosted verification observed successful transient recovery and bounded terminal failure. The current UI exposes record status and stored drafts from its home screen. Hosted inference uses the configured Gateway model; model latency and token usage are reported on completed model-generated drafts. These are functional checks using synthetic data. Load testing, provider failover, enterprise identity, residency and exact infrastructure cost per completed preparation need separate validation.
