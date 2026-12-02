// Mock-mode data store. Seeds from assets/data/mock-posts.json and keeps edits in
// localStorage (this browser only). Never used in live mode.
const KEY = 'freelink-mock-v1';
const DAY = 86400000;
let state = null;

export const MOCK_STORAGE_KEY = KEY;

function persist() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* in-memory only */ } }

async function seed() {
  const res = await fetch('/assets/data/mock-posts.json');
  if (!res.ok) throw new Error('Could not load mock-posts.json');
  const doc = await res.json();
  const now = Date.now();
  const posts = doc.posts.map((p) => {
    const { hours_ago, ...rest } = p;
    return { ...rest, created_at: new Date(now - hours_ago * 3600000).toISOString() };
  });
  const interests = doc.interests.map((i) => {
    const { hours_ago, ...rest } = i;
    return { ...rest, created_at: new Date(now - hours_ago * 3600000).toISOString() };
  });
  const maxCode = Math.max(...posts.map((p) => parseInt(String(p.code).replace(/\D/g, ''), 10) || 0));
  return { posts, interests, nextCode: maxCode + 1 };
}

export async function initStore() {
  if (state) return state;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) { const s = JSON.parse(raw); if (s && s.posts && s.interests) { state = s; return state; } }
  } catch (e) { /* fall through to seed */ }
  state = await seed();
  persist();
  return state;
}

export const codeFor = (n) => 'FL-' + String(n).padStart(4, '0');

const withCount = (s, p) => ({ ...p, interest_count: s.interests.filter((i) => i.post_id === p.id).length });

/** All posts (admin pages). With { offset, limit }: one page, newest first, like the live query. */
export async function listPosts(page) {
  const s = await initStore();
  if (!page) return s.posts.map((p) => withCount(s, p));
  const { offset = 0, limit = 30 } = page;
  return s.posts.slice()
    .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))
    .slice(offset, offset + limit)
    .map((p) => withCount(s, p));
}

/** One post by FL code or id, or null. */
export async function getPost(key) {
  const s = await initStore();
  const k = String(key).toUpperCase();
  const p = s.posts.find((x) => String(x.code).toUpperCase() === k || String(x.id) === String(key));
  return p ? withCount(s, p) : null;
}
export async function listInterests() { return (await initStore()).interests.slice(); }
export async function nextCode() { return codeFor((await initStore()).nextCode); }

export async function addInterest({ post_id, tutor_name, tutor_phone }) {
  const s = await initStore();
  s.interests.push({ post_id, tutor_name, tutor_phone, university: null, note: null, created_at: new Date().toISOString() });
  persist();
}

export async function addPost(row) {
  const s = await initStore();
  const n = parseInt(String(row.code).replace(/\D/g, ''), 10);
  if (n >= s.nextCode) s.nextCode = n + 1;
  s.posts.push({ id: 'mock-' + String(row.code).replace(/\D/g, ''), image_url: null, institution_name: null, start_date: null, status: 'available', matched_with: null, ...row, created_at: new Date().toISOString() });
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
