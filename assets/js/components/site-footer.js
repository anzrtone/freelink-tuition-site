// <site-footer></site-footer>  - plain rows (ADR-0014): name, contact, follow, then page links.
// Messenger and Instagram are the main way in (ADR-0016, owner 2026-12-13: no WhatsApp for now).
import { icon } from '../lib/icons.js';
import { MESSENGER_URL, INSTAGRAM_DM_URL, FACEBOOK_URL, FACEBOOK_GROUP_URL, INSTAGRAM_URL, PHONE_LOCAL, PHONE_INTL, EMAIL } from '../config.js';

class SiteFooter extends HTMLElement {
  connectedCallback() {
    this.innerHTML = `
<footer class="site-footer" id="contact">
  <div class="wrap">
    <p class="f-brand"><b>FreeLink Tuition</b><span>Tutors keep their whole salary.</span></p>
    <div class="f-row"><span class="f-k">Message us</span><div>
      <a href="${MESSENGER_URL}" target="_blank" rel="noopener">${icon('msg')}Messenger</a>
      <a href="${INSTAGRAM_DM_URL}" target="_blank" rel="noopener">${icon('ig')}Instagram</a>
      <a href="tel:${PHONE_INTL}">${icon('phone')}Call ${PHONE_LOCAL}</a>
      <a href="mailto:${EMAIL}">${icon('mail')}${EMAIL}</a>
    </div></div>
    <div class="f-row"><span class="f-k">Follow</span><div>
      <a href="${FACEBOOK_URL}" target="_blank" rel="noopener">${icon('fb')}Facebook</a>
      <a href="${FACEBOOK_GROUP_URL}" target="_blank" rel="noopener">${icon('fb')}Facebook group</a>
      <a href="${INSTAGRAM_URL}" target="_blank" rel="noopener">${icon('ig')}Instagram</a>
    </div></div>
    <div class="l2">
      <a href="/find-a-tutor/">Find a tutor</a><a href="/join/tutor/">Become a tutor</a><a href="/safety/">Safety tips</a><a href="/studio/">Studio</a><a href="/headhunting/">Headhunting</a><a href="/about/">About</a><a href="/about/how-we-earn/">How we earn</a><a href="/policies/">Policies</a><a href="/policies/privacy/">Privacy</a><a href="/policies/refunds/">Refunds</a><a href="/login/" rel="nofollow">Team login</a>
    </div>
    <p class="foot-lang" translate="no"><a href="?lang=bn" lang="bn" data-set-lang="bn">বাংলা</a> · <a href="?lang=en" lang="en" data-set-lang="en">English</a></p>
    <p class="fine">© 2026 FreeLink Tuition · Dhaka, Bangladesh · By students, for students.</p>
  </div>
</footer>${TEAM_PAGE ? '' : chatBubble()}`;
    if (!TEAM_PAGE) wireChatBubble(this.querySelector('.chat-fab'));
  }
}

// Floating Messenger bubble, bottom-right (owner 2026-12-14). Meta switched off its on-site chat plugin
// in May 2024, so this opens a small card whose buttons open Messenger / Instagram / the phone app.
// Nothing from Meta is loaded on the page. Not shown on the team's pages (login, admin).
const TEAM_PAGE = /^\/(admin|login)(\/|$)/.test(location.pathname);
function chatBubble() {
  return `
<div class="chat-fab">
  <div class="chat-card" id="chatCard" role="dialog" aria-label="Message FreeLink" hidden>
    <div class="head"><span class="av"><img src="/assets/img/freelink-logo.png" alt="" width="38" height="38"><i aria-hidden="true"></i></span><span><b>FreeLink Tuition</b><small>Usually replies the same day</small></span></div>
    <p class="hi">Hi! Looking for a tutor, or want to teach? Message us and a person will reply.</p>
    <a class="btn btn-msg" href="${MESSENGER_URL}" target="_blank" rel="noopener">${icon('msg')}Chat on Messenger</a>
    <a class="btn btn-ig" href="${INSTAGRAM_DM_URL}" target="_blank" rel="noopener">${icon('ig')}Chat on Instagram</a>
    <a class="call" href="tel:${PHONE_INTL}">${icon('phone')}Or call ${PHONE_LOCAL}</a>
  </div>
  <button class="chat-btn" type="button" aria-expanded="false" aria-controls="chatCard" aria-label="Message us">${icon('msg')}<i class="on" aria-hidden="true"></i><span class="x" aria-hidden="true">×</span></button>
</div>`;
}
function wireChatBubble(fab) {
  const btn = fab.querySelector('.chat-btn');
  const card = fab.querySelector('.chat-card');
  const set = (open) => {
    card.hidden = !open;
    fab.classList.toggle('is-open', open);
    btn.setAttribute('aria-expanded', String(open));
    if (open) card.querySelector('a')?.focus();
  };
  btn.addEventListener('click', () => set(card.hidden));
  document.addEventListener('click', (e) => { if (!card.hidden && !fab.contains(e.target)) set(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !card.hidden) { set(false); btn.focus(); } });
}
customElements.define('site-footer', SiteFooter);

// Footer language links: remember the choice and reload in that language.
document.addEventListener('click', (e) => {
  const a = e.target.closest && e.target.closest('[data-set-lang]');
  if (!a) return;
  e.preventDefault();
  import('../lib/i18n.js').then((m) => m.setLang(a.dataset.setLang));
});
