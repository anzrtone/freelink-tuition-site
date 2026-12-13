// Home, parent mode (owner 2026-12-05): the page is the request form itself. The tutors' job board
// and its numbers live on /posts/. The form hands its answers to /join/guardian/ in the URL, where
// the parent adds a name and number (registration-form.js prefills from the query string).
import { withMode } from '../mode.js';
import '../components/site-header.js';
import '../components/site-footer.js';
import { $ } from '../lib/format.js';
import { keepDraft, setSelectValue, mediumFollowsClass } from '../lib/form-draft.js';
import { lang } from '../lib/i18n.js';
import { accountsEnabled, getSession } from '../lib/accounts.js';
import { SIDE_HOME, sideOf, rememberedSide, arrivedFromOutside } from '../lib/side.js';

// Tutors and businesses who open the site from outside (typed, bookmarked, a shared link) land on
// their own page. A click inside the site (the logo, "I need a tutor") always stays here.
const away = (side) => { if (side && side !== 'parent' && arrivedFromOutside()) { location.replace(withMode(SIDE_HOME[side])); return true; } return false; };
const guestSide = rememberedSide();

// The class is a custom dropdown over a hidden <select>, so the browser's own "fill this in" bubble
// has nowhere to show. Say in words what is missing and move focus there.
const form = $('.ask-form');
const draft = keepDraft(form);
mediumFollowsClass(form);
const NAMES = lang === 'bn'
  ? { Grade: 'ক্লাস', 'Subjects needed': 'বিষয়', Area: 'এলাকা', 'Days per week': 'সপ্তাহে কত দিন' }
  : { Grade: 'the class', 'Subjects needed': 'the subjects', Area: 'the area', 'Days per week': 'how many days a week' };
form.addEventListener('submit', (e) => {
  const missing = [...form.querySelectorAll('[required]')].filter((el) => !el.value.trim());
  const err = $('#askErr');
  if (!missing.length) { err.hidden = true; draft.clear(); return; }   // the answers move on to /join/guardian/
  e.preventDefault();
  const list = missing.map((el) => NAMES[el.name] || 'this');
  const and = lang === 'bn' ? ' ও ' : ' and ';
  const joined = list.length > 1 ? list.slice(0, -1).join(', ') + and + list.at(-1) : list[0];
  err.textContent = lang === 'bn' ? 'এগুলো পূরণ করুন: ' + joined + '।' : 'Please add ' + joined + '.';
  err.hidden = false;
  const first = missing[0];
  (first.closest('.blank')?.querySelector('.dd-btn') || first).focus();
});
form.addEventListener('input', () => { $('#askErr').hidden = true; });
form.addEventListener('change', () => { $('#askErr').hidden = true; });

// A parent's account already knows the class, medium and area: fill those blanks in if still empty.
if (accountsEnabled) getSession().then((s) => {
  if (away(sideOf(s) || (s ? null : guestSide))) return;
  if (!s || sideOf(s) !== 'parent') return;
  const o = s.profile.onboarding || {};
  const g = form.elements.Grade, c = form.elements.Curriculum, a = form.elements.Area;
  if (o.class && !g.value) { const v = o.class.trim().replace(/^class\s*(\d+)$/i, 'Class $1'); if ([...g.options].some((x) => x.value === v)) g.value = v; }
  // The welcome steps use slightly different names ("English Medium (Cambridge)"): match on the start.
  const near = (sel, v) => [...sel.options].find((x) => x.value && v.toLowerCase().startsWith(x.value.toLowerCase()))?.value || v;
  if (o.curriculum && !c.value) setSelectValue(c, near(c, o.curriculum));
  if (s.profile.area && !a.value) a.value = s.profile.area;
}).catch(() => {});
else away(guestSide);
