// <site-footer></site-footer>  - same footer copy and links as the old single page.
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
        <ul>
          <li class="plain">Dhaka, Bangladesh</li>
          <li><a href="mailto:freelinktuitions@gmail.com">freelinktuitions@gmail.com</a></li>
          <li><a href="tel:01963774455">01963774455</a></li>
        </ul>
      </div>
      <div>
        <h4>Find us online</h4>
        <ul>
          <li><a href="https://www.facebook.com/freelinktuition" target="_blank" rel="noopener">Facebook page</a></li>
          <li><a href="https://www.facebook.com/groups/580300287838586" target="_blank" rel="noopener">Facebook group</a></li>
          <li><a href="https://www.instagram.com/freelinktuition/" target="_blank" rel="noopener">Instagram</a></li>
        </ul>
      </div>
      <div>
        <h4>About</h4>
        <ul>
          <li><a href="/about/">About us</a></li>
          <li><a href="/about/how-we-earn/">How we make money</a></li>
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
