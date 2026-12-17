'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { ArrowRight, ArrowUpRight, Check, CircleAlert, Layers3, LockKeyhole, RefreshCw, ShieldCheck } from 'lucide-react';
import { accountName, briefOwner, briefingRecipient, clientParticipant, defaultReviewFocus, labels, objective, reviewOptions, sectionLabels, sourceNames, type DraftContent, type Preparation, type ReviewFocus, type Scenario } from '@/lib/preparation';

async function post(path: string, input: object) {
  const response = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input) });
  if (!response.ok) throw new Error((await response.json()).error || 'The request failed.');
  return response;
}

function Unlock() {
  const [message, setMessage] = useState('');
  const [working, setWorking] = useState(false);
  async function unlock(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const secret = new FormData(event.currentTarget).get('secret');
    setWorking(true);
    setMessage('');
    try {
      await post('/api/session', { secret });
      window.location.reload();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not unlock the workspace.');
      setWorking(false);
    }
  }
  return <form className="sa-card sa-unlock" onSubmit={unlock}>
    <LockKeyhole size={22}/><h1>Open the reviewer workspace</h1>
    <label htmlFor="sa-secret">Demo access secret</label>
    <input id="sa-secret" type="password" name="secret" required autoComplete="current-password"/>
    <button type="submit" disabled={working}>{working ? 'Unlocking…' : 'Unlock workspace'} <ArrowRight size={17}/></button>
    {message && <p className="sa-error" role="alert">{message}</p>}
  </form>;
}

export function StrategicWorkspace({ locked, liveAI }: { locked: boolean; liveAI: boolean }) {
  return <div className="sa">
    <header className="sa-header"><div className="sa-frame">
      <span className="sa-brand"><Layers3 size={22}/> Account Brief</span>
      <span>Strategic accounts</span>
    </div></header>
    <div className="sa-frame sa-disclosure">Hypothetical Accenture scenario · Synthetic account and delivery records</div>
    {locked ? <Unlock/> : <Workspace liveAI={liveAI}/>}
  </div>;
}

function Workspace({ liveAI }: { liveAI: boolean }) {
  const [runs, setRuns] = useState<Preparation[]>([]);
  const [selection, setSelection] = useState('');
  const current = runs.find(run => run.id === selection) ?? runs[0];
  const [scenario, setScenario] = useState<Scenario>('recoverable');
  const [goal, setGoal] = useState(objective);
  const [working, setWorking] = useState('');
  const [notice, setNotice] = useState('');
  const [partial, setPartial] = useState('');
  const [edit, setEdit] = useState<{ draft: string; focus: ReviewFocus }>();
  const proposedFocus = current?.draft?.content.executiveAsk.text === reviewOptions['review-and-expansion'].text
    ? 'review-and-expansion' : defaultReviewFocus;
  const selectedFocus = edit && edit.draft === current?.draft?.id ? edit.focus : proposedFocus;
  const collecting = runs.some(run => run.status === 'collecting');

  useEffect(() => {
    let active = true;
    async function refresh() {
      try {
        const response = await fetch('/api/preparations', { cache: 'no-store' });
        if (!response.ok) throw new Error('Could not read preparation status.');
        const { runs } = await response.json() as { runs: Preparation[] };
        if (active) setRuns(runs);
      } catch (error) {
        if (active) setNotice(error instanceof Error ? error.message : 'Could not load the workspace.');
      }
    }
    void refresh();
    const timer = collecting ? setInterval(refresh, 600) : undefined;
    return () => { active = false; clearInterval(timer); };
  }, [collecting]);

  function saveRun(run: Preparation) {
    setRuns(items => [run, ...items.filter(item => item.id !== run.id)]);
    setSelection(run.id);
  }

  async function perform(label: string, work: () => Promise<void>) {
    setWorking(label);
    setNotice('');
    try { await work(); }
    catch (error) { setNotice(error instanceof Error ? error.message : 'The request failed.'); }
    finally { setWorking(''); setPartial(''); }
  }

  async function generate(mode: 'gateway' | 'sample', id: string) {
    const response = await post('/api/preparations/draft', { mode, id });
    if (!response.body) throw new Error('No draft stream was returned.');
    const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
    let remaining = '';
    let completed = false;
    try {
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        remaining += value;
        const lines = remaining.split('\n');
        remaining = lines.pop() ?? '';
        for (const line of lines) {
          if (!line) continue;
          const { event, data } = JSON.parse(line);
          if (event === 'error') throw new Error(data);
          if (event === 'partial') setPartial(data);
          if (event === 'complete') { completed = true; saveRun(data); }
        }
      }
      if (!completed) throw new Error('The draft stream ended before verification.');
    } finally {
      await reader.cancel();
      reader.releaseLock();
    }
  }

  return <main className="sa-frame sa-main">
    <div className="sa-hero">
      <p className="sa-eyebrow">Accenture / Financial Services</p>
      <h1>{accountName}</h1>
      <p>Bring sales, technology consulting and managed services together before the client meeting.</p>
      <div className="sa-meeting"><span>{briefingRecipient} meets {clientParticipant}</span><span>December 17, 2026 · 9:00 AM</span></div>
      <p className="sa-muted">Brief owner · {briefOwner}</p>
    </div>
    {notice && <p className="sa-error sa-card" role="alert"><CircleAlert size={18}/>{notice}</p>}
    <div className="sa-grid">
      <section className="sa-card" aria-labelledby="sa-prepare">
        <h2 id="sa-prepare">Prepare a briefing</h2>
        <label htmlFor="sa-goal">Meeting objective</label>
        <textarea id="sa-goal" value={goal} onChange={event => setGoal(event.target.value)} maxLength={600} rows={5}/>
        <label htmlFor="sa-scenario">Source availability</label>
        <select id="sa-scenario" value={scenario} onChange={event => setScenario(event.target.value as Scenario)}>
          <option value="recoverable">Incident source recovers after two 503s</option>
          <option value="healthy">All sources available</option>
          <option value="persistent">Incident source stays unavailable</option>
        </select>
        <button disabled={!!working || collecting || goal.trim().length < 8} onClick={() => void perform('Starting preparation…', async () => {
          const response = await post('/api/preparations', { action: 'start', scenario, objective: goal });
          saveRun(await response.json());
        })}>{working === 'Starting preparation…' ? working : 'Prepare briefing'} <ArrowRight size={17}/></button>
        {runs.length > 1 && <div className="sa-history">
          <label htmlFor="sa-history">Past preparations</label>
          <select id="sa-history" value={current?.id || ''} onChange={event => setSelection(event.target.value)}>
            {runs.map(run => <option key={run.id} value={run.id}>{run.accountLabel ?? 'Prior scenario'} · {new Date(run.createdAt).toLocaleString()} · {run.approvedAt ? 'Approved' : run.status} · {run.scenario}</option>)}
          </select>
        </div>}
      </section>
      <section className="sa-card" aria-labelledby="sa-evidence">
        <div className="sa-row"><h2 id="sa-evidence">Required evidence</h2><ShieldCheck size={20}/></div>
        <ul className="sa-sources" aria-live="polite">
          {sourceNames.map(source => {
            const status = current?.sources[source];
            return <li key={source} data-status={status?.status}>
              <span><strong>{labels[source].team}</strong><small>{labels[source].system}{status?.transport ? ' · ' + status.transport : ''}</small></span>
              <span className="sa-status">{status?.status === 'ready' && <Check size={15}/>}
                {status?.status === 'retrying' && <RefreshCw size={15}/>}
                {status?.status ?? 'waiting'}{status?.httpStatus && status.httpStatus !== 200 ? ' · HTTP ' + status.httpStatus : ''}
                {status?.attempt ? <small>Attempt {status.attempt} of {status.maxAttempts}</small> : null}
              </span>
            </li>;
          })}
        </ul>
        <p aria-live="polite" className="sa-state">{current?.error ?? (current?.status === 'ready' ? 'Evidence sealed. Source revisions are available for review.' : 'Drafting opens when every required source is ready.')}</p>
        {current?.workflowId && <details><summary>Execution details</summary><code>{current.workflowId}</code></details>}
      </section>
    </div>
    {current?.status === 'ready' && <section className="sa-card sa-brief" aria-labelledby="sa-brief">
      <div className="sa-row"><h2 id="sa-brief">Executive brief</h2><span className="sa-status">{current.approvedAt ? 'Approved' : current.draft ? 'Ready for review' : 'Ready to draft'}</span></div>
      <p className="sa-muted">{current.accountLabel ?? 'Prior scenario'} · Prepared for the {briefingRecipient}
        {current.approvedAt ? ' · Approved ' + new Date(current.approvedAt).toLocaleString() : ''}</p>
      {!current.approvedAt && <div className="sa-actions">
        {liveAI && <button disabled={!!working} onClick={() => void perform('Generating draft…', () => generate('gateway', current.id))}>Generate live draft</button>}
        <button className={liveAI ? 'sa-secondary' : ''} disabled={!!working} onClick={() => void perform('Preparing sample…', () => generate('sample', current.id))}>Use sample draft</button>
        {current.draft && <button className="sa-secondary" disabled={!!working} onClick={() => void perform('Approving…', async () => {
          const response = await post('/api/preparations', { action: 'approve', id: current.id, draftId: current.draft?.id, reviewFocus: selectedFocus });
          saveRun(await response.json());
        })}>Approve briefing</button>}
      </div>}
      {working && <p role="status">{working}{partial ? ' Unverified consulting draft · ' + partial : ''}</p>}
      {current.draft && <>
        <p className="sa-muted">{current.draft.mode === 'sample' ? 'Deterministic sample · no model call' : 'AI Gateway · ' + (current.draft.model ?? 'model reported in Gateway')} · {current.draft.durationMs} ms generation
          {current.draft.inputTokens != null && current.draft.outputTokens != null
            ? ` · ${current.draft.inputTokens} input / ${current.draft.outputTokens} output tokens` : ''}</p>
        <div className="sa-document">
          {(['executiveAsk', 'delivery', 'consulting', 'sales'] as (keyof DraftContent)[]).map(key => {
            const claim = current.draft!.content[key];
            return <article className="sa-claim" key={key}>
              <h3>{sectionLabels[key]}</h3>
              {(key === 'sales' || key === 'consulting') && current.draft!.substitutedSections?.includes(key) &&
                <p className="sa-muted">Source-based sample used because the generated summary contained an unsupported number.</p>}
              <p>{key === 'executiveAsk' ? current.approvedAsk ?? claim.text : claim.text}</p>
              {key === 'executiveAsk' && !current.approvedAt && <div>
                <label htmlFor="sa-reviewed-ask">Executive ask for approval</label>
                <select id="sa-reviewed-ask" value={selectedFocus}
                  onChange={event => setEdit({ draft: current.draft!.id, focus: event.target.value as ReviewFocus })}>
                  {Object.entries(reviewOptions).map(([value, option]) => <option key={value} value={value}>{option.label}</option>)}
                </select>
                {!current.accountLabel && <p className="sa-muted">Historical draft. Generate a new draft before using it in the current scenario.</p>}
                <p>{reviewOptions[selectedFocus].text}</p>
              </div>}
              {key === 'executiveAsk' && current.approvedAsk && <details><summary>Proposed ask before review</summary><p>{claim.text}</p></details>}
              {claim.evidence.map(cite => {
                const record = current.snapshot?.find(item => item.source === cite.source);
                return <details key={cite.source + cite.quote}>
                  <summary>{labels[cite.source].system} · {record?.recordId} · {record?.revision.slice(0, 12)}</summary>
                  <blockquote>{cite.quote}</blockquote>
                  <p className="sa-muted">As of {record?.asOf} · Revision {record?.revision}</p>
                  <pre>{record?.body}</pre>
                  {record?.url && <a href={record.url} target="_blank" rel="noreferrer">Open pinned source <ArrowUpRight size={14}/></a>}
                </details>;
              })}
            </article>;
          })}
        </div>
      </>}
    </section>}
  </main>;
}
