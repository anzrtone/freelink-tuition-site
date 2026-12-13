// One tuition post card (ADR-0014). Shared by the board (/posts/) and the home page.
// The structure and layout are fixed (code, title, wordmark / place, pay / status, interest, button /
// details that open in place); only the look follows the page design. Icons name the place line and details.
import { esc, tk, ago, agoShort, slug } from '../lib/format.js';
import { icon } from '../lib/icons.js';

// Bangla page (docs/02-features/bangla/GLOSSARY.md, "Board card wording"): the card writes its own words in
// Bangla here, because they are mixed with what the parent typed (area, subjects, notes). What people typed
// sits in .notranslate so the page translator never touches or reports it.
const BN = document.documentElement.getAttribute('data-lang') === 'bn';
const L = (en, bn) => (BN ? bn : en);
const money = (n) => (BN ? '৳' + Number(n).toLocaleString('en-IN') : tk(n));
function agoL(t) {
  if (!BN) return ago(t);
  const m = Math.max(1, Math.round((Date.now() - t) / 60000));
  if (m < 60) return m + ' মিনিট আগে';
  const h = Math.round(m / 60);
  return h < 24 ? h + ' ঘণ্টা আগে' : Math.round(h / 24) + ' দিন আগে';
}
function agoShortL(t) {
  if (!BN) return agoShort(t);
  const m = Math.max(1, Math.round((Date.now() - t) / 60000));
  if (m < 60) return m + ' মিনিট';
  const h = Math.round(m / 60);
  return h < 24 ? h + ' ঘণ্টা' : Math.round(h / 24) + ' দিন';
}
const NT = (s) => `<span class="notranslate">${esc(s)}</span>`;   // typed by a person: shown as it is

export const STATUS_LABEL = BN
  ? { available: 'খালি আছে', matched: 'ম্যাচ হয়েছে', unavailable: 'বন্ধ' }
  : { available: 'Available', matched: 'Matched', unavailable: 'Unavailable' };
const META_ICON = { Area: 'pin', Institution: 'school', Days: 'cal', Tutor: 'user', Budget: 'wallet', Start: 'calendar', Posted: 'clock' };
const META_BN = { Area: 'এলাকা', Institution: 'প্রতিষ্ঠান', Days: 'দিন', Tutor: 'টিউটর', Budget: 'বাজেট', Start: 'শুরু', Posted: 'পোস্ট' };
const GENDER_BN = { female: 'মহিলা টিউটর', male: 'পুরুষ টিউটর' };
const CUR_BN = { 'bangla medium': 'বাংলা মিডিয়াম', madrasah: 'মাদ্রাসা' };   // English medium / version stay English
const curL = (c) => (BN && c ? CUR_BN[c.toLowerCase()] || c : c);
const genderL = (g) => (BN ? (GENDER_BN[String(g).toLowerCase().replace(/\s*tutor$/, '')] || g) : g);

// FreeLink wordmark on every card (top right), so a screenshot of any single card shows it's ours.
// Decorative for screen readers (alt=""): the page and header already say FreeLink.
// Made by scripts/make-card-logo.mjs from the main logo; 181x48 at 2x.
export const LOGO = '<img class="t-logo" src="/assets/img/freelink-wordmark.png" alt="" width="68" height="18" decoding="async">';

export const shortMode = (m) => (/home/i.test(m) ? 'Home' : m);
const safeImage = (u) => (/^https:\/\//i.test(u) ? u : '');   // only https images are rendered
export const postKey = (p) => p.code || String(p.id);
export const domId = (p) => 'post-' + slug(postKey(p));

export function cardHtml(p, { isOpen = false, highlight = false } = {}) {
  const subjectText = p.subject || L('Tuition needed', 'টিউশন দরকার');
  const title = p.grade ? p.grade + ' · ' + subjectText : subjectText;
  const modeText = BN && /home/i.test(p.mode || '') ? 'হোম টিউশন' : BN && /online/i.test(p.mode || '') ? 'অনলাইন' : shortMode(p.mode);
  const where = [p.area, p.days ? L(p.days + ' days', 'সপ্তাহে ' + p.days + ' দিন') : '', modeText];
  if (p.gender && !/^any/i.test(p.gender)) where.push(genderL(p.gender));
  const pay = p.fee !== null ? `${money(p.fee)}<small>${L('/mo', '/মাস')}</small>` : (p.budget ? NT(p.budget) : '');
  const n = p.interestCount;
  // The matched tutor's name is never shown publicly (it would tie a named tutor to a child's class and area).
  const interestText = p.status === 'matched' ? '' : n ? L(n + ' interested', n + ' জন আগ্রহী') : L('Be the first', 'প্রথম আগ্রহী হোন');   // the pill already says Matched
  const meta = [];
  if (p.area) meta.push(['Area', p.area]);
  if (p.institution) meta.push(['Institution', p.institution]);
  if (p.days) meta.push(['Days', L(p.days + ' days/week', 'সপ্তাহে ' + p.days + ' দিন')]);
  if (p.gender) meta.push(['Tutor', /^any/i.test(p.gender) ? L(p.gender, 'যেকোনো') : genderL(p.gender)]);
  if (p.budget && p.fee === null) meta.push(['Budget', p.budget]);
  if (p.startDate) meta.push(['Start', p.startDate]);
  if (p.createdAt) meta.push(['Posted', agoL(p.createdAt)]);
  // The flyer picture is shown only for picture-only posts (old Instagram uploads). Once the post has
  // its details in text, the card is the website version and the flyer is not repeated (owner 2026-12-11).
  const img = p.subject || p.grade ? '' : safeImage(p.imageUrl);
  const id = String(p.id);
  const did = 'd-' + slug(postKey(p));
  const hl = highlight ? ' highlight' : '';
  return `<article class="ticket ${esc(p.status)}${isOpen ? ' open' : ''}${hl}" id="${esc(domId(p))}" data-id="${esc(id)}">
    <button class="t-sum" type="button" aria-expanded="${isOpen}" aria-controls="${esc(did)}">
      ${p.code ? `<span class="t-l0"><span class="t-id">${L('Tuition ID:', 'টিউশন আইডি:')} <b class="notranslate">${esc(p.code)}</b></span>${LOGO}</span>` : ''}
      <span class="t-l1"><span class="t-title notranslate">${esc(title)}</span>${p.code ? '' : LOGO}</span>
      <span class="t-l2">${where.filter(Boolean).length ? `<span class="t-where notranslate">${icon('pin')}${esc(where.filter(Boolean).join(' · '))}</span>` : '<span class="t-where"></span>'}${pay ? `<span class="t-fee">${pay}</span>` : ''}</span>
    </button>
    <div class="t-l3"><span class="pill ${esc(p.status)}">${STATUS_LABEL[p.status] || esc(p.status)}</span><span class="interest">${interestText ? `<span class="int-n">${n ? icon('users') : ''}${interestText}</span>` : ''}${p.createdAt ? `<time class="int-age" datetime="${new Date(p.createdAt).toISOString()}" title="${L('Posted ' + ago(p.createdAt), agoL(p.createdAt) + ' পোস্ট')}"><span class="sr-only">${L(', posted ', ', পোস্ট ')}</span>${agoShortL(p.createdAt)}</time>` : ''}</span>
      ${p.status === 'available' ? `<button class="btn btn-primary btn-sm" type="button" data-apply="${esc(id)}">${L('I’m interested', 'আমি আগ্রহী')}</button>` : ''}</div>
    <div class="t-detail" id="${esc(did)}">
      ${p.curriculum || p.mode ? `<div class="cur notranslate">${esc([curL(p.curriculum), BN ? modeText : p.mode].filter(Boolean).join(' · '))}</div>` : ''}
      ${p.subjects.length ? `<div class="chips notranslate">${p.subjects.map((s) => `<span class="chip">${esc(s)}</span>`).join('')}</div>` : ''}
      ${meta.length ? `<dl class="meta">${meta.map(([k, v]) => `<dt>${META_ICON[k] ? icon(META_ICON[k]) : ''}${BN ? META_BN[k] : k}</dt><dd class="notranslate">${esc(v)}</dd>`).join('')}</dl>` : ''}
      ${img ? `<img class="post-image" src="${esc(img)}" alt="${esc(subjectText)}" width="800" height="600" loading="lazy" decoding="async" onerror="this.remove()">` : ''}
      ${p.notes ? `<div class="notes notranslate">${esc(p.notes)}</div>` : ''}
      ${p.status === 'matched' ? '<div class="stamp-m" aria-hidden="true">MATCHED<small>0% FROM TUTOR</small></div>' : ''}
      <div class="t-brand"><span class="t-site"><b>freelinktuition.com</b><span>${L('Tutors pay nothing', 'টিউটরদের কোনো ফি নেই')}</span></span><button class="t-share" type="button" data-share="${esc(postKey(p))}">${L('Share link', 'লিংক শেয়ার করুন')}</button></div>
    </div>
  </article>`;
}
