import { randomUUID } from 'node:crypto';
import { start } from 'workflow/api';
import { z } from 'zod';
import { authorized, body, failure, guard } from '@/lib/access';
import { defaultReviewFocus, newPreparation, objective, ownedPreparation, policyReviewedAsk, reviewFocus, scenarioNames } from '@/lib/preparation';
import { reviewerIdentity } from '@/lib/preparation-access';
import { mutate, readState } from '@/lib/store';
import { prepareAccount } from '@/workflows/prepare-account';

const inputSchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('start'), scenario: z.enum(scenarioNames), objective: z.string().trim().min(8).max(600).default(objective) }),
  z.object({ action: z.literal('approve'), id: z.uuid(), draftId: z.uuid(), reviewFocus: reviewFocus.optional(), reviewedAsk: z.never().optional() }).strict(),
]);
const headers = { 'Cache-Control': 'no-store' };

export async function GET() {
  if (!await authorized()) return Response.json({ error: 'Unlock the demo first.' }, { status: 401, headers });
  try {
    const reviewer = await reviewerIdentity();
    const state = reviewer ? await readState() : undefined;
    const runs = Object.values(state?.preparations ?? {}).filter(run => run.reviewer === reviewer).reverse();
    return Response.json({ runs }, { headers });
  } catch (error) {
    return failure(error);
  }
}

export async function POST(request: Request) {
  try {
    await guard(request);
    const input = inputSchema.parse(await body(request));
    const reviewer = (await reviewerIdentity(true))!;
    if (input.action === 'approve') {
      const result = await mutate(state => {
        const run = ownedPreparation(state.preparations, input.id, reviewer);
        if (!run || run.status !== 'ready' || !run.snapshot || run.draft?.id !== input.draftId) {
          throw new Error('Review the current draft with complete evidence before approving.');
        }
        if (!run.approvedAt) {
          // Resolve the selected wording against sealed evidence on the server.
          run.approvedAsk = policyReviewedAsk(run.snapshot, input.reviewFocus ?? defaultReviewFocus);
          run.approvedAt = new Date().toISOString();
        }
        return run;
      });
      return Response.json(result, { headers });
    }

    const result = await mutate(state => {
      const runs = state.preparations ??= {};
      const prior = Object.values(runs).find(run => run.reviewer === reviewer && run.status === 'collecting');
      if (prior && Date.now() - Date.parse(prior.createdAt) < 300_000) return { run: prior, created: false };
      if (prior) {
        prior.status = 'incomplete';
        prior.error = 'Preparation timed out. Start another run to try again.';
      }
      // Keep hosted demo storage and the number of externally triggered jobs bounded.
      if (Object.values(runs).filter(run => Date.now() - Date.parse(run.createdAt) < 86400_000).length >= 100) {
        throw new Error('The daily preparation limit has been reached.');
      }
      const run = newPreparation(randomUUID(), reviewer, input.scenario, input.objective);
      runs[run.id] = run;
      return { run, created: true };
    });
    if (!result.created) return Response.json(result.run, { status: 202, headers });
    try {
      const workflow = await start(prepareAccount, [result.run.id, input.scenario]);
      const run = await mutate(state => {
        const stored = state.preparations![result.run.id];
        stored.workflowId = workflow.runId;
        return stored;
      });
      return Response.json(run, { status: 202, headers });
    } catch {
      await mutate(state => {
        const run = state.preparations?.[result.run.id];
        if (run?.status === 'collecting') {
          run.status = 'incomplete';
          run.error = 'The preparation workflow did not start. Try again.';
        }
      });
      throw new Error('Could not start evidence collection.');
    }
  } catch (error) {
    return failure(error);
  }
}
