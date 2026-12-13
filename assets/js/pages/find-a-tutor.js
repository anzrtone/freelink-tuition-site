// /find-a-tutor/ (ADR-0016): parents message FreeLink on Messenger or Instagram. The blanks only write
// the message; "Copy and open" copies it and opens the app, and the parent presses Send there.
// Nothing is saved or sent by the website (the half-filled blanks stay in this browser, form-draft.js).
import '../mode.js';
import '../components/site-header.js';
import '../components/site-footer.js';
import { $, $$ } from '../lib/format.js';
import { keepDraft, mediumFollowsClass } from '../lib/form-draft.js';
import { copyAndOpen, copyText } from '../lib/social.js';
import { t } from '../lib/i18n.js';

const form = $('#builder');
keepDraft(form);
mediumFollowsClass(form);
const status = form.querySelector('.social-status');
const v = (name) => (form.elements[name]?.value || '').trim();
const filled = () => ['Grade', 'Curriculum', 'Subjects', 'Area', 'Days a week', 'Salary', 'Tutor'].some((n) => v(n));

// The message stays in English: the team reads it, and the parent can still edit it before sending.
function message() {
  const cls = [v('Grade'), v('Curriculum') && `(${v('Curriculum')})`].filter(Boolean).join(' ');
  const raw = v('Salary');
  const salary = raw && (/^\d[\d,]*$/.test(raw) ? `Tk ${Number(raw.replace(/,/g, '')).toLocaleString('en-IN')} a month` : raw);
  return [
    'Hi FreeLink, I need a tutor.',
    `Class: ${cls}`,
    `Subjects: ${v('Subjects')}`,
    `Area: ${v('Area')}`,
    `Days a week: ${v('Days a week')}`,
    `Salary: ${salary}`,
    v('Tutor') && `Tutor: ${v('Tutor')} preferred`,
  ].filter(Boolean).join('\n');
}
const show = () => { $('#msgText').textContent = message(); };
form.addEventListener('input', show);
form.addEventListener('change', show);
show();

$('[data-copy]', form).addEventListener('click', async (e) => {
  const b = e.currentTarget;
  const ok = await copyText(message());
  b.textContent = ok ? t('Copied') : t('Copy');
  setTimeout(() => { b.textContent = t('Copy'); }, 2000);
});

// Every Messenger / Instagram button: once blanks are filled in, copy the message first.
// The plain links at the top and bottom still just open the app when nothing is filled in.
for (const b of $$('[data-send]')) {
  b.addEventListener('click', (e) => {
    if (!form.contains(b) && !filled()) return;
    e.preventDefault();
    copyAndOpen(message(), b.dataset.send, status);
  });
}
