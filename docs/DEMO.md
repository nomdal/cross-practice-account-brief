# Platform walkthrough

Open the [NoahBankLLC exercise](https://accountbriefsapp.vercel.app/strategic-accounts). Obtain the demo access secret privately if prompted. All examples use synthetic data.

| Show | What to verify |
|---|---|
| Keep the prefilled meeting objective. Select **Incident source recovers after two 503s** and click **Prepare briefing**. | Workflows collects two sources, then independently retries ITSM. Drafting remains gated until all sources are sealed. Open **Execution details** for the run ID. |
| Choose **Generate live draft** when enabled. | AI SDK streams unverified consulting text. The application attaches the Sales and Consulting citations and labels any substitution for an unsupported number. The app constructs delivery and the executive ask from the incident policy and offers a bounded action to the reviewer. |
| Open the Consulting citation and **INC-8822**. | The estimate is a conditional fix next week. The authorized commitment is a Friday remediation plan. The incident record does not authorize a production date. |
| Choose **Joint review and expansion follow-up**, then **Approve briefing** and reload. | The approved ask persists beside the proposed ask and original snapshot. |
| Choose **Incident source stays unavailable** and run it again. | The fourth attempt ends incomplete. Fresh drafting and approval stay blocked. The prior approved brief remains available from history. |
| Compare the previous deployment with the review preview. | See the revised meeting, review controls and release path. Agree how to measure engineering effort and time to stakeholder review against an incumbent implementation. |

The deterministic **Use sample draft** option makes zero model calls and retains the same policy and evidence checks. Healthy fixture inputs are the prefilled objective and **All sources available**. For structured verification, run the [smoke script](../scripts/smoke-preparation.mjs) with the mock and app running. [Evaluation](EVALUATION.md) · [Customer proposal](CUSTOMER-BRIEF.md)
