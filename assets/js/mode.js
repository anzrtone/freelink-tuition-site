// Mock vs live.
//   Mock mode is ON when the host is localhost, or the URL has ?mock=1.
//   In mock mode nothing is sent to Supabase or the Apps Script; reads come from
//   assets/data/mock-posts.json and submits are logged to the console.
//   Live mode is today's real behaviour.

const params = new URLSearchParams(location.search);
const LOCAL_HOSTS = ['localhost', '127.0.0.1', '[::1]', '::1'];

export const mockViaUrl = params.get('mock') === '1';
export const isMock = LOCAL_HOSTS.includes(location.hostname) || mockViaUrl;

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
