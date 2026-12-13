// Accounts facade: every page imports from here, never from accounts-mock/live directly.
//   Mock mode (localhost / ?mock=1): fake logins + mock data (accounts-mock.js).
//   Live mode: Supabase Auth + RPCs (accounts-live.js).
// Since 2026-12-13 (ADR-0016) only the team logs in, for /admin/. Visitors never log in; the one thing
// they send to Supabase is a tutor registration (registerTutor), which needs no login.
// Pages are not secret; data is. Hiding things here is cosmetic, RLS is the real lock.
import { isMock, withMode } from '../mode.js';
import { ACCOUNTS_LIVE } from '../config.js';

export const accountsEnabled = isMock || ACCOUNTS_LIVE;

let implPromise;
const load = () => (implPromise ||= isMock ? import('./accounts-mock.js') : import('./accounts-live.js'));
function impl() {
  if (!accountsEnabled) return Promise.reject(new Error('Team logins are switched off.'));
  return load();
}
const call = (name) => async (...args) => (await impl())[name](...args);

/* ---------- session (cached per page load; refreshed after changes) ---------- */
let cached;
export async function getSession({ fresh = false } = {}) {
  if (!accountsEnabled) return null;
  if (fresh || cached === undefined) {
    try { cached = await (await impl()).getSession(); } catch (e) { console.warn('session check failed', e); cached = null; }
  }
  return cached;
}
function changed(session) {
  cached = session === undefined ? undefined : session;
  window.dispatchEvent(new CustomEvent('freelink:auth', { detail: cached || null }));
  return session;
}

export const hasRole = (s, r) => !!s && s.roles.includes(r);
export const isAdmin = (s) => hasRole(s, 'admin') && s.profile.status === 'active';

/** Where to go: a safe same-site path from ?next=, else the fallback. */
export function safeNext(fallback = '/admin/') {
  const n = new URLSearchParams(location.search).get('next') || '';
  return n.startsWith('/') && !n.startsWith('//') ? n : fallback;
}
export const loginUrl = (next = location.pathname + location.search) => withMode('/login/?next=' + encodeURIComponent(next));
export const afterLogin = (_s, next = safeNext()) => withMode(next || '/admin/');

/* ---------- auth ---------- */
export const sendCode = call('sendCode');
export async function verifyCode(email, code) { return changed(await (await impl()).verifyCode(email, code)); }
export async function signInWithGoogle(email, next) { return changed(await (await impl()).signInWithGoogle(email, next)); }
export async function signOut() { await (await impl()).signOut(); changed(null); }

/* ---------- tutor registration (no login) ---------- */
export async function registerTutor(d) { return (await load()).registerTutor(d); }

/* ---------- admin ---------- */
export const adminListTutors = call('adminListTutors');
export const adminUpdateTutor = call('adminUpdateTutor');
export const adminDeleteTutor = call('adminDeleteTutor');
export const adminListUsers = call('adminListUsers');
export const adminSetRole = call('adminSetRole');
export const adminSetUserStatus = call('adminSetUserStatus');
export const adminStats = call('adminStats');
export const adminAudit = call('adminAudit');

/* ---------- mock only ---------- */
export async function mockActAs(id) {
  if (!isMock) return;
  const m = await impl();
  await m.actAs(id);
  changed(undefined);
}
export async function mockPeople() { return isMock ? (await impl()).mockPeople() : []; }
