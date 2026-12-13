// Row-level security and RPC behaviour, run as anon / each kind of user / admin.
// Run: npm run test:db   (needs: npm install --no-save @electric-sql/pglite)
import { freshDb } from './lib.mjs';
// The old live chain (board and public accounts), up to 0600. 0700 (staging only, ADR-0016)
// removes all of this; it has its own tests in tutors.test.mjs.
const db = await freshDb({ log: true, upTo: '20261213000600' });

const U = {
  admin:    '00000000-0000-0000-0000-00000000000a',
  admin2:   '00000000-0000-0000-0000-00000000000b',
  guardian: '00000000-0000-0000-0000-000000000001',
  tutor:    '00000000-0000-0000-0000-000000000002',
  stranger: '00000000-0000-0000-0000-000000000003',
  susp:     '00000000-0000-0000-0000-000000000004',
  google:   '00000000-0000-0000-0000-000000000005',
};
const P = {
  open:   '10000000-0000-0000-0000-000000000001',
  open2:  '10000000-0000-0000-0000-000000000002',
  old:    '10000000-0000-0000-0000-000000000003',
  closed: '10000000-0000-0000-0000-000000000004',
};

// ---------- seed as superuser (like the SQL editor) ----------
await db.exec(`
  insert into auth.users (id, email, raw_user_meta_data) values
   ('${U.admin}','arif@freelink.test','{}'), ('${U.admin2}','second@freelink.test','{}'),
   ('${U.guardian}','rahima@freelink.test','{}'), ('${U.tutor}','nafisa@freelink.test','{}'),
   ('${U.stranger}','x@freelink.test','{}'), ('${U.susp}','spam@freelink.test','{}'),
   ('${U.google}','g@freelink.test','{"full_name":"Google Person"}');
  insert into public.profile_roles (profile_id, role) values ('${U.admin}','admin'), ('${U.susp}','admin');
  update public.profiles set status='suspended' where id='${U.susp}';
  insert into public.posts (id, status, guardian_name, guardian_phone, guardian_address, subject, created_at) values
   ('${P.open}','available','G One','01711111111','Road 1','Maths', now() - interval '2 days'),
   ('${P.open2}','available','G Two','01722222222','Road 2','Physics', now() - interval '3 days'),
   ('${P.old}','available','G Old','01733333333','Road 3','Chemistry', now() - interval '40 days'),
   ('${P.closed}','unavailable','G Cl','01744444444','Road 4','Bangla', now() - interval '5 days');
  insert into public.registrations (role, user_email, name) values ('guardian','RAHIMA@freelink.test','Rahima'),
   ('tutor','other@freelink.test','Other');
`);

// ---------- helpers ----------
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
const nRows = n => noErr(r => r.length === n);
const val = (key, expected) => noErr(r => JSON.stringify(r[0]?.[key]) === JSON.stringify(expected));

console.log('\n== signup trigger ==');
await t('email-only user gets display_name from email', 'super', `select display_name from profiles where id='${U.guardian}'`, val('display_name', 'rahima'));
await t('SQL editor can suspend a user directly', 'super', `select status from profiles where id='${U.susp}'`, val('status', 'suspended'));
await t('Google user gets full_name', 'super', `select display_name from profiles where id='${U.google}'`, val('display_name', 'Google Person'));

console.log('\n== anon (public website) ==');
await t('anon reads no rows from posts table', 'anon', `select * from posts`, nRows(0));
await t('anon sees open + closed posts in posts_public', 'anon', `select * from posts_public`, nRows(4));
await t('posts_public has no guardian_phone column', 'anon', `select guardian_phone from posts_public`, isErr(/does not exist/));
await t('anon reads no profiles', 'anon', `select * from profiles`, nRows(0));
await t('anon reads no registrations', 'anon', `select * from registrations`, nRows(0));
await t('anon reads no interests', 'anon', `select * from post_interests`, nRows(0));
await t('anon reads no audit_log', 'anon', `select * from audit_log`, nRows(0));
await t('anon interest, today\'s payload', 'anon', `insert into post_interests (post_id,tutor_name,tutor_phone) values ($1,'Tutor A','01812345678')`, noErr(), [P.open]);
await t('anon interest, phone with spaces/dash', 'anon', `insert into post_interests (post_id,tutor_name,tutor_phone) values ($1,'Tutor B','018 1234-5679')`, noErr(), [P.open]);
await t('anon interest, bad phone rejected', 'anon', `insert into post_interests (post_id,tutor_name,tutor_phone) values ($1,'Tutor C','12345')`, isErr(/row-level security/), [P.open]);
await t('anon interest on closed post rejected', 'anon', `insert into post_interests (post_id,tutor_name,tutor_phone) values ($1,'Tutor D','01812345678')`, isErr(/row-level security/), [P.closed]);
await t('anon interest claiming a profile rejected', 'anon', `insert into post_interests (post_id,tutor_name,tutor_phone,tutor_profile_id) values ($1,'Tutor E','01812345601',$2)`, isErr(/row-level security/), [P.open, U.tutor]);
await t('anon cannot call admin_stats', 'anon', `select admin_stats()`, isErr());
await t('anon cannot call next_post_code', 'anon', `select next_post_code()`, isErr(/permission denied/));
await t('anon cannot call log_admin_action', 'anon', `select log_admin_action('x','posts',null,'{}')`, isErr(/permission denied/));
await t('anon cannot call complete_onboarding', 'anon', `select complete_onboarding('{}')`, isErr(/permission denied/));
await t('anon cannot update posts', 'anon', `update posts set status='matched' returning id`, (r, e) => [!!e || r.length === 0, e?.message ?? JSON.stringify(r)]);
const noChange = (r, e) => [!!e && /permission denied/.test(e.message), e?.message ?? 'went through: ' + JSON.stringify(r)];
await t('anon cannot update posts through posts_public', 'anon', `update posts_public set status='matched' returning id`, noChange);
await t('anon cannot delete posts through posts_public', 'anon', `delete from posts_public returning id`, noChange);
await t('anon cannot add posts through posts_public', 'anon', `insert into posts_public (subject) values ('Fake') returning id`, noChange);
await t('signed-in user cannot update posts through posts_public', 'stranger', `update posts_public set status='matched' returning id`, noChange);
await t('anon cannot truncate posts', 'anon', `truncate posts cascade`, noChange);
await t('anon cannot delete interests', 'anon', `delete from post_interests returning id`, noChange);
await t('interest_count counted live in view', 'anon', `select interest_count from posts_public where id=$1`, val('interest_count', 2), [P.open]);

console.log('\n== guardian onboarding + requests ==');
await t('complete_onboarding as guardian', 'guardian', `select complete_onboarding($1)`, noErr(),
  [JSON.stringify({ display_name: 'Rahima Begum', phone: '017 1111-2222', area: 'Dhanmondi', primary_audience: 'guardian', age_band: '18+', onboarding: { class: 'Class 9' }, terms_version: '2026-12-03' })]);
await t('profile updated, phone normalised', 'guardian', `select display_name, phone, primary_audience, onboarded_at is not null as done from profiles where id=auth.uid()`,
  noErr(r => r[0].phone === '01711112222' && r[0].display_name === 'Rahima Begum' && r[0].done));
await t('guardian role added', 'guardian', `select role::text from profile_roles where profile_id=auth.uid()`, noErr(r => r.map(x => x.role).join() === 'guardian'));
await t('earlier registration linked by email (case-insensitive)', 'guardian', `select name from registrations`, noErr(r => r.length === 1 && r[0].name === 'Rahima'));
await t('no age answer rejected', 'stranger', `select complete_onboarding('{"primary_audience":"student"}')`, isErr(/13 or older/));
await t('13-17 without parent consent rejected', 'stranger', `select complete_onboarding('{"primary_audience":"student","age_band":"13-17"}')`, isErr(/parent or guardian/));
await t('13-17 guardian account rejected', 'stranger', `select complete_onboarding('{"primary_audience":"guardian","age_band":"13-17","guardian_consent":true}')`, isErr(/adults/));
await t('13-17 business account rejected', 'stranger', `select complete_onboarding('{"primary_audience":"business","age_band":"13-17","guardian_consent":true}')`, isErr(/adults/));
await t('student onboarding stores level school', 'google', `select complete_onboarding('{"primary_audience":"student","age_band":"13-17","guardian_consent":true,"display_name":"Kid"}')`, noErr());
await t('student is a school student', 'google', `select student_level, primary_audience from profiles where id=auth.uid()`, noErr(r => r[0].student_level === 'school' && r[0].primary_audience === 'student'));
await t('bad audience rejected', 'stranger', `select complete_onboarding('{"primary_audience":"hacker"}')`, isErr(/pick who you are/));
let myPost;
await t('submit_post_request -> pending', 'guardian', `select submit_post_request($1) as id`, noErr(r => (myPost = r[0].id)),
  [JSON.stringify({ subject: 'English', grade: 'Class 9', days_per_week: '3', tutor_gender: 'Female' })]);
await t('pending post hidden from posts_public', 'anon', `select * from posts_public where id=$1`, nRows(0), [myPost]);
await t('my_posts shows it as pending', 'guardian', `select status from my_posts()`, noErr(r => r.length === 1 && r[0].status === 'pending'));
await t('guardian reads own post row only', 'guardian', `select id from posts`, noErr(r => r.length === 1 && r[0].id === myPost));
await t('guardian cannot update own post directly', 'guardian', `update posts set status='available' where id=$1 returning id`, (r, e) => [!!e || r.length === 0, e?.message ?? JSON.stringify(r)], [myPost]);
await t('guardian cannot see others\' interests', 'guardian', `select * from post_interests`, nRows(0));
await t('anon interest on pending post rejected', 'anon', `insert into post_interests (post_id,tutor_name,tutor_phone) values ($1,'T','01812345678')`, isErr(/row-level security/), [myPost]);
for (let i = 2; i <= 5; i++) await as('guardian', () => q(`select submit_post_request('{"subject":"S${i}"}')`));
await t('6th pending request rejected', 'guardian', `select submit_post_request('{"subject":"S6"}')`, isErr(/5 requests/));
await t('request without phone rejected', 'stranger', `select submit_post_request('{"subject":"Maths"}')`, isErr(/phone/));
await t('stranger cannot close guardian\'s post', 'stranger', `select close_my_post($1)`, isErr(/not your open request/), [myPost]);

console.log('\n== self-service roles + profile protection ==');
await t('user cannot self-grant admin', 'stranger', `insert into profile_roles (profile_id, role) values (auth.uid(),'admin')`, isErr(/row-level security/));
await t('user cannot self-grant studio_client', 'stranger', `insert into profile_roles (profile_id, role) values (auth.uid(),'studio_client')`, isErr(/row-level security/));
await t('user can self-add tutor', 'stranger', `insert into profile_roles (profile_id, role) values (auth.uid(),'tutor')`, noErr());
await t('user cannot add role to someone else', 'stranger', `insert into profile_roles (profile_id, role) values ($1,'tutor')`, isErr(/row-level security/), [U.guardian]);
await t('suspended user cannot un-suspend self', 'susp', `update profiles set status='active' where id=auth.uid() returning status`, (r, e) => [!!e || r.length === 0 || r[0].status === 'suspended', e?.message ?? JSON.stringify(r)]);
await t('user cannot change own email', 'stranger', `update profiles set email='new@x.test' where id=auth.uid() returning email`, val('email', 'x@freelink.test'));
await t('user cannot update another profile', 'stranger', `update profiles set display_name='pwned' where id=$1 returning id`, nRows(0), [U.guardian]);
await t('user reads only own profile', 'stranger', `select id from profiles`, nRows(1));
await t('user cannot write audit_log', 'stranger', `insert into audit_log (action,target_table) values ('fake','x')`, isErr());
await t('user cannot call next_post_code', 'stranger', `select next_post_code()`, isErr(/permission denied/));
await t('user cannot call require_admin', 'stranger', `select require_admin()`, isErr(/permission denied/));
await t('user cannot call log_admin_action', 'stranger', `select log_admin_action('fake','posts',null,'{}')`, isErr());
await t('suspended admin is not admin', 'susp', `select is_admin() as a`, val('a', false));
await t('suspended admin cannot read audit_log', 'susp', `select * from audit_log`, nRows(0));
await t('suspended admin cannot approve', 'susp', `select admin_approve_post($1)`, isErr(/admin only/), [myPost]);
await t('suspended user cannot apply', 'susp', `insert into post_interests (post_id,tutor_name,tutor_phone) values ($1,'S','01812345602')`, isErr(/row-level security/), [P.open]);

await t('suspended user cannot edit own profile', 'susp', `update profiles set display_name='new' where id=auth.uid() returning id`, (r, e) => [!!e || r.length === 0, e?.message ?? JSON.stringify(r)]);
await t('suspended user cannot drop own roles', 'susp', `delete from profile_roles where profile_id=auth.uid() returning role`, (r, e) => [!!e || r.length === 0, e?.message ?? JSON.stringify(r)]);
await t('suspended user cannot add tutor details', 'susp', `insert into tutor_details (profile_id) values (auth.uid())`, isErr(/row-level security/));

console.log('\n== tutor ==');
await t('tutor onboarding with details', 'tutor', `select complete_onboarding($1)`, noErr(),
  [JSON.stringify({ display_name: 'Nafisa', phone: '01899999999', primary_audience: 'tutor', age_band: '13-17', guardian_consent: true, tutor: { university: 'DU', subjects: ['Maths', 'Physics'], areas: ['Dhanmondi'], curricula: ['English medium'] }, terms_version: 'x' })]);
await t('13-17 tutor saved with consent time', 'tutor', `select age_band, guardian_consent_at is not null as c from profiles where id=auth.uid()`, noErr(r => r[0].age_band === '13-17' && r[0].c));
await t('minor cannot edit own age to 18+', 'tutor', `update profiles set age_band='18+' where id=auth.uid() returning age_band`, val('age_band', '13-17'));
await t('13-17 cannot re-onboard as an 18+ guardian', 'tutor', `select complete_onboarding('{"primary_audience":"guardian","age_band":"18+"}')`, isErr(/adults/));
await t('age stays 13-17 after that try', 'tutor', `select age_band, primary_audience from profiles where id=auth.uid()`, noErr(r => r[0].age_band === '13-17' && r[0].primary_audience === 'tutor'));
await t('tutor_details saved', 'tutor', `select subjects from tutor_details where profile_id=auth.uid()`, val('subjects', ['Maths', 'Physics']));
await t('tutor cannot mark self checked', 'tutor', `update tutor_details set checked_at=now() where profile_id=auth.uid() returning checked_at`, val('checked_at', null));
await t('tutor applies with profile id', 'tutor', `insert into post_interests (post_id,tutor_name,tutor_phone,tutor_profile_id) values ($1,'Nafisa','01899999999',auth.uid())`, noErr(), [P.open2]);
await t('tutor duplicate application rejected', 'tutor', `insert into post_interests (post_id,tutor_name,tutor_phone,tutor_profile_id) values ($1,'Nafisa','01899999999',auth.uid())`, isErr(/duplicate|unique|already interested/), [P.open2]);
await t('tutor cannot apply as someone else', 'tutor', `insert into post_interests (post_id,tutor_name,tutor_phone,tutor_profile_id) values ($1,'X','01899999999',$2)`, isErr(/row-level security/), [P.open, U.stranger]);
await t('my_interests shows the application', 'tutor', `select subject, status from my_interests()`, noErr(r => r.length === 1 && r[0].subject === 'Physics'));
await t('tutor sees only own interest rows', 'tutor', `select * from post_interests`, nRows(1));
await t('tutor cannot call admin RPC', 'tutor', `select admin_set_role(auth.uid(),'admin',true)`, isErr(/admin only/));

console.log('\n== admin ==');
await t('admin reads all posts', 'admin', `select count(*)::int as n from posts`, val('n', 9));
await t('admin reads all profiles', 'admin', `select count(*)::int as n from profiles`, val('n', 7));
await t('admin reads all registrations', 'admin', `select count(*)::int as n from registrations`, val('n', 2));
await t('admin reads all interests', 'admin', `select count(*)::int as n from post_interests`, val('n', 3));
await t('approve gives FLT-058', 'admin', `select admin_approve_post($1) as c`, val('c', 'FLT-058'), [myPost]);
await t('approved post now on posts_public', 'anon', `select code, status from posts_public where id=$1`, noErr(r => r[0]?.code === 'FLT-058' && r[0].status === 'available'), [myPost]);
await t('approving twice rejected', 'admin', `select admin_approve_post($1)`, isErr(/not a pending post/), [myPost]);
let created;
await t('admin_create_post -> FLT-059', 'admin', `select admin_create_post($1) as id`, noErr(r => (created = r[0].id)),
  [JSON.stringify({ subject: 'ICT', area: 'Mirpur', fee_tk: '6000', days_per_week: '4', guardian_phone: '01700000000' })]);
await t('created post has code FLT-059', 'super', `select code from posts where id=$1`, val('code', 'FLT-059'), [created]);
await t('admin_update_post', 'admin', `select admin_update_post($1, '{"subject":"ICT (HSC)","fee_tk":"7000"}')`, noErr(), [created]);
await t('update saved, other fields kept', 'super', `select subject, fee_tk, area from posts where id=$1`, noErr(r => r[0].subject === 'ICT (HSC)' && r[0].fee_tk === 7000 && r[0].area === 'Mirpur'), [created]);
await t('mark matched', 'admin', `select admin_set_post_status($1,'matched','Nafisa')`, noErr(), [P.open2]);
await t('matched_with not in posts_public', 'anon', `select matched_with from posts_public`, isErr(/does not exist/));
await t('bad status rejected', 'admin', `select admin_set_post_status($1,'pending')`, isErr(/bad status/), [P.open2]);
await t('delete needs a reason', 'admin', `select admin_delete_post($1,'')`, isErr(/reason/), [P.open]);
// Tuition IDs (0600): FLT-### on every post that is not pending, whatever made it.
await t('board posts got an ID, FLT format', 'anon', `select count(*)::int n from posts_public where code !~ '^FLT-[0-9]{3,}$' or code is null`, val('n', 0));
await t('open fixture post has FLT-054..057 (after Instagram FLT-053)', 'super', `select code from posts where id=$1`, noErr(r => /^FLT-05[4-7]$/.test(r[0]?.code)), [P.open]);
await t('dashboard-style insert gets an ID', 'super', `insert into posts (status, subject) values ('available','Biology') returning code`, noErr(r => /^FLT-\d{3,}$/.test(r[0]?.code)));
await t('pending insert has no ID yet', 'super', `insert into posts (status, subject) values ('pending','Biology') returning code`, val('code', null));
await t('(clean up the extra posts)', 'super', `delete from posts where subject = 'Biology'`, noErr());
await t('old FL-0001 format refused', 'super', `insert into posts (status, subject, code) values ('available','Art','FL-0001')`, isErr(/posts_code_check/));
await t('cannot clear the ID of a board post', 'super', `update posts set code = null where id=$1`, noErr(), [P.open]);
await t('...it is given a new one instead', 'super', `select code from posts where id=$1`, noErr(r => /^FLT-\d{3,}$/.test(r[0]?.code)), [P.open]);
await t('soft delete', 'admin', `select admin_delete_post($1,'Duplicate of FLT-059')`, noErr(), [P.open]);
await t('deleted post gone from posts_public', 'anon', `select * from posts_public where id=$1`, nRows(0), [P.open]);
await t('interests on deleted post rejected', 'anon', `insert into post_interests (post_id,tutor_name,tutor_phone) values ($1,'T','01812345603')`, isErr(/row-level security/), [P.open]);
await t('restore', 'admin', `select admin_restore_post($1)`, noErr(), [P.open]);
await t('stale close needs >= 7 days', 'admin', `select admin_close_stale_posts(3)`, isErr(/7 days/));
await t('close posts older than 30 days closes 1', 'admin', `select admin_close_stale_posts(30) as n`, val('n', 1));
await t('admin_stats', 'admin', `select admin_stats() as s`, noErr(r => r[0].s.pending === 4 && r[0].s.users === 7 && r[0].s.by_audience.guardian === 1 && r[0].s.by_audience.student === 1));
await t('admin cannot remove own admin', 'admin', `select admin_set_role(auth.uid(),'admin',false)`, isErr(/own admin/));
await t('admin cannot suspend self', 'admin', `select admin_set_user_status(auth.uid(),'suspended')`, isErr(/yourself/));
await t('admin grants admin to admin2', 'admin', `select admin_set_role($1,'admin',true)`, noErr(), [U.admin2]);
await t('admin2 is admin', 'admin2', `select is_admin() as a`, val('a', true));
await t('admin grants studio_client', 'admin', `select admin_set_role($1,'studio_client',true)`, noErr(), [U.stranger]);
await t('unknown role rejected', 'admin', `select admin_set_role($1,'god',true)`, isErr(/unknown role/), [U.stranger]);
await t('admin suspends stranger', 'admin', `select admin_set_user_status($1,'suspended')`, noErr(), [U.stranger]);
await t('suspended stranger cannot onboard', 'stranger', `select complete_onboarding('{"primary_audience":"guardian","age_band":"18+"}')`, isErr(/suspended/));
const refused = (r, e) => [!!e || r.length === 0, e?.message ?? JSON.stringify(r)];
await t('admin cannot mark tutor checked directly', 'admin', `update tutor_details set checked_at=now() where profile_id=$1 returning checked_at`, refused, [U.tutor]);
await t('admin marks tutor checked via RPC', 'admin', `select admin_set_tutor_checked($1, true)`, noErr(), [U.tutor]);
await t('tutor is checked, by the admin', 'super', `select checked_at is not null as c, checked_by from tutor_details where profile_id=$1`, noErr(r => r[0].c && r[0].checked_by === U.admin), [U.tutor]);
await t('check RPC on a non-tutor rejected', 'admin', `select admin_set_tutor_checked($1, true)`, isErr(/no tutor details/), [U.guardian]);
await t('tutor cannot call the check RPC', 'tutor', `select admin_set_tutor_checked(auth.uid(), true)`, isErr(/admin only/));
await t('audit_log has every admin action, actor set', 'admin', `select count(*)::int as n, bool_and(actor_id is not null) as a from audit_log`, noErr(r => r[0].n === 11 && r[0].a));
await t('admin cannot update posts directly (no audit)', 'admin', `update posts set status='matched' returning id`, refused);
await t('admin cannot delete posts directly (no audit)', 'admin', `delete from posts returning id`, refused);
await t('admin cannot insert posts directly (no audit)', 'admin', `insert into posts (subject, status) values ('x','available') returning id`, refused);
await t('admin cannot suspend directly (no audit)', 'admin', `update profiles set status='suspended' where id=$1 returning id`, refused, [U.guardian]);
await t('admin cannot grant roles directly (no audit)', 'admin', `insert into profile_roles (profile_id, role) values ($1,'employer') returning profile_id`, refused, [U.guardian]);
await t('admin cannot delete interests directly (no audit)', 'admin', `delete from post_interests returning id`, refused);
await t('admin2 removes admin from admin', 'admin2', `select admin_set_role($1,'admin',false)`, noErr(), [U.admin]);
await t('last active admin cannot be removed (suspended admins do not count)', 'super', `select count(*)::int as n from profile_roles r join profiles p on p.id=r.profile_id where role='admin' and p.status='active'`, val('n', 1));
await t('admin2 is now the only active admin and cannot drop it', 'admin2', `select admin_set_role(auth.uid(),'admin',false)`, isErr(/own admin|at least one admin/));
await t('audit_log cannot be edited by admin', 'admin', `update audit_log set action='x' returning id`, (r, e) => [!!e || r.length === 0, e?.message ?? JSON.stringify(r)]);
await t('admin cannot forge audit rows directly', 'admin', `insert into audit_log (action,target_table) values ('fake','x')`, isErr());

console.log('\n== spam brake on interests ==');
await db.exec(`insert into posts (subject, status) select 'Spam test ' || lpad(g::text, 2, '0'), 'available' from generate_series(1, 17) g`);
const spamPosts = (await db.query(`select id from posts where subject like 'Spam test %' order by subject`)).rows.map(r => r.id);
await t('first interest from a phone is fine', 'anon', `insert into post_interests (post_id,tutor_name,tutor_phone) values ($1,'S','01955555555')`, noErr(), [spamPosts[0]]);
await t('same phone, other spelling, same post rejected', 'anon', `insert into post_interests (post_id,tutor_name,tutor_phone) values ($1,'S','+88 019-5555-5555')`, isErr(/already interested/), [spamPosts[0]]);
for (let i = 1; i < 15; i++) await as('anon', () => q(`insert into post_interests (post_id,tutor_name,tutor_phone) values ($1,'S','01955555555')`, [spamPosts[i]]));
await t('16th interest from one phone in a day rejected', 'anon', `insert into post_interests (post_id,tutor_name,tutor_phone) values ($1,'S','01955555555')`, isErr(/too many/), [spamPosts[15]]);
await t('a different phone still works', 'anon', `insert into post_interests (post_id,tutor_name,tutor_phone) values ($1,'S','01966666666')`, noErr(), [spamPosts[15]]);
await t('interest count only counts the real ones', 'anon', `select interest_count from posts_public where id=$1`, val('interest_count', 1), [spamPosts[0]]);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) { console.log('Failures:\n - ' + failures.join('\n - ')); process.exit(1); }
