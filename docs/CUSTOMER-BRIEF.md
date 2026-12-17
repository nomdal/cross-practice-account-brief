# Vercel platform evaluation for Accenture

**Decision requested**  
Sponsor a four-week evaluation of Vercel for taking AI-assisted prototypes into supported enterprise applications. Begin with one Financial Services account team and one Enterprise Applications owner. Use the evaluation to decide whether to standardize the delivery approach for more internal tools and client engagements. [One-page summary](EXECUTIVE-SUMMARY.md)

## The problem and the existing workflow

A Client Account Lead preparing an executive meeting typically needs the CRM perspective, the engineering estimate, and the commitment approved by delivery. In this fictional exercise, an Accenture Managing Director meets the CIO of NoahBankLLC. Sales wants to advance a $4M AI opportunity ahead of an $18M managed-services renewal. Consulting estimates a fix could be feasible next week. Managed Services has approved a validated remediation plan by Friday, December 18, 2026. All account details and Accenture’s proposed technology stack are synthetic.

An off-the-shelf meeting brief may already cover most preparation. Microsoft 365 Copilot’s Sales agent combines CRM context, recent communications and AI insights. Confirm actual entitlement, requirements and available extension points before deciding whether to build. We assume a practice has also prototyped a narrow cross-system workflow. In the exercise, that prototype reads several APIs synchronously and calls a model directly. If the incident source fails late, the account team reconciles the gap by hand and the support team has to work out what ran. Across many bespoke tools, teams also repeat release, retry and observability work. These are discovery hypotheses for the pilot. [Microsoft Sales agent](https://learn.microsoft.com/microsoft-sales-copilot/use-sales-chat)

| Discovery question | Decision it informs |
|---|---|
| Can the incumbent handle the delivery approval policy using supported configuration? | Keep or extend it if it meets the requirement and the economics work. |
| Which platform tasks do developers repeat across practices, and who gets paged? | Select a workload with measurable delivery and support friction. |
| What expense can Procurement remove at renewal? | Treat licensed-feature substitution as cash savings only after confirmation. |

## Current and proposed boundaries

```mermaid
flowchart LR
    A[Account team] --> B[Meeting prep in incumbent tooling]
    A --> P[Practice prototype]
    P --> I[Existing integration tier]
    P --> M[Direct model call]
    I --> R[CRM, engineering and ITSM]
    P --> H[Manual reconciliation and review]
```

Vercel’s primary role is **Connect**. It would run the web app, release path and workflow that reads existing systems. AI Gateway and AI SDK augment draft generation. CRM, incident policy, engineering revisions, corporate identity and approved providers stay with their owners. Accenture keeps its integration tier and can use it to enforce per-account source permissions. Source changes and customer communications remain in their respective systems.

```mermaid
flowchart LR
    U[Client Account Lead] --> WEB[Next.js on Vercel]
    WEB --> W[Vercel Workflows]
    W --> G[GitHub pinned synthetic note]
    W --> M[HTTPS mock of CRM and ITSM]
    W --> P[(Postgres)]
    WEB --> P
    WEB --> AI[AI SDK and AI Gateway]
    AI --> MD[Configured model]
    WEB --> H[Policy-controlled wording and human review]
```

In the running demo, server-side steps fetch a commit-pinned public note and a separate HTTPS mock using a scoped bearer token. Workflow state and the application snapshot have different roles. The snapshot and authorization state live in Postgres. The draft endpoint sends a sealed synthetic snapshot and meeting objective to the configured model through AI Gateway. The browser receives source text, run status, draft fragments and approved outcomes after unlocking. In an enterprise pilot, confirm identity, entitlements and network paths for both runtime and Workflow steps. Review data placement, retention, telemetry, credentials and model processing before any client data is enabled.

## What the delivery team can verify

| Capability | Evidence and tradeoff |
|---|---|
| Git and Preview Deployments | Compare a stakeholder change and its isolated review URL with the previous production build. Record real lead time and human effort. Validate access and isolation before involving a client. |
| Vercel Workflows | ITSM returns two 503s and succeeds on attempt three while GitHub and CRM each execute once. A sustained outage ends on attempt four and blocks new drafting or approval. Earlier approved briefs remain visible. Teams still design retries and concurrency. |
| Next.js | The build emits a partially prerendered shell. Suspense covers request-time access checks. Run status is request-time data and browser polling bypasses shared caching. The draft stream is a separate request. |
| AI SDK and AI Gateway | Live structured summaries with application-assigned citations. An unsupported number triggers a labeled source-based substitution for the affected summary. Allowed actions, delivery commitment and reviewer options are enforced in code. Token counts and duration are available on a successful live response. Exact quotes and numeric checks leave reasoning for human review. Model fallback and cost require separate validation. |

See the [walkthrough](DEMO.md) and [verification record](EVALUATION.md). [Vercel Workflows](https://vercel.com/docs/workflows) · [Preview Deployments](https://vercel.com/docs/deployments/environments) · [AI Gateway](https://vercel.com/ai-gateway)

## Build, buy or extend

| Route | Evaluate |
|---|---|
| Extend the meeting-prep product | Check policy coverage, access to authoritative records, support model and marginal license cost. |
| Build on the incumbent cloud | Price equivalent hosting, workflow, model integration, review environments, incident support and operating ownership. Reuse existing controls and tooling where they already fit. |
| Build on Vercel | Test whether a reviewed preview and recoverable workflow take fewer engineering hours at comparable reliability, governance and cost. Include platform spend, client isolation and portability. |

Illustrative break-even. Assume $12,000 to build, migrate and complete security review. Assume $500 per month for hosting and inference plus $500 for maintenance and support. An avoidable $2,000 monthly expense yields $1,000 monthly net cash savings and a 12-month payback. At zero avoidable license or integration expense, this scenario adds $1,000 monthly cash cost. Track staff capacity separately. Replace every number with Procurement and pilot data.

## Four-week evaluation and release

Use the same change request and outage on both implementations. Capture elapsed time and engineer hours to a reviewed preview, deployment lead time, manual interventions, time to diagnose, cost per approved run including retries and ownership after handoff. Independently track briefing preparation time, corrections and unauthorized commitments. Agree go or no-go in advance. Example pilot thresholds are 30% fewer engineering hours to preview, zero operator restarts in the defined transient failure, zero unauthorized delivery commitments and a jointly agreed cost ceiling. These are evaluation targets.

Start in a protected preview with synthetic records. Validate behavior, permissions, release and data rollback. Run a small cohort with an application owner, delivery policy owner and an escalation contact. Cut over after approval. Roll back code to the known-good deployment if gates fail. Keep schema compatible during rollout, identify in-flight workflows and reconcile persisted records independently. Consider Rolling Releases only after confirming plan and operational fit. [Promotion and rollback](https://vercel.com/docs/deployments/promoting-a-deployment) · [Rolling Releases](https://vercel.com/docs/rolling-releases)

For client delivery, adapt the pattern for a bank’s incident communications workflow. Reuse the preview process, independent source reads, approval boundary and recovery tests. Establish a separate client-owned deployment, identity, data store, model policy, operational ownership and cost allocation. Compare the time and effort to deliver the first client-reviewed change. This is a proposed reuse case.

## Scope, risk and handoff

The demo uses a shared synthetic access secret and reviewer-scoped runs. Production requirements include worker and user identity, entitlements, an approved private or public integration path, region and retention review, least privilege and an on-call owner. Exact-quote validation cannot verify entailment. The scenario-specific approved wording follows recognized incident lines. Changing the incident schema or policy requires review. The JSON demo store and sequential source reads are deliberate scope choices. Validate scale and processing locations on the pilot topology. [Vercel guidance on governing internal tooling](https://vercel.com/i/how-enterprises-build-and-govern-internal-tooling)

Development was AI-assisted. The repository exposes decision comments, deterministic tests, a smoke runner, explicit sample mode and documented live observations.

[Open demo](https://accountbriefsapp.vercel.app/strategic-accounts) · [Source](https://github.com/nomdal/cross-practice-account-brief) · [Setup and sample scenarios](../README.md)
