# One account briefing across sales, consulting and delivery

**Illustrative proposal for Accenture strategic account and enterprise platform leaders**

Accenture describes its work across strategy, consulting, technology integration and managed services. This proposal uses a fictional payments client, synthetic records and a hypothetical internal architecture to evaluate one workflow across those disciplines. [Accenture FY2026 annual report](https://investor.accenture.com/~/media/Files/A/accenture-v4/investors/home/accenture-annual-report-2026.pdf)

## The decision before the client meeting

On December 17, the CEO meets the CIO of Northwind Payments. Sales wants to advance a $4M AI opportunity. Consulting is working through an integration defect and estimates a fix could be feasible next week. Managed Services owns the open incident and faces an $18M renewal. It has approved a validated remediation plan by Friday, December 18. The production date is still pending approval.

A global account partner must translate these separate perspectives into one briefing. Sales owns commercial priorities. Consultants own the technical analysis and its assumptions. The delivery owner controls incident status and approved customer communications. Before the meeting, the team needs to agree on what the CEO should say, what to ask for, and which details belong in the internal pre-read.

**Proposed executive ask.** Acknowledge the incident, reaffirm the remediation plan and agree on a joint review. Establish the conditions for resuming the expansion conversation. Keep the production date pending Engineering validation and approval.

## Where preparation breaks today

The pilot assumes a synchronous briefing utility built within one practice. Preparing an account-level view now depends on systems owned by other teams. A single unavailable record can leave an account partner restarting the run or reconciling missing information manually. We would validate that pain and the ownership model directly with the account team.

```mermaid
flowchart LR
    A[Global account partner] --> U[Practice-owned briefing utility]
    U --> S[CRM: sales priorities]
    U --> N[Engineering notes: implementation risk]
    U --> I[ITSM: incident and approved communication]
    U --> M[Direct model call]
    U --> H[Manual reconciliation and review]
    H --> E[Executive]
```

## Pilot architecture

```mermaid
flowchart LR
    A[Account partner] --> APP[Next.js on Vercel]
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
    APP --> R[Account partner review]
    R --> CEO[CEO pre-read]
```

| Vercel choice | Reason | Tradeoff |
|---|---|---|
| Next.js on Vercel | One workspace for preparation, source inspection and approval. The build can prerender the loading shell while protected data loads per request. | The shell carries no account data. Every evidence or approval request checks access. |
| Workflows | Separate durable source reads preserve completed work while a transient service failure retries. | Retries are bounded. Missing required evidence leads to an incomplete run and a manual recovery decision. |
| AI SDK | Structured draft keeps the three roles and executive ask distinct and supports exact-quote verification. | A valid quote can still support a misleading conclusion. A human approves the document. |
| AI Gateway | Configurable routing to approved models and a single access path. | Model access and data policies must be validated. Generation can restart using the same sealed snapshot. |

The production proposal keeps account and incident ownership in the CRM and ITSM systems, technical evidence in the existing engineering system, and employee identity in the corporate IdP. An existing customer integration tier would enforce source-level and client-account authorization. The demo uses a pinned synthetic GitHub note when configured, a separate HTTP service representing CRM and ITSM, and reviewer-scoped synthetic runs. Local mode reads a bundled engineering fixture. Public company context and synthetic demo data are the only inputs.

## Pilot and rollout

Ask for a four-week pilot on one strategic account with an account sponsor, a platform owner and a delivery reviewer.

1. Deploy a preview with synthetic records and run the source, authorization, recovery and review checks.
2. Validate access boundaries, approved data fields, permitted model locations, retention and the source authority matrix with Security and service owners.
3. Canary with a designated account team. Compare matched briefings with the current process and keep executive distribution under human control.
4. Expand after review. Track elapsed time to an approved brief, manual restarts, missing evidence, correction rate and unsupported commitments. Propose a 50% lower median preparation time as a pilot target after establishing the baseline.
5. Halt on unauthorized access, an evidence-gate bypass or an unsupported approved commitment. Restore the known-good deployment or the existing briefing process. Reconcile in-flight runs and persisted records separately because a code rollback does not reverse database state.

Evaluate whether the integration and governance patterns are worth reusing for other practices after the pilot. Client-facing deployments would have their own approval and isolation requirements.

## Risks, demo and validation

- If the incident service stays unavailable, the account partner contacts its owner. Earlier approved briefs remain readable with their original timestamps and evidence.
- The mock simulates the service outcomes. Verify production tenancy, permissions, network location and regional processing end to end before using customer data.
- The current data layout uses a locked demo row. Production requires per-account authorization, an explicit retention policy and indexing and capacity evaluation.
- The exact-match check covers citation integrity. Human review covers source authority and whether an inference follows from the record. See [observed evaluation results](EVALUATION.md).
- Implementation was AI-assisted with Codex. The review path combines executable checks, a local production-build smoke test and an explicit semantic review rubric. The visible source retry and blocked-draft state make the failure actionable. The Gateway credential and provider checks need their own deployment verification.

[Hosted workspace](https://accountbriefsapp.vercel.app/strategic-accounts) · [Setup](../README.md) · [Product walkthrough](DEMO.md)
