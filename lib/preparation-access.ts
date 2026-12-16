import { randomUUID } from 'node:crypto';
import { cookies } from 'next/headers';

export async function reviewerIdentity(create = false) {
  const jar = await cookies();
  const existing = jar.get('ab-reviewer')?.value;
  if (existing && /^[a-f0-9-]{36}$/.test(existing)) return existing;
  if (!create) return;
  const id = randomUUID();
  jar.set('ab-reviewer', id, { httpOnly: true, secure: !!process.env.VERCEL, sameSite: 'strict', path: '/', maxAge: 7 * 86400 });
  return id;
}
