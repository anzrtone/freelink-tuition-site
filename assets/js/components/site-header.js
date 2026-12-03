// <site-header current="posts"></site-header>  - the nav lives here once, not on every page.
import { isMock, withMode } from '../mode.js';
import { MOCK_STORAGE_KEY } from '../lib/mock-store.js';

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
      ${isMock ? `<div class="mock-bar"><div class="wrap"><span><b>Mock mode</b> · nothing is sent to Supabase or Google · data lives in this browser</span><button type="button" data-reset>Reset mock data</button></div></div>` : ''}
      <header class="site-header">
        <div class="navrow">
          <a class="brand" href="${withMode('/')}"><img class="brand-logo" src="/assets/img/freelink-logo.png" alt="FreeLink Tuition"><span class="tag">Tutors pay 0%</span></a>
          <nav class="pages" id="site-nav" aria-label="Main">${links}<span class="tag">Tutors pay 0%</span></nav>
          <a class="navcta" href="${withMode('/#join')}">Get started</a>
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
      try { localStorage.removeItem(MOCK_STORAGE_KEY); } catch (e) { /* ignore */ }
      location.reload();
    });
  }
}
customElements.define('site-header', SiteHeader);
