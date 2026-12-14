// The staging chain (all migrations, incl. 0700 tutor registry, ADR-0016), run as anon,
// a signed-in non-admin, a suspended admin and an admin.
// Run: npm run test:db   (needs: npm install --no-save @electric-sql/pglite)
import { freshDb } from './lib.mjs';
const db = await freshDb();

const U = {
  admin:    '00000000-0000-0000-0000-00000000000a',
  stranger: '00000000-0000-0000-0000-000000000003',
  susp:     '00000000-0000-0000-0000-000000000004',
};
await db.exec(`
  insert into auth.users (id, email, raw_user_meta_data) values
   ('${U.admin}','arif@freelink.test','{}'), ('${U.stranger}','x@freelink.test','{}'), ('${U.susp}','s@freelink.test','{}');
  insert into public.profile_roles (profile_id, role) values ('${U.admin}','admin'), ('${U.susp}','admin');
  update public.profiles set status='suspended' where id='${U.susp}';
`);

async function as(who, fn) {
  await db.exec('reset role');
  if (who === 'super') return fn();
  const claims = who === 'anon' ? '' : JSON.stringify({ sub: U[who], role: 'authenticated' });
  await db.query(`select set_config('request.jwt.claims', $1, false)`, [claims]);
  await db.exec(`set role ${who === 'anon' ? 'anon' : 'authenticated'}`);
  try { return await fn(); } finally { await db.exec('reset role'); }
}
const q = (sql, params) => db.query(sql, params).then(r => r.rows);
let pass = 0, fail = 0; const failures = [];
async function t(name, who, sql, check, params) {
  let rows, err;
  try { rows = await as(who, () => q(sql, params)); } catch (e) { err = e; }
  let ok, detail;
  try { [ok, detail] = check(rows, err); } catch (e) { ok = false; detail = 'check threw: ' + e.message; }
  if (ok) { pass++; console.log('  ok   ', name); }
  else { fail++; failures.push(name); console.log('  FAIL ', name, '->', detail ?? (err ? err.message : JSON.stringify(rows))); }
}
const isErr = re => (r, e) => [!!e && (!re || re.test(e.message)), e ? e.message : 'no error, rows=' + JSON.stringify(r)];
const noErr = (pred = () => true) => (r, e) => [!e && pred(r), e ? e.message : JSON.stringify(r)];
const val = (key, expected) => noErr(r => JSON.stringify(r[0]?.[key]) === JSON.stringify(expected));
const reg = (o) => [JSON.stringify(o)];
const nafisa = { name: 'Nafisa Rahman', phone: '+880 1812-345678', gender: 'Female', area: 'Mirpur 10', curriculum: 'English medium',
  subjects: 'Physics, Maths', university: 'BUET', ssc_grades: 'GPA 5', hsc_grades: 'GPA 5', cgpa: '3.8', notes: 'Weekends only' };

console.log('\nThe board and public accounts are gone');
for (const rel of ['posts', 'post_interests', 'posts_public', 'registrations', 'tutor_details']) {
  await t(`${rel} removed`, 'super', `select to_regclass('public.${rel}') as r`, val('r', null));
}
await t('board functions removed', 'super', `select count(*)::int n from pg_proc p join pg_namespace s on s.oid=p.pronamespace
  where s.nspname='public' and p.proname in ('post_is_open','next_post_code','admin_approve_post','complete_onboarding','submit_post_request','my_posts','my_interests','close_my_post','admin_set_tutor_checked')`, val('n', 0));
await t('admin tools kept', 'super', `select count(*)::int n from pg_proc p join pg_namespace s on s.oid=p.pronamespace
  where s.nspname='public' and p.proname in ('is_admin','require_admin','log_admin_action','admin_set_role','admin_set_user_status','admin_stats','register_tutor','admin_update_tutor','admin_delete_tutor')`, val('n', 9));

console.log('\nRegistering (visitors)');
await t('anon registers a tutor', 'anon', `select register_tutor($1) as r`, val('r', 'new'), reg(nafisa));
await t('phone stored as 01XXXXXXXXX', 'super', `select phone, name, gender, university, status, times_registered from tutors`,
  noErr(r => r.length === 1 && r[0].phone === '01812345678' && r[0].gender === 'Female' && r[0].status === 'new' && r[0].times_registered === 1));
await t('double click: nothing changes', 'anon', `select register_tutor($1) as r`, val('r', 'already'), reg(nafisa));
await t('(a day later)', 'super', `update tutors set updated_at = now() - interval '1 day'`, noErr());
await t('someone else with the same phone: kept aside', 'anon', `select register_tutor($1) as r`, val('r', 'again'), reg({ ...nafisa, name: 'Impostor', area: 'Gulshan' }));
await t('...the record keeps the first details', 'super', `select name, area, times_registered, jsonb_array_length(later) n, later->0->>'name' ln from tutors`,
  noErr(r => r[0].name === 'Nafisa Rahman' && r[0].area === 'Mirpur 10' && r[0].times_registered === 2 && r[0].n === 1 && r[0].ln === 'Impostor'));
await t('name required', 'anon', `select register_tutor($1)`, isErr(/name is required/), reg({ phone: '01912345678' }));
await t('bad phone refused', 'anon', `select register_tutor($1)`, isErr(/phone number is not valid/), reg({ name: 'X', phone: '12345' }));
await t('gender required (0800)', 'anon', `select register_tutor($1)`, isErr(/gender is required/), reg({ name: 'Rafi', phone: '01712345678' }));
await t('odd gender refused (0800)', 'anon', `select register_tutor($1)`, isErr(/gender is required/), reg({ name: 'Rafi', phone: '01712345678', gender: 'robot' }));
await t('male accepted', 'anon', `select register_tutor($1) as r`, val('r', 'new'), reg({ name: 'Rafi', phone: '01712345678', gender: 'Male' }));
await t('long text is cut, not an error', 'anon', `select register_tutor($1) as r`, val('r', 'new'), reg({ name: 'L'.repeat(200), phone: '01612345678', gender: 'Female', notes: 'n'.repeat(5000) }));
await t('...cut to the limits', 'super', `select char_length(name) a, char_length(notes) b from tutors where phone='01612345678'`, noErr(r => r[0].a === 80 && r[0].b === 600));

console.log('\nVisitors and non-admins cannot read or change tutors');
await t('anon cannot read tutors', 'anon', `select * from tutors`, isErr(/permission denied/));
await t('anon cannot insert directly', 'anon', `insert into tutors (name, phone) values ('x','01512345678')`, isErr(/permission denied/));
await t('signed-in non-admin sees nothing', 'stranger', `select count(*)::int n from tutors`, val('n', 0));
await t('signed-in non-admin cannot update', 'stranger', `update tutors set status='checked'`, isErr(/permission denied/));
await t('non-admin cannot use admin_update_tutor', 'stranger', `select admin_update_tutor(id, '{"status":"checked"}') from (select gen_random_uuid() id) x`, isErr(/admin only/));
await t('suspended admin sees nothing', 'susp', `select count(*)::int n from tutors`, val('n', 0));
await t('suspended admin cannot update', 'susp', `select admin_update_tutor(gen_random_uuid(), '{"status":"checked"}')`, isErr(/admin only/));
await t('anon cannot call admin_stats', 'anon', `select admin_stats()`, isErr(/permission denied/));

console.log('\nAdmins');
await t('admin reads all tutors', 'admin', `select count(*)::int n from tutors`, val('n', 3));
let nid;
await t('(find Nafisa)', 'super', `select id from tutors where phone='01812345678'`, noErr(r => (nid = r[0].id)));
await t('admin sets status and notes', 'admin', `select admin_update_tutor($1, '{"status":"called","admin_notes":"Good on the phone"}')`, noErr(), [nid]);
await t('...saved', 'admin', `select status, admin_notes from tutors where id=$1`, noErr(r => r[0].status === 'called' && r[0].admin_notes === 'Good on the phone'), [nid]);
await t('...and logged', 'admin', `select action, target_id from audit_log where action='tutor.update'`, noErr(r => r.length === 1 && r[0].target_id === nid));
await t('bad status refused', 'admin', `select admin_update_tutor($1, '{"status":"hired"}')`, isErr(/bad status/), [nid]);
await t('admin cannot write the table directly', 'admin', `update tutors set status='checked'`, isErr(/permission denied/));
await t('delete needs a reason', 'admin', `select admin_delete_tutor($1, '')`, isErr(/give a reason/), [nid]);
await t('admin deletes (asked by the tutor)', 'admin', `select admin_delete_tutor($1, 'Asked to delete my data')`, noErr(), [nid]);
await t('...gone and logged', 'super', `select (select count(*) from tutors where id=$1)::int a, (select count(*) from audit_log where action='tutor.delete')::int b`,
  noErr(r => r[0].a === 0 && r[0].b === 1), [nid]);
await t('admin_stats', 'admin', `select admin_stats() as s`, noErr(r => r[0].s.tutors === 2 && r[0].s.new_7d === 2 && r[0].s.by_status.new === 2 && r[0].s.admins === 1));

console.log('\nFlood brake');
await t('(300 sign-ups this hour)', 'super', `insert into tutors (name, phone) select 'T', '0171' || lpad(g::text, 7, '0') from generate_series(1, 298) g`, noErr());
await t('301st in an hour refused', 'anon', `select register_tutor($1)`, isErr(/too many sign-ups/), reg({ name: 'Late', phone: '01999999999', gender: 'Male' }));

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) { console.log('Failures:\n - ' + failures.join('\n - ')); process.exit(1); }
