// Accounts facade: every page imports from here, never from accounts-mock/live directly.
//   Mock mode (localhost / ?mock=1): fake logins + mock data (accounts-mock.js).
//   Live mode: Supabase Auth + RPCs (accounts-live.js), only when ACCOUNTS_LIVE is true.
//   Live with ACCOUNTS_LIVE false: accountsEnabled is false; pages show "coming soon".
// Pages are not secret; data is. Hiding things here is cosmetic, RLS is the real lock.
import { isMock, withMode } from '../mode.js';
import { ACCOUNTS_LIVE } from '../config.js';
import { homeFor } from './side.js';

export const accountsEnabled = isMock || ACCOUNTS_LIVE;

let implPromise;
function impl() {
  if (!accountsEnabled) return Promise.reject(new Error('Accounts are not switched on yet.'));
  if (!implPromise) implPromise = isMock ? import('./accounts-mock.js') : import('./accounts-live.js');
  return implPromise;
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
export const isOnboarded = (s) => !!s && (!!s.profile.onboarded_at || isAdmin(s));
export const firstName = (s) => (s?.profile.display_name || '').split(' ')[0] || 'there';

/** Where to go: a safe same-site path from ?next=, else the fallback. */
export function safeNext(fallback = '/account/') {
  const n = new URLSearchParams(location.search).get('next') || '';
  return n.startsWith('/') && !n.startsWith('//') ? n : fallback;
}
export const loginUrl = (next = location.pathname + location.search) => withMode('/login/?next=' + encodeURIComponent(next));
// With no particular page to go back to (none, home or the account page), people land on their own
// side: parents and students on "find a tutor", tutors on the board, businesses on /business/ (side.js).
// Admins keep the account page.
export const ownLanding = (s, next) =>
  (!next || next === '/' || next === '/account/') ? (isAdmin(s) ? '/account/' : homeFor(s)) : next;
export function afterLogin(s, next = safeNext('')) {
  if (!isOnboarded(s)) return withMode('/welcome/' + (next ? '?next=' + encodeURIComponent(next) : ''));
  return withMode(ownLanding(s, next));
}

/** On pages that need a user: returns the session, or sends them to log in / onboarding. */
export async function requireSession({ onboarded = true } = {}) {
  const s = await getSession();
  if (!s) { location.replace(loginUrl()); return null; }
  if (onboarded && !isOnboarded(s)) { location.replace(withMode('/welcome/?next=' + encodeURIComponent(location.pathname))); return null; }
  return s;
}

/* ---------- auth ---------- */
export const sendCode = call('sendCode');
export async function verifyCode(email, code) { return changed(await (await impl()).verifyCode(email, code)); }
export async function signInWithGoogle(email, next) { return changed(await (await impl()).signInWithGoogle(email, next)); }
export async function signOut() { await (await impl()).signOut(); changed(null); }

/* ---------- the signed-in user (functions that return a new session refresh the cache) ---------- */
const refreshing = (name) => async (...args) => changed(await (await impl())[name](...args));
export const completeOnboarding = refreshing('completeOnboarding');
export const updateProfile = refreshing('updateProfile');
export const saveTutorDetails = refreshing('saveTutorDetails');
export const addRole = refreshing('addRole');
export const submitPostRequest = call('submitPostRequest');
export const myPosts = call('myPosts');
export const closeMyPost = call('closeMyPost');
export const myInterests = call('myInterests');
export const exportMyData = call('exportMyData');
export async function deleteMyAccount() { await (await impl()).deleteMyAccount(); changed(null); }
export const openPosts = call('openPosts');

/* ---------- admin ---------- */
export const adminListPosts = call('adminListPosts');
export const adminInterests = call('adminInterests');
export const adminCreatePost = call('adminCreatePost');
export const adminUpdatePost = call('adminUpdatePost');
export const adminApprovePost = call('adminApprovePost');
export const adminSetPostStatus = call('adminSetPostStatus');
export const adminDeletePost = call('adminDeletePost');
export const adminRestorePost = call('adminRestorePost');
export const adminCloseStale = call('adminCloseStale');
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
