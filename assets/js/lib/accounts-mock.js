// Mock implementation of the accounts API. Same function names and the same rules as the
// SQL in supabase/migrations (…000400 account RPCs, …000500 admin RPCs), so the pages behave
// the same once they switch to accounts-live.js. Data lives in the mock store (localStorage).
import { initStore, saveStore, takeCode, mockId, isPublic } from './mock-store.js';

const AUTH_KEY = 'freelink-mock-auth';
const OTP_KEY = 'freelink-mock-otp';
export const MOCK_AUTH_KEY = AUTH_KEY;

const now = () => new Date().toISOString();
const PHONE_RE = /^(\+?88)?01[3-9]\d{8}$/;
const cleanPhone = (v) => String(v || '').replace(/[\s-]/g, '');
const cut = (v, n) => (v == null || v === '' ? null : String(v).trim().slice(0, n) || null);
const fail = (msg) => { throw new Error(msg); };

function sessionId() { try { return JSON.parse(localStorage.getItem(AUTH_KEY) || 'null')?.userId || null; } catch (e) { return null; } }
function setSessionId(id) {
  try { id ? localStorage.setItem(AUTH_KEY, JSON.stringify({ userId: id })) : localStorage.removeItem(AUTH_KEY); } catch (e) { /* ignore */ }
}

async function me() {
  const s = await initStore();
  const id = sessionId();
  return { s, p: id ? s.people.find((x) => x.id === id) || null : null };
}
async function needUser() {
  const { s, p } = await me();
  if (!p) fail('Please log in first.');
  if (p.status !== 'active') fail('This account is suspended. Message FreeLink on WhatsApp if you think this is a mistake.');
  return { s, p };
}
async function needAdmin() {
  const { s, p } = await me();
  if (!p || p.status !== 'active' || !p.roles.includes('admin')) fail('Admins only.');
  return { s, p };
}
function audit(s, actor, action, table, target, details = {}) {
  s.audit.unshift({ id: s.audit.length + 1, actor_id: actor.id, action, target_table: table, target_id: target, details, created_at: now() });
}

const toSession = (p) => (p ? {
  user: { id: p.id, email: p.email },
  profile: p,
  roles: p.roles.slice(),
  tutor: p.tutor || null,
} : null);

/* ---------------- auth ---------------- */
export async function getSession() { const { p } = await me(); return toSession(p); }

export async function sendCode(email) {
  const code = String(Math.floor(100000 + Math.random() * 900000));
  try { sessionStorage.setItem(OTP_KEY, JSON.stringify({ email: email.toLowerCase(), code, at: Date.now() })); } catch (e) { /* ignore */ }
  console.info('[mock] Login code for', email, 'is', code, '(nothing was emailed)');
  return { mockCode: code };
}

export async function verifyCode(email, code) {
  let pending = null;
  try { pending = JSON.parse(sessionStorage.getItem(OTP_KEY) || 'null'); } catch (e) { /* ignore */ }
  if (!pending || pending.email !== email.toLowerCase()) fail('Ask for a new code first.');
  if (Date.now() - pending.at > 10 * 60000) fail('That code has expired. Ask for a new one.');
  if (String(code).trim() !== pending.code) fail('That code is not right. Check the email and try again.');
  try { sessionStorage.removeItem(OTP_KEY); } catch (e) { /* ignore */ }
  return signInAs(email);
}

/** Mock Google: signs in with the given email (or a demo Gmail address). */
export async function signInWithGoogle(email) {
  return signInAs(email || 'new.google.user@gmail.com', true);
}

async function signInAs(email, google = false) {
  const s = await initStore();
  const e = email.toLowerCase();
  let p = s.people.find((x) => x.email.toLowerCase() === e);
  if (!p) {
    // Mirrors handle_new_user(): Google gives a name, email codes don't.
    const local = e.split('@')[0];
    p = {
      id: mockId('p'), email: e,
      display_name: google ? local.replace(/[._]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) : local,
      phone: null, area: null, primary_audience: null, student_level: null, onboarding: {},
      onboarded_at: null, status: 'active', created_at: now(), roles: [],
    };
    s.people.push(p);
    saveStore();
  }
  setSessionId(p.id);
  return toSession(p);
}

export async function signOut() { setSessionId(null); }

/** Mock bar "Act as": switch to a seeded person, or null for a guest. */
export async function actAs(id) { setSessionId(id); }
export async function mockPeople() { return (await initStore()).people.slice(); }

/* ---------------- the signed-in user ---------------- */
export async function completeOnboarding(d) {
  const { s, p } = await needUser();
  const aud = d.primary_audience;
  if (!['guardian', 'tutor', 'student', 'business'].includes(aud)) fail('Pick who you are.');
  // Mirrors complete_onboarding(): 13+ only; 13-17 need a parent's OK; guardian/business are 18+.
  if (!['13-17', '18+'].includes(d.age_band)) fail('FreeLink accounts are for people aged 13 or older.');
  if (d.age_band === '13-17' && d.guardian_consent !== true) fail('Under 18: a parent or guardian needs to agree first.');
  if (['guardian', 'business'].includes(aud) && d.age_band !== '18+') fail('Guardian and business accounts are for adults (18+).');
  const phone = cleanPhone(d.phone);
  if (phone && !PHONE_RE.test(phone)) fail('Please enter an 11-digit Bangladeshi mobile number, e.g. 01712345678.');
  Object.assign(p, {
    display_name: cut(d.display_name, 80) || p.display_name,
    phone: phone || null,
    area: cut(d.area, 80),
    primary_audience: aud,
    student_level: aud === 'student' ? 'school' : null,
    age_band: p.age_band || d.age_band,
    guardian_consent_at: (p.age_band || d.age_band) === '13-17' ? (p.guardian_consent_at || now()) : null,
    onboarding: d.onboarding || {},
    onboarded_at: p.onboarded_at || now(),
    terms_version: d.terms_version, terms_accepted_at: now(),
  });
  const role = { guardian: 'guardian', tutor: 'tutor', student: 'student' }[aud];
  if (role && !p.roles.includes(role)) p.roles.push(role);
  if (aud === 'tutor' && d.tutor) p.tutor = { ...(p.tutor || {}), ...cleanTutor(d.tutor), checked_at: p.tutor?.checked_at || null };
  saveStore();
  return toSession(p);
}

function cleanTutor(t) {
  const list = (a, n) => (Array.isArray(a) ? a : String(a || '').split(',')).map((x) => String(x).trim().slice(0, 60)).filter(Boolean).slice(0, n);
  return {
    university: cut(t.university, 120),
    subjects: list(t.subjects, 20),
    areas: list(t.areas, 10),
    curricula: list(t.curricula, 6),
    available: t.available !== false,
  };
}

export async function updateProfile(d) {
  const { p } = await needUser();
  const phone = cleanPhone(d.phone);
  if (phone && !PHONE_RE.test(phone)) fail('Please enter an 11-digit Bangladeshi mobile number, e.g. 01712345678.');
  if (!cut(d.display_name, 80)) fail('Please add your name.');
  Object.assign(p, { display_name: cut(d.display_name, 80), phone: phone || null, area: cut(d.area, 80) });
  saveStore();
  return toSession(p);
}

export async function saveTutorDetails(t) {
  const { p } = await needUser();
  p.tutor = { ...(p.tutor || {}), ...cleanTutor(t), checked_at: p.tutor?.checked_at || null };
  if (!p.roles.includes('tutor')) p.roles.push('tutor');
  saveStore();
  return toSession(p);
}

const SELF_ROLES = ['guardian', 'tutor', 'student', 'candidate'];
export async function addRole(role) {
  const { p } = await needUser();
  if (!SELF_ROLES.includes(role)) fail('That role is added by FreeLink.');
  if (!p.roles.includes(role)) p.roles.push(role);
  saveStore();
  return toSession(p);
}

export async function submitPostRequest(d) {
  const { s, p } = await needUser();
  if (!p.phone) fail('Add a phone number to your account first.');
  if (!cut(d.subject, 120)) fail('Subject is required.');
  if (!d.days_per_week) fail('Choose how many days a week.');
  if (s.posts.filter((x) => x.owner_profile_id === p.id && x.status === 'pending').length >= 5) fail('You already have 5 requests waiting for approval.');
  const row = {
    id: mockId('req'), status: 'pending', owner_profile_id: p.id, guardian_name: p.display_name, guardian_phone: p.phone, guardian_address: null,
    subject: cut(d.subject, 120), grade: cut(d.grade, 40), curriculum: cut(d.curriculum, 60), institution_name: cut(d.institution_name, 120),
    budget: cut(d.budget, 60), start_date: cut(d.start_date, 60), notes: cut(d.notes, 600), area: cut(d.area, 80) || p.area,
    days_per_week: d.days_per_week ? Number(d.days_per_week) : null, fee_tk: null, tutor_gender: d.tutor_gender || null, mode: cut(d.mode, 40),
    image_url: null, matched_with: null, code: null, approved_at: null, deleted_at: null, deleted_reason: null, created_at: now(),
  };
  s.posts.push(row);
  if (!p.roles.includes('guardian')) p.roles.push('guardian');
  saveStore();
  return row.id;
}

export async function myPosts() {
  const { s, p } = await needUser();
  return s.posts.filter((x) => x.owner_profile_id === p.id && !x.deleted_at)
    .map((x) => ({ ...x, interest_count: s.interests.filter((i) => i.post_id === x.id).length }))
    .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
}

export async function closeMyPost(id) {
  const { s, p } = await needUser();
  const x = s.posts.find((y) => y.id === id && y.owner_profile_id === p.id && ['pending', 'available'].includes(y.status) && !y.deleted_at);
  if (!x) fail('That is not one of your open requests.');
  x.status = 'unavailable';
  saveStore();
}

export async function myInterests() {
  const { s, p } = await needUser();
  return s.interests.filter((i) => i.tutor_profile_id === p.id).map((i) => {
    const x = s.posts.find((y) => y.id === i.post_id) || {};
    return {
      interest_id: i.id, created_at: i.created_at, post_id: i.post_id, code: x.code, subject: x.subject, grade: x.grade,
      area: x.area, budget: x.budget, status: x.deleted_at ? 'unavailable' : x.status,
    };
  }).sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
}

export async function exportMyData() {
  const { s, p } = await needUser();
  return {
    exported_at: now(),
    profile: { ...p },
    requests: s.posts.filter((x) => x.owner_profile_id === p.id),
    interests: s.interests.filter((i) => i.tutor_profile_id === p.id),
  };
}

export async function deleteMyAccount() {
  const { s, p } = await me();
  if (!p) fail('Please log in first.');
  // Mirrors "on delete set null": requests and interests stay for the team, without the link.
  s.posts.forEach((x) => { if (x.owner_profile_id === p.id) x.owner_profile_id = null; });
  s.interests.forEach((i) => { if (i.tutor_profile_id === p.id) i.tutor_profile_id = null; });
  s.people = s.people.filter((x) => x.id !== p.id);
  saveStore();
  setSessionId(null);
}

/* ---------------- admin ---------------- */
const withCount = (s, x) => ({ ...x, interest_count: s.interests.filter((i) => i.post_id === x.id).length });

export async function adminListPosts() {
  const { s } = await needAdmin();
  return s.posts.map((x) => withCount(s, x)).sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
}
export async function adminInterests() { const { s } = await needAdmin(); return s.interests.slice(); }

const POST_FIELDS = { subject: 120, grade: 40, curriculum: 60, institution_name: 120, budget: 60, start_date: 60, notes: 600, image_url: 300, area: 80, mode: 40 };
function applyFields(x, d) {
  for (const [k, n] of Object.entries(POST_FIELDS)) if (k in d) x[k] = cut(d[k], n);
  if ('fee_tk' in d) x.fee_tk = d.fee_tk === '' || d.fee_tk == null ? null : Math.max(0, parseInt(d.fee_tk, 10) || 0);
  if ('days_per_week' in d) x.days_per_week = d.days_per_week === '' || d.days_per_week == null ? null : Math.min(7, Math.max(1, parseInt(d.days_per_week, 10) || 1));
  if ('tutor_gender' in d) x.tutor_gender = d.tutor_gender || null;
}

export async function adminCreatePost(d) {
  const { s, p } = await needAdmin();
  if (!cut(d.subject, 120)) fail('Subject is required.');
  const code = await takeCode();
  const x = {
    id: mockId('post'), status: 'available', code, owner_profile_id: null, guardian_name: cut(d.guardian_name, 80), guardian_phone: cut(d.guardian_phone, 20),
    matched_with: null, approved_at: now(), deleted_at: null, deleted_reason: null, created_at: now(),
  };
  applyFields(x, d);
  s.posts.push(x);
  audit(s, p, 'post.create', 'posts', x.id, { code });
  saveStore();
  return x.id;
}

export async function adminUpdatePost(id, d) {
  const { s, p } = await needAdmin();
  const x = s.posts.find((y) => y.id === id);
  if (!x) fail('Post not found.');
  applyFields(x, d);
  audit(s, p, 'post.update', 'posts', id, { fields: Object.keys(d) });
  saveStore();
}

export async function adminApprovePost(id) {
  const { s, p } = await needAdmin();
  const x = s.posts.find((y) => y.id === id && y.status === 'pending' && !y.deleted_at);
  if (!x) fail('Not a pending post.');
  x.status = 'available'; x.approved_at = now();
  if (!x.code) x.code = await takeCode();
  audit(s, p, 'post.approve', 'posts', id, { code: x.code });
  saveStore();
  return x.code;
}

export async function adminSetPostStatus(id, status, matchedWith = null) {
  const { s, p } = await needAdmin();
  if (!['available', 'matched', 'unavailable'].includes(status)) fail('Bad status.');
  const x = s.posts.find((y) => y.id === id && !y.deleted_at);
  if (!x) fail('Post not found.');
  x.status = status;
  x.matched_with = status === 'matched' ? cut(matchedWith, 80) : null;
  x.approved_at = x.approved_at || now();
  if (!x.code && status === 'available') x.code = await takeCode();
  audit(s, p, 'post.status', 'posts', id, { status });
  saveStore();
}

export async function adminDeletePost(id, reason) {
  const { s, p } = await needAdmin();
  if (String(reason || '').trim().length < 3) fail('Give a reason (at least 3 letters).');
  const x = s.posts.find((y) => y.id === id && !y.deleted_at);
  if (!x) fail('Post not found.');
  x.deleted_at = now(); x.deleted_reason = cut(reason, 200);
  audit(s, p, 'post.delete', 'posts', id, { reason: x.deleted_reason });
  saveStore();
}

export async function adminRestorePost(id) {
  const { s, p } = await needAdmin();
  const x = s.posts.find((y) => y.id === id && y.deleted_at);
  if (!x) fail('Post not found.');
  x.deleted_at = null; x.deleted_reason = null;
  audit(s, p, 'post.restore', 'posts', id);
  saveStore();
}

export async function adminCloseStale(days) {
  const { s, p } = await needAdmin();
  if (days < 7) fail('At least 7 days.');
  const cutoff = Date.now() - days * 86400000;
  let n = 0;
  s.posts.forEach((x) => { if (x.status === 'available' && !x.deleted_at && Date.parse(x.created_at) < cutoff) { x.status = 'unavailable'; n++; } });
  audit(s, p, 'post.close_stale', 'posts', null, { days, closed: n });
  saveStore();
  return n;
}

export async function adminListUsers() {
  const { s } = await needAdmin();
  return s.people.slice().sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
}

const ALL_ROLES = ['guardian', 'tutor', 'student', 'admin', 'studio_client', 'employer', 'candidate'];
export async function adminSetRole(id, role, grant) {
  const { s, p } = await needAdmin();
  if (!ALL_ROLES.includes(role)) fail('Unknown role.');
  const u = s.people.find((x) => x.id === id);
  if (!u) fail('User not found.');
  if (grant) { if (!u.roles.includes(role)) u.roles.push(role); }
  else {
    if (role === 'admin' && id === p.id) fail('You cannot remove your own admin role.');
    if (role === 'admin' && s.people.filter((x) => x.roles.includes('admin')).length <= 1) fail('There must be at least one admin.');
    u.roles = u.roles.filter((r) => r !== role);
  }
  audit(s, p, grant ? 'role.grant' : 'role.revoke', 'profile_roles', id, { role });
  saveStore();
}

export async function adminSetUserStatus(id, status) {
  const { s, p } = await needAdmin();
  if (!['active', 'suspended'].includes(status)) fail('Bad status.');
  if (id === p.id) fail('You cannot suspend yourself.');
  const u = s.people.find((x) => x.id === id);
  if (!u) fail('User not found.');
  u.status = status;
  audit(s, p, 'user.' + status, 'profiles', id);
  saveStore();
}

export async function adminStats() {
  const { s } = await needAdmin();
  const D = 86400000, t = Date.now();
  const live = s.posts.filter((x) => !x.deleted_at);
  const recent = live.filter((x) => x.status !== 'pending' && t - Date.parse(x.created_at) < 90 * D);
  const byAud = {};
  s.people.forEach((u) => { const k = u.primary_audience || 'not_onboarded'; byAud[k] = (byAud[k] || 0) + 1; });
  return {
    pending: live.filter((x) => x.status === 'pending').length,
    open: live.filter((x) => x.status === 'available').length,
    matched_30d: live.filter((x) => x.status === 'matched').length,
    new_posts_7d: live.filter((x) => t - Date.parse(x.created_at) < 7 * D).length,
    interests_7d: s.interests.filter((i) => t - Date.parse(i.created_at) < 7 * D).length,
    stale_open_30d: live.filter((x) => x.status === 'available' && t - Date.parse(x.created_at) > 30 * D).length,
    users: s.people.length,
    users_7d: s.people.filter((u) => t - Date.parse(u.created_at) < 7 * D).length,
    by_audience: byAud,
    fill_rate_90d: recent.length ? Math.round(100 * recent.filter((x) => x.status === 'matched').length / recent.length) : null,
  };
}

export async function adminAudit() {
  const { s } = await needAdmin();
  return s.audit.map((a) => ({ ...a, actor_name: s.people.find((u) => u.id === a.actor_id)?.display_name || 'Unknown' }));
}

/** Open public posts (for the tutor's "matching tuitions" list). */
export async function openPosts() {
  const s = await initStore();
  return s.posts.filter((x) => isPublic(x) && x.status === 'available').map((x) => withCount(s, x));
}
