// Mock vs live.
//   Live everywhere except: localhost (development: never send test data to the live project), or
//   ?mock=1 in the URL (the "demo data" preview, opened from the admin dashboard; owner 2026-12-08).
//   The Vercel site (*.vercel.app) is LIVE since 2026-12-08: real forms and team logins (staging database).
//   In mock mode nothing is sent to Supabase or the Apps Script; reads come from
//   assets/data/mock-posts.json and submits are logged to the console. ?mock=1 needs no password:
//   it only ever shows fake data kept in that browser, so it can't reach anything real.

const params = new URLSearchParams(location.search);
const LOCAL_HOSTS = ['localhost', '127.0.0.1', '[::1]', '::1'];

export const mockViaUrl = params.get('mock') === '1';
export const isMock = LOCAL_HOSTS.includes(location.hostname) || mockViaUrl;

/** The same page without ?mock=1 (the "leave demo data" link). */
export function liveHref() {
  const u = new URL(location.href);
  u.searchParams.delete('mock');
  return u.pathname + u.search + u.hash;
}

/** Keep ?mock=1 on internal links so the mode survives page changes. */
export function withMode(href) {
  if (!mockViaUrl || !href || !href.startsWith('/')) return href;
  const u = new URL(href, location.origin);
  u.searchParams.set('mock', '1');
  return u.pathname + u.search + u.hash;
}

if (mockViaUrl) {
  const fix = (e) => {
    const a = e.target.closest && e.target.closest('a[href^="/"]');
    if (a) a.setAttribute('href', withMode(a.getAttribute('href')));
  };
  document.addEventListener('pointerdown', fix, true);
  document.addEventListener('keydown', fix, true);
  document.addEventListener('click', fix, true);
}
