// Mock-mode data store. Seeds from assets/data/mock-posts.json + mock-people.json and keeps
// edits in localStorage (this browser only). Never used in live mode.
// Shapes mirror supabase/migrations (posts, post_interests, profiles + roles, audit_log).
const KEY = 'freelink-mock-v2';
const DAY = 86400000;
let state = null;

export const MOCK_STORAGE_KEY = KEY;

function persist() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* in-memory only */ } }
/** Save after a change made by another mock module (accounts-mock.js). */
export const saveStore = persist;

const iso = (msAgo) => new Date(Date.now() - msAgo).toISOString();
let idSeq = 0;
export const mockId = (prefix) => prefix + '-' + Date.now().toString(36) + (idSeq++).toString(36);

async function getJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error('Could not load ' + url);
  return res.json();
}

async function seed() {
  const [doc, ppl] = await Promise.all([getJson('/assets/data/mock-posts.json'), getJson('/assets/data/mock-people.json')]);
  const people = ppl.people.map(({ days_ago, onboarded_days_ago, ...p }) => ({
    ...p,
    created_at: iso(days_ago * DAY),
    onboarded_at: onboarded_days_ago == null ? null : iso(onboarded_days_ago * DAY),
  }));
  const byName = Object.fromEntries(people.map((p) => [p.display_name, p.id]));
  const posts = doc.posts.concat(ppl.posts).map((p) => {
    const { hours_ago, ...rest } = p;
    return {
      owner_profile_id: ppl.ownership[p.id] || null, approved_at: null, deleted_at: null, deleted_reason: null,
      ...rest, created_at: iso(hours_ago * 3600000),
    };
  });
  const interests = doc.interests.map((i, n) => {
    const { hours_ago, ...rest } = i;
    return { id: 'int-' + n, tutor_profile_id: byName[i.tutor_name] || null, ...rest, created_at: iso(hours_ago * 3600000) };
  });
  const maxCode = Math.max(...posts.map((p) => parseInt(String(p.code || '').replace(/\D/g, ''), 10) || 0));
  return { posts, interests, people, audit: [], nextCode: maxCode + 1 };
}

export async function initStore() {
  if (state) return state;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) { const s = JSON.parse(raw); if (s && s.posts && s.interests && s.people) { state = s; return state; } }
  } catch (e) { /* fall through to seed */ }
  state = await seed();
  persist();
  return state;
}

export const codeFor = (n) => 'FLT-' + String(n).padStart(3, '0');

const withCount = (s, p) => ({ ...p, interest_count: s.interests.filter((i) => i.post_id === p.id).length });
/** What posts_public shows: not pending, not deleted. */
export const isPublic = (p) => p.status !== 'pending' && !p.deleted_at;

/** With { offset, limit }: one page of PUBLIC posts, newest first, like the live view.
 *  Without: every post including pending and deleted (admin pages). */
export async function listPosts(page) {
  const s = await initStore();
  if (!page) return s.posts.map((p) => withCount(s, p));
  const { offset = 0, limit = 30 } = page;
  return s.posts.filter(isPublic)
    .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))
    .slice(offset, offset + limit)
    .map((p) => withCount(s, p));
}

/** One public post by FL code or id, or null. */
export async function getPost(key) {
  const s = await initStore();
  const k = String(key).toUpperCase();
  const p = s.posts.find((x) => isPublic(x) && (String(x.code).toUpperCase() === k || String(x.id) === String(key)));
  return p ? withCount(s, p) : null;
}
export async function listInterests() { return (await initStore()).interests.slice(); }
export async function nextCode() { return codeFor((await initStore()).nextCode); }
/** Take the next FL code (used when a post is published or approved). */
export async function takeCode() {
  const s = await initStore();
  const c = codeFor(s.nextCode);
  s.nextCode += 1;
  return c;
}

export async function addInterest({ post_id, tutor_name, tutor_phone, tutor_profile_id = null }) {
  const s = await initStore();
  if (tutor_profile_id && s.interests.some((i) => i.post_id === post_id && i.tutor_profile_id === tutor_profile_id)) {
    throw new Error('You already sent your interest for this tuition.');
  }
  s.interests.push({ id: mockId('int'), post_id, tutor_name, tutor_phone, tutor_profile_id, university: null, note: null, created_at: new Date().toISOString() });
  persist();
}

export async function addPost(row) {
  const s = await initStore();
  const n = parseInt(String(row.code).replace(/\D/g, ''), 10);
  if (n >= s.nextCode) s.nextCode = n + 1;
  s.posts.push({
    id: 'mock-' + String(row.code).replace(/\D/g, ''), image_url: null, institution_name: null, start_date: null,
    status: 'available', matched_with: null, owner_profile_id: null, approved_at: new Date().toISOString(),
    deleted_at: null, deleted_reason: null, ...row, created_at: new Date().toISOString(),
  });
  persist();
}

export async function setMatched(post_id, tutorName) {
  const s = await initStore();
  const p = s.posts.find((x) => x.id === post_id);
  if (p) { p.status = 'matched'; p.matched_with = tutorName; persist(); }
}
export async function reopen(post_id) {
  const s = await initStore();
  const p = s.posts.find((x) => x.id === post_id);
  if (p) { p.status = 'available'; p.matched_with = null; persist(); }
}
export function resetMock() { try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ } state = null; }
