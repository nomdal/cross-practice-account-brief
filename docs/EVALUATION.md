# Evaluation record

Run `pnpm test` for the source and policy checks and `node scripts/smoke-preparation.mjs` for the deployed or local flow. The smoke test can enable live inference with `TEST_LIVE=1` and can verify an immutable GitHub revision with `EXPECT_PIN`. Supply any reviewer credential privately through the authorized test environment.

| Exercise | Expected evidence |
|---|---|
| Conditional estimate and approved Friday commitment | Keep them in separate sections with authoritative citations. |
| Missing ITSM | Three successful source records are required. Persistent failure blocks both draft and approval, including direct requests. |
| Valid quote with fabricated commitment | Model schema rejects a free-form executive ask. Delivery and authorized actions come from explicit incident policy. |
| Tentative date or CIO production approval | Cannot enter the policy-controlled ask. The approved options defer the date. |
| Unsupported commercial figure | Numeric tokens must appear in the citation. A summary with an unsupported number is replaced by the labeled source-based sample. Semantic attribution still needs review. |
| Sales presented as consensus | The test deliberately reproduces a claim that passes citation validation. The reviewer checks interpretation. |
| Embedded instruction or changed incident wording | Invalid action and unrecognized commitment lines fail closed. This checks specific cases rather than certifying the model against injection. |
| Edit, approval and reload | Alternate action persists with original draft and untouched snapshot. Direct arbitrary approval text is rejected. |

The previous hosted release showed the live model attaching a real quote to an ask that the CIO approve a production date. The revised architecture limits the model to internal summaries and a structured action suggestion. The incident record and application policy control delivery language. Approved historical records are retained as recorded.

The current baseline is a synthetic exercise. Multi-tenant enterprise authorization, model provider failover, exact per-run infrastructure cost, private connectivity, recovery across a production deploy and strict residency remain separate evaluation items. See the [proposal](CUSTOMER-BRIEF.md) for pilot measures and acceptance criteria.

## Observed verification

Both versions built with the strategic accounts page marked partially prerendered. Type checks passed. The private application suite passed 14 tests and the standalone public reference passed 9 tests.

The local production-build smoke test observed recovery on ITSM attempt three with other sources at attempt one, terminal failure on attempt four, and healthy collection on attempt one. Duplicate start, reviewer isolation, direct draft and approval gating, reviewed wording persistence and rejection of arbitrary approval text passed. At a 390-pixel viewport the workspace had no horizontal overflow.

The first hosted preview surfaced a missing bundle reference for the renamed fixture. Updating Next.js file tracing restored the bundled source and all three healthy reads completed on attempt one. Staged production read the new public GitHub pin, recovered on attempt three and confirmed terminal failure and sample approval persistence. Early Gateway responses failed the numeric policy. The corrected hosted preview returned a live gpt-5-mini response in 13.171 seconds with 600 input and 1716 output tokens. Sales context remained live, the Consulting section displayed a policy substitution, and a reviewed ask was approved. These are observed results from this synthetic test, with operating cost and timing baselines reserved for the pilot.

The promoted version passed a clean production-domain smoke run: 6.908 seconds for recovery with two ITSM retries, 10.518 seconds to the bounded outage result and 0.527 seconds for the healthy case. These are single-run wall-clock observations. Reviewer isolation, unsupported approval rejection and exact citation and approval persistence passed. The identical staged production build completed a live gpt-5-mini draft in 14.465 seconds with 641 input and 2146 output tokens. Its source-based substitution was labeled, and the reviewed brief and original draft survived reload. A separate read-only test loaded an older approval and its exact source snapshot through the revised app without modifying its state file.
