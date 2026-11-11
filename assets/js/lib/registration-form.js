// Wires a guardian/tutor registration form: same fields, same endpoint, same payload as
// before, but "Thanks!" only appears after the request really went out.
import { sendToAppsScript } from './apps-script.js';
import { WHATSAPP_LOCAL, WHATSAPP_INTL } from '../config.js';

export function whatsappLink(text) {
  return 'https://wa.me/' + WHATSAPP_INTL + (text ? '?text=' + encodeURIComponent(text) : '');
}

export function wireRegistrationForm(form) {
  const role = form.dataset.role;
  const btn = form.querySelector('button[type="submit"]');
  const idleLabel = btn.textContent;
  const errBox = document.createElement('div');
  errBox.className = 'form-error';
  errBox.setAttribute('role', 'alert');
  errBox.hidden = true;
  form.insertBefore(errBox, btn);

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errBox.hidden = true;
    btn.disabled = true;
    btn.textContent = 'Sending...';
    try {
      // FormData includes the hidden "form" field and the "_honey" trap, exactly like the old native submit.
      await sendToAppsScript(new URLSearchParams(new FormData(form)));
    } catch (err) {
      console.warn('Registration submit failed', err);
      errBox.innerHTML =
        'Sorry, we could not send your registration. Please check your connection and try again, or message us on ' +
        '<a href="' + whatsappLink('Hi FreeLink, I could not register as a ' + role + ' on the website.') + '" target="_blank" rel="noopener">WhatsApp ' + WHATSAPP_LOCAL + '</a>.';
      errBox.hidden = false;
      btn.disabled = false;
      btn.textContent = idleLabel;
      return;
    }
    form.hidden = true;
    const msg = document.createElement('p');
    msg.className = 'form-success';
    msg.setAttribute('role', 'status');
    msg.textContent = 'Thanks! We got your registration and will be in touch soon.';
    form.parentNode.insertBefore(msg, form.nextSibling);
  });
}
