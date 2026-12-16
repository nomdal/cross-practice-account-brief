export class TemporarySourceError extends Error {
  constructor(public delay: number) { super('GitHub temporarily unavailable.'); }
}

export async function fetchNote(repo: string, path: string, revision: string) {
  const token = process.env.GITHUB_TOKEN;
  const response = await fetch(`https://api.github.com/repos/${repo}/contents/${path}?ref=${revision}`, {
    headers: { Accept: 'application/vnd.github+json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
    signal: AbortSignal.timeout(5000),
    cache: 'no-store',
  });
  if (response.status === 429 || response.status >= 500 ||
      (response.status === 403 && response.headers.get('x-ratelimit-remaining') === '0')) {
    const seconds = Number(response.headers.get('Retry-After')) || 2;
    throw new TemporarySourceError(seconds * 1000);
  }
  if (!response.ok) throw new Error('Unable to read the pinned engineering note.');
  return response.json();
}
