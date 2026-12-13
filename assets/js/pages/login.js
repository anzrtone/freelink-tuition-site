import { guardStart } from '../lib/page-guard.js';
import '../mode.js';
import '../components/site-header.js';
import '../components/site-footer.js';
import { isMock } from '../mode.js';
import { GOOGLE_LOGIN } from '../config.js';
import { $ } from '../lib/format.js';
import { accountsEnabled, getSession, sendCode, verifyCode, signInWithGoogle, afterLogin, safeNext } from '../lib/accounts.js';

if (!GOOGLE_LOGIN && !isMock) { $('#googleBtn').hidden = true; $('#googleOr').hidden = true; }

const emailForm = $('#emailForm');
const codeForm = $('#codeForm');
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
let email = '';
let resendTimer;

const show = (el, html) => { el.innerHTML = html; el.hidden = false; };
const busy = (btn, on, label) => { btn.disabled = on; if (label) btn.textContent = label; };

async function start() {
  if (!accountsEnabled) { $('#soon').hidden = false; return; }
  // Back from the email link: supabase-js reads the tokens in the address. A used or expired
  // link comes back with #error=... instead.
  const linkError = new URLSearchParams(location.hash.slice(1)).get('error_description');
  const s = await getSession();
  if (s) { location.replace(afterLogin(s)); return; }
  emailForm.hidden = false;
  if (linkError) {
    history.replaceState(null, '', location.pathname + location.search);
    show($('#emailErr'), 'That login link has expired or was already used. Enter your email to get a new one.');
  }
  $('#email').focus();
}

// If the link is opened in another tab of this browser, log this tab in too.
window.addEventListener('storage', async (e) => {
  if (codeForm.hidden || !e.key || !e.key.includes('auth-token') || !e.newValue) return;
  const s = await getSession();
  if (s) location.replace(afterLogin(s));
});

function startResendCountdown() {
  const btn = $('#resendBtn');
  let left = 60;
  btn.disabled = true;
  clearInterval(resendTimer);
  const tick = () => {
    btn.textContent = left > 0 ? `Send again (${left}s)` : 'Send again';
    btn.disabled = left > 0;
    if (left-- <= 0) clearInterval(resendTimer);
  };
  tick();
  resendTimer = setInterval(tick, 1000);
}

async function requestCode() {
  const res = await sendCode(email, safeNext());
  $('#sentTo').textContent = email;
  const box = $('#mockCode');
  if (isMock && res.mockCode) show(box, `<b>Mock mode:</b> no email was sent. Your code is <code>${res.mockCode}</code>`);
  else box.hidden = true;
  startResendCountdown();
}

emailForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const err = $('#emailErr'); err.hidden = true;
  email = $('#email').value.trim().toLowerCase();
  if (!EMAIL_RE.test(email)) return show(err, 'Please enter a valid email address.');
  const btn = $('#emailBtn');
  busy(btn, true, 'Sending...');
  try {
    await requestCode();
  } catch (ex) {
    console.warn(ex);
    busy(btn, false, 'Email me a login link');
    return show(err, 'We couldn’t send a code just now. Wait a minute and try again.');
  }
  busy(btn, false, 'Email me a login link');
  emailForm.hidden = true;
  codeForm.hidden = false;
  $('#code').value = '';
  $('#code').focus();
});

$('#code').addEventListener('input', (e) => {
  e.target.value = e.target.value.replace(/\D/g, '').slice(0, 6);
  if (e.target.value.length === 6) codeForm.requestSubmit();
});

codeForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const err = $('#codeErr'); err.hidden = true;
  const code = $('#code').value;
  if (!/^\d{6}$/.test(code)) return show(err, 'Enter the 6 digits from the email.');
  const btn = $('#codeBtn');
  busy(btn, true, 'Checking...');
  try {
    const s = await verifyCode(email, code);
    location.replace(afterLogin(s));
  } catch (ex) {
    busy(btn, false, 'Log in');
    show(err, ex.message || 'That code didn’t work. Try again.');
  }
});

$('#resendBtn').addEventListener('click', async () => {
  try { await requestCode(); } catch (ex) { show($('#codeErr'), 'We couldn’t send a new code. Wait a minute and try again.'); }
});
$('#changeBtn').addEventListener('click', () => {
  codeForm.hidden = true; emailForm.hidden = false; $('#email').focus();
});

$('#googleBtn').addEventListener('click', async () => {
  const btn = $('#googleBtn'); btn.disabled = true;
  try {
    // Mock: signs in as the email typed above (or a demo Gmail user). Live: leaves for Google.
    const typed = $('#email').value.trim().toLowerCase();
    const s = await signInWithGoogle(EMAIL_RE.test(typed) ? typed : '', safeNext());
    if (s) location.replace(afterLogin(s));
  } catch (ex) {
    btn.disabled = false;
    show($('#emailErr'), 'Google sign-in didn’t work. Try the email code instead.');
  }
});

guardStart(start);
