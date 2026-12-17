# One account briefing across sales, consulting and delivery

**Proposal for Accenture Enterprise Applications and Sales Enablement leadership**

Accenture describes its work across strategy, consulting, technology integration and managed services. This proposal uses a fictional payments client, synthetic records and a hypothetical internal architecture to evaluate one workflow across those disciplines. [Accenture FY2026 annual report](https://investor.accenture.com/~/media/Files/A/accenture-v4/investors/home/accenture-annual-report-2026.pdf)

## The pilot decision

Sponsor a four-week pilot to evaluate Vercel for an AI-enabled internal application. Enterprise Applications would own the technical evaluation. Sales Enablement and a Financial Services Client Account Lead would measure whether the application improves preparation across practices. The CIO would use the results to decide whether to sponsor a broader rollout. These roles and the current environment are discovery assumptions.

## The decision before the client meeting

On December 17, an Accenture Managing Director meets the CIO of Northwind Payments. Sales wants to advance a $4M AI opportunity. Consulting is working through an integration defect and estimates a fix could be feasible next week. Managed Services owns the open incident and faces an $18M renewal. It has approved a validated remediation plan by Friday, December 18. The production date is still pending approval.

An Accenture Client Account Lead must translate these separate perspectives into one briefing. Sales owns commercial priorities. Consultants own the technical analysis and its assumptions. The delivery owner controls incident status and approved customer communications. Before the meeting, the team needs to agree on what the Managing Director should say, what to ask for, and which details belong in the internal pre-read.

**Proposed executive ask.** Acknowledge the incident, reaffirm the remediation plan and agree on a joint review. Establish the conditions for resuming the expansion conversation. Keep the production date pending Engineering validation and approval.

## Where preparation breaks today

The pilot assumes a synchronous briefing utility built within one practice. Preparing an account-level view now depends on systems owned by other teams. A single unavailable record can leave an Client Account Lead restarting the run or reconciling missing information manually. We would validate that pain and the ownership model directly with the account team.

```mermaid
flowchart LR
    A[Global Client Account Lead] --> U[Practice-owned briefing utility]
    U --> S[CRM: sales priorities]
    U --> N[Engineering notes: implementation risk]
    U --> I[ITSM: incident and approved communication]
    U --> M[Direct model call]
    U --> H[Manual reconciliation and review]
    H --> E[Accenture Managing Director]
```

## Pilot architecture

```mermaid
flowchart LR
    A[Client Account Lead] --> APP[Next.js on Vercel]
    APP --> W[Vercel Workflows]
    W --> G[GitHub: revision-pinned consulting note]
    W --> E[Enterprise integration API]
    E --> C[CRM opportunity]
    E --> I[ITSM incident]
    W --> P[(Postgres: sealed evidence and run state)]
    APP --> P
    APP --> SDK[AI SDK structured draft]
    SDK --> GW[Vercel AI Gateway]
    GW --> M[Approved model]
    APP --> R[Client Account Lead review]
    R --> MD[Managing Director pre-read]
```

| Vercel choice | Reason | Tradeoff |
|---|---|---|
| Next.js on Vercel | One workspace for preparation, source inspection and approval. The build can prerender the loading shell while protected data loads per request. | The shell carries no account data. Every evidence or approval request checks access. |
| Workflows | Separate durable source reads preserve completed work while a transient service failure retries. | Retries are bounded. Missing required evidence leads to an incomplete run and a manual recovery decision. |
| AI SDK | Structured draft keeps the three roles and executive ask distinct and supports exact-quote verification. | A valid quote can still support a misleading conclusion. A human approves the document. |
| AI Gateway | Configurable routing to approved models and a single access path. | Model access and data policies must be validated. Generation can restart using the same sealed snapshot. |

The production proposal keeps account and incident ownership in the CRM and ITSM systems, technical evidence in the existing engineering system, and employee identity in the corporate IdP. An existing customer integration tier would enforce source-level and client-account authorization. The demo uses a pinned synthetic GitHub note when configured, a separate HTTP service representing CRM and ITSM, and reviewer-scoped synthetic runs. Local mode reads a bundled engineering fixture. Public company context and synthetic demo data are the only inputs.

## What Vercel changes

The existing CRM, engineering and ITSM systems remain authoritative. Vercel runs the web workspace, the source collection and the model call. A live trace lets the platform owner see that an ITSM failure retried independently while sales and consulting stayed complete. AI Gateway supplies the model access path and the app checks citations before review. A Preview Deployment gives Sales Enablement and delivery leads a URL to review changes before rollout.

Compare this architecture with the incumbent workflow on operator ownership, integration effort, data policy and cost per completed brief. Use the same recoverable and sustained outage cases for both.

## Pilot and rollout

Ask for a four-week pilot on one strategic account with a Sales Enablement sponsor, an Enterprise Applications owner, a Client Account Lead and a delivery reviewer.

1. Deploy a preview with synthetic records and run the source, authorization, recovery and review checks.
2. Validate access boundaries, approved data fields, permitted model locations, retention and the source authority matrix with Security and service owners.
3. Canary with a designated account team. Compare matched briefings with the current process and keep executive distribution under human control.
4. Expand after review. Track elapsed time to an approved brief, manual restarts, missing evidence, correction rate and unsupported commitments. Propose a 50% lower median preparation time as a pilot target after establishing the baseline.
5. Halt on unauthorized access, an evidence-gate bypass or an unsupported approved commitment. Restore the known-good deployment or the existing briefing process. Reconcile in-flight runs and persisted records separately because a code rollback does not reverse database state.

| Measure | Proposed pilot criterion |
|---|---|
| Elapsed time to an approved brief | Target 50% lower median across matched cases after establishing the baseline. |
| Source traceability | Every material factual claim links to its supporting source. Review whether the source supports the claim. |
| Customer commitments | Zero unapproved commitments in sampled approved briefs. |
| Transient source failure | Zero operator restarts for the agreed failure case. Verify persistent failures remain visible and block approval. |
| Delivery and operating cost | Time a representative app change from request to stakeholder preview. Record platform spend, model cost per completed brief and operator time. |

For sizing, assume 20 briefs per month, 90 minutes of staff time per brief and 45 minutes with the workflow. That would free 15 staff hours monthly. At an illustrative loaded cost of $150 per hour, that is $2,250 in monthly capacity before platform, model, integration and support costs. The pilot should replace each assumption with observed figures. Treat the result as capacity for other work.

Evaluate whether the integration and governance patterns are worth reusing for other practices after the pilot. Client-facing deployments would have their own approval and isolation requirements.

## Risks, demo and validation

- If the incident service stays unavailable, the Client Account Lead contacts its owner. Earlier approved briefs remain readable with their original timestamps and evidence.
- The mock simulates the service outcomes. Verify production tenancy, permissions, network location and regional processing end to end before using customer data.
- The current data layout uses a locked demo row. Production requires per-account authorization, an explicit retention policy and indexing and capacity evaluation.
- The exact-match check covers citation integrity. Human review covers source authority and whether an inference follows from the record. See [observed evaluation results](EVALUATION.md).
- Implementation was AI-assisted with Codex. The review path combines executable checks, a local production-build smoke test and an explicit semantic review rubric. The visible source retry and blocked-draft state make the failure actionable. A hosted run exercised model access through AI Gateway. Model fallback and production policy validation remain pilot work.

[Hosted workspace](https://accountbriefsapp.vercel.app/strategic-accounts) · [Setup](../README.md) · [Product walkthrough](DEMO.md)
