# Product walkthrough

An Accenture Client Account Lead uses Account Brief to prepare an Accenture Managing Director for a meeting with the CIO of Northwind Payments, a fictional client. The walkthrough shows how Vercel can support the handoff across sales, technology consulting and managed services. Open the [workspace](https://accountbriefsapp.vercel.app/strategic-accounts), [customer proposal](CUSTOMER-BRIEF.md) and [evaluation](EVALUATION.md). Request a workspace access code from the project owner if prompted.

| Time | Show and discuss |
|---|---|
| 0:00–1:00 | Open Northwind Payments and identify the Client Account Lead and meeting attendees. Ask who may commit to a delivery date and how the team proceeds if its incident record is unavailable. |
| 1:00–3:00 | Keep the prefilled objective. Select **Incident source recovers after two 503s**, then click **Prepare briefing**. Sales and consulting complete first. Show the incident retry and the blocked draft, then expand **Execution details** when the evidence is sealed. |
| 3:00–5:00 | Click **Generate live draft** or **Use sample draft**. Sample mode has zero model calls. Open the incident citation in the ask and compare it with the consulting estimate. The approved commitment is a validated remediation plan by Friday. The production date remains pending approval. |
| 5:00–7:00 | Edit **Executive ask for approval** to reaffirm the plan and ask for a joint review. Approve, reload and reopen the record. Expand **Original draft before reviewer edit** to compare the two versions and inspect the retained citations. |
| 7:00–9:00 | Connect Vercel Workflows and AI Gateway to independent recovery, source verification and a separate model request. Show how a stakeholder can review the application on a Preview Deployment. Compare application deployment rollback with record reconciliation. |
| 9:00–10:30 | Review measured validation results and the case where a valid quote still accompanies an unsupported claim. Describe the proposed matched pilot. |
| 10:30–12:00 | Discuss account-level access, a designated pilot cohort, canary and rollback. Agree on the pilot owner and the conditions for expanding it. |

**Repeatable scenarios.** Select **All sources available** for a healthy run. Select **Incident source stays unavailable** to illustrate the four-attempt limit. The draft remains unavailable and the previous approved brief remains readable. For additional validation, run the [smoke script](../scripts/smoke-preparation.mjs).

**Example reviewed wording.** Reaffirm the plan by Friday and agree on a joint remediation review. Confirm a production date after Engineering validation and incident-owner approval.
