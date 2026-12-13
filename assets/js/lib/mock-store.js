// Mock-mode data store: team logins, tutor registrations and the activity log, seeded from
// assets/data/mock-people.json + mock-tutors.json and kept in localStorage (this browser only).
// Never used in live mode. Shapes mirror supabase/migrations (profiles + roles, tutors, audit_log).
const KEY = 'freelink-mock-v3';
const DAY = 86400000;
let state = null;

export const MOCK_STORAGE_KEY = KEY;
function persist() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* in-memory only */ } }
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
  const [ppl, tut] = await Promise.all([getJson('/assets/data/mock-people.json'), getJson('/assets/data/mock-tutors.json')]);
  const people = ppl.people.map(({ days_ago, ...p }) => ({ ...p, created_at: iso(days_ago * DAY) }));
  const tutors = tut.tutors.map(({ days_ago, ...t }) => ({ ...t, created_at: iso(days_ago * DAY + 3600000), updated_at: iso(days_ago * DAY) }));
  return { people, tutors, audit: [] };
}

export async function initStore() {
  if (state) return state;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) { const s = JSON.parse(raw); if (s && s.people && s.tutors) { state = s; return state; } }
  } catch (e) { /* fall through to seed */ }
  state = await seed();
  persist();
  return state;
}

/** Next Tuition ID for the card generator, remembered in this browser. */
export function nextCode() {
  let n = 54;
  try { n = Math.max(54, parseInt(localStorage.getItem(KEY + '-code') || '54', 10)); } catch (e) { /* ignore */ }
  return 'FLT-' + String(n).padStart(3, '0');
}
export function takeCode(code) {
  const n = parseInt(String(code).replace(/\D/g, ''), 10);
  try { if (n) localStorage.setItem(KEY + '-code', String(n + 1)); } catch (e) { /* ignore */ }
}
