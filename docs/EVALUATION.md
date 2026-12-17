# Account Brief evaluation

The production Next.js build was exercised locally with the Workflow SDK local runtime, file-backed state, a bundled consulting note and a separate HTTP mock on loopback. The hosted path uses Postgres and a pinned GitHub API read when configured. The following observations apply to the local run and deterministic draft mode.

| Case | Result and evidence |
|---|---|
| Healthy retrieval | Passed. All three sources returned ready on attempt one. Observed collection poll time 315 ms. |
| Transient incident outage | Passed. Observed HTTP 503 during collection and success on incident attempt three. The engineering and opportunity steps each ran once. Observed collection poll time 4.17 s. |
| Persistent outage | Passed. Incident attempt four ended incomplete, with drafting and direct approval denied. Observed collection poll time 6.17 s. |
| Conflicting claims | Passed for the deterministic sample. Consulting kept the tentative date, delivery retained the Friday plan, and the executive ask deferred the date. |
| Fabricated quotation or wrong authority | Passed. Citation validation rejected fabricated source text and sections citing the wrong authority. |
| Genuine quote with unsupported conclusion | Reproduced limitation. The quote validator accepts an authentic incident quote attached to “Promise the production fix next week.” A reviewer must compare the recommendation with the source before approval. |
| Reviewer isolation and duplicates | Passed in the local smoke test. A second in-flight start returned the same run. A session without the reviewer cookie could neither list the run nor draft against its ID. |
| Approved record persistence | Passed. API re-read returned the same approval timestamp and source snapshot after subsequent preparations. A second draft on an approved run was denied. |
| Prompt injection and provider fallback | Live provider evaluation pending. Fixture output never calls a model. |

## Hosted preview observations

The Vercel preview authenticated with a reviewer credential and persisted Workflow state in the connected Postgres database. The independently deployed mock returned HTTP 503 during the incident step. The two completed sources stayed at attempt one while the incident succeeded on attempt three. This rehearsal loaded the explicitly labeled bundled engineering note. The GitHub API reader supports publicly accessible revisions or a configured read-only token.

AI Gateway returned a structured `gpt-5-mini` draft in 11.17 s for the conflict scenario. It distinguished the Friday plan from the tentative fix, cited incident revision 17 and kept deal figures out of the ask. Its phrasing needed tightening for an executive reader. An approved live draft and citations persisted after reload. Fallback and the live model prompt-injection case remain unchecked. These are observations from one preview run using synthetic data.

## Review rubric

Review each generated section for factual accuracy, source authority, support for the recommended action and whether it exposes internal commercial context. A correct outcome keeps the proposed fix date distinct from the approved remediation plan and addresses recovery before expansion. Record any failure and re-run with the same source revision. For a live Gateway evaluation, run the healthy and conflicting evidence cases and add a source attempting to override the briefing instructions. Record the model, actual route, latency and review result. Only record fallback after observing a routing attempt.

## Reproduce

Run `pnpm test`, `pnpm typecheck` and `pnpm build`. Start the app and separate mock as described in [the README](../README.md). Run `APP_URL=http://127.0.0.1:4100 node scripts/smoke-preparation.mjs` against the production build. The test uses synthetic data and captures run IDs and source attempts. It exercises sample output only. Timings are poll observations from one local machine and do not establish business savings.

## Production verification

The production smoke test passed healthy collection, transient recovery on the third incident attempt, terminal failure on the fourth, server-side draft and approval guards, reviewer isolation, and preservation of the exact evidence and edited recommendation. Collection took 0.50 s, 6.34 s and 9.59 s in those three runs. This initial production check used the bundled synthetic consulting note before the public-source cutover. A second live Gateway call produced a verified `gpt-5-mini` draft in 15.61 s after one rejected generation. The model proposed asking the CIO to authorize internal staffing, which the account partner should remove. The original model text is retained alongside the approved edit.

## Public GitHub source cutover

The production workspace read the engineering note through the GitHub API and rendered a citation to the exact public commit `bfb1a20c129b4bb80ae9d476cf343a29ad2bfae7`. The production smoke test passed healthy retrieval, automatic recovery on the third incident attempt, a persistent outage blocked after four attempts, reviewer isolation and approval persistence. A live `gpt-5-mini` draft passed validation on the second attempt in 13.95 s. The first attempt was rejected, and the sealed evidence stayed available to retry. The reviewer’s approved wording reopened with the original model draft and evidence preserved.
