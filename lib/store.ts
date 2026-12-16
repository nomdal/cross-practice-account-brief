import { mkdir, readFile, writeFile, rename } from 'node:fs/promises';
import path from 'node:path';
import postgres from 'postgres';
import type { Preparation } from './preparation';

type State = { version: number; dailyAI: Record<string, number>; preparations?: Record<string, Preparation> };
const initialState = (): State => ({ version: 1, dailyAI: {} });
const file=path.join(process.env.ACCOUNT_BRIEF_DATA_DIR || path.join(process.cwd(),'.data'),'state.json');
let queue:Promise<unknown>=Promise.resolve();
let sql:ReturnType<typeof postgres>|undefined;
export function database(){if(!process.env.POSTGRES_URL)throw new Error('Postgres is not configured');return sql??=postgres(process.env.POSTGRES_URL,{max:3,prepare:false});}
async function readLocal(){try{return JSON.parse(await readFile(file,'utf8')) as State;}catch(e){if((e as NodeJS.ErrnoException).code!=='ENOENT')throw e;return initialState();}}
export async function readState():Promise<State>{if(process.env.POSTGRES_URL){const rows=await database()`select payload from account_brief_state where id='demo'`;return rows[0]?.payload as State || initialState();} if(process.env.VERCEL)throw new Error('Hosted persistence requires POSTGRES_URL and migration'); await queue;return readLocal();}
export async function mutate<T>(fn:(s:State)=>T):Promise<T>{
 if(process.env.POSTGRES_URL){return await database().begin(async tx=>{await tx`insert into account_brief_state(id,payload) values('demo',${tx.json(initialState() as never)}) on conflict do nothing`;const rows=await tx`select payload from account_brief_state where id='demo' for update`;const s=rows[0].payload as State;const result=fn(s);await tx`update account_brief_state set payload=${tx.json(s as never)},updated_at=now() where id='demo'`;return result;}) as T;}
 if(process.env.VERCEL)throw new Error('Hosted writes require Postgres');
 const next=queue.then(async()=>{const s=await readLocal();const result=fn(s);await mkdir(path.dirname(file),{recursive:true});const temp=file+'.tmp';await writeFile(temp,JSON.stringify(s,null,2));await rename(temp,file);return result;});queue=next.catch(()=>{});return next;
}
