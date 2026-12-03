// Wires a guardian/tutor registration form: same fields, same endpoint, same payload as
// before, but "Thanks!" only appears after the request really went out.
import { sendToAppsScript } from './apps-script.js';
import { WHATSAPP_LOCAL, WHATSAPP_INTL } from '../config.js';
import { withMode } from '../mode.js';
import { getSession, submitPostRequest, saveTutorDetails, loginUrl, accountsEnabled } from './accounts.js';

export function whatsappLink(text) {
  return 'https://wa.me/' + WHATSAPP_INTL + (text ? '?text=' + encodeURIComponent(text) : '');
}

const val = (form, name) => (form.elements[name] ? form.elements[name].value.trim() : '');
const setIfEmpty = (form, name, v) => { const el = form.elements[name]; if (el && v && !el.value) el.value = v; };

/** Logged in: prefill from the account and say so; logged out: offer an optional login. */
async function accountHints(form, role) {
  if (!accountsEnabled) return null;
  const s = await getSession();
  const line = document.createElement('p');
  line.className = 'form-note acct-note';
  if (s && s.profile.status === 'active') {
    setIfEmpty(form, 'Name', s.profile.display_name);
    setIfEmpty(form, 'Phone', s.profile.phone);
    if (role === 'guardian') setIfEmpty(form, 'Area', s.profile.area);
    if (role === 'tutor' && s.tutor) {
      setIfEmpty(form, 'Subjects taught', (s.tutor.subjects || []).join(', '));
      setIfEmpty(form, 'Area', (s.tutor.areas || []).join(', '));
      setIfEmpty(form, 'University name', s.tutor.university);
    }
    line.innerHTML = role === 'guardian'
      ? 'Logged in as <b></b>. You can track this request in <a>your account</a>.'
      : 'Logged in as <b></b>. Your tutor profile in <a>your account</a> will be updated too.';
    line.querySelector('b').textContent = s.profile.display_name;
    line.querySelector('a').href = withMode('/account/');
  } else {
    line.innerHTML = 'Optional: <a>log in</a> to ' + (role === 'guardian' ? 'track your request and see how many tutors apply.' : 'apply to tuitions in one tap later.');
    line.querySelector('a').href = loginUrl();
  }
  form.prepend(line);
  return s && s.profile.status === 'active' ? s : null;
}

export function wireRegistrationForm(form) {
  const role = form.dataset.role;
  const sessionReady = accountHints(form, role).catch(() => null);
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
    // Logged in: also keep it on the account (guardian -> approval queue; tutor -> profile).
    // The Apps Script email above is unchanged and still the team's main notification.
    let tracked = false;
    const s = await sessionReady;
    if (s) {
      try {
        if (role === 'guardian') {
          await submitPostRequest({
            subject: val(form, 'Subjects needed'), grade: val(form, 'Grade'), curriculum: val(form, 'Curriculum'),
            institution_name: val(form, 'Institution name'), budget: val(form, 'Budget'), start_date: val(form, 'Preferred start date'),
            notes: val(form, 'Notes'), area: val(form, 'Area'),
          });
          tracked = true;
        } else if (role === 'tutor') {
          await saveTutorDetails({
            ...(s.tutor || {}), university: val(form, 'University name') || s.tutor?.university,
            subjects: val(form, 'Subjects taught'), areas: val(form, 'Area'),
          });
          tracked = true;
        }
      } catch (ex) { console.warn('Saved to FreeLink, but not to the account', ex); }
    }
    form.hidden = true;
    const msg = document.createElement('p');
    msg.className = 'form-success';
    msg.setAttribute('role', 'status');
    msg.textContent = 'Thanks! We got your registration and will be in touch soon.';
    if (tracked) {
      const a = document.createElement('a');
      a.href = withMode('/account/');
      a.textContent = role === 'guardian' ? 'Track it in your account' : 'See tuitions that fit you';
      msg.append(' ', a, '.');
    }
    form.parentNode.insertBefore(msg, form.nextSibling);
  });
}
