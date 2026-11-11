// One place that turns either source (live posts_public rows or mock rows) into the
// shape the board renders. Live rows only have the real view columns, so every extra
// field is optional and the UI hides whatever the data does not have.
import { isMock } from '../mode.js';
import { fetchPosts } from './supabase.js';
import * as mock from './mock-store.js';

const num = (v) => (v === null || v === undefined || v === '' || isNaN(Number(v)) ? null : Number(v));

export function normalizePost(r) {
  const subject = r.subject || '';
  return {
    id: r.id,
    code: r.code || '',                          // extra (mock) - live view may not have it
    subject,
    subjects: subject.split(',').map((s) => s.trim()).filter(Boolean),
    grade: r.grade || '',
    curriculum: r.curriculum || '',
    institution: r.institution_name || '',
    budget: r.budget || '',
    fee: num(r.fee_tk),                          // extra
    startDate: r.start_date || '',
    notes: r.notes || '',
    imageUrl: r.image_url || '',
    status: r.status || 'available',
    interestCount: r.interest_count || 0,
    createdAt: Date.parse(r.created_at) || 0,
    area: r.area || '',                          // extra
    days: num(r.days_per_week),                  // extra
    gender: r.tutor_gender || '',                // extra
    mode: r.mode || '',                          // extra
    matchedWith: r.matched_with || '',           // extra
  };
}

const ORDER = { available: 0, matched: 1, unavailable: 2 };
export function sortPosts(list) {
  return list.slice().sort((a, b) => (ORDER[a.status] ?? 3) - (ORDER[b.status] ?? 3) || b.createdAt - a.createdAt);
}

export async function loadPosts() {
  const rows = isMock ? await mock.listPosts() : await fetchPosts();
  return sortPosts(rows.map(normalizePost));
}
