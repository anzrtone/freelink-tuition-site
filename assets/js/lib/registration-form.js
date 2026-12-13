// Wires a guardian/tutor registration form: same fields, same endpoint, same payload as
// before, but "Thanks!" only appears after the request really went out.
import { sendToAppsScript } from './apps-script.js';
import { WHATSAPP_LOCAL, WHATSAPP_INTL } from '../config.js';
import { withMode } from '../mode.js';
import { keepDraft, setSelectValue } from './form-draft.js';
import { rememberSide } from './side.js';
import { getSession, submitPostRequest, saveTutorDetails, loginUrl, accountsEnabled } from './accounts.js';
import { showRequestDone } from './request-done.js';

// Bangla page: messages are written here in Bangla (GLOSSARY.md). Field names in "Please fill in" come from
// the labels as the page shows them (already Bangla), or from BN_NAMES for data-name.
const BN = document.documentElement.getAttribute('data-lang') === 'bn';
const L = (en, bn) => (BN ? bn : en);
const BN_NAMES = { class: 'ক্লাস', 'the parent or guardian box': 'অভিভাবক হওয়ার টিক বক্স', 'the 13+ box': '13+ বয়সের টিক বক্স', 'the confirmation box': 'নিশ্চিত করার টিক বক্স' };
const listL = (a) => (BN && a.length > 1 ? a.slice(0, -1).join(', ') + ' ও ' + a[a.length - 1] : a.join(', '));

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
    line.innerHTML = BN
      ? (role === 'guardian'
        ? '<b class="notranslate"></b> হিসেবে লগইন করা আছে। এই অনুরোধটি <a>আপনার অ্যাকাউন্টে</a> দেখতে পারবেন।'
        : '<b class="notranslate"></b> হিসেবে লগইন করা আছে। <a>আপনার অ্যাকাউন্টের</a> টিউটর প্রোফাইলও আপডেট হবে।')
      : role === 'guardian'
        ? 'Logged in as <b></b>. You can track this request in <a>your account</a>.'
        : 'Logged in as <b></b>. Your tutor profile in <a>your account</a> will be updated too.';
    line.querySelector('b').textContent = s.profile.display_name;
    line.querySelector('a').href = withMode('/account/');
  } else {
    line.innerHTML = BN
      ? 'চাইলে <a>লগইন করুন</a>, ' + (role === 'guardian' ? 'তাহলে অনুরোধটি আর কতজন টিউটর আগ্রহী তা দেখতে পারবেন।' : 'তাহলে পরে এক চাপে টিউশনে আবেদন করতে পারবেন।')
      : 'Optional: <a>log in</a> to ' + (role === 'guardian' ? 'track your request and see how many tutors apply.' : 'apply to tuitions in one tap later.');
    line.querySelector('a').href = loginUrl();
  }
  form.prepend(line);
  return s && s.profile.status === 'active' ? s : null;
}

/** Prefill from the query string, e.g. the home page sentence sends ?Grade=Class+9&Area=Mirpur+10.
 *  Keys are the form's own field names; hidden fields and the honeypot are never filled. */
function prefillFromUrl(form) {
  for (const [k, v] of new URLSearchParams(location.search)) {
    const el = form.elements[k];
    if (!el || el.type === 'hidden' || k === '_honey' || !v) continue;
    // A select takes a listed value, or a typed "Other" answer from the home form (e.g. Cambridge).
    if (el.tagName === 'SELECT') setSelectValue(el, v);
    else if (!el.value) el.value = v.slice(0, 200);
  }
}

export function wireRegistrationForm(form) {
  const role = form.dataset.role;
  prefillFromUrl(form);   // answers carried from the home form win; a saved draft fills the rest
  const draft = keepDraft(form);
  const sessionReady = accountHints(form, role).catch(() => null);
  const btn = form.querySelector('button[type="submit"]');
  const idleLabel = btn.textContent;
  const errBox = document.createElement('div');
  errBox.className = 'form-error';
  errBox.setAttribute('role', 'alert');
  errBox.hidden = true;
  // the button may sit inside a wrapper (.go); put the error just above that wrapper
  const anchor = [...form.children].find((c) => c.contains(btn)) || btn;
  form.insertBefore(errBox, anchor);

  // Our own required-field check: custom dropdowns hide the real <select>, so the browser's bubble
  // can't show. Say what's missing in words and move focus there.
  form.noValidate = true;
  const fieldName = (el) => {
    if (el.dataset.name) return BN ? (BN_NAMES[el.dataset.name] || el.dataset.name) : el.dataset.name;
    if (el.type === 'checkbox') return L('the confirmation box', BN_NAMES['the confirmation box']);
    const lab = el.labels?.[0] || el.closest('.blank');   // custom dropdowns move the select out of its label
    const t = (lab?.querySelector('.sr-only') || lab)?.textContent.trim() || el.name;
    return BN ? t : t.replace(/\(s\)/, 's').toLowerCase();
  };
  const PHONE_RE = /^01[3-9]\d{8}$/;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errBox.hidden = true;
    const missing = [...form.elements].filter((el) => el.required && (el.type === 'checkbox' ? !el.checked : !el.value.trim()));
    if (missing.length) {
      errBox.textContent = L('Please fill in: ', 'এগুলো পূরণ করুন: ') + listL(missing.map(fieldName)) + L('.', '।');
      errBox.hidden = false;
      const first = missing[0];
      (first.closest('.blank')?.querySelector('.dd-btn') || first).focus();
      return;
    }
    const ph = form.elements.Phone;
    if (ph && !PHONE_RE.test(ph.value.replace(/[\s-]/g, '').replace(/^\+?88/, ''))) {
      errBox.textContent = L('Please enter an 11-digit Bangladeshi mobile number, e.g. 01712345678.', '11 সংখ্যার বাংলাদেশি মোবাইল নম্বর দিন, যেমন 01712345678।');
      errBox.hidden = false; ph.focus(); return;
    }
    btn.disabled = true;
    btn.textContent = L('Sending...', 'পাঠানো হচ্ছে...');
    try {
      // FormData includes the hidden "form" field and the "_honey" trap, exactly like the old native submit.
      await sendToAppsScript(new URLSearchParams(new FormData(form)));
    } catch (err) {
      console.warn('Registration submit failed', err);
      const waA = '<a href="' + whatsappLink('Hi FreeLink, I could not register as a ' + role + ' on the website.') + '" target="_blank" rel="noopener">WhatsApp ' + WHATSAPP_LOCAL + '</a>';
      errBox.innerHTML = BN
        ? 'দুঃখিত, পাঠানো যায়নি। ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন, অথবা ' + waA + '-এ মেসেজ করুন।'
        : 'Sorry, we could not send your registration. Please check your connection and try again, or message us on ' + waA + '.';
      errBox.hidden = false;
      btn.disabled = false;
      btn.textContent = idleLabel;
      return;
    }
    draft.clear();
    rememberSide(role === 'tutor' ? 'tutor' : 'parent');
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
            notes: val(form, 'Notes'), area: val(form, 'Area'), days_per_week: val(form, 'Days per week'),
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
    if (role === 'guardian') {
      showRequestDone(form, { tracked, canLogIn: accountsEnabled && !s, loginHref: loginUrl() });
      return;
    }
    form.hidden = true;
    const msg = document.createElement('p');
    msg.className = 'form-success';
    msg.setAttribute('role', 'status');
    msg.textContent = L('Thanks! We got your registration and will be in touch soon.', 'ধন্যবাদ। আপনার রেজিস্ট্রেশন পেয়েছি, শিগগিরই যোগাযোগ করব।');
    if (tracked) {
      const a = document.createElement('a');
      a.href = withMode('/account/');
      a.textContent = role === 'guardian' ? L('Track it in your account', 'আপনার অ্যাকাউন্টে দেখুন') : L('See tuitions that fit you', 'আপনার জন্য মানানসই টিউশন দেখুন');
      msg.append(' ', a, '.');
    }
    form.parentNode.insertBefore(msg, form.nextSibling);
  });
}
