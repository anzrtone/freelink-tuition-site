import { guardStart } from '../lib/page-guard.js';
import '../mode.js';
import '../components/site-header.js';
import '../components/site-footer.js';
import { withMode } from '../mode.js';
import { $, $$, esc, ago } from '../lib/format.js';
import { toast } from '../lib/toast.js';
import { WHATSAPP_LOCAL } from '../config.js';
import * as acc from '../lib/accounts.js';
import { keepDraft, clearDraft } from '../lib/form-draft.js';

let s; // session

// Bangla page: lines mixed with the person's own data are written here (GLOSSARY.md); fixed lines come from
// assets/i18n/bn/account.json. What people typed (names, subjects, areas, codes) sits in .notranslate.
const BN = document.documentElement.getAttribute('data-lang') === 'bn';
const L = (en, bn) => (BN ? bn : en);
const NT = (v) => `<span class="notranslate">${esc(v)}</span>`;
function agoL(t) {
  if (!BN) return ago(t);
  const m = Math.max(1, Math.round((Date.now() - t) / 60000));
  if (m < 60) return m + ' মিনিট আগে';
  const h = Math.round(m / 60);
  return h < 24 ? h + ' ঘণ্টা আগে' : Math.round(h / 24) + ' দিন আগে';
}

const STATUS = BN ? {
  pending: ['অনুমোদনের অপেক্ষায়', 'pending'],
  available: ['বোর্ডে খালি আছে', 'available'],
  matched: ['ম্যাচ হয়েছে', 'matched'],
  unavailable: ['বন্ধ', 'unavailable'],
} : {
  pending: ['Waiting for approval', 'pending'],
  available: ['Open on the board', 'available'],
  matched: ['Matched', 'matched'],
  unavailable: ['Closed', 'unavailable'],
};
const AUD_LABEL = BN ? { guardian: 'অভিভাবক', tutor: 'টিউটর', student: 'শিক্ষার্থী', business: 'ব্যবসা' }
  : { guardian: 'Guardian', tutor: 'Tutor', student: 'Student', business: 'Business' };
const ROLE_LABEL = BN ? { guardian: 'অভিভাবক', tutor: 'টিউটর', student: 'শিক্ষার্থী', admin: 'অ্যাডমিন', studio_client: 'Studio ক্লায়েন্ট', employer: 'নিয়োগকর্তা', candidate: 'চাকরিপ্রার্থী' }
  : { guardian: 'Guardian', tutor: 'Tutor', student: 'Student', admin: 'Admin', studio_client: 'Studio client', employer: 'Employer', candidate: 'Job candidate' };
const icon = (path) => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${path}</svg>`;
const I = {
  arrow: icon('<path d="M5 12h14M13 6l6 6-6 6"/>'),
  plus: icon('<path d="M12 5v14M5 12h14"/>'),
  users: icon('<circle cx="9" cy="8" r="3.2"/><path d="M3 19.5c.6-3.3 3-5.2 6-5.2s5.4 1.9 6 5.2"/><path d="M15.5 5.2a3 3 0 0 1 0 5.6M17.5 14.6c1.8.7 3 2.4 3.5 4.9"/>'),
  check: icon('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
};
const pill = (st) => { const [t, c] = STATUS[st] || [st, '']; return `<span class="pill ${c}">${esc(t)}</span>`; };
const has = (r) => acc.hasRole(s, r);
const audience = () => s.profile.primary_audience;

/* ---------------- header + banner ---------------- */
function renderHead() {
  const p = s.profile;
  $('#hiName').textContent = acc.firstName(s) + '.';
  $('#email').textContent = s.user.email;
  $('#audLabel').textContent = L('My account', 'আমার অ্যাকাউন্ট') + (audience() ? ' · ' + AUD_LABEL[audience()] : '');
  $('#badges').innerHTML = s.roles.map((r) => `<span class="role-chip role-${r}">${esc(ROLE_LABEL[r] || r)}</span>`).join('')
    + (s.tutor?.checked_at ? `<span class="role-chip role-checked">${I.check}${L('Checked tutor', 'যাচাই করা টিউটর')}</span>` : '');

  const parts = [];
  if (p.status === 'suspended') parts.push(`<div class="banner banner-err"><b>This account is suspended.</b> You can look around, but you can’t post or apply. If this is a mistake, message FreeLink on WhatsApp ${WHATSAPP_LOCAL}.</div>`);
  if (new URLSearchParams(location.search).get('welcome') === '1') {
    const msg = {
      guardian: 'Post your first tuition request below. It’s free, and we’ll tell you how many tutors apply.',
      tutor: 'Your profile is saved. Below are open tuitions that fit your subjects. One tap to apply.',
      student: 'Below: tutors for your class right now, and a one-tap message to get a parent on board.',
      business: 'Below is what FreeLink can do for your organisation. A free first idea is one message away.',
    }[audience()] || '';
    parts.push(`<div class="banner banner-ok"><span class="hand">You’re in!</span> ${esc(msg)}</div>`);
  }
  $('#banner').innerHTML = parts.join('');
}

/* ---------------- guardian ---------------- */
async function guardianSection() {
  const posts = await acc.myPosts();
  const items = posts.map((x) => `
    <li class="req">
      <div class="req-top">
        <span class="req-code">${x.code ? NT(x.code) : L('New request', 'নতুন অনুরোধ')}</span>${pill(x.status)}
      </div>
      <h3 class="notranslate">${esc([x.grade, x.subject].filter(Boolean).join(' · ') || L('Tuition request', 'টিউশনের অনুরোধ'))}</h3>
      <p class="req-meta notranslate">${esc([x.area, x.budget].filter(Boolean).join(' · '))}${x.area || x.budget ? ' · ' : ''}${L('sent ' + ago(Date.parse(x.created_at)), agoL(Date.parse(x.created_at)) + ' পাঠানো')}</p>
      <div class="req-foot">
        <span class="req-count">${I.users}${BN ? `<b>${x.interest_count}</b> জন টিউটর আগ্রহী` : `<b>${x.interest_count}</b> tutor${x.interest_count === 1 ? '' : 's'} interested`}</span>
        ${['pending', 'available'].includes(x.status) ? `<button class="linkish" type="button" data-close="${esc(x.id)}">Close request</button>` : ''}
        ${x.code && x.status !== 'pending' ? `<a class="linkish" href="${withMode('/posts/?id=' + encodeURIComponent(x.code))}">View on board</a>` : ''}
      </div>
      ${x.status === 'pending' ? '<p class="req-note">FreeLink checks every request before it goes on the board, usually within a day.</p>' : ''}
    </li>`).join('');
  return `
  <section class="acc-card" id="requests">
    <div class="acc-card-head">
      <div><div class="eyebrow">For guardians</div><h2>My tuition requests</h2></div>
      <button class="btn btn-primary btn-sm" type="button" data-new-request>${I.plus}New request</button>
    </div>
    <div id="reqFormBox"></div>
    ${posts.length ? `<ul class="req-list">${items}</ul>` : `<div class="empty"><p><b>No requests yet.</b> Tell us what your child needs and we post it for free. Tutors apply, and FreeLink sends you their details.</p></div>`}
    <p class="fine">When tutors apply, FreeLink passes their details to you and you contact the ones you like. Before you meet one, see <a href="${withMode('/safety/')}">how to meet a tutor safely</a>.</p>
  </section>
  <section class="acc-card upsell">
    <div class="eyebrow">Short on time?</div>
    <h2>Let us shortlist <span class="hand">3 checked tutors</span> for you.</h2>
    <p>A person at FreeLink calls the tutors, checks them, and sends you the best three within 24 hours. That’s FreeLink Match, from Tk 300, once.</p>
    <a class="btn btn-red" href="${withMode('/match/')}">See FreeLink Match ${I.arrow}</a>
  </section>`;
}

function requestForm() {
  const o = s.profile.onboarding || {};
  return `
  <form class="form req-form" id="reqForm" novalidate>
    <div class="row2">
      <div class="field"><label for="rSubj">Subject(s)</label><input id="rSubj" required placeholder="e.g. Physics, Chemistry"></div>
      <div class="field"><label for="rGrade">Class</label><input id="rGrade" value="${esc(o.class || '')}" placeholder="e.g. Class 9"></div>
    </div>
    <div class="row2">
      <div class="field"><label for="rCurr">Curriculum</label><input id="rCurr" value="${esc(o.curriculum || '')}" placeholder="e.g. Bangla Medium"></div>
      <div class="field"><label for="rArea">Area</label><input id="rArea" value="${esc(s.profile.area || '')}" placeholder="e.g. Mirpur 10"></div>
    </div>
    <div class="row2">
      <div class="field"><label for="rBudget">Budget</label><input id="rBudget" placeholder="e.g. Tk 5,000 / month"></div>
      <div class="field"><label for="rDays">Days per week</label><select id="rDays" required><option value="">Choose…</option>${[1, 2, 3, 4, 5, 6, 7].map((n) => `<option>${n}</option>`).join('')}</select></div>
    </div>
    <div class="row2">
      <div class="field"><label for="rGender">Tutor</label><select id="rGender"><option value="Any">Any</option><option>Female</option><option>Male</option></select></div>
      <div class="field"><label for="rMode">Where</label><select id="rMode"><option>Home tuition</option><option>Online</option></select></div>
    </div>
    <div class="field"><label for="rNotes">Notes</label><textarea id="rNotes" rows="2" placeholder="Anything else that helps (no child’s name, please)"></textarea></div>
    <div class="form-error" id="rErr" role="alert" hidden></div>
    <div class="btn-row"><button class="btn btn-primary" type="submit">Send request</button><button class="btn btn-ghost" type="button" data-cancel-request>Cancel</button></div>
    <p class="fine">${BN ? `আপনার অ্যাকাউন্টের নাম ও ফোন নম্বর ব্যবহার করব (${s.profile.phone ? NT(s.profile.phone) : 'আগে একটি ফোন নম্বর যোগ করুন'})। বাসার ঠিকানা লাগবে না।`
      : `We use the name and phone on your account (${esc(s.profile.phone || 'add a phone number first')}). No home address needed.`}</p>
  </form>`;
}

/* ---------------- tutor ---------------- */
function scorePost(x, t) {
  const subj = (x.subject || '').toLowerCase();
  const area = (x.area || '').toLowerCase();
  let n = 0;
  (t.subjects || []).forEach((v) => { if (subj.includes(v.toLowerCase().replace(/\s*\(.*\)/, ''))) n += 2; });
  (t.areas || []).forEach((v) => { if (area.includes(v.toLowerCase()) || (v.toLowerCase() === 'online' && /online/i.test(x.mode || ''))) n += 1; });
  (t.curricula || []).forEach((v) => { if ((x.curriculum || '') === v) n += 1; });
  return n;
}

async function tutorSection() {
  const t = s.tutor || {};
  const [mine, open] = await Promise.all([acc.myInterests(), acc.openPosts()]);
  const applied = new Set(mine.map((m) => m.post_id));
  const fits = open.filter((x) => !applied.has(x.id)).map((x) => ({ x, n: scorePost(x, t) }))
    .filter((r) => r.n > 0).sort((a, b) => b.n - a.n || Date.parse(b.x.created_at) - Date.parse(a.x.created_at)).slice(0, 5);
  const chips = (arr) => (arr || []).length ? arr.map((v) => `<span class="chip notranslate">${esc(v)}</span>`).join('') : `<span class="muted">${L('Not added yet', 'এখনো যোগ করা হয়নি')}</span>`;
  return `
  <section class="acc-card" id="fits">
    <div class="acc-card-head"><div><div class="eyebrow">For tutors</div><h2>Tuitions that fit you</h2></div>
      <a class="linkish" href="${withMode('/posts/')}">All open tuitions</a></div>
    ${fits.length ? `<ul class="fit-list">${fits.map(({ x }) => `
      <li><div><b class="notranslate">${esc([x.grade, x.subject].filter(Boolean).join(' · '))}</b>
        <span class="req-meta notranslate">${esc([x.area, BN && /home/i.test(x.mode || '') ? 'হোম টিউশন' : BN && /online/i.test(x.mode || '') ? 'অনলাইন' : x.mode, x.budget].filter(Boolean).join(' · '))}</span></div>
        <a class="btn btn-primary btn-sm" href="${withMode('/posts/?id=' + encodeURIComponent(x.code || x.id) + '&apply=1')}">I’m interested</a></li>`).join('')}</ul>`
      : `<div class="empty"><p><b>Nothing matches your subjects and areas right now.</b> New tuitions are posted every day. Add more subjects or areas to see more.</p></div>`}
  </section>
  <section class="acc-card" id="apps">
    <div class="acc-card-head"><div><div class="eyebrow">History</div><h2>My applications</h2></div></div>
    ${mine.length ? `<ul class="app-list">${mine.map((m) => `
      <li><span class="req-code notranslate">${esc(m.code || '')}</span><span class="app-what notranslate">${esc([m.grade, m.subject].filter(Boolean).join(' · '))}</span>${pill(m.status)}<span class="req-meta">${agoL(Date.parse(m.created_at))}</span></li>`).join('')}</ul>`
      : `<div class="empty"><p>You haven’t applied to anything yet. When you tap “I’m interested” while logged in, it shows up here.</p></div>`}
    <p class="fine">If a guardian picks you, they contact you directly. You never pay FreeLink.</p>
  </section>
  <section class="acc-card" id="profile">
    <div class="acc-card-head"><div><div class="eyebrow">Shown to FreeLink, not public</div><h2>My tutor profile</h2></div>
      <button class="btn btn-ghost btn-sm" type="button" data-edit-tutor>Edit</button></div>
    <dl class="prof">
      <div><dt>University</dt><dd>${t.university ? NT(t.university) : `<span class="muted">${L('Not added yet', 'এখনো যোগ করা হয়নি')}</span>`}</dd></div>
      <div><dt>Subjects</dt><dd>${chips(t.subjects)}</dd></div>
      <div><dt>Areas</dt><dd>${chips(t.areas)}</dd></div>
      <div><dt>Curricula</dt><dd>${chips(t.curricula)}</dd></div>
      <div><dt>Status</dt><dd>${t.available === false ? L('Not taking new students', 'নতুন শিক্ষার্থী নিচ্ছেন না') : L('Taking new students', 'নতুন শিক্ষার্থী নিচ্ছেন')} · ${t.checked_at ? L('Checked by FreeLink', 'FreeLink যাচাই করেছে') : L('Not checked yet', 'এখনো যাচাই হয়নি')}</dd></div>
    </dl>
    <div id="tutorFormBox"></div>
  </section>`;
}

function tutorForm(t = {}) {
  const cur = new Set(t.curricula || []);
  const box = (v, l) => `<label><input type="checkbox" name="tcurr" value="${v}"${cur.has(v) ? ' checked' : ''}> ${l}</label>`;
  return `
  <form class="form" id="tutorForm" novalidate>
    <div class="field"><label for="tfUni">University or college</label><input id="tfUni" value="${esc(t.university || '')}"></div>
    <div class="field"><label for="tfSubj">Subjects (comma separated)</label><input id="tfSubj" value="${esc((t.subjects || []).join(', '))}" required></div>
    <div class="field"><label for="tfAreas">Areas (comma separated)</label><input id="tfAreas" value="${esc((t.areas || []).join(', '))}"></div>
    <fieldset class="opts-inline"><legend>Curricula</legend>
      ${box('Bangla Medium', 'Bangla Medium')}${box('English Version', 'English Version')}${box('English Medium (Cambridge)', 'Cambridge')}${box('English Medium (Edexcel)', 'Edexcel')}${box('Madrasah', 'Madrasah')}
    </fieldset>
    <label class="consent"><input type="checkbox" id="tfAvail"${t.available === false ? '' : ' checked'}> I’m taking new students</label>
    <div class="form-error" id="tfErr" role="alert" hidden></div>
    <div class="btn-row"><button class="btn btn-primary" type="submit">Save profile</button><button class="btn btn-ghost" type="button" data-cancel-tutor>Cancel</button></div>
  </form>`;
}

/* ---------------- student ---------------- */
// Students are school pupils (13+) looking for a tutor. They can't post a request themselves
// (a parent pays and decides), so the pitch is: see what's out there, then hand it to a parent.
function studentSection() {
  const o = s.profile.onboarding || {};
  const subj = (o.subjects || []).join(', ');
  const what = [o.class, subj].filter(Boolean).join(' · ');
  const share = 'Hi! I need a tutor' + (subj ? ' for ' + subj : '') + (o.class ? ' (' + o.class + ')' : '') +
    '. On FreeLink Tuition you can post a request for free and good student tutors apply. Takes 1 minute: ' +
    location.origin + '/join/guardian/';
  return `
    <section class="acc-card upsell">
      <div class="eyebrow">For students</div>
      <h2>${BN ? `${subj ? NT(subj) + '-এ' : 'কোনো বিষয়ে'} সাহায্য দরকার? <span class="hand">চলুন একজন টিউটর খুঁজে দিই।</span>`
        : `Need help with ${subj ? esc(subj) : 'a subject'}? <span class="hand">Let’s get you a tutor.</span>`}</h2>
      <p>Tutors on FreeLink are university students who did well in the same exams you’re sitting. A parent posts a free request, tutors apply, and your parent picks. Or they can use FreeLink Match and we shortlist 3 checked tutors for them.</p>
      <ol class="kid-steps">
        <li><b>Look around.</b> See what tutors near you charge on the board.</li>
        <li>${BN ? `<b>মা-বাবাকে পাঠান।</b> এক চাপেই। মেসেজে আপনার কী দরকার তা লেখা আছে${what ? ' (' + NT(what) + ')' : ''}।`
          : `<b>Send it to a parent.</b> One tap. The message already says what you need${what ? ' (' + esc(what) + ')' : ''}.`}</li>
        <li><b>Start learning.</b> Your parent picks a tutor and you’re set.</li>
      </ol>
      <div class="btn-row">
        <a class="btn btn-primary" href="https://wa.me/?text=${encodeURIComponent(share)}" target="_blank" rel="noopener"><span data-i="wa"></span>Send this to a parent</a>
        <a class="btn btn-ghost" href="${withMode('/posts/')}">See open tuitions</a>
      </div>
      <p class="muted small">Under 18? We only keep your class and subjects. Never your school, address or phone unless you add it.</p>
    </section>`;
}

/* ---------------- business ---------------- */
function businessSection() {
  const o = s.profile.onboarding || {};
  const needs = o.needs && o.needs.length ? o.needs : ['studio', 'hiring'];
  const studio = `
    <section class="acc-card biz biz-studio">
      <div class="eyebrow">FreeLink Studio</div>
      <h2>Reels that turn scrollers <span class="hand">into customers.</span></h2>
      <ul class="ticks"><li>${I.check}Ideas, scripts, filming and editing, all done for you</li><li>${I.check}Our creators can be on camera if your team is shy</li><li>${I.check}Every industry; education is our speciality</li></ul>
      <a class="btn btn-primary" href="${withMode('/studio/#brief')}">Get a free content idea ${I.arrow}</a>
    </section>`;
  const hiring = `
    <section class="acc-card biz biz-hh">
      <div class="eyebrow">FreeLink Headhunting</div>
      <h2>Hire people worth interviewing. <span class="hand">Pay when they start.</span></h2>
      <ul class="ticks"><li>${I.check}A shortlist of checked candidates, not a pile of CVs</li><li>${I.check}Teachers, developers and more</li><li>${I.check}No hire, no fee</li></ul>
      <a class="btn btn-primary" href="${withMode('/headhunting/#brief')}">Send a hiring brief ${I.arrow}</a>
    </section>`;
  const org = o.org_name ? `<p class="biz-org">${BN ? `<b class="notranslate">${esc(o.org_name)}</b>-এর জন্য` : `For <b>${esc(o.org_name)}</b>`}</p>` : '';
  return org + (needs[0] === 'hiring' ? hiring + (needs.includes('studio') ? studio : '') : studio + (needs.includes('hiring') ? hiring : ''));
}

/* ---------------- side column ---------------- */
function sideCol() {
  const p = s.profile;
  const addable = ['guardian', 'tutor'].filter((r) => !has(r));
  return `
  ${acc.isAdmin(s) ? `<section class="acc-card admin-link"><div class="eyebrow">Team</div><h2>Admin dashboard</h2><p>Approve requests, manage posts and users.</p><a class="btn btn-primary btn-block" href="${withMode('/admin/')}">Open dashboard ${I.arrow}</a></section>` : ''}
  <section class="acc-card">
    <h2 class="h-sm">My details</h2>
    <form class="form" id="detailsForm" novalidate>
      <div class="field"><label for="dName">Name</label><input id="dName" value="${esc(p.display_name)}" autocomplete="name"></div>
      <div class="field"><label for="dPhone">Phone</label><input id="dPhone" type="tel" value="${esc(p.phone || '')}" placeholder="01XXXXXXXXX" autocomplete="tel"></div>
      <div class="field"><label for="dArea">Area</label><input id="dArea" value="${esc(p.area || '')}" placeholder="e.g. Mirpur 10"></div>
      <div class="form-error" id="dErr" role="alert" hidden></div>
      <button class="btn btn-ghost btn-block" type="submit">Save details</button>
    </form>
  </section>
  ${addable.length ? `<section class="acc-card"><h2 class="h-sm">Also a…</h2><p class="fine">One account can be more than one thing.</p><div class="btn-row">
    ${addable.map((r) => `<button class="btn btn-ghost btn-sm" type="button" data-add-role="${r}">${I.plus}${ROLE_LABEL[r]}</button>`).join('')}</div></section>` : ''}
  <section class="acc-card">
    <h2 class="h-sm">Privacy</h2>
    <div class="side-links">
      <button class="linkish" type="button" data-export>Download my data</button>
      <button class="linkish danger" type="button" data-delete>Delete my account</button>
      <button class="linkish" type="button" data-logout>Log out</button>
    </div>
  </section>`;
}

/* ---------------- render ---------------- */
async function render() {
  renderHead();
  const blocks = [];
  if (has('guardian') || audience() === 'guardian') blocks.push(await guardianSection());
  if (has('tutor')) blocks.push(await tutorSection());
  if (audience() === 'student') blocks.push(studentSection());
  if (audience() === 'business' || has('studio_client') || has('employer')) blocks.push(businessSection());
  if (!blocks.length) blocks.push(`<section class="acc-card"><h2>Welcome to FreeLink</h2><p>Pick what you’d like to do: <a href="${withMode('/posts/')}">browse open tuitions</a> or <a href="${withMode('/join/guardian/')}">find a tutor</a>.</p></section>`);
  $('#main-col').innerHTML = blocks.join('');
  $('#side-col').innerHTML = sideCol();
}

const errIn = (id, m) => { const e = $(id); e.textContent = m; e.hidden = false; };

document.addEventListener('click', async (e) => {
  const t = e.target.closest('button, a');
  if (!t) return;
  if (t.matches('[data-new-request]')) { $('#reqFormBox').innerHTML = requestForm(); keepDraft($('#reqForm'), { key: 'account-request' }); $('#rSubj').focus(); }
  if (t.matches('[data-cancel-request]')) $('#reqFormBox').innerHTML = '';
  if (t.matches('[data-close]')) {
    if (!confirm(L('Close this request? Tutors will no longer be able to apply.', 'অনুরোধটি বন্ধ করবেন? টিউটররা আর আগ্রহ জানাতে পারবেন না।'))) return;
    try { await acc.closeMyPost(t.dataset.close); toast(L('Request closed', 'অনুরোধ বন্ধ হয়েছে')); render(); } catch (ex) { toast(ex.message); }
  }
  if (t.matches('[data-edit-tutor], [data-become-tutor]')) { $('#tutorFormBox').innerHTML = tutorForm(s.tutor || {}); $('#tfSubj').focus(); }
  if (t.matches('[data-cancel-tutor]')) $('#tutorFormBox').innerHTML = '';
  if (t.matches('[data-add-role]')) {
    try { s = await acc.addRole(t.dataset.addRole); toast(L('Added: ', 'যোগ হয়েছে: ') + ROLE_LABEL[t.dataset.addRole]); render(); } catch (ex) { toast(ex.message); }
  }
  if (t.matches('[data-export]')) {
    const data = await acc.exportMyData();
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: 'freelink-my-data.json' });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  if (t.matches('[data-delete]')) openDelete();
  if (t.matches('[data-dlg-close]')) $('#dlg').close();
  if (t.matches('[data-logout]')) { await acc.signOut(); location.href = withMode('/'); }
});

document.addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = e.target;
  if (f.id === 'reqForm') {
    if (!$('#rSubj').value.trim()) return errIn('#rErr', 'Add the subject(s) you need.');
    if (!$('#rDays').value) return errIn('#rErr', 'Choose how many days a week.');
    try {
      await acc.submitPostRequest({
        subject: $('#rSubj').value, grade: $('#rGrade').value, curriculum: $('#rCurr').value, area: $('#rArea').value,
        budget: $('#rBudget').value, days_per_week: $('#rDays').value, tutor_gender: $('#rGender').value, mode: $('#rMode').value, notes: $('#rNotes').value,
      });
      clearDraft('account-request');
      toast('Request sent. FreeLink will check it and put it on the board.');
      render();
    } catch (ex) { errIn('#rErr', ex.message); }
  }
  if (f.id === 'tutorForm') {
    if (!$('#tfSubj').value.trim()) return errIn('#tfErr', 'Add at least one subject.');
    try {
      s = await acc.saveTutorDetails({
        university: $('#tfUni').value, subjects: $('#tfSubj').value, areas: $('#tfAreas').value,
        curricula: $$('input[name="tcurr"]:checked').map((i) => i.value), available: $('#tfAvail').checked,
      });
      toast('Tutor profile saved'); render();
    } catch (ex) { errIn('#tfErr', ex.message); }
  }
  if (f.id === 'detailsForm') {
    try {
      s = await acc.updateProfile({ display_name: $('#dName').value, phone: $('#dPhone').value, area: $('#dArea').value });
      toast('Details saved'); render();
    } catch (ex) { errIn('#dErr', ex.message); }
  }
  if (f.id === 'delForm') {
    if ($('#delConfirm').value.trim().toUpperCase() !== 'DELETE') return errIn('#delErr', 'Type DELETE to confirm.');
    try { await acc.deleteMyAccount(); location.href = withMode('/'); } catch (ex) { errIn('#delErr', ex.message); }
  }
});

function openDelete() {
  $('#dlgBody').innerHTML = `
    <button class="dlg-x" type="button" aria-label="Close" data-dlg-close>×</button>
    <h2 id="dlgTitle">Delete your account?</h2>
    <p class="sumline">This removes your profile and logs you out. Requests and applications you already sent stay with the FreeLink team (without your account link) so we can finish any match in progress. This can’t be undone.</p>
    <form class="form" id="delForm" novalidate>
      <div class="field"><label for="delConfirm">Type DELETE to confirm</label><input id="delConfirm" autocomplete="off"></div>
      <div class="form-error" id="delErr" role="alert" hidden></div>
      <button class="btn btn-red" type="submit">Delete my account</button>
    </form>`;
  $('#dlg').showModal();
}

async function start() {
  if (!acc.accountsEnabled) { $('#soon').hidden = false; return; }
  s = await acc.requireSession();
  if (!s) return;
  $('#app').hidden = false;
  await render();
}
guardStart(start);
