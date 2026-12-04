// Apply everything, add some data, run each file's header "Rollback" steps newest-first,
// then compare the schema with a database that only has the baseline.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
// Run: npm run test:db
import { freshDb, MIGRATIONS as mig } from './lib.mjs';

function rollbackSteps(sql) {
  const lines = sql.split('\n');
  const start = lines.findIndex(l => /^-- Rollback/.test(l));
  if (start < 0) return [];
  const out = [];
  for (let i = start + 1; i < lines.length && !/^-- =====/.test(lines[i]); i++) {
    const l = lines[i].replace(/^--\s{3}/, '');
    if (l.startsWith('(') || l.includes('<definition saved above>')) continue; // owner placeholders
    out.push(l);
  }
  return out.join('\n').split(';').map(s => s.trim()).filter(Boolean);
}

const db = await freshDb();
await db.exec(`
  insert into auth.users (id, email) values ('00000000-0000-0000-0000-00000000000a','a@x.test');
  insert into public.profile_roles (profile_id, role) values ('00000000-0000-0000-0000-00000000000a','admin');
  insert into public.posts (status, subject) values ('pending','Maths'), ('available','Physics');
  insert into public.post_interests (post_id, tutor_name, tutor_phone) select id, 'T', '01812345678' from public.posts limit 1;
  insert into public.registrations (role, user_email) values ('tutor','t@x.test');
`);

const baselineView = readFileSync(join(mig, '20261203000000_baseline_live_schema.sql'), 'utf8')
  .match(/create or replace view public\.posts_public[\s\S]*?;/)[0];
const files = readdirSync(mig).filter(f => f.endsWith('.sql') && !f.includes('000000_')).sort().reverse();
for (const f of files) {
  const steps = rollbackSteps(readFileSync(join(mig, f), 'utf8'));
  for (const s of steps) {
    try { await db.exec(s); }
    catch (e) { console.log('FAILED', f, '\n  ', s.split('\n')[0], '\n  ', e.message); process.exit(1); }
    if (/^drop view if exists public\.posts_public/.test(s)) {   // stand-in for the saved definition
      await db.exec(baselineView + ' grant select on public.posts_public to anon, authenticated;');
    }
  }
  console.log('rolled back', f, `(${steps.length} steps)`);
}
await db.exec(`alter table public.posts disable row level security;
  alter table public.post_interests disable row level security;
  alter table public.registrations disable row level security;`); // "set RLS back to what relrowsecurity showed"

const shape = `
  select 'col ' || table_name || '.' || column_name || ' ' || data_type as x from information_schema.columns where table_schema='public'
  union all select 'fn ' || p.proname from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public'
  union all select 'type ' || typname from pg_type t join pg_namespace n on n.oid=t.typnamespace where n.nspname='public' and typtype='e'
  union all select 'seq ' || sequence_name from information_schema.sequences where sequence_schema='public'
  union all select 'con ' || conrelid::regclass || ' ' || pg_get_constraintdef(oid) from pg_constraint where connamespace='public'::regnamespace
  union all select 'pol ' || tablename || '.' || policyname from pg_policies where schemaname='public'
  union all select 'trg ' || tgname from pg_trigger where not tgisinternal
  union all select 'view ' || pg_get_viewdef('public.posts_public'::regclass, true)
  order by 1`;
const after = (await db.query(shape)).rows.map(r => r.x);
const base = await freshDb({ upTo: '20261203000000' });
const want = (await base.query(shape)).rows.map(r => r.x);
const extra = after.filter(x => !want.includes(x)), missing = want.filter(x => !after.includes(x));
console.log('left over after rollback:', extra.length ? '\n  ' + extra.join('\n  ') : 'nothing');
console.log('missing vs baseline:', missing.length ? '\n  ' + missing.join('\n  ') : 'nothing');
const rows = (await db.query(`select (select count(*) from posts)::int p, (select count(*) from post_interests)::int i,
  (select count(*) from registrations)::int r, (select string_agg(status, ',' order by status) from posts) s`)).rows[0];
console.log('data kept:', JSON.stringify(rows));
process.exit(extra.length || missing.length ? 1 : 0);
