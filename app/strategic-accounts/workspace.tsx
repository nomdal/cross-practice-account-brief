'use client';

import { useEffect, useEffectEvent, useState, type FormEvent } from 'react';
import { ArrowLeft, FileText, History, Plus, ArrowRight, ArrowUpRight, Check, CircleAlert, Layers3, LockKeyhole, RefreshCw, ShieldCheck } from 'lucide-react';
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
    <LockKeyhole size={22}/><h1>Open your briefings</h1>
    <label htmlFor="sa-secret">Access code</label>
    <input id="sa-secret" type="password" name="secret" required autoComplete="current-password"/>
    <button type="submit" disabled={working}>{working ? 'Unlocking…' : 'Open workspace'} <ArrowRight size={17}/></button>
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
  const current = runs.find(run => run.id === selection);
  const [loaded, setLoaded] = useState(false);
  const [pending, setPending] = useState('');
  const [fallback, setFallback] = useState('');
  const [loadError, setLoadError] = useState('');
  const [revision, setRevision] = useState(0);
  const [scenario, setScenario] = useState<Scenario>('healthy');
  const [goal, setGoal] = useState(objective);
  const [working, setWorking] = useState('');
  const [notice, setNotice] = useState('');
  const [partial, setPartial] = useState('');
  const [edit, setEdit] = useState<{ draft: string; focus: ReviewFocus }>();
  const proposedFocus = current?.draft?.content.executiveAsk.text === reviewOptions['review-and-expansion'].text
    ? 'review-and-expansion' : defaultReviewFocus;
  const selectedFocus = edit && edit.draft === current?.draft?.id ? edit.focus : proposedFocus;


  useEffect(() => {
    function navigate() {
      const hash = window.location.hash.slice(1);
      setSelection(hash === 'history' ? '' : hash);
      setNotice('');
      if (hash === 'history') requestAnimationFrame(() => document.getElementById('history')?.scrollIntoView());
      else window.scrollTo(0, 0);
    }
    navigate();
    window.addEventListener('hashchange', navigate);
    return () => window.removeEventListener('hashchange', navigate);
  }, []);

  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    async function refresh() {
      try {
        const response = await fetch('/api/preparations', { cache: 'no-store' });
        if (!response.ok) throw new Error();
        const { runs } = await response.json() as { runs: Preparation[] };
        if (!active) return;
        setRuns(runs.sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
        setLoaded(true);
        setLoadError('');
        if (runs.some(run => run.status === 'collecting')) timer = setTimeout(refresh, 850);
      } catch {
        if (active) setLoadError('Couldn’t refresh your briefings. Check your connection and try again.');
      }
    }
    void refresh();
    return () => { active = false; clearTimeout(timer); };
  }, [revision]);

  function saveRun(run: Preparation) {
    setRuns(items => [run, ...items.filter(item => item.id !== run.id)].sort((a,b) => b.createdAt.localeCompare(a.createdAt)));
  }

  function openBriefing(id: string) {
    window.location.hash = id;
    setSelection(id === 'history' ? '' : id);
    setNotice('');
  }

  function draft(id: string, template = false) {
    setFallback('');
    const useAI = liveAI && !template;
    void perform(useAI ? 'Writing your draft…' : 'Building from source records…', async () => {
      try { await generate(useAI ? 'gateway' : 'sample', id); }
      catch (error) {
        if (useAI) setFallback(id);
        throw error;
      }
    });
  }

  // Only a new request in this tab can start a paid draft automatically.
  const continueDraft = useEffectEvent((id: string) => {
    setPending('');
    if (current?.id === id && current.status === 'ready' && !current.draft) draft(id);
  });
  useEffect(() => {
    if (pending && !working && (current?.id !== pending || current.status !== 'collecting')) continueDraft(pending);
  }, [pending, current, working]);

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

  function status(run: Preparation) {
    if (run.approvedAt) return 'Approved';
    if (run.draft) return 'For review';
    if (run.status === 'incomplete') return 'Blocked';
    return run.status === 'collecting' ? 'Checking records' : 'Ready to draft';
  }

  const activeRun = runs.find(run => run.status === 'collecting');
  const date = (value: string) => new Date(value).toLocaleString('en-US', { month:'short', day:'numeric', year:'numeric', hour:'numeric', minute:'2-digit', second:'2-digit' });
  const checked = sourceNames.filter(source => current?.sources[source].status === 'ready').length;
  const blocked = current?.status === 'incomplete';
  const missing = sourceNames.filter(key => current?.sources[key].status !== 'ready')
    .map(key => ({ incident: 'service incident', engineering: 'consulting notes', opportunity: 'sales opportunity' })[key]);
  const busy = !!working || !!pending;
  const retrying = current?.sources.incident.status === 'retrying';

  return <main className="sa-frame sa-main">
    {loadError && <div className="sa-card sa-error" role="alert">{loadError}<button onClick={() => setRevision(x => x + 1)}>Retry</button></div>}
    {notice && <p className="sa-error sa-card" role="alert"><CircleAlert size={18}/>{notice.includes('daily live generation') ? 'Today’s AI allowance is used up. It resets at midnight UTC. You can still draft from the records without AI.' : notice}</p>}
    {!selection ? <>
      <div className="sa-hero">
        <p className="sa-eyebrow">Accenture / Financial Services</p>
        <h1>{accountName} briefings</h1>
        <a className="sa-jump" href="#history">Previous briefings ↓</a>
        <p>Prepare the {briefingRecipient} for a meeting with the {clientParticipant}.</p>
      </div>
      <div className="sa-grid">
      <section className="sa-card sa-create">
        <h2><Plus size={20}/>New briefing</h2>
        <p className="sa-muted">December 17, 2026 · 9:00 AM</p>
        <label htmlFor="sa-goal">What should the meeting accomplish?</label>
        <textarea id="sa-goal" value={goal} onChange={event => setGoal(event.target.value)} maxLength={600} rows={5}/>
        {goal.trim().length < 8 && <p className="sa-muted">Enter at least 8 characters.</p>}
        <p className="sa-help">We’ll check the sales opportunity, consulting notes and service incident, then write a draft for you to review.</p>
        {activeRun ? <button onClick={() => openBriefing(activeRun.id)}>View briefing in progress <ArrowRight size={17}/></button> :
        <button disabled={!loaded || busy || goal.trim().length < 8} onClick={() => void perform('Starting…', async () => {
          const response = await post('/api/preparations', { action: 'start', scenario, objective: goal });
          const run: Preparation = await response.json();
          saveRun(run);
          openBriefing(run.id);
          setPending(run.id);
          setRevision(x => x + 1);
          setScenario('healthy');
          setGoal(objective);
        })}>{working || 'Create briefing'} <ArrowRight size={17}/></button>}
        <details className="sa-demo">
          <summary>Demo scenarios{scenario !== 'healthy' && ' · Simulation on'}</summary>
          <p>Test how the app handles a missing service incident. This applies to the next briefing only.</p>
          <label htmlFor="sa-scenario">ServiceNow simulation</label>
          <select id="sa-scenario" value={scenario} onChange={event => setScenario(event.target.value as Scenario)}>
            <option value="healthy">Normal operation</option>
            <option value="recoverable">Temporary outage · recover on third try</option>
            <option value="persistent">Extended outage · block the briefing</option>
          </select>
        </details>
      </section>
      <section id="history" className="sa-card">
        <h2><History size={20}/>Previous briefings {loaded && <span className="sa-count">{runs.length}</span>}</h2>
        <p className="sa-muted">Open a saved briefing to resume or review it. History is tied to this browser.</p>
        {!loaded ? <p role="status">{loadError ? 'History unavailable' : 'Loading briefings…'}</p> : runs.length === 0 ?
          <div className="sa-empty"><FileText size={30}/><h3>No briefings yet</h3><p>Your drafts and approved briefings will appear here.</p></div> :
          <ul className="sa-library">{runs.map(run => <li key={run.id}>
            <button onClick={() => openBriefing(run.id)}>
              <span className="sa-row"><strong>{run.accountLabel ?? 'Earlier account'}</strong><span className="sa-pill" data-state={status(run)}>{status(run)}</span></span>
              <span className="sa-excerpt">{run.objective}</span>
              {run.scenario !== 'healthy' && <small>{run.scenario === 'persistent' ? 'Extended outage' : 'Temporary outage'} · Simulation</small>}
              <span className="sa-row"><small>{date(run.createdAt)}</small><ArrowRight size={16}/></span>
            </button>
          </li>)}</ul>}
      </section>
      </div>
      <p className="sa-muted">Brief owner · {briefOwner}</p>
    </> : <>
      <nav className="sa-row sa-nav" aria-label="Briefings">
        <button className="sa-secondary" onClick={() => openBriefing('history')}><ArrowLeft size={16}/>Previous briefings</button>
        <button onClick={() => { openBriefing(''); requestAnimationFrame(() => document.getElementById('sa-goal')?.focus()); }}><Plus size={16}/>New briefing</button>
      </nav>
      {!current ? <p role="status">{loaded ? 'This briefing isn’t available in this browser session.' : 'Opening briefing…'}</p> : <>
      <div className="sa-hero">
        <p className="sa-eyebrow">{current.accountLabel ?? 'Earlier account'} · {date(current.createdAt)}</p>
        <h1>{current.approvedAt ? 'Approved briefing' : blocked ? 'Briefing blocked' : current.draft ? 'Review briefing' : 'Preparing briefing'}</h1>
        <p>{current.objective}</p>
      </div>
      <div className="sa-grid sa-detail">
      <aside className="sa-card">
        <div className="sa-row"><h2><ShieldCheck size={20}/>Account records</h2><strong>{checked} / 3</strong></div>
        <ul className="sa-sources" aria-live="polite">
          {sourceNames.map(source => {
            const status = current?.sources[source];
            return <li key={source} data-status={status?.status}>
              <span><strong>{labels[source].team}</strong><small>{labels[source].system}{status?.transport ? ' · ' + status.transport : ''}</small></span>
              <span className="sa-status">{status?.status === 'ready' && <Check size={15}/>}
                {status?.status === 'retrying' && <RefreshCw size={15}/>}
                {({ waiting: 'Queued', fetching: 'Checking…', retrying: 'Retrying', ready: 'Received', failed: 'Unavailable' })[status.status]}{status?.httpStatus && status.httpStatus !== 200 ? ' · HTTP ' + status.httpStatus : ''}
                {status?.attempt > 1 ? <small>Attempt {status.attempt} of {status.maxAttempts}</small> : null}
              </span>
            </li>;
          })}
        </ul>
        {current.workflowId && <details><summary>Execution details</summary>
          <p>Workflow ID</p><code>{current.workflowId}</code>
          {sourceNames.map(key => <p key={key}>{labels[key].system} · {current.sources[key].attempt} {current.sources[key].attempt === 1 ? 'attempt' : 'attempts'}</p>)}
          {current.draft?.mode === 'gateway' && <p>AI Gateway · {current.draft.model} · {current.draft.durationMs} ms · {current.draft.inputTokens} input / {current.draft.outputTokens} output tokens</p>}
        </details>}
      </aside>
      <section className="sa-card sa-brief">
      {blocked ? <>
        <h2>Missing account records</h2>
        <p className="sa-help">{missing.length ? 'We couldn’t retrieve the following records — ' + missing.join(', ') + '.' : 'We couldn’t verify all three records.'} Check with the record owner before trying again. No draft was created.</p>
        <button onClick={() => {setGoal(current.objective); setScenario('healthy'); openBriefing('');}}>Reuse meeting objective</button>
      </> : !current.draft ? <>
        <h2 role="status">{current.status === 'collecting' ? retrying ? 'Reconnecting to ServiceNow…' : 'Checking account records…' : working || (pending ? 'Starting draft…' : 'Records checked')}</h2>
        <p className="sa-help">{current.status === 'collecting' ? pending ? 'We’ll write the draft automatically once all three records are available. Keep this page open.' : 'We’ll finish checking in the background. Continue here when the records are ready.' : busy ? 'Checking the proposed wording against your account records.' : 'Continue from the saved records without fetching them again.'}</p>
        {partial && <p className="sa-muted">Unverified consulting draft · {partial}</p>}
        {current.status === 'ready' && !busy && <div className="sa-actions">
          <button onClick={() => draft(current.id)}>{fallback === current.id ? 'Retry drafting' : 'Continue drafting'}</button>
          {fallback === current.id && <button className="sa-secondary" onClick={() => draft(current.id, true)}>Draft from records without AI</button>}
        </div>}
      </> : <>
        <h2>Executive briefing</h2>
        <p className="sa-muted">{current.approvedAt ? 'Approved ' + date(current.approvedAt) : 'Check the citations and confirm the ask before approving.'}</p>
        {current.draft.mode === 'sample' && <p className="sa-muted">Built from source records without AI.</p>}
        <div className="sa-document">
          {(['executiveAsk', 'delivery', 'consulting', 'sales'] as (keyof DraftContent)[]).map(key => {
            const claim = current.draft!.content[key];
            return <article className="sa-claim" key={key}>
              <h3>{sectionLabels[key]}</h3>
              {(key === 'sales' || key === 'consulting') && current.draft!.substitutedSections?.includes(key) &&
                <p className="sa-muted">Showing source text because the AI summary included an unsupported number.</p>}
              {(key !== 'executiveAsk' || current.approvedAt) && <p>{key === 'executiveAsk' ? current.approvedAsk ?? claim.text : claim.text}</p>}
              {key === 'executiveAsk' && !current.approvedAt && <div>
                <label htmlFor="sa-reviewed-ask">Executive ask for approval</label>
                <select id="sa-reviewed-ask" value={selectedFocus}
                  onChange={event => setEdit({ draft: current.draft!.id, focus: event.target.value as ReviewFocus })}>
                  {Object.entries(reviewOptions).map(([value, option]) => <option key={value} value={value}>{option.label}</option>)}
                </select>
                {!current.accountLabel && <p className="sa-muted">Historical draft. Start a new briefing for the current account.</p>}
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
        {!current.approvedAt && <button disabled={busy || !current.accountLabel} onClick={() => void perform('Approving…', async () => {
          const response = await post('/api/preparations', { action: 'approve', id: current.id, draftId: current.draft?.id, reviewFocus: selectedFocus });
          saveRun(await response.json());
          window.scrollTo(0,0);
        })}><Check size={17}/>{working || 'Approve briefing'}</button>}
      </>}
      </section>
      </div>
      </>}
    </>}
  </main>;
}
