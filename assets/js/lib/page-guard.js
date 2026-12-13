// Site-wide safety net (owner 2026-12-11: nobody should ever see a raw error or a blank page).
//
// 1. friendly(err): turns technical messages (Postgres, Supabase, network) into plain words.
//    Our own messages from the database functions ("pick who you are", "subject is required")
//    are already written for people and pass through unchanged.
// 2. Pages that wait for data before showing anything put this in their HTML, inside <main>:
//      <div class="page-loading" id="pageLoading" role="status"><span class="spinner" aria-hidden="true"></span><span>Loading...</span></div>
//    and wrap their start: guardStart(start). The loader goes away when start finishes; if start
//    fails, or takes too long, it becomes a friendly message with a Reload button.
// 3. Any error nothing else caught (a broken script, a failed request) shows a friendly note
//    instead of failing silently or leaving the page half drawn.
import { t } from './i18n.js';
import { toast } from './toast.js';

const PATTERNS = [
  [/failed to fetch|networkerror|load failed|network request failed|err_internet|timed? ?out|aborterror/i,
    'We couldn’t reach FreeLink. Check your internet connection and try again.'],
  [/jwt|refresh token|session (has )?expired|not authenticated|auth session missing/i,
    'Your login has expired. Please log in again.'],
  [/row-level security|permission denied|42501|not allowed|admin only/i,
    'You don’t have permission to do that.'],
  [/duplicate key|already exists|23505|already interested/i,
    'That has already been sent.'],
  [/rate limit|too many|54000|over_email_send_rate_limit|security purposes/i,
    'Too many tries in a short time. Please wait a minute and try again.'],
  [/provider is not enabled|unsupported provider/i,
    'That login option isn’t available yet. Please use your email instead.'],
  [/violates|constraint|invalid input syntax|null value|out of range|syntax error|relation .* does not exist|function .* does not exist|pgrst|schema cache|unexpected token|json/i,
    'Something didn’t save. Please check what you typed and try again.'],
];
const GENERIC = 'Something went wrong. Please try again.';

/** A message that is safe to show a visitor. */
export function friendly(err) {
  const msg = String((err && (err.message || err.error_description || err.msg)) || err || '').trim();
  if (!msg) return t(GENERIC);
  for (const [re, text] of PATTERNS) if (re.test(msg)) return t(text);
  // Short, plain sentences are our own messages; anything long or code-like is not shown as is.
  if (msg.length <= 120 && !/[{}<>\[\]_]|^\w+error\b|\bat \w+ \(/i.test(msg)) return t(msg.charAt(0).toUpperCase() + msg.slice(1));
  return t(GENERIC);
}

const box = () => document.getElementById('pageLoading');

function showPageError(text) {
  const el = box();
  if (!el) return false;
  el.className = 'page-error';
  el.setAttribute('role', 'alert');
  el.innerHTML = `<b>${t('This page didn’t load.')}</b><p></p><button type="button" class="btn btn-primary">${t('Reload')}</button>`;
  el.querySelector('p').textContent = text;
  el.querySelector('button').onclick = () => location.reload();
  return true;
}

/** Remove the page loader (the page is drawn). */
export function pageReady() { const el = box(); if (el && el.classList.contains('page-loading')) el.remove(); }

/** Run a page's start(): loader while it runs, a friendly message if it fails or hangs. */
export function guardStart(start, { slowMs = 20000 } = {}) {
  const slow = setTimeout(() => showPageError(t('It’s taking too long. Check your internet connection and reload.')), slowMs);
  return Promise.resolve().then(start).then(
    () => { clearTimeout(slow); pageReady(); },
    (err) => { clearTimeout(slow); console.error(err); if (!showPageError(friendly(err))) toast(friendly(err)); },
  );
}

// Last line of defence for errors nothing else caught.
let lastToast = 0;
function onUncaught(err) {
  if (showPageError(friendly(err))) return;
  const now = Date.now();
  if (now - lastToast < 4000) return;   // one note at a time, not a flood
  lastToast = now;
  toast(friendly(err));
}
if (!window.__flGuard) {
  window.__flGuard = true;
  window.addEventListener('unhandledrejection', (e) => { console.error(e.reason); onUncaught(e.reason); });
  window.addEventListener('error', (e) => {
    // Broken images and other resources fire here too, without an error object: ignore those.
    if (!e.error && !(e.message && e.filename)) return;
    console.error(e.error || e.message);
    onUncaught(e.error || e.message);
  });
}
