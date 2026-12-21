import { readFile } from 'node:fs/promises';
import { database } from '../lib/store';
const sql=database();await sql.unsafe(await readFile('migrations/001_state.sql','utf8'));await sql.end();console.log('Migration complete. First mutation seeds the synthetic account.');
