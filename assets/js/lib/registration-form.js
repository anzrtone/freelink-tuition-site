// The tutor registration form (/join/tutor/). Since 2026-12-13 (ADR-0016) the website's main job is
// collecting tutors, so a registration goes to BOTH:
//   1. Supabase: register_tutor() (migration 0700). One record per phone number; visitors cannot read it.
//   2. The Google Sheet (Apps Script): same field names and payload as always, so the team's sheet keeps working.
// "Thanks" shows when at least one of them really took it. Staging and mock mode never send to the Sheet,
// so there only Supabase (or the mock store) counts. On the old live project register_tutor() doesn't
// exist yet; the Sheet still takes the registration there.
import { sendToAppsScript } from './apps-script.js';
import { MESSENGER_URL, PHONE_LOCAL } from '../config.js';
import { keepDraft } from './form-draft.js';
import { registerTutor } from './accounts.js';

// Bangla page: messages are written here in Bangla (GLOSSARY.md). Field names in "Please fill in" come from
// the labels as the page shows them (already Bangla), or from BN_NAMES for data-name.
const BN = document.documentElement.getAttribute('data-lang') === 'bn';
const L = (en, bn) => (BN ? bn : en);
const BN_NAMES = { 'the 13+ box': '13+ বয়সের টিক বক্স', 'the confirmation box': 'নিশ্চিত করার টিক বক্স' };
const listL = (a) => (BN && a.length > 1 ? a.slice(0, -1).join(', ') + ' ও ' + a[a.length - 1] : a.join(', '));
const PHONE_RE = /^01[3-9]\d{8}$/;

// Sheet field name -> tutors column.
const TO_DB = {
  Name: 'name', Phone: 'phone', Area: 'area', Curriculum: 'curriculum', 'Subjects taught': 'subjects',
  'University name': 'university', CGPA: 'cgpa', 'HSC or equivalent grades': 'hsc_grades',
  'SSC or equivalent grades': 'ssc_grades', 'College name': 'college', 'School name': 'school', Notes: 'notes',
};

export function wireRegistrationForm(form) {
  const draft = keepDraft(form);
  const btn = form.querySelector('button[type="submit"]');
  const idleLabel = btn.textContent;
  const errBox = document.createElement('div');
  errBox.className = 'form-error';
  errBox.setAttribute('role', 'alert');
  errBox.hidden = true;
  const anchor = [...form.children].find((c) => c.contains(btn)) || btn;
  form.insertBefore(errBox, anchor);

  // Our own required-field check: custom dropdowns hide the real <select>, so the browser's bubble
  // can't show. Say what's missing in words and move focus there.
  form.noValidate = true;
  const fieldName = (el) => {
    if (el.dataset.name) return BN ? (BN_NAMES[el.dataset.name] || el.dataset.name) : el.dataset.name;
    if (el.type === 'checkbox') return L('the confirmation box', BN_NAMES['the confirmation box']);
    const lab = el.labels?.[0] || el.closest('.blank');
    const t = (lab?.querySelector('.sr-only') || lab)?.textContent.trim() || el.name;
    return BN ? t : t.replace(/\(s\)/, 's').toLowerCase();
  };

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
    const phone = ph.value.replace(/[\s-]/g, '').replace(/^\+?88/, '');
    if (!PHONE_RE.test(phone)) {
      errBox.textContent = L('Please enter an 11-digit Bangladeshi mobile number, e.g. 01712345678.', '11 সংখ্যার বাংলাদেশি মোবাইল নম্বর দিন, যেমন 01712345678।');
      errBox.hidden = false; ph.focus(); return;
    }
    if (form.elements._honey?.value) { done(form, 'new'); return; }   // a bot: look done, send nothing
    btn.disabled = true;
    btn.textContent = L('Sending...', 'পাঠানো হচ্ছে...');

    const row = { phone };
    for (const [field, col] of Object.entries(TO_DB)) if (col !== 'phone' && form.elements[field]) row[col] = form.elements[field].value.trim();
    const g = form.querySelector('[data-db="gender"]');
    if (g) row.gender = g.value;
    // FormData keeps the hidden "form" field and the "_honey" trap, exactly like the old native submit.
    // Gender has no name, so the Sheet payload is unchanged.
    const [db, sheet] = await Promise.allSettled([registerTutor(row), sendToAppsScript(new URLSearchParams(new FormData(form)))]);
    if (db.status === 'rejected') console.warn('Not saved to Supabase', db.reason);
    if (sheet.status === 'rejected') console.warn('Not sent to the Google Sheet', sheet.reason);
    const ok = db.status === 'fulfilled' || (sheet.status === 'fulfilled' && !sheet.value?.mock);

    if (!ok) {
      const msg = String(db.reason?.message || '');
      const a = `<a href="${MESSENGER_URL}" target="_blank" rel="noopener">Messenger</a>`;
      errBox.innerHTML = /too many/i.test(msg)
        ? L('A lot of people are registering right now. Please try again in an hour.', 'এই মুহূর্তে অনেকে রেজিস্টার করছেন। এক ঘণ্টা পর আবার চেষ্টা করুন।')
        : BN
          ? `দুঃখিত, পাঠানো যায়নি। ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন, অথবা ${a}-এ মেসেজ বা ${PHONE_LOCAL}-এ কল করুন।`
          : `Sorry, we could not send your registration. Please check your connection and try again, or message us on ${a} or call ${PHONE_LOCAL}.`;
      errBox.hidden = false;
      btn.disabled = false;
      btn.textContent = idleLabel;
      return;
    }
    draft.clear();
    done(form, db.status === 'fulfilled' ? db.value : 'new');
  });
}

function done(form, result) {
  form.hidden = true;
  const msg = document.createElement('div');
  msg.className = 'form-success';
  msg.setAttribute('role', 'status');
  const head = result === 'new'
    ? L('Thanks! You’re registered.', 'ধন্যবাদ! আপনার রেজিস্ট্রেশন হয়ে গেছে।')
    : L('Thanks! We already had this number, and we’ve noted your new details.', 'ধন্যবাদ! এই নম্বরটি আগে থেকেই আছে, নতুন তথ্যগুলো আমরা রেখে দিয়েছি।');
  msg.innerHTML = `<p><b></b></p><p>${L(
    'We’ll get in touch when a tuition fits you. New tuitions are posted every day on our <a href="https://www.facebook.com/freelinktuition" target="_blank" rel="noopener">Facebook</a> and <a href="https://www.instagram.com/freelinktuition/" target="_blank" rel="noopener">Instagram</a>. To apply for one, message us its Tuition ID.',
    'আপনার জন্য মানানসই টিউশন এলে আমরা যোগাযোগ করব। প্রতিদিন নতুন টিউশন পোস্ট হয় আমাদের <a href="https://www.facebook.com/freelinktuition" target="_blank" rel="noopener">Facebook</a> ও <a href="https://www.instagram.com/freelinktuition/" target="_blank" rel="noopener">Instagram</a>-এ। আবেদন করতে টিউশন আইডিসহ আমাদের মেসেজ করুন।',
  )}</p>`;
  msg.querySelector('b').textContent = head;
  form.parentNode.insertBefore(msg, form.nextSibling);
  msg.scrollIntoView({ behavior: 'smooth', block: 'center' });
}
