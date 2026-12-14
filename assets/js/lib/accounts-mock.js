// Mock implementation of the accounts API (team login + tutor registry). Same function names and
// the same rules as supabase/migrations …000700 (register_tutor, admin_update_tutor, …), so pages
// behave the same with accounts-live.js. Data lives in the mock store (localStorage).
import { initStore, saveStore, mockId } from './mock-store.js';

const AUTH_KEY = 'freelink-mock-auth';
const OTP_KEY = 'freelink-mock-otp';
export const MOCK_AUTH_KEY = AUTH_KEY;

const now = () => new Date().toISOString();
const fail = (msg) => { throw new Error(msg); };
const cut = (v, n) => { const t = String(v ?? '').trim().slice(0, n); return t || null; };

function sessionId() { try { return JSON.parse(localStorage.getItem(AUTH_KEY) || 'null')?.userId || null; } catch (e) { return null; } }
function setSessionId(id) {
  try { id ? localStorage.setItem(AUTH_KEY, JSON.stringify({ userId: id })) : localStorage.removeItem(AUTH_KEY); } catch (e) { /* ignore */ }
}
async function me() {
  const s = await initStore();
  const id = sessionId();
  return { s, p: id ? s.people.find((x) => x.id === id) || null : null };
}
async function needAdmin() {
  const { s, p } = await me();
  if (!p || p.status !== 'active' || !p.roles.includes('admin')) fail('Admins only.');
  return { s, p };
}
function audit(s, actor, action, table, target, details = {}) {
  s.audit.unshift({ id: s.audit.length + 1, actor_id: actor ? actor.id : null, action, target_table: table, target_id: target, details, created_at: now() });
}
const toSession = (p) => (p ? { user: { id: p.id, email: p.email }, profile: p, roles: p.roles.slice() } : null);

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
export async function signInWithGoogle(email) { return signInAs(email || 'new.google.user@gmail.com'); }
async function signInAs(email) {
  const s = await initStore();
  const e = email.toLowerCase();
  let p = s.people.find((x) => x.email.toLowerCase() === e);
  if (!p) {   // like handle_new_user(): anyone can sign in, but only admins see anything
    p = { id: mockId('p'), email: e, display_name: e.split('@')[0], phone: null, status: 'active', created_at: now(), roles: [] };
    s.people.push(p);
    saveStore();
  }
  setSessionId(p.id);
  return toSession(p);
}
export async function signOut() { setSessionId(null); }
export async function actAs(id) { setSessionId(id); }
export async function mockPeople() { return (await initStore()).people.slice(); }

/* ---------------- tutor registration (anyone) ---------------- */
export async function registerTutor(d) {
  const s = await initStore();
  const phone = String(d.phone || '').replace(/\D/g, '').slice(-11);
  const name = cut(d.name, 80);
  if (!name) fail('name is required');
  if (!/^01[3-9]\d{8}$/.test(phone)) fail('phone number is not valid');
  if (!['Male', 'Female'].includes(d.gender)) fail('gender is required');   // 0800
  const f = {
    name, gender: ['Male', 'Female'].includes(d.gender) ? d.gender : null, area: cut(d.area, 80), curriculum: cut(d.curriculum, 60),
    subjects: cut(d.subjects, 300), school: cut(d.school, 120), college: cut(d.college, 120), university: cut(d.university, 120),
    ssc_grades: cut(d.ssc_grades, 60), hsc_grades: cut(d.hsc_grades, 60), cgpa: cut(d.cgpa, 20), notes: cut(d.notes, 600),
  };
  const t = s.tutors.find((x) => x.phone === phone);
  if (!t) {
    s.tutors.push({ id: mockId('t'), phone, ...f, status: 'new', admin_notes: null, times_registered: 1, later: [], source: 'website', created_at: now(), updated_at: now() });
    saveStore();
    return 'new';
  }
  if (Date.now() - Date.parse(t.updated_at) < 10 * 60000) return 'already';
  t.times_registered += 1;
  t.later = [{ ...f, at: now() }, ...t.later].slice(0, 5);
  t.updated_at = now();
  saveStore();
  return 'again';
}

/* ---------------- admin ---------------- */
export async function adminListTutors() {
  const { s } = await needAdmin();
  return s.tutors.slice().sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
}
export async function adminUpdateTutor(id, d) {
  const { s, p } = await needAdmin();
  if ('status' in d && !['new', 'called', 'checked', 'inactive'].includes(d.status)) fail('bad status');
  const t = s.tutors.find((x) => x.id === id);
  if (!t) fail('tutor not found');
  if ('status' in d) t.status = d.status;
  if ('admin_notes' in d) t.admin_notes = cut(d.admin_notes, 2000);
  t.updated_at = now();
  audit(s, p, 'tutor.update', 'tutors', id, { fields: Object.keys(d), status: d.status ?? null });
  saveStore();
}
export async function adminDeleteTutor(id, reason) {
  const { s, p } = await needAdmin();
  if (String(reason || '').trim().length < 3) fail('give a reason');
  const i = s.tutors.findIndex((x) => x.id === id);
  if (i < 0) fail('tutor not found');
  s.tutors.splice(i, 1);
  audit(s, p, 'tutor.delete', 'tutors', id, { reason: String(reason).slice(0, 200) });
  saveStore();
}
export async function adminListUsers() {
  const { s } = await needAdmin();
  return s.people.slice().sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
}
export async function adminSetRole(id, role, grant) {
  const { s, p } = await needAdmin();
  if (role !== 'admin') fail('Unknown role.');
  const u = s.people.find((x) => x.id === id);
  if (!u) fail('User not found.');
  if (grant) { if (!u.roles.includes(role)) u.roles.push(role); }
  else {
    if (id === p.id) fail('You cannot remove your own admin role.');
    if (s.people.filter((x) => x.roles.includes('admin') && x.status === 'active').length <= 1) fail('There must be at least one admin.');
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
  const by = {};
  s.tutors.forEach((x) => { by[x.status] = (by[x.status] || 0) + 1; });
  return {
    tutors: s.tutors.length,
    new_7d: s.tutors.filter((x) => t - Date.parse(x.created_at) < 7 * D).length,
    new_30d: s.tutors.filter((x) => t - Date.parse(x.created_at) < 30 * D).length,
    by_status: by,
    admins: s.people.filter((u) => u.roles.includes('admin') && u.status === 'active').length,
  };
}
export async function adminAudit() {
  const { s } = await needAdmin();
  return s.audit.map((a) => ({ ...a, actor_name: s.people.find((u) => u.id === a.actor_id)?.display_name || 'Unknown' }));
}
