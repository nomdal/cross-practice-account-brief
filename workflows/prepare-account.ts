import { FatalError, getStepMetadata, RetryableError } from 'workflow';
import type { Preparation, Scenario, SourceName, SourceRecord, SourceStatus } from '../lib/preparation';

async function writeProgress(id: string, source: SourceName, status: SourceStatus) {
  const { mutate } = await import('../lib/store');
  await mutate(state => {
    const run = state.preparations?.[id];
    if (run?.status === 'collecting') run.sources[source] = status;
  });
}

async function collectEngineering(id: string) {
  'use step';
  const { readFile } = await import('node:fs/promises');
  const { fetchNote, TemporarySourceError } = await import('../lib/engineering-source');
  const { accountId, sourceRecord } = await import('../lib/preparation');
  const { attempt, maxAttempts } = getStepMetadata();
  await writeProgress(id, 'engineering', { status: 'fetching', attempt, maxAttempts });
  // The bundled note is for testing. Production reads the pinned GitHub revision.
  const bundled = process.env.VERCEL_ENV !== 'production' && process.env.PREPARATION_NOTES_MODE === 'bundled';
  const defaultPath = 'fixtures/noah-bank-llc/engineering.md';
  // The public fixture advances only through a reviewed code change. An explicit
  // path opts into a complete override, leaving older deployment settings inert.
  const overridePath = process.env.PREPARATION_NOTES_PATH;
  const useGitHub = !bundled && (process.env.VERCEL || overridePath);
  const repo = useGitHub ? (overridePath ? process.env.PREPARATION_NOTES_REPO : 'nomdal/cross-practice-account-brief') : undefined;
  const revision = overridePath ? process.env.PREPARATION_NOTES_SHA : '38f63ba94c2102dfb3f435cd8308a2ba97e64750';
  const path = useGitHub && overridePath ? overridePath : defaultPath;
  try {
    if (repo && (!/^[\w.-]+\/[\w.-]+$/.test(repo) || !revision || !/^[a-f0-9]{40}$/.test(revision))) {
      throw new Error('Expected an allowlisted GitHub repository and a full commit SHA.');
    }
    if (!repo && useGitHub) throw new Error('Hosted GitHub source is not configured.');
    const file = repo ? await fetchNote(repo, path, revision!) : null;
    if (file && (file.encoding !== 'base64' || file.size > 5000)) throw new Error('Invalid engineering note.');
    const body = file ? Buffer.from(file.content, 'base64').toString('utf8') : await readFile(path, 'utf8');
    const record = sourceRecord.parse({
      account: accountId, source: 'engineering', title: 'Consulting integration analysis',
      recordId: path, revision: (repo ? revision : process.env.VERCEL_GIT_COMMIT_SHA) ?? 'local-fixture', asOf: '2026-12-16T16:00:00Z', body,
      url: repo ? `https://github.com/${repo}/blob/${revision}/${path}` : undefined,
    });
    await writeProgress(id, 'engineering', {
      status: 'ready', attempt, maxAttempts, revision: record.revision, transport: repo ? 'GitHub API' : 'Bundled synthetic note',
    });
    return record;
  } catch (error) {
    const retry = error instanceof TemporarySourceError && attempt < maxAttempts;
    await writeProgress(id, 'engineering', { status: retry ? 'retrying' : 'failed', attempt, maxAttempts });
    if (retry) throw new RetryableError('GitHub temporarily unavailable.', { retryAfter: Math.min(10000, error.delay) });
    throw new FatalError('Required engineering evidence unavailable.');
  }
}
collectEngineering.maxRetries = 2;

async function collectEnterpriseRecord(id: string, source: 'opportunity' | 'incident', scenario: Scenario) {
  'use step';
  const { accountId, sourceRecord } = await import('../lib/preparation');
  const { attempt, maxAttempts } = getStepMetadata();
  await writeProgress(id, source, { status: 'fetching', attempt, maxAttempts });
  let httpStatus: number | undefined;
  try {
    const base = process.env.ENTERPRISE_API_URL ?? (process.env.VERCEL ? '' : 'http://127.0.0.1:4101');
    const url = new URL('/api/' + source, base);
    // The hosted reference uses a project-linked app credential. Keep the
    // credential inside the step and never return it in workflow state.
    const managed = !!process.env.VERCEL && url.origin === 'https://account-brief-enterprise-mock.vercel.app';
    const token = managed
      ? await (await import('@vercel/connect')).getToken(
        'account-brief-enterprise-mock.vercel.app/account-integration',
        { subject: { type: 'app' } },
      )
      : process.env.ENTERPRISE_API_TOKEN;
    if (process.env.VERCEL && (url.protocol !== 'https:' || !token || token.length < 32)) {
      throw new Error('Configure an authenticated HTTPS enterprise service.');
    }
    url.search = new URLSearchParams({ account: accountId, scenario, attempt: String(attempt) }).toString();
    let response: Response;
    try {
      response = await fetch(url, {
        headers: token ? { Authorization: 'Bearer ' + token } : {},
        redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(5000),
      });
    } catch {
      throw new RetryableError('Enterprise integration timed out or could not be reached.', { retryAfter: '2s' });
    }
    httpStatus = response.status;
    if (response.status === 429 || response.status >= 500) {
      const seconds = Math.max(2, Math.min(10, Number(response.headers.get('Retry-After')) || 2));
      throw new RetryableError('Enterprise integration temporarily unavailable.', { retryAfter: seconds * 1000 });
    }
    if (!response.ok) throw new Error('Enterprise integration rejected the request.');
    const record = sourceRecord.parse(await response.json());
    if (record.source !== source) throw new Error('Enterprise source identity does not match.');
    await writeProgress(id, source, {
      status: 'ready', attempt, maxAttempts, revision: record.revision, httpStatus, transport: managed ? 'Vercel Connect · API key' : 'External HTTP mock',
    });
    return record;
  } catch (error) {
    const retry = error instanceof RetryableError && attempt < maxAttempts;
    await writeProgress(id, source, { status: retry ? 'retrying' : 'failed', attempt, maxAttempts, httpStatus });
    if (retry) throw error;
    throw new FatalError(source === 'incident' ? 'Required incident evidence unavailable.' : 'Required commercial evidence unavailable.');
  }
}
collectEnterpriseRecord.maxRetries = 3;

async function finish(id: string, records?: SourceRecord[]) {
  'use step';
  const { sealEvidence } = await import('../lib/preparation');
  const { mutate } = await import('../lib/store');
  await mutate(state => {
    const run: Preparation | undefined = state.preparations?.[id];
    if (run?.status !== 'collecting') return;
    if (records) {
      run.snapshot = sealEvidence(records);
      run.status = 'ready';
    } else {
      run.status = 'incomplete';
      run.error = 'Required evidence is unavailable. The Client Account Lead should confirm the record with its owner before restarting preparation.';
    }
  });
}

export async function prepareAccount(id: string, scenario: Scenario) {
  'use workflow';
  try {
    // Each source is an independently journaled step. The incident retry cannot replay completed reads.
    const engineering = await collectEngineering(id);
    const opportunity = await collectEnterpriseRecord(id, 'opportunity', scenario);
    const incident = await collectEnterpriseRecord(id, 'incident', scenario);
    await finish(id, [engineering, opportunity, incident]);
  } catch (error) {
    await finish(id);
    throw error;
  }
}
