// Renders tuition posts in the board's listing-card format for the R-005 mockups.
// Markup mirrors cardHtml() in assets/js/pages/posts.js; data is a copy of assets/data/mock-posts.json.
// Usage: <div class="tickets" data-cards="FL-0150:open FL-0149 FL-0148"></div>   ("all" = every post)
const POSTS = [
  ['FL-0150', 'AS Level', 'Economics', 'English Medium (Cambridge)', 'Dhanmondi 4', 3, 9000, 'Home tuition', 'Any', 'available', 2, 5],
  ['FL-0149', 'Class 9', 'Maths D, Add Maths', 'English Medium (Cambridge)', 'Suvastu, Shahjadpur', 3, 7000, 'Home tuition', 'Any', 'available', 1, 11],
  ['FL-0148', 'HSC 2nd year', 'Physics, Higher Maths', 'Bangla Medium', 'Sector 7, Uttara', 4, 8000, 'Home tuition', 'Male tutor', 'available', 3, 20],
  ['FL-0147', 'Class 7', 'Maths', 'Bangla Medium', 'Kallyanpur', 4, 4500, 'Home tuition', 'Any', 'matched', 1, 28],
  ['FL-0146', 'O Level', 'Chemistry, Biology', 'English Medium (Edexcel)', 'Bashundhara R/A', 3, 10000, 'Home tuition', 'Female tutor', 'available', 1, 34],
  ['FL-0145', 'Class 5', 'All subjects', 'English Version', 'Mirpur 10', 5, 5000, 'Home tuition', 'Female tutor', 'matched', 1, 46],
  ['FL-0144', 'SSC candidate', 'English, ICT', 'Bangla Medium', 'Mohammadpur', 3, 5500, 'Home tuition', 'Any', 'available', 0, 60],
  ['FL-0143', 'A2 Level', 'Pure Maths, Mechanics', 'English Medium (Cambridge)', 'Gulshan 2', 2, 12000, 'Home tuition', 'Any', 'available', 1, 75],
  ['FL-0142', 'Class 8', 'Science, Maths', 'English Version', 'Lalmatia', 4, 6000, 'Home tuition', 'Any', 'matched', 1, 90],
  ['FL-0141', 'Admission prep', 'Physics, Chemistry, Maths', 'Bangla Medium', 'Online', 3, 7000, 'Online', 'Any', 'available', 0, 110],
].map(([code, grade, subject, curriculum, area, days, fee, mode, gender, status, n, h]) =>
  ({ code, grade, subject, curriculum, area, days, fee, mode, gender, status, n, h }));
window.MOCK_POSTS = POSTS;

const LOGO = '<img class="t-logo" src="../../../assets/img/freelink-wordmark.png" alt="" width="68" height="18">';
const tk = (n) => 'Tk ' + n.toLocaleString('en-US');
const ago = (h) => (h < 24 ? h + 'h' : Math.floor(h / 24) + 'd');
const agoLong = (h) => (h < 24 ? h + 'h ago' : Math.floor(h / 24) + 'd ago');

function card(p, open) {
  const where = [p.area, p.days + ' days', /home/i.test(p.mode) ? 'Home' : p.mode];
  if (!/^any/i.test(p.gender)) where.push(p.gender);
  const avail = p.status === 'available';
  const interest = avail ? (p.n ? p.n + ' interested' : 'Be the first') : '';
  const meta = [['Area', p.area], ['Days', p.days + ' days/week'], ['Tutor', p.gender], ['Posted', agoLong(p.h)]];
  return `<article class="ticket ${p.status}${open ? ' open' : ''}">
    <button class="t-sum" type="button" aria-expanded="${open}">
      <span class="t-l1"><span class="code">${p.code}</span><span class="t-title">${p.grade} · ${p.subject}</span>${LOGO}</span>
      <span class="t-l2"><span class="t-where">${where.join(' · ')}</span><span class="t-fee">${tk(p.fee)}<small>/mo</small></span></span>
    </button>
    <div class="t-l3"><span class="pill ${p.status}">${avail ? 'Available' : 'Matched'}</span><span class="interest">${interest ? `<span class="int-n">${interest}</span>` : ''}<span class="int-age">${ago(p.h)}</span></span>${avail ? '<button class="t-btn" type="button">I’m interested</button>' : ''}</div>
    <div class="t-detail">
      <div class="cur">${p.curriculum} · ${p.mode}</div>
      <div class="chips">${p.subject.split(', ').map((s) => `<span class="chip">${s}</span>`).join('')}</div>
      <dl class="meta">${meta.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>
      <div class="t-brand"><span class="t-site"><b>freelinktuition.com</b><span>Tutors pay nothing</span></span><button class="t-share" type="button">Share link</button></div>
    </div>
  </article>`;
}
window.mockCard = (code, open = false) => card(POSTS.find((p) => p.code === code), open);

document.querySelectorAll('[data-cards]').forEach((el) => {
  const spec = el.dataset.cards.trim();
  const items = spec === 'all' ? POSTS.map((p) => [p.code]) : spec.split(/\s+/).map((s) => s.split(':'));
  el.innerHTML = items.map(([code, flag]) => window.mockCard(code, flag === 'open')).join('');
});
// cards open and close on tap, like the board
document.addEventListener('click', (e) => {
  const sum = e.target.closest('.t-sum');
  if (!sum) return;
  const t = sum.closest('.ticket');
  sum.setAttribute('aria-expanded', String(t.classList.toggle('open')));
});
