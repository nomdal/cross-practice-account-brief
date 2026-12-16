import { timingSafeEqual } from 'node:crypto';
import { responseFor } from './records.mjs';

export function enterpriseRequest(req, res) {
  const url = new URL(req.url, 'http://localhost');
  const token = process.env.ENTERPRISE_API_TOKEN;
  const local = process.env.MOCK_LOCAL === '1' && !process.env.VERCEL;
  const supplied = Buffer.from(req.headers.authorization ?? '');
  const expected = Buffer.from('Bearer ' + (token ?? ''));
  if (!local && (!token || token.length < 32 || supplied.length !== expected.length || !timingSafeEqual(supplied, expected))) {
    res.writeHead(401).end();
    return;
  }
  if (req.method !== 'GET') {
    res.writeHead(405).end();
    return;
  }
  const source = url.pathname.split('/').at(-1);
  const { account, scenario, attempt } = Object.fromEntries(url.searchParams);
  const reply = responseFor(source, { account, scenario, attempt });
  res.writeHead(reply.status, Object.fromEntries(reply.headers));
  void reply.text().then(body => res.end(body));
}
