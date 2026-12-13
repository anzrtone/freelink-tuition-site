import { guardStart } from '../lib/page-guard.js';
import '../mode.js';
import '../components/site-header.js';
import '../components/site-footer.js';
import { withMode } from '../mode.js';
import { $, $$ } from '../lib/format.js';
import { TERMS_VERSION } from '../config.js';
import { accountsEnabled, requireSession, isOnboarded, completeOnboarding, safeNext, ownLanding } from '../lib/accounts.js';

const form = $('#onb');
const err = $('#onbErr');
let step = 1;
let session;

const TITLES = {
  guardian: ['For guardians', 'About your child’s tuition'],
  tutor: ['For tutors', 'Your teaching profile'],
  student: ['For students', 'What do you need help with?'],
  business: ['For businesses', 'About your organisation'],
};
const aud = () => form.querySelector('input[name="aud"]:checked')?.value || '';
const age = () => form.querySelector('input[name="age"]:checked')?.value || '';
const list = (v) => v.split(',').map((x) => x.trim()).filter(Boolean);
const checked = (name) => $$(`input[name="${name}"]:checked`, form).map((i) => i.value);
const showErr = (m) => { err.textContent = m; err.hidden = false; };

function go(n) {
  step = n;
  err.hidden = true;
  $$('.onb-step', form).forEach((f) => { f.hidden = Number(f.dataset.step) !== n; });
  $$('.onb-steps li', form).forEach((li) => {
    const d = Number(li.dataset.dot);
    li.classList.toggle('done', d < n);
    if (d === n) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
  });
  $('#backBtn').hidden = n === 1;
  $('#nextBtn').textContent = n === 3 ? 'Finish' : 'Next';
  $('#nextBtn').disabled = n === 3 && age() === 'under13';
  if (n === 2) {
    const a = aud();
    $$('.onb-part', form).forEach((p) => { p.hidden = p.dataset.for !== a; });
    [$('#s2eyebrow').textContent, $('#s2title').textContent] = TITLES[a];
  }
  if (n === 3) {
    // Guardians and tutors need a phone (FreeLink passes it on); everyone else may skip it.
    const need = ['guardian', 'tutor'].includes(aud());
    $('#phone').required = need;
    $('#phoneOpt').hidden = need;
  }
  const first = form.querySelector(`.onb-step[data-step="${n}"] input:not([type=hidden]), .onb-step[data-step="${n}"] select`);
  window.scrollTo({ top: 0, behavior: 'smooth' });
  if (first && n > 1) setTimeout(() => first.focus({ preventScroll: true }), 50);
}

form.addEventListener('change', (e) => {
  if (e.target.name === 'age') {
    $('#under13').hidden = age() !== 'under13';
    $('#parentOk').hidden = age() !== '13-17';
    $('#nextBtn').disabled = age() === 'under13';
    err.hidden = true;
  }
  if (e.target.name === 'aud') err.hidden = true;
});

function validate() {
  if (step === 1 && !aud()) return 'Pick the one that fits you best.';
  if (step === 2) {
    const a = aud();
    if (a === 'student' && !$('#sClass').value.trim()) return 'Add your class.';
    if (a === 'tutor' && list($('#tSubj').value).length === 0) return 'Add at least one subject you teach.';
    if (a === 'business' && !$('#bOrg').value.trim()) return 'Add your organisation’s name.';
  }
  if (step === 3) {
    if (!$('#name').value.trim()) return 'Please add your name.';
    const ph = $('#phone').value.replace(/[\s-]/g, '');
    if ((ph || $('#phone').required) && !/^(\+?88)?01[3-9]\d{8}$/.test(ph)) return 'Please enter an 11-digit Bangladeshi mobile number, e.g. 01712345678.';
    if (!age()) return 'Please tell us how old you are.';
    if (age() === 'under13') return 'FreeLink accounts are for people aged 13 or older.';
    if (age() === '13-17' && ['guardian', 'business'].includes(aud())) return 'Guardian and business accounts are for adults (18+). Go back and pick Student or Tutor.';
    if (age() === '13-17' && !$('#parentAgree').checked) return 'Please tick the box to confirm a parent or guardian agrees.';
    if (!$('#agree').checked) return 'Please tick the box to agree to the terms.';
  }
  return '';
}

function payload() {
  const a = aud();
  const d = {
    primary_audience: a,
    display_name: $('#name').value.trim(),
    phone: $('#phone').value.trim(),
    area: $('#area').value.trim(),
    age_band: age(),
    guardian_consent: age() === '13-17' && $('#parentAgree').checked,
    terms_version: TERMS_VERSION,
    onboarding: {},
  };
  if (a === 'guardian') d.onboarding = { class: $('#gClass').value.trim(), curriculum: $('#gCurr').value };
  if (a === 'tutor') d.tutor = { university: $('#tUni').value.trim(), subjects: list($('#tSubj').value), areas: list($('#tAreas').value), curricula: checked('curr') };
  if (a === 'student') d.onboarding = { class: $('#sClass').value.trim(), curriculum: $('#sCurr').value, subjects: list($('#sSubj').value) };
  if (a === 'business') d.onboarding = { org_name: $('#bOrg').value.trim(), needs: checked('need') };
  return d;
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const m = validate();
  if (m) return showErr(m);
  if (step < 3) return go(step + 1);
  const btn = $('#nextBtn');
  btn.disabled = true; btn.textContent = 'Saving...';
  const d = payload();
  try {
    await completeOnboarding(d);
  } catch (ex) {
    btn.disabled = false; btn.textContent = 'Finish';
    return showErr(ex.message || 'Something went wrong. Please try again.');
  }
  // Finish on their own page with a short welcome (side.js), unless they were on their way somewhere.
  const next = safeNext('');
  const dest = ownLanding({ roles: [], profile: { primary_audience: d.primary_audience } }, next);
  location.replace(withMode(dest + (dest === next ? '' : (dest.includes('?') ? '&' : '?') + 'welcome=1')));
});
$('#backBtn').addEventListener('click', () => go(step - 1));

async function start() {
  if (!accountsEnabled) { $('#soon').hidden = false; return; }
  session = await requireSession({ onboarded: false });
  if (!session) return;
  if (isOnboarded(session)) { location.replace(withMode(ownLanding(session, safeNext('')))); return; }
  const p = session.profile;
  // Prefill what we already know (Google gives a name; an email code gives only the email).
  if (p.display_name && !p.display_name.includes('@') && p.display_name !== p.email.split('@')[0]) $('#name').value = p.display_name;
  if (p.phone) $('#phone').value = p.phone;
  if (p.area) $('#area').value = p.area;
  form.hidden = false;
  go(1);
}
guardStart(start);
