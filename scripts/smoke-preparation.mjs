import assert from 'node:assert/strict';
import { setTimeout } from 'node:timers/promises';

const base = new URL(process.env.APP_URL || 'http://127.0.0.1:4100');
let cookie = '';
async function call(path, body, session = cookie) {
  const response = await fetch(new URL(path, base), {
    redirect: 'manual',
    method: body ? 'POST' : 'GET',
    headers: { Origin: base.origin, Cookie: session, 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body), signal: AbortSignal.timeout(60000),
  });
  for (const value of response.headers.getSetCookie()) {
    const pair = value.split(';')[0];
    cookie = [cookie, pair].filter(Boolean).join('; ');
  }
  return response;
}

const page = await call('/');
assert.equal(page.status, 307);
assert.equal(page.headers.get('location'), '/strategic-accounts');
if (process.env.DEMO_ACCESS_SECRET) {
  assert.equal((await call('/api/preparations')).status, 401);
  assert.equal((await call('/api/session', { secret: process.env.DEMO_ACCESS_SECRET })).status, 200);
}

async function start(scenario) {
  const created = await call('/api/preparations', { action: 'start', scenario });
  assert.equal(created.status, 202, await created.clone().text());
  return created.json();
}

async function finish(id) {
  const started = Date.now();
  let sawRetry = false;
  for (let index = 0; index < 200; index++) {
    const response = await call('/api/preparations');
    assert.equal(response.status, 200);
    const run = (await response.json()).runs.find(item => item.id === id);
    if (run?.sources.incident.status === 'retrying') {
      sawRetry = true;
      assert.equal(run.sources.incident.httpStatus, 503);
      assert.equal(run.sources.engineering.status, 'ready');
      assert.equal(run.sources.opportunity.status, 'ready');
    }
    if (run && run.status !== 'collecting') {
      console.log(JSON.stringify({
        scenario: run.scenario, elapsedMs: Date.now() - started, workflowId: run.workflowId,
        state: run.status, sawRetry, attempts: Object.fromEntries(
          Object.entries(run.sources).map(([source, value]) => [source, value.attempt]),
        ),
      }));
      return run;
    }
    await setTimeout(300);
  }
  assert.fail('Workflow did not finish within one minute.');
}

const workspace = await call('/strategic-accounts');
assert.equal(workspace.status, 200);
for (const role of ['Accenture Client Account Lead', 'Accenture Managing Director', 'NoahBankLLC CIO']) {
  assert.match(await workspace.clone().text(), new RegExp(role));
}

const active = await start('recoverable');
assert.match(active.objective, /Accenture Managing Director.*NoahBankLLC CIO/);
const duplicate = await start('recoverable');
assert.equal(duplicate.id, active.id);
let reply = await call('/api/preparations/draft', { id: active.id, mode: 'sample' });
assert.equal(reply.status, 409);
const recovered = await finish(active.id);
assert.equal(recovered.status, 'ready', recovered.error);
assert.equal(recovered.sources.engineering.attempt, 1);
assert.equal(recovered.sources.opportunity.attempt, 1);
assert.equal(recovered.sources.incident.attempt, 3);
assert.equal(recovered.snapshot.length, 3);
assert.match(recovered.snapshot.find(record => record.source === 'engineering').body, /NoahBankLLC/);
if (process.env.EXPECT_PIN) {
  const engineering = recovered.snapshot.find(record => record.source === 'engineering');
  assert.equal(recovered.sources.engineering.transport, 'GitHub API');
  assert.equal(engineering.revision, process.env.EXPECT_PIN);
  assert.match(engineering.url, /fixtures\/noah-bank-llc\/engineering\.md$/);
}
reply = await call('/api/preparations/draft', { id: active.id, mode: 'sample' });
assert.equal(reply.status, 200);
const events = (await reply.text()).trim().split('\n').map(line => JSON.parse(line));
const draft = events.find(event => event.event === 'complete')?.data?.draft;
assert.ok(draft);
assert.match(draft.content.delivery.text, /plan by Friday/);
assert.equal(draft.mode, 'sample');
const unsafe = await call('/api/preparations', {
  action: 'approve', id: active.id, draftId: draft.id, reviewedAsk: 'Ask the CIO to approve the delivery date now.',
});
assert.equal(unsafe.status, 400);
const reviewedAsk = 'Reaffirm the Friday remediation plan and ask the CIO to agree to a joint remediation review. Agree when to revisit expansion. Defer any production delivery date.';
reply = await call('/api/preparations', { action: 'approve', id: active.id, draftId: draft.id, reviewFocus: 'review-and-expansion' });
assert.equal(reply.status, 200);
const approved = await reply.json();
assert.ok(approved.approvedAt);
assert.equal(approved.approvedAsk, reviewedAsk);
assert.deepEqual(approved.draft, draft);
assert.deepEqual(approved.snapshot, recovered.snapshot);
assert.equal((await call('/api/preparations/draft', { id: active.id, mode: 'sample' })).status, 409);

const otherSession = cookie.split('; ').filter(pair => !pair.startsWith('ab-reviewer=')).join('; ');
const isolated = await call('/api/preparations', undefined, otherSession);
assert.equal(isolated.status, 200);
assert.equal((await isolated.json()).runs.length, 0);
assert.equal((await call('/api/preparations/draft', { id: active.id, mode: 'sample' }, otherSession)).status, 409);
const persistent = await start('persistent');
const blocked = await finish(persistent.id);
assert.equal(blocked.status, 'incomplete');
assert.equal(blocked.sources.incident.attempt, 4);
assert.equal((await call('/api/preparations/draft', { id: blocked.id, mode: 'sample' })).status, 409);
assert.equal((await call('/api/preparations', { action: 'approve', id: blocked.id, draftId: draft.id })).status, 400);
const healthy = await finish((await start('healthy')).id);
assert.equal(healthy.status, 'ready');
assert.equal(healthy.sources.incident.attempt, 1);
const restored = (await (await call('/api/preparations')).json()).runs.find(run => run.id === active.id);
assert.equal(restored.approvedAt, approved.approvedAt);
assert.equal(restored.approvedAsk, reviewedAsk);
assert.deepEqual(restored.snapshot, recovered.snapshot);
if (process.env.TEST_LIVE === '1') {
  let live;
  for (let attempt = 0; attempt < 2 && !live; attempt++) {
    const response = await call('/api/preparations/draft', { id: healthy.id, mode: 'gateway' });
    assert.equal(response.status, 200);
    const events = (await response.text()).trim().split('\n').map(line => JSON.parse(line));
    live = events.find(event => event.event === 'complete')?.data?.draft;
    if (!live) console.log(JSON.stringify({ liveAttempt: attempt + 1, result: 'rejected' }));
  }
  assert.equal(live?.mode, 'gateway');
  assert.match(live.content.executiveAsk.text, /Defer any production delivery date/);
  console.log(JSON.stringify({ model: live.model, inputTokens: live.inputTokens, outputTokens: live.outputTokens,
    durationMs: live.durationMs, workflowId: healthy.workflowId }));
}
console.log('Passed recovery, gate, policy review, reviewer isolation, terminal outage and persistence.');
