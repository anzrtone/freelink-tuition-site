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
  const [profile, roles, tutor] = await Promise.all([
    client.from('profiles').select('*').eq('id', user.id).maybeSingle(),
    client.from('profile_roles').select('role').eq('profile_id', user.id),
    client.from('tutor_details').select('*').eq('profile_id', user.id).maybeSingle(),
  ]);
  const p = check(profile);
  if (!p) return null;
  return { user: { id: user.id, email: user.email }, profile: p, roles: (check(roles) || []).map((r) => r.role), tutor: check(tutor) };
}

/* ---------------- auth ---------------- */
export async function getSession() {
  const client = await sb();
  const { data } = await client.auth.getSession();
  return loadSession(client, data.session?.user);
}

// The email carries a login link, and a 6-digit code too if the project's template has
// {{ .Token }}. The link comes back to /login/, where supabase-js (detectSessionInUrl) picks up
// the session. Its address must be in Supabase → Authentication → URL Configuration.
export async function sendCode(email, next) {
  const emailRedirectTo = location.origin + '/login/?next=' + encodeURIComponent(next || '/account/');
  check(await (await sb()).auth.signInWithOtp({ email, options: { shouldCreateUser: true, emailRedirectTo } }));
  return {};
}

export async function verifyCode(email, code) {
  const client = await sb();
  const data = check(await client.auth.verifyOtp({ email, token: String(code).trim(), type: 'email' }));
  return loadSession(client, data.user);
}

export async function signInWithGoogle(_email, next) {
  const redirectTo = location.origin + '/login/?next=' + encodeURIComponent(next || '/account/');
  check(await (await sb()).auth.signInWithOAuth({ provider: 'google', options: { redirectTo } }));
  return null; // the browser leaves for Google
}

export async function signOut() { await (await sb()).auth.signOut(); }

/* ---------------- the signed-in user ---------------- */
export async function completeOnboarding(d) { await rpc('complete_onboarding', { p: d }); return getSession(); }

export async function updateProfile(d) {
  const client = await sb();
  const { data } = await client.auth.getUser();
  check(await client.from('profiles').update({
    display_name: d.display_name, phone: String(d.phone || '').replace(/[\s-]/g, '') || null, area: d.area || null,
  }).eq('id', data.user.id));
  return getSession();
}

export async function saveTutorDetails(t) {
  const client = await sb();
  const { data } = await client.auth.getUser();
  const list = (a) => (Array.isArray(a) ? a : String(a || '').split(',')).map((x) => x.trim()).filter(Boolean);
  check(await client.from('tutor_details').upsert({
    profile_id: data.user.id, university: t.university || null, subjects: list(t.subjects),
    areas: list(t.areas), curricula: list(t.curricula), available: t.available !== false,
  }));
  await client.from('profile_roles').upsert({ profile_id: data.user.id, role: 'tutor' }, { ignoreDuplicates: true });
  return getSession();
}

export async function addRole(role) {
  const client = await sb();
  const { data } = await client.auth.getUser();
  check(await client.from('profile_roles').upsert({ profile_id: data.user.id, role }, { ignoreDuplicates: true }));
  return getSession();
}

export const submitPostRequest = (d) => rpc('submit_post_request', { p: d });
export const myPosts = () => rpc('my_posts');
export const closeMyPost = (id) => rpc('close_my_post', { p_post: id });
export const myInterests = () => rpc('my_interests');

export async function exportMyData() {
  const s = await getSession();
  return { exported_at: new Date().toISOString(), profile: s?.profile, roles: s?.roles, tutor: s?.tutor, requests: await myPosts(), interests: await myInterests() };
}

export async function deleteMyAccount() {
  // Deleting an auth user needs the service key, so it is a request the team actions
  // (Edge Function `delete-account` is planned; until then the team deletes by hand, logged).
  throw new Error('To delete your account, message FreeLink on WhatsApp. We delete it within 7 days.');
}

/* ---------------- admin (reads via RLS, writes via audited RPCs) ---------------- */
export async function adminListPosts() {
  const client = await sb();
  const posts = check(await client.from('posts').select('*').order('created_at', { ascending: false }).limit(1000));
  const ints = check(await client.from('post_interests').select('post_id'));
  const n = {};
  ints.forEach((i) => { n[i.post_id] = (n[i.post_id] || 0) + 1; });
  return posts.map((p) => ({ ...p, interest_count: n[p.id] || 0 }));
}
export async function adminInterests() { return check(await (await sb()).from('post_interests').select('*').order('created_at')); }
export const adminCreatePost = (d) => rpc('admin_create_post', { p: d });
export const adminUpdatePost = (id, d) => rpc('admin_update_post', { p_post: id, p: d });
export const adminApprovePost = (id) => rpc('admin_approve_post', { p_post: id });
export const adminSetPostStatus = (id, status, matchedWith = null) => rpc('admin_set_post_status', { p_post: id, p_status: status, p_matched_with: matchedWith });
export const adminDeletePost = (id, reason) => rpc('admin_delete_post', { p_post: id, p_reason: reason });
export const adminRestorePost = (id) => rpc('admin_restore_post', { p_post: id });
export const adminCloseStale = (days) => rpc('admin_close_stale_posts', { p_days: days });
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

export async function openPosts() {
  return check(await (await sb()).from('posts_public').select('*').eq('status', 'available').order('created_at', { ascending: false }).limit(200));
}
