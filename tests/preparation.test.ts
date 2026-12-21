import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { responseFor } from '../mock-enterprise/records.mjs';
import { newPreparation, ownedPreparation, readyForDraft, sampleDraft, sealEvidence, sourceRecord, validateDraft } from '../lib/preparation';

async function snapshot() {
  const records = await Promise.all(['opportunity', 'incident'].map(async source =>
    sourceRecord.parse(await responseFor(source, { account: 'northwind', scenario: 'healthy', attempt: '1' }).json())));
  return sealEvidence([...records, sourceRecord.parse({
    account: 'northwind', source: 'engineering', title: 'Integration validation', recordId: 'engineering.md',
    revision: 'aaa', asOf: '2026-12-16T16:00:00Z', body: readFileSync('fixtures/northwind/engineering.md', 'utf8'),
  })]);
}

test('recoverable incident fails twice while commercial data is available', () => {
  for (const attempt of ['1', '2', '3', '4']) {
    const query = { account: 'northwind', scenario: 'recoverable', attempt };
    assert.equal(responseFor('incident', query).status, Number(attempt) <= 2 ? 503 : 200);
    assert.equal(responseFor('opportunity', query).status, 200);
    assert.equal(responseFor('incident', { ...query, scenario: 'persistent' }).status, 503);
  }
});

test('the evidence gate rejects duplicates and blocks incomplete or approved runs', async () => {
  const complete = await snapshot();
  assert.throws(() => sealEvidence(complete.filter(item => item.source !== 'incident')));
  assert.throws(() => sealEvidence([complete[0], complete[0], complete[2]]));
  const run = newPreparation('id', 'alice', 'persistent', 'Review the escalation');
  assert.equal(readyForDraft(run), false);
  assert.equal(ownedPreparation({ id: run }, 'id', 'other'), undefined);
  run.status = 'ready';
  run.snapshot = complete;
  assert.equal(readyForDraft(run), true);
  run.approvedAt = '2026-12-16T18:00:00Z';
  assert.equal(readyForDraft(run), false);
});

test('the sample distinguishes the Friday plan from the unapproved production date', async () => {
  const records = await snapshot();
  const draft = sampleDraft(records);
  assert.match(draft.sales.text, /\$4M/);
  assert.doesNotMatch(draft.executiveAsk.text, /\$\d/);
  assert.match(draft.delivery.text, /plan by Friday/);
  assert.match(draft.consulting.text, /estimates a fix next week/);
  assert.match(draft.executiveAsk.text, /Defer any delivery date/);
  assert.ok(draft.executiveAsk.evidence.some(item => item.source === 'incident'));
});

test('the citation gate rejects fabricated quotes and wrong source authority', async () => {
  const records = await snapshot();
  const draft = sampleDraft(records);
  assert.throws(() => validateDraft({ ...draft, delivery: {
    text: draft.delivery.text, evidence: [{ source: 'incident', quote: 'Approved release next week.' }],
  } }, records), /quotation/);
  assert.throws(() => validateDraft({ ...draft, delivery: draft.consulting }, records), /required source/);
});

test('a genuine quote can still accompany an unsupported claim, requiring a human review', async () => {
  const records = await snapshot();
  const draft = sampleDraft(records);
  const misleading = { ...draft, executiveAsk: { ...draft.executiveAsk, text: 'Promise the production fix next week.' } };
  assert.equal(validateDraft(misleading, records).executiveAsk.text, misleading.executiveAsk.text);
  assert.match(misleading.executiveAsk.evidence[1].quote, /No date has been approved/);
});
