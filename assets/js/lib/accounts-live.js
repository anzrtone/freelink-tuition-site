// Live implementation of the accounts API: Supabase Auth + the RPCs in supabase/migrations.
// NOT USED until ACCOUNTS_LIVE = true in config.js (after the migrations are applied and tested).
// Same function names and return shapes as accounts-mock.js.
import { getClient } from './supabase.js';
import { friendly } from './page-guard.js';

async function sb() { return getClient(); }
function check({ data, error }) { if (error) { console.warn(error); throw new Error(friendly(error)); } return data; }
async function rpc(name, args) { return check(await (await sb()).rpc(name, args)); }

async function loadSession(client, user) {
  if (!user) return null;
  const [profile, roles] = await Promise.all([
    client.from('profiles').select('*').eq('id', user.id).maybeSingle(),
    client.from('profile_roles').select('role').eq('profile_id', user.id),
  ]);
  const p = check(profile);
  if (!p) return null;
  return { user: { id: user.id, email: user.email }, profile: p, roles: (check(roles) || []).map((r) => r.role) };
}

/* ---------------- auth ---------------- */
export async function getSession() {
  const client = await sb();
  const { data } = await client.auth.getSession();
  return loadSession(client, data.session?.user);
}

// Team only (ADR-0016). shouldCreateUser stays true so a new team member can be made admin after their
// first login; a non-admin sees nothing (RLS). The email carries a login link, and a 6-digit code too if
// the project's template has {{ .Token }}. The link comes back to /login/, where supabase-js (detectSessionInUrl) picks up
// the session. Its address must be in Supabase → Authentication → URL Configuration.
export async function sendCode(email, next) {
  const emailRedirectTo = location.origin + '/login/?next=' + encodeURIComponent(next || '/admin/');
  check(await (await sb()).auth.signInWithOtp({ email, options: { shouldCreateUser: true, emailRedirectTo } }));
  return {};
}

export async function verifyCode(email, code) {
  const client = await sb();
  const data = check(await client.auth.verifyOtp({ email, token: String(code).trim(), type: 'email' }));
  return loadSession(client, data.user);
}

export async function signInWithGoogle(_email, next) {
  const redirectTo = location.origin + '/login/?next=' + encodeURIComponent(next || '/admin/');
  check(await (await sb()).auth.signInWithOAuth({ provider: 'google', options: { redirectTo } }));
  return null; // the browser leaves for Google
}

export async function signOut() { await (await sb()).auth.signOut(); }

/* ---------------- tutor registration (anyone, migration 0700) ---------------- */
// The only thing a visitor can do: register_tutor() checks and stores it; visitors cannot read the table.
export const registerTutor = (d) => rpc('register_tutor', { p: d });

/* ---------------- admin (reads via RLS, writes via audited RPCs) ---------------- */
export async function adminListTutors() {
  return check(await (await sb()).from('tutors').select('*').order('created_at', { ascending: false }).limit(5000));
}
export const adminUpdateTutor = (id, d) => rpc('admin_update_tutor', { p_id: id, p: d });
export const adminDeleteTutor = (id, reason) => rpc('admin_delete_tutor', { p_id: id, p_reason: reason });
export async function adminListUsers() {
  const client = await sb();
  const [people, roles] = await Promise.all([
    client.from('profiles').select('*').order('created_at', { ascending: false }),
    client.from('profile_roles').select('profile_id, role'),
  ]);
  const byId = {};
  check(roles).forEach((r) => { (byId[r.profile_id] = byId[r.profile_id] || []).push(r.role); });
  return check(people).map((p) => ({ ...p, roles: byId[p.id] || [] }));
}
export const adminSetRole = (id, role, grant) => rpc('admin_set_role', { p_profile: id, p_role: role, p_grant: grant });
export const adminSetUserStatus = (id, status) => rpc('admin_set_user_status', { p_profile: id, p_status: status });
export const adminStats = () => rpc('admin_stats');
export async function adminAudit() {
  const client = await sb();
  const rows = check(await client.from('audit_log').select('*').order('created_at', { ascending: false }).limit(200));
  const ids = [...new Set(rows.map((r) => r.actor_id).filter(Boolean))];
  const people = ids.length ? check(await client.from('profiles').select('id, display_name').in('id', ids)) : [];
  const name = Object.fromEntries(people.map((p) => [p.id, p.display_name]));
  return rows.map((r) => ({ ...r, actor_name: name[r.actor_id] || 'Unknown' }));
}
