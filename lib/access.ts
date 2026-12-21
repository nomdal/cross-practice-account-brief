import { createHmac,timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
export const demoAccessSecret=()=>process.env.STRATEGIC_ACCESS_SECRET || process.env.DEMO_ACCESS_SECRET;
export const localAccess=()=>!process.env.VERCEL && !demoAccessSecret();
const digest=(v:string)=>createHmac('sha256',demoAccessSecret()||'disabled').update(v).digest('hex');
export function matches(a:string,b:string){const x=Buffer.from(a),y=Buffer.from(b);return x.length===y.length&&timingSafeEqual(x,y);}
export function sessionToken(){const expires=Date.now()+8*60*60*1000;return `${expires}.${digest(String(expires))}`;}
export async function authorized(){if(localAccess())return true;if((demoAccessSecret()?.length??0)<32)return false;const token=(await cookies()).get('ab-session')?.value||'';const [expiry,sig]=token.split('.');return Number(expiry)>Date.now()&&matches(sig||'',digest(expiry||''));}
export function requireSameOrigin(req: Request) {
  const origin = req.headers.get('origin');
  const url = new URL(req.url);
  const host = req.headers.get('host') || url.host;
  const protocol = process.env.VERCEL ? 'https:' : url.protocol;
  if (origin !== protocol + '//' + host) throw new Error('Request origin rejected');
}
export async function guard(req: Request) {
  if (!await authorized()) throw new Error('Unlock the demo before making changes');
  requireSameOrigin(req);
}
export async function body(req:Request){const text=await req.text();if(text.length>16000)throw new Error('Request too large');return JSON.parse(text);}
export function failure(e:unknown){console.error('account-brief request failed',e instanceof Error?e.name:'Unknown');return Response.json({error:e instanceof Error?e.message:'Request failed'},{status:400});}
