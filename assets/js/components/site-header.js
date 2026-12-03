// <site-header current="posts"></site-header>  - the nav lives here once, not on every page.
import { isMock, withMode } from '../mode.js';
import { MOCK_STORAGE_KEY } from '../lib/mock-store.js';
import { accountsEnabled, getSession, isAdmin, loginUrl, signOut, mockActAs, mockPeople } from '../lib/accounts.js';
import { MOCK_AUTH_KEY } from '../lib/accounts-mock.js';

// Optional 5th item: an audience group. Consecutive links in the same group are wrapped together
// under one "For …" sticker (desktop) or a small heading (phone menu).
const LINKS = [
  ['01', 'Home', '/', 'home'],
  ['02', 'About', '/about/', 'about'],
  ['03', 'Posts', '/posts/', 'posts'],
  ['04', 'Join', '/join/tutor/', 'join', 'tutors'],
  ['05', 'FreeLink Match', '/match/', 'match', 'guardians'],
  ['06', 'Studio', '/studio/', 'studio', 'businesses'],
  ['07', 'Headhunting', '/headhunting/', 'headhunting', 'businesses'],
  ['08', 'Contact', '#contact', 'contact'],
];

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

class SiteHeader extends HTMLElement {
  connectedCallback() {
    const current = this.getAttribute('current') || '';
    const tab = ([n, label, href, key]) =>
      `<a href="${withMode(href)}"${key === current ? ' aria-current="page"' : ''}><span class="num">${n}</span>${label}</a>`;
    let links = '';
    for (let i = 0; i < LINKS.length; ) {
      const group = LINKS[i][4];
      if (!group) { links += tab(LINKS[i++]); continue; }
      let inner = '';
      while (i < LINKS.length && LINKS[i][4] === group) inner += tab(LINKS[i++]);
      links += `<span class="nav-group nav-${group}"><span class="nav-aud">For ${group}</span>${inner}</span>`;
    }
    this.innerHTML = `
      <a class="skip-link" href="#main">Skip to content</a>
      ${isMock ? `<div class="mock-bar"><div class="wrap"><span><b>Mock mode</b> · nothing is sent to Supabase or Google · data lives in this browser</span><span class="mock-tools"><label>Act as <select data-actas aria-label="Act as (mock login)"><option value="">Guest</option></select></label><button type="button" data-reset>Reset mock data</button></span></div></div>` : ''}
      <header class="site-header">
        <div class="navrow">
          <a class="brand" href="${withMode('/')}"><img class="brand-logo" src="/assets/img/freelink-logo.png" alt="FreeLink Tuition"><span class="tag">Tutors pay 0%</span></a>
          <nav class="pages" id="site-nav" aria-label="Main">${links}<span class="tag">Tutors pay 0%</span></nav>
          <a class="navcta" href="${withMode('/#join')}">Get started</a>
          ${accountsEnabled ? '<div class="acct" data-acct></div>' : ''}
          <button class="menu-btn" type="button" aria-expanded="false" aria-controls="site-nav" aria-label="Open menu"><span></span></button>
        </div>
      </header>`;
    const header = this.querySelector('.site-header');
    const btn = this.querySelector('.menu-btn');
    btn.addEventListener('click', () => {
      const open = header.classList.toggle('open');
      btn.setAttribute('aria-expanded', String(open));
      btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    });
    this.querySelectorAll('nav.pages a').forEach((a) => a.addEventListener('click', () => {
      header.classList.remove('open'); btn.setAttribute('aria-expanded', 'false');
    }));
    const reset = this.querySelector('[data-reset]');
    if (reset) reset.addEventListener('click', () => {
      try { localStorage.removeItem(MOCK_STORAGE_KEY); localStorage.removeItem(MOCK_AUTH_KEY); } catch (e) { /* ignore */ }
      location.reload();
    });
    if (accountsEnabled) {
      this.renderAccount();
      window.addEventListener('freelink:auth', () => this.renderAccount());
    }
    if (isMock) this.fillActAs();
  }

  async fillActAs() {
    const sel = this.querySelector('[data-actas]');
    if (!sel) return;
    const [people, s] = await Promise.all([mockPeople(), getSession()]);
    const label = (p) => {
      const what = p.roles.includes('admin') ? 'Admin' : p.primary_audience
        ? p.primary_audience[0].toUpperCase() + p.primary_audience.slice(1) + (p.student_level ? ' (' + p.student_level + ')' : '')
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
      <button class="acct-btn" type="button" aria-expanded="false" aria-haspopup="true" aria-label="Account menu for ${esc(name)}">${esc((name.trim()[0] || '?').toUpperCase())}</button>
      <div class="acct-menu" hidden>
        <p class="acct-who"><b>${esc(name)}</b><span>${esc(s.user.email)}</span></p>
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
