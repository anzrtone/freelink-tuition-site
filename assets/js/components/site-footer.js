// <site-footer></site-footer>  - plain rows (ADR-0014): name, contact, follow, then page links.
// WhatsApp, Facebook and Instagram use FreeLink's own line icons (wa, fb, ig), like Call and email.
import { icon } from '../lib/icons.js';

class SiteFooter extends HTMLElement {
  connectedCallback() {
    this.innerHTML = `
<footer class="site-footer" id="contact">
  <div class="wrap">
    <p class="f-brand"><b>FreeLink Tuition</b><span>Tutors keep their whole salary.</span></p>
    <div class="f-row"><span class="f-k">Contact</span><div>
      <a href="https://wa.me/8801963774455" target="_blank" rel="noopener">${icon('wa')}WhatsApp 01963774455</a>
      <a href="tel:01963774455">${icon('phone')}Call</a>
      <a href="mailto:freelinktuitions@gmail.com">${icon('mail')}freelinktuitions@gmail.com</a>
    </div></div>
    <div class="f-row"><span class="f-k">Follow</span><div>
      <a href="https://www.facebook.com/freelinktuition" target="_blank" rel="noopener">${icon('fb')}Facebook</a>
      <a href="https://www.facebook.com/groups/580300287838586" target="_blank" rel="noopener">${icon('fb')}Facebook group</a>
      <a href="https://www.instagram.com/freelinktuition/" target="_blank" rel="noopener">${icon('ig')}Instagram</a>
    </div></div>
    <div class="l2">
      <a href="/how-it-works/">How it works</a><a href="/posts/">Posts</a><a href="/join/tutor/">Become a tutor</a><a href="/join/guardian/">Post a tuition</a><a href="/safety/">Safety tips</a><a href="/match/">Match</a><a href="/studio/">Studio</a><a href="/headhunting/">Headhunting</a><a href="/about/">About</a><a href="/about/how-we-earn/">How we earn</a><a href="/policies/">Policies</a><a href="/policies/privacy/">Privacy</a><a href="/policies/refunds/">Refunds</a>
    </div>
    <p class="foot-lang" translate="no"><a href="?lang=bn" lang="bn" data-set-lang="bn">বাংলা</a> · <a href="?lang=en" lang="en" data-set-lang="en">English</a></p>
    <p class="fine">© 2026 FreeLink Tuition · Dhaka, Bangladesh · By students, for students.</p>
  </div>
</footer>`;
  }
}
customElements.define('site-footer', SiteFooter);

// Footer language links: remember the choice and reload in that language.
document.addEventListener('click', (e) => {
  const a = e.target.closest && e.target.closest('[data-set-lang]');
  if (!a) return;
  e.preventDefault();
  import('../lib/i18n.js').then((m) => m.setLang(a.dataset.setLang));
});
