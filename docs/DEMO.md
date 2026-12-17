# Platform walkthrough

Open the [NoahBankLLC exercise](https://accountbriefsapp.vercel.app/strategic-accounts). Obtain the access code privately if prompted. All examples use synthetic data.

| Show | What to verify |
|---|---|
| In **New briefing**, keep the objective. Open **Demo scenarios**, choose **Temporary outage · recover on third try** and click **Create briefing**. | Workflows collects two sources, then independently retries ITSM. Drafting remains gated until all sources are sealed. Open **Execution details** for the run ID. |
| Keep the page open. Drafting starts automatically after the third record arrives. | AI SDK streams unverified consulting text. The application attaches the Sales and Consulting citations and labels any substitution for an unsupported number. The app constructs delivery and the executive ask from the incident policy and offers a bounded action to the reviewer. |
| Open the Consulting citation and **INC-8822**. | The estimate is a conditional fix next week. The authorized commitment is a Friday remediation plan. The incident record does not authorize a production date. |
| Choose **Joint review and expansion follow-up**, then **Approve briefing** and reload. | The approved ask persists beside the proposed ask and original snapshot. |
| Select **New briefing**, open **Demo scenarios**, choose **Extended outage · block the briefing** and click **Create briefing**. | The fourth attempt ends incomplete. Fresh drafting and approval stay blocked. The prior approved brief remains available under **Previous briefings**. |
| Compare the previous deployment with the review preview. | See the revised meeting, review controls and release path. Agree how to measure engineering effort and time to stakeholder review against an incumbent implementation. |

Normal operation is the default. A simulation applies once. If you leave during collection, return through **Previous briefings** and select **Continue drafting** once all records arrive. Reopening an existing draft does not call a model. If generation fails, **Draft from records without AI** uses a template with the same citation and approval checks. Local mode without a model uses that template automatically.

For structured verification, run the [smoke script](../scripts/smoke-preparation.mjs) with the mock and app running. [Evaluation](EVALUATION.md) · [Customer proposal](CUSTOMER-BRIEF.md)
