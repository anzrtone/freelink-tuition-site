import '../mode.js';
import '../components/site-header.js';
import '../components/site-footer.js';
import { wireRegistrationForm } from '../lib/registration-form.js';
import { cardHtml } from '../board/card.js';
import { mediumFollowsClass } from '../lib/form-draft.js';

document.querySelectorAll('.join-form').forEach(wireRegistrationForm);
document.querySelectorAll('.join-form').forEach(mediumFollowsClass);

// Live preview: the post exactly as tutors will see it on the board (name and phone are never on it).
const form = document.querySelector('.join-form');
const box = document.getElementById('preview');
const v = (name) => (form.elements[name] ? form.elements[name].value.trim() : '');
function preview() {
  if (!box) return;
  const subject = v('Subjects needed');
  box.innerHTML = cardHtml({
    id: 'preview', code: 'NEW', status: 'available', interestCount: 0, createdAt: Date.now(), fee: null,
    grade: v('Grade'), subject, subjects: subject ? subject.split(/\s*,\s*/).filter(Boolean) : [],
    area: v('Area') || (document.documentElement.getAttribute('data-lang') === 'bn' ? 'আপনার এলাকা' : 'Your area'), curriculum: v('Curriculum'), mode: 'Home tuition', budget: v('Budget'),
    institution: v('Institution name'), startDate: v('Preferred start date'), notes: '', gender: '', days: v('Days per week'),
  }, { isOpen: true });
  // The parent can't apply to their own post: no "I'm interested" button in their preview.
  box.querySelectorAll('[data-apply]').forEach((b) => b.remove());
  box.querySelectorAll('button').forEach((b) => { b.disabled = true; b.tabIndex = -1; });
}
if (form) { form.addEventListener('input', preview); form.addEventListener('change', preview); setTimeout(preview, 0); }
