# Architecture

Account Brief is a reference application for reconciling commercial, technical, and delivery records before executive account meetings. Its Accenture and NoahBankLLC scenario uses fictional account data.

```mermaid
flowchart LR
    UI[Next.js workspace] --> API[Preparation API]
    API --> WF[Vercel Workflows]
    WF --> GH[GitHub pinned Markdown]
    WF --> CONNECT[Vercel Connect]
    WF --> HTTP[Authenticated HTTPS fixture API]
    HTTP --> CRM[Opportunity fixture]
    HTTP --> ITSM[Incident fixture]
    WF --> DB[(Postgres)]
    UI --> DRAFT[Draft API]
    DRAFT --> DB
    DRAFT --> AI[AI SDK / AI Gateway]
    UI --> APPROVE[Approval API]
    APPROVE --> DB
```

## Data and execution

- The main app exposes server-side preparation and drafting endpoints. The browser polls fresh preparation status, then streams a draft using AI SDK once the evidence is available.
- The workflow fetches the engineering note at an immutable Git revision, then reads the opportunity and incident records from a separate mock service. For the hosted fixture API, the source step requests an app-mode API key from a project-linked Vercel Connect connector. The credential stays inside the step. Each read is a distinct step. Transient failures retry within a bounded policy. A persistent failure prevents preparation from becoming ready.
- Postgres stores run status, evidence snapshots, drafts, and approvals. Local development uses a file-backed store and the bundled consulting note.
- The model summarizes sales and consulting records. The application assigns citations and controls the proposed executive ask using the incident record. The reviewer must choose an allowed action to approve.
- The Next.js route has a partially prerendered shell. Access is checked at request time and the workspace fetches scoped run state without shared caching.

## Boundaries

The fixture API simulates CRM and ITSM. GitHub reads are real in hosted production. This implementation uses a shared access code and browser-scoped synthetic reviewer history. Vercel Passport is a candidate for corporate sign-in. The app would still need record-level authorization. An enterprise deployment would require a customer-approved identity and entitlement model, source permissions, retention and region decisions, network and credential management, and defined support ownership. Numeric and citation validation cannot by itself establish semantic correctness; human review remains necessary.

See [configuration](../README.md) and [validation](VALIDATION.md).
