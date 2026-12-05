// <site-footer></site-footer>  - same footer copy and links as the old single page.
// Brand logos (WhatsApp, Facebook, Instagram) are full-colour badges in /assets/img/brand/;
// plain contact lines get matching line icons.
const ico = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const LINE = {
  phone: ico('<path d="M6.5 3.5h3l1.5 4-2 1.3a11 11 0 0 0 6.2 6.2l1.3-2 4 1.5v3a2 2 0 0 1-2.2 2A17 17 0 0 1 4.5 5.7a2 2 0 0 1 2-2.2z"/>'),
  mail: ico('<rect x="3" y="5.5" width="18" height="13" rx="2"/><path d="M3.5 7l8.5 6 8.5-6"/>'),
  pin: ico('<path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>'),
};
class SiteFooter extends HTMLElement {
  connectedCallback() {
    this.innerHTML = `
<footer class="site-footer" id="contact">
  <div class="wrap">
    <div class="foot-grid">
      <div>
        <div class="brand-line">FreeLink Tuition</div>
        <p>Connecting guardians with qualified student tutors across Bangladesh. By students, for students. Tutors pay no media fee.</p>
      </div>
      <div>
        <h4>Contact</h4>
        <ul class="foot-ico">
          <li><a href="https://wa.me/8801963774455" target="_blank" rel="noopener"><img src="/assets/img/brand/whatsapp.svg" alt="" width="22" height="22">WhatsApp 01963774455</a></li>
          <li><a href="tel:01963774455">${LINE.phone}Call 01963774455</a></li>
          <li><a href="mailto:freelinktuitions@gmail.com">${LINE.mail}freelinktuitions@gmail.com</a></li>
          <li class="plain">${LINE.pin}Dhaka, Bangladesh</li>
        </ul>
      </div>
      <div>
        <h4>Find us online</h4>
        <ul class="foot-ico">
          <li><a href="https://www.facebook.com/freelinktuition" target="_blank" rel="noopener"><img src="/assets/img/brand/facebook.svg" alt="" width="22" height="22">Facebook page</a></li>
          <li><a href="https://www.facebook.com/groups/580300287838586" target="_blank" rel="noopener"><img src="/assets/img/brand/facebook.svg" alt="" width="22" height="22">Facebook group</a></li>
          <li><a href="https://www.instagram.com/freelinktuition/" target="_blank" rel="noopener"><img src="/assets/img/brand/instagram.svg" alt="" width="22" height="22">Instagram</a></li>
        </ul>
      </div>
      <div>
        <h4>About</h4>
        <ul>
          <li><a href="/about/">About us</a></li>
          <li><a href="/about/how-we-earn/">How we earn</a></li>
          <li><a href="/studio/">FreeLink Studio</a></li>
          <li><a href="/headhunting/">FreeLink Headhunting</a></li>
          <li><a href="/policies/">Policies</a></li>
          <li><a href="/policies/privacy/">Privacy notice</a></li>
          <li><a href="/policies/refunds/">Refunds</a></li>
        </ul>
      </div>
    </div>
    <div class="foot-bottom">
      <span>© 2026 FreeLink Tuition. All rights reserved.</span>
      <span>By students, for students. Tutors pay no media fee.</span>
    </div>
  </div>
</footer>`;
  }
}
customElements.define('site-footer', SiteFooter);
