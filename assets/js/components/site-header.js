// <site-header current="posts"></site-header>  - the nav lives here once, not on every page.
import { isMock, mockViaUrl, withMode, liveHref } from '../mode.js';
import { IS_STAGING } from '../config.js';
import { MOCK_STORAGE_KEY } from '../lib/mock-store.js';
import { accountsEnabled, getSession, isAdmin, loginUrl, signOut, mockActAs, mockPeople } from '../lib/accounts.js';
import { MOCK_AUTH_KEY } from '../lib/accounts-mock.js';
import { icon, initIcons } from '../lib/icons.js';
import { initDropdowns } from '../lib/dropdown.js';
import { homeFor, sideOf, rememberSide } from '../lib/side.js';
import { lang, setLang } from '../lib/i18n.js';
import '../lib/page-guard.js';   // friendly errors everywhere, never a raw one

// Plain links (ADR-0014), led by what a parent needs (guardian walk-through, 2026-12-05):
// how it works, the board, Match, safety. Studio and Headhunting sit under "For businesses".
// Join lives on the home page and in "Post a tuition"; Contact is the footer.
const LINKS = [
  ['How it works', '/how-it-works/', 'how'],
  ['Posts', '/posts/', 'posts'],
  ['Match', '/match/', 'match'],
  ['Safety', '/safety/', 'safety'],
];
const BIZ = [
  ['Studio', '/studio/', 'studio', 'Videos and designs'],
  ['Headhunting', '/headhunting/', 'headhunting', 'Hire staff for any role'],
];
const AFTER = [['About', '/about/', 'about']];

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

class SiteHeader extends HTMLElement {
  connectedCallback() {
    const current = this.getAttribute('current') || '';
    const link = ([label, href, key, note]) =>
      `<a href="${withMode(href)}"${key === current ? ' aria-current="page"' : ''}>${note ? `<b>${label}</b><small>${note}</small>` : label}</a>`;
    const bizOn = current === 'business' || BIZ.some(([, , key]) => key === current);
    const links = LINKS.map(link).join('')
      + `<div class="nav-biz${bizOn ? ' is-current' : ''}"><button type="button" class="nav-biz-btn" aria-expanded="false" aria-controls="nav-biz-menu">For businesses${icon('arrow')}</button>`
      + `<div class="nav-biz-menu" id="nav-biz-menu">${BIZ.map(link).join('')}</div></div>`
      + AFTER.map(link).join('');
    this.innerHTML = `
      <a class="skip-link" href="#main">Skip to content</a>
      ${isMock ? `<div class="mock-bar notranslate" translate="no"><div class="wrap"><span><b>${mockViaUrl ? 'Demo data' : 'Mock mode'}</b> · nothing is sent to Supabase or Google · data lives in this browser</span><span class="mock-tools">${mockViaUrl ? `<a class="mock-leave" href="${liveHref()}">Leave demo data</a>` : ''}<label>Act as <select data-actas aria-label="Act as (mock login)"><option value="">Guest</option></select></label><button type="button" data-reset>Reset mock data</button></span></div></div>` : ''}
      ${!isMock && IS_STAGING ? `<div class="mock-bar notranslate" translate="no"><div class="wrap"><span><b>Staging</b> · a test copy of the database · forms are not sent to the Google Sheet</span></div></div>` : ''}
      <header class="site-header">
        <div class="navrow">
          <a class="brand" href="${withMode(homeFor(null))}"><span class="brand-logo"><img src="/assets/img/freelink-logo.png" alt="FreeLink Tuition" width="1027" height="577"></span></a>
          <nav class="pages" id="site-nav" aria-label="Main">${links}</nav>
          <a class="navcta" href="${withMode('/join/guardian/')}"${current === 'post' ? ' aria-current="page"' : ''}>${icon('pen')}<span class="cta-full">Post a tuition</span><span class="cta-short">Post</span></a>
          <button class="lang-btn" type="button" data-lang-switch translate="no" lang="${lang === 'bn' ? 'en' : 'bn'}" aria-label="${lang === 'bn' ? 'Switch to English' : 'বাংলায় দেখুন'}" title="${lang === 'bn' ? 'Switch to English' : 'বাংলায় দেখুন'}">${lang === 'bn' ? 'EN' : 'বাংলা'}</button>
          ${accountsEnabled ? '<div class="acct" data-acct></div>' : ''}
          <button class="menu-btn" type="button" aria-expanded="false" aria-controls="site-nav">${icon('grid')}<span>Menu</span></button>
        </div>
      </header>`;
    initIcons();
    initDropdowns();
    this.querySelector('[data-lang-switch]').addEventListener('click', () => setLang(lang === 'bn' ? 'en' : 'bn'));
    const header = this.querySelector('.site-header');
    const btn = this.querySelector('.menu-btn');
    btn.addEventListener('click', () => {
      const open = header.classList.toggle('open');
      btn.setAttribute('aria-expanded', String(open));
      btn.querySelector('span').textContent = open ? 'Close' : 'Menu';
    });
    const biz = this.querySelector('.nav-biz');
    const bizBtn = biz.querySelector('.nav-biz-btn');
    const setBiz = (open) => { biz.classList.toggle('open', open); bizBtn.setAttribute('aria-expanded', String(open)); };
    bizBtn.addEventListener('click', (e) => { e.stopPropagation(); setBiz(!biz.classList.contains('open')); });
    document.addEventListener('click', (e) => { if (!biz.contains(e.target)) setBiz(false); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && biz.classList.contains('open')) { setBiz(false); bizBtn.focus(); } });
    this.querySelectorAll('nav.pages a').forEach((a) => a.addEventListener('click', () => {
      header.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); setBiz(false);
    }));
    const reset = this.querySelector('[data-reset]');
    if (reset) reset.addEventListener('click', () => {
      try { localStorage.removeItem(MOCK_STORAGE_KEY); localStorage.removeItem(MOCK_AUTH_KEY); } catch (e) { /* ignore */ }
      location.reload();
    });
    // "I need a tutor / I want to teach": remember the tap so a guest lands on that side next time.
    document.addEventListener('click', (e) => {
      const a = e.target.closest('.seg a[href]');
      if (!a) return;
      const path = new URL(a.href, location.origin).pathname;
      rememberSide(path === '/posts/' || path === '/join/tutor/' ? 'tutor' : 'parent');
    });
    if (accountsEnabled) getSession().then((s) => {
      if (s) this.querySelector('.brand').href = withMode(homeFor(s));
      this.welcome(s);
    }).catch(() => {});
    if (accountsEnabled) {
      this.renderAccount();
      window.addEventListener('freelink:auth', () => this.renderAccount());
    }
    if (isMock) this.fillActAs();
  }

  /** After the welcome steps (?welcome=1): one line on top of their page saying what to do here. */
  welcome(s) {
    const q = new URLSearchParams(location.search);
    if (!s || q.get('welcome') !== '1' || location.pathname.startsWith('/account/')) return;
    const first = esc((s.profile.display_name || '').split(' ')[0]);
    const what = {
      parent: s.profile.primary_audience === 'student'
        ? 'Fill this in with a parent to find a tutor. It’s free.'
        : 'Fill in the blanks below to post your first request. It’s free.',
      tutor: 'These are the open tuitions. Tap “I’m interested” on any that fit you.',
      business: 'Pick what you need below. Your first message is free.',
    }[sideOf(s)];
    if (!what) return;
    const main = document.getElementById('main');
    if (!main) return;
    const p = document.createElement('div');
    p.className = 'welcome-note';
    p.setAttribute('role', 'status');
    p.innerHTML = `<div class="wrap"><b>You’re all set${first ? ', ' + first : ''}.</b> ${what}</div>`;
    main.prepend(p);
    q.delete('welcome');
    history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : '') + location.hash);
  }

  async fillActAs() {
    const sel = this.querySelector('[data-actas]');
    if (!sel) return;
    const [people, s] = await Promise.all([mockPeople(), getSession()]);
    const label = (p) => {
      const what = p.roles.includes('admin') ? 'Admin' : p.primary_audience
        ? p.primary_audience[0].toUpperCase() + p.primary_audience.slice(1) + (p.age_band === '13-17' ? ' (13–17)' : '')
        : 'Not onboarded';
      return what + ' · ' + p.display_name + (p.status === 'suspended' ? ' (suspended)' : '');
    };
    sel.innerHTML = '<option value="">Guest</option>' + people.map((p) => `<option value="${p.id}">${esc(label(p))}</option>`).join('');
    sel.value = s ? s.user.id : '';
    sel.addEventListener('change', async () => { await mockActAs(sel.value || null); location.reload(); });
  }

  async renderAccount() {
    const box = this.querySelector('[data-acct]');
    if (!box) return;
    const s = await getSession();
    if (!s) {
      box.innerHTML = `<a class="acct-login" href="${loginUrl()}" aria-label="Log in"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c.8-4.2 4-6.5 8-6.5s7.2 2.3 8 6.5"/></svg><span>Log in</span></a>`;
      return;
    }
    const name = s.profile.display_name || s.user.email;
    box.innerHTML = `
      <button class="acct-btn" type="button" aria-expanded="false" aria-haspopup="true" aria-label="Account menu for ${esc(name)}"><span class="notranslate">${esc((name.trim()[0] || '?').toUpperCase())}</span></button>
      <div class="acct-menu" hidden>
        <p class="acct-who notranslate"><b>${esc(name)}</b><span>${esc(s.user.email)}</span></p>
        <a href="${withMode('/account/')}">My account</a>
        ${isAdmin(s) ? `<a href="${withMode('/admin/')}">Admin dashboard</a>` : ''}
        <button type="button" data-signout>Log out</button>
      </div>`;
    const btn = box.querySelector('.acct-btn');
    const menu = box.querySelector('.acct-menu');
    const close = () => { menu.hidden = true; btn.setAttribute('aria-expanded', 'false'); };
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      menu.hidden = !menu.hidden;
      btn.setAttribute('aria-expanded', String(!menu.hidden));
    });
    document.addEventListener('click', (e) => { if (!box.contains(e.target)) close(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
    box.querySelector('[data-signout]').addEventListener('click', async () => {
      await signOut();
      location.href = withMode('/');
    });
  }
}
customElements.define('site-header', SiteHeader);

// Bangla digits typed on a phone (০১৭…) become English digits as people type, in every text box, so
// phone checks, budgets and what we send all use 0–9 (docs/02-features/bangla/GLOSSARY.md).
const BN_DIGITS = /[০-৯]/g;
document.addEventListener('input', (e) => {
  const el = e.target;
  if (!(el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) || !/[০-৯]/.test(el.value)) return;   // a /g regex's test() keeps state, so not BN_DIGITS
  const pos = el.selectionStart;
  el.value = el.value.replace(BN_DIGITS, (d) => String(d.charCodeAt(0) - 0x09E6));
  try { if (pos !== null) el.setSelectionRange(pos, pos); } catch (err) { /* type=email/number have no selection */ }
}, true);
