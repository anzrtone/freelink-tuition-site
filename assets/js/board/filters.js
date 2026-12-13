// Board filters. State lives in the URL query, e.g. /posts/?area=gulshan&curriculum=edexcel&sort=pay
// ?id=FLT-150 opens one post (single-post link); it is dropped as soon as the filters change.
// Matching is case-insensitive and "contains" on a slug, so ?area=gulshan finds "Gulshan 2".
import { slug } from '../lib/format.js';
import { mockViaUrl } from '../mode.js';

export function readFilters(search = location.search) {
  const p = new URLSearchParams(search);
  return {
    q: p.get('q') || '',
    area: p.get('area') || '',
    curriculum: p.get('curriculum') || '',
    minfee: Number(p.get('minfee')) || 0,
    showMatched: p.get('matched') !== '0',
    sort: ['newest', 'pay', 'open'].includes(p.get('sort')) ? p.get('sort') : 'newest',
    id: (p.get('id') || '').trim(),
  };
}

export function writeFilters(f) {
  const p = new URLSearchParams();
  if (mockViaUrl) p.set('mock', '1');
  if (f.q) p.set('q', f.q);
  if (f.area) p.set('area', f.area);
  if (f.curriculum) p.set('curriculum', f.curriculum);
  if (f.minfee) p.set('minfee', String(f.minfee));
  if (!f.showMatched) p.set('matched', '0');
  if (f.sort && f.sort !== 'newest') p.set('sort', f.sort);
  if (f.id) p.set('id', f.id);
  const qs = p.toString();
  history.replaceState(null, '', location.pathname + (qs ? '?' + qs : '') + location.hash);
}

const contains = (value, param) => !param || slug(value).includes(slug(param));

export function applyFilters(posts, f) {
  const q = f.q.trim().toLowerCase();
  return posts.filter((p) => {
    if (f.area && !contains(p.area, f.area)) return false;
    if (f.curriculum && !contains(p.curriculum, f.curriculum)) return false;
    if (f.minfee && !(p.fee !== null && p.fee >= f.minfee)) return false;
    if (!f.showMatched && p.status === 'matched') return false;
    if (q) {
      const hay = [p.code, p.subject, p.grade, p.curriculum, p.area, p.mode, p.institution].join(' ').toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

/** How many of the "more filters" (not search) are active, for the "Filters (2)" button. */
export function activeCount(f) {
  return (f.area ? 1 : 0) + (f.curriculum ? 1 : 0) + (f.minfee ? 1 : 0) + (f.showMatched ? 0 : 1) + (f.sort !== 'newest' ? 1 : 0);
}

/** Distinct values for a select; the control is hidden when the data has none. */
export function optionsFor(posts, field) {
  return Array.from(new Set(posts.map((p) => p[field]).filter(Boolean))).sort((a, b) => a.localeCompare(b));
}

/** Pick the option matching a (possibly partial) URL value; returns that option's slug (its <option value>). */
export function matchOption(options, param) {
  if (!param) return '';
  const exact = options.find((o) => slug(o) === slug(param));
  const hit = exact || options.find((o) => slug(o).includes(slug(param)));
  return hit ? slug(hit) : '';
}
