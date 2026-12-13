// "What happens now" after a parent posts a request (guardian walk-through, owner 2026-12-05).
// Replaces the bare "Thanks!" line: repeats back what they asked for and where we'll reach them,
// says what happens next and when, and gives one-tap WhatsApp help that already carries the request.
// There is no FL number yet (it's given when a person approves the post), so none is shown.
import { esc } from './format.js';
import { safetyHtml } from './safety.js';
import { withMode } from '../mode.js';
import { WHATSAPP_LOCAL, WHATSAPP_INTL } from '../config.js';

// Bangla page: this screen writes its own Bangla (GLOSSARY.md); the WhatsApp texts below go to the team, so
// they stay English. What the parent typed sits in .notranslate.
const BN = document.documentElement.getAttribute('data-lang') === 'bn';
const L = (en, bn) => (BN ? bn : en);

const wa = (text) => 'https://wa.me/' + WHATSAPP_INTL + '?text=' + encodeURIComponent(text);

/** "5000" or "5,000" -> "Tk 5,000"; anything with words ("5000-6000 taka") is kept as typed. */
function money(s) {
  const n = s.replace(/^tk\.?\s*/i, '').replace(/,/g, '').trim();
  return /^\d+$/.test(n) ? 'Tk ' + Number(n).toLocaleString('en-US') : s;
}

/**
 * @param {HTMLFormElement} form   the submitted guardian form (hidden afterwards)
 * @param {{tracked:boolean, canLogIn:boolean, loginHref:string}} opts
 */
export function showRequestDone(form, { tracked, canLogIn, loginHref }) {
  const v = (n) => (form.elements[n] ? form.elements[n].value.trim() : '');
  const name = v('Name').split(/\s+/)[0];
  const phone = v('Phone');
  const d = v('Days per week');
  const days = d ? (d + (d === '1' ? ' day' : ' days') + ' a week') : '';
  const what = [v('Grade'), v('Subjects needed'), v('Area'), days].filter(Boolean).join(' · ');
  const budget = v('Budget') ? 'up to ' + money(v('Budget')) + ' a month' : '';
  const summary = [what, budget].filter(Boolean).join(' · ');   // English: goes into the WhatsApp texts
  const reqLine = summary ? ' (' + summary + ')' : '';
  const shown = BN
    ? [v('Grade'), v('Subjects needed'), v('Area'), d ? 'সপ্তাহে ' + d + ' দিন' : '',
      v('Budget') ? 'মাসে সর্বোচ্চ ' + money(v('Budget')).replace(/^Tk /, '৳') : ''].filter(Boolean).join(' · ')
    : summary;

  const layout = form.closest('.join-layout') || form.parentNode;
  const col = form.parentNode;
  // Keep the page heading, but it now speaks to what just happened.
  col.querySelector('.seg')?.setAttribute('hidden', '');
  col.querySelector('.lede')?.setAttribute('hidden', '');
  layout.querySelector('.preview')?.setAttribute('hidden', '');
  form.hidden = true;
  const h1 = col.querySelector('h1');
  if (h1) { h1.textContent = L('Your request is in.', 'আপনার অনুরোধ পেয়েছি।'); h1.tabIndex = -1; }

  const phoneB = `<b class="notranslate">${esc(phone || L('your phone', 'আপনার ফোনে'))}</b>`;
  const T = BN ? {
    lede: (name ? 'ধন্যবাদ, <span class="notranslate">' + esc(name) + '</span>। ' : '') + 'এরপর কী হবে, দেখে নিন।',
    asked: 'আপনি চেয়েছেন', reach: 'আমরা যোগাযোগ করব এই নম্বরে', tutorDefault: 'একজন টিউটর',
    fix: 'কিছু ভুল হয়েছে?', fixLink: 'WhatsApp-এ সংশোধন পাঠান',
    s1: ['আজ', 'FreeLink-এর একজন মানুষ আপনার অনুরোধ পড়ে বোর্ডে দেবেন, আপনার নাম ও নম্বর ছাড়া। কিছু অস্পষ্ট থাকলে আগে আপনাকে ফোন করব।'],
    s2: ['সাধারণত 1–2 দিনের মধ্যে', `আপনার এলাকায় ওই বিষয় পড়ান এমন টিউটররা “আমি আগ্রহী” চাপবেন। আমরা তাঁদের তথ্য ${phoneB} নম্বরে পাঠাব।`],
    s3: ['তারপর আপনি বেছে নেবেন', 'যাঁদের পছন্দ হয় তাঁদের ফোন করুন, প্রথম ক্লাসের আগে দেখা করুন, আর বেতন ও দিন সরাসরি টিউটরের সঙ্গে ঠিক করুন। বেতন আপনি টিউটরকে দেন, আমাদের নয়।'],
    safe: 'টিউটরের সঙ্গে দেখা করার আগে',
    help: '2 দিনেও কোনো সাড়া নেই?', helpP: 'কিছু বিষয় ও এলাকায় একটু বেশি সময় লাগে। আমাদের মেসেজ করুন, একজন মানুষ আপনার সঙ্গে অনুরোধটি দেখবেন।', helpBtn: 'আমার অনুরোধ নিয়ে জিজ্ঞেস করুন',
    tracked: `<a href="${withMode('/account/')}">আপনার অনুরোধ আর কতজন টিউটর আগ্রহী, তা দেখুন</a> আপনার অ্যাকাউন্টে।`,
    login: `কতজন টিউটর আগ্রহী জানতে চান? পরের বার পোস্ট করার সময় <a href="${esc(loginHref)}">ইমেইল দিয়ে লগইন করুন</a>।`,
    match: (href) => `আমরাই বেছে দিই? <a href="${href}" target="_blank" rel="noopener">অনুরোধটি FreeLink Match-এ পাঠান</a>: ফোনে কথা বলা ও আইডি যাচাই করা 3 জন টিউটর, 24 ঘণ্টার মধ্যে, এককালীন ৳300–500।`,
    another: `আরেক সন্তানের জন্য? <a href="${withMode('/join/guardian/')}">আরেকটি অনুরোধ পোস্ট করুন</a>।`,
    call: `অথবা ${WHATSAPP_LOCAL}-এ কল করুন।`,
  } : {
    lede: (name ? 'Thanks, ' + esc(name) + '. ' : '') + 'Here’s what happens next.',
    asked: 'You asked for', reach: 'We’ll contact you on', tutorDefault: 'A tutor',
    fix: 'Something wrong?', fixLink: 'Send a correction on WhatsApp',
    s1: ['Today', 'A person at FreeLink reads your request and puts it on the board, without your name or number. If anything is unclear, we call you first.'],
    s2: ['Usually within 1–2 days', `Tutors who teach that subject near you tap “I’m interested”. We send you their details on ${esc(phone || 'your phone')}.`],
    s3: ['Then you choose', 'Call the ones you like, meet them before the first class, and agree the fee and days directly with the tutor. You pay the tutor, not us.'],
    safe: 'Before you meet a tutor',
    help: 'No replies after 2 days?', helpP: 'Some subjects and areas take longer. Message us and a person will look at your request with you.', helpBtn: 'Ask about my request',
    tracked: `<a href="${withMode('/account/')}">See your request and how many tutors apply</a> in your account.`,
    login: `Want to see how many tutors apply? <a href="${esc(loginHref)}">Log in with your email</a> next time you post.`,
    match: (href) => `Rather we choose for you? <a href="${href}" target="_blank" rel="noopener">Send this request to FreeLink Match</a>: 3 phoned and ID-checked tutors in 24 hours, one-time Tk 300–500.`,
    another: `Another child? <a href="${withMode('/join/guardian/')}">Post another request</a>.`,
    call: `Or call us on ${WHATSAPP_LOCAL}.`,
  };

  const box = document.createElement('div');
  box.className = 'done';
  box.setAttribute('role', 'status');
  box.innerHTML = `
    <p class="done-lede">${T.lede}</p>

    <div class="done-sum">
      <p><span class="done-k">${T.asked}</span><b class="notranslate">${esc(shown || T.tutorDefault)}</b></p>
      <p><span class="done-k">${T.reach}</span><b class="notranslate">${esc(phone)}</b></p>
      <p class="done-fix">${T.fix} <a href="${wa('Hi FreeLink, I just posted a tuition request' + reqLine + '. I need to correct something: ')}" target="_blank" rel="noopener">${T.fixLink}</a></p>
    </div>

    <ol class="done-steps">
      <li class="now"><b>${T.s1[0]}</b><span>${T.s1[1]}</span></li>
      <li><b>${T.s2[0]}</b><span>${T.s2[1]}</span></li>
      <li><b>${T.s3[0]}</b><span>${T.s3[1]}</span></li>
    </ol>

    <div class="done-safe">
      <h2>${T.safe}</h2>
      ${safetyHtml({ short: true })}
    </div>

    <div class="done-help">
      <h2>${T.help}</h2>
      <p>${T.helpP}</p>
      <a class="btn btn-ghost" href="${wa('Hi FreeLink, I posted a tuition request' + reqLine + ' and haven’t heard from tutors yet. My number is ' + phone + '.')}" target="_blank" rel="noopener"><span data-i="wa"></span>${T.helpBtn}</a>
    </div>

    <ul class="done-more">
      ${tracked ? `<li><span data-i="board"></span><span>${T.tracked}</span></li>`
        : canLogIn ? `<li><span data-i="user"></span><span>${T.login}</span></li>` : ''}
      <li><span data-i="target"></span><span>${T.match(wa('MATCH. I just posted a request' + reqLine + '. Please send me 3 checked tutors. My number is ' + phone + '.'))}</span></li>
      <li><span data-i="pen"></span><span>${T.another}</span></li>
    </ul>
    <p class="done-call">${T.call}</p>`;
  col.appendChild(box);
  // [data-i] icons in the new markup are drawn by the icon watcher (icons.js initIcons).
  window.scrollTo({ top: 0 });
  h1?.focus({ preventScroll: true });
}
