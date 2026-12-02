import '../mode.js';
import '../components/site-header.js';
import '../components/site-footer.js';
import { isMock } from '../mode.js';
import { $, esc, tk, ago, slug } from '../lib/format.js';
import { loadPosts } from '../lib/posts.js';
import { submitInterest } from '../lib/interests.js';
import { whatsappLink } from '../lib/registration-form.js';
import { WHATSAPP_LOCAL } from '../config.js';
import { readFilters, writeFilters, applyFilters, optionsFor, matchOption } from '../board/filters.js';

let posts = [];
const filters = readFilters();
const dlg = $('#applyDlg');

const STATUS_LABEL = { available: 'Available', matched: 'Matched', unavailable: 'Unavailable' };

/* ---------- filter controls ---------- */
function fillSelect(boxId, selectId, options, current, allLabel) {
  const box = $(boxId), sel = $(selectId);
  box.hidden = options.length === 0;                     // hide filters the data can't support
  sel.innerHTML = `<option value="">${allLabel}</option>` + options.map((o) => `<option value="${esc(slug(o))}">${esc(o)}</option>`).join('');
  sel.value = matchOption(options, current);
}

function setupFilters() {
  const areas = optionsFor(posts, 'area');
  const curs = optionsFor(posts, 'curriculum');
  fillSelect('#fAreaBox', '#fArea', areas, filters.area, 'All areas');
  fillSelect('#fCurBox', '#fCur', curs, filters.curriculum, 'All');
  $('#fFeeBox').hidden = !posts.some((p) => p.fee !== null);
  $('#fFee').value = String(filters.minfee || 0);
  if ($('#fFee').value !== String(filters.minfee || 0)) $('#fFee').value = '0';
  $('#q').value = filters.q;
  $('#fMatched').checked = filters.showMatched;

  const sync = () => {
    filters.q = $('#q').value;
    filters.area = $('#fArea').value;
    filters.curriculum = $('#fCur').value;
    filters.minfee = Number($('#fFee').value) || 0;
    filters.showMatched = $('#fMatched').checked;
    writeFilters(filters);
    render();
  };
  ['#q', '#fArea', '#fCur', '#fFee', '#fMatched'].forEach((s) => { $(s).addEventListener('input', sync); $(s).addEventListener('change', sync); });
}

/* ---------- render ---------- */
function renderStats() {
  const open = posts.filter((p) => p.status === 'available').length;
  const matched = posts.filter((p) => p.status === 'matched');
  $('#sOpen').textContent = open;
  $('#sMatched').textContent = matched.length;
  const withFee = matched.filter((p) => p.fee !== null);
  $('#sSavedBox').hidden = withFee.length === 0;
  $('#sSaved').textContent = tk(withFee.reduce((s, p) => s + Math.round(p.fee * 0.5), 0));
  $('#stats').hidden = false;
}

function cardHtml(p) {
  const subjectText = p.subject || 'Tuition needed';
  const heading = p.grade || subjectText;
  const meta = [];
  if (p.area) meta.push(['Area', p.area]);
  if (p.institution) meta.push(['Institution', p.institution]);
  if (p.days) meta.push(['Days', p.days + ' days/week']);
  if (p.gender) meta.push(['Tutor', p.gender]);
  if (p.budget && p.fee === null) meta.push(['Budget', p.budget]);
  if (p.startDate) meta.push(['Start', p.startDate]);
  const n = p.interestCount;
  // The matched tutor's name is never shown publicly (it would tie a named tutor to a child's class and area).
  const interestText = p.status === 'matched' ? 'Matched ✓'
    : n ? n + ' tutor' + (n === 1 ? '' : 's') + ' interested' : 'Be the first to apply';
  return `<article class="ticket ${esc(p.status)}" data-id="${esc(p.id)}">
    <div class="row1">${p.code ? `<span class="code">${esc(p.code)}</span>` : ''}<span class="pill ${esc(p.status)}">${STATUS_LABEL[p.status] || esc(p.status)}</span>${p.createdAt ? `<span class="ago">${ago(p.createdAt)}</span>` : ''}</div>
    ${p.imageUrl ? `<img class="post-image" src="${esc(p.imageUrl)}" alt="${esc(subjectText)}" loading="lazy">` : ''}
    <div><h2>${esc(heading)}</h2>${p.curriculum ? `<div class="cur">${esc(p.curriculum)}${p.mode === 'Online' ? ' · Online' : ''}</div>` : ''}</div>
    ${p.grade && p.subjects.length ? `<div class="chips">${p.subjects.map((s) => `<span class="chip">${esc(s)}</span>`).join('')}</div>` : ''}
    ${meta.length ? `<dl class="meta">${meta.map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl>` : ''}
    ${p.notes ? `<div class="notes">${esc(p.notes)}</div>` : ''}
    <div class="foot"><div>${p.fee !== null ? `<div class="fee">${tk(p.fee)} <small>/month</small></div>` : (p.budget ? `<div class="budget-text">${esc(p.budget)}</div>` : '')}<div class="interest">${interestText}</div></div>
      ${p.status === 'available' ? `<button class="btn btn-primary btn-sm" type="button" data-apply="${esc(p.id)}">I’m interested</button>` : ''}</div>
    ${p.status === 'matched' ? '<div class="stamp-m">MATCHED<small>0% FROM TUTOR</small></div>' : ''}
    <a class="match-banner" href="/match/">Don't want to sort through replies? <b>Let a FreeLink matcher do it.</b></a>
  </article>`;
}

function render() {
  renderStats();
  const list = applyFilters(posts, filters);
  const openN = list.filter((p) => p.status === 'available').length;
  $('#count').textContent = `Showing ${list.length} tuition${list.length === 1 ? '' : 's'} · ${openN} open`;
  const grid = $('#boardGrid');
  if (!posts.length) { grid.innerHTML = '<p class="empty">No posts yet. Guardian requests will show up here.</p>'; return; }
  if (!list.length) { grid.innerHTML = '<p class="empty"><b>No tuitions match those filters.</b><br>Try another area, or clear the search.</p>'; return; }
  grid.innerHTML = list.map(cardHtml).join('');
}

/* ---------- "I'm interested" dialog ---------- */
function openApply(id) {
  const p = posts.find((x) => String(x.id) === String(id));
  if (!p) return;
  const subjectText = p.subject || 'Tuition needed';
  $('#applyBody').innerHTML = `
    <button class="dlg-x" type="button" aria-label="Close" id="dlgX">×</button>
    <div class="eyebrow">Apply${p.code ? ' · ' + esc(p.code) : ''}</div>
    <h2 id="applyTitle">${esc(p.grade ? p.grade + ' · ' + subjectText : subjectText)}</h2>
    <div class="sumline">${esc([p.area, p.days ? p.days + ' days/week' : '', p.fee !== null ? tk(p.fee) + '/month' : p.budget].filter(Boolean).join(' · '))}</div>
    <form class="form" id="applyForm" novalidate>
      <div class="field"><label for="aName">Your name</label><input id="aName" autocomplete="name" required></div>
      <div class="field"><label for="aPhone">Phone</label><input id="aPhone" type="tel" inputmode="tel" placeholder="01XXXXXXXXX" autocomplete="tel" required></div>
      <div class="fine">No NID, no address, no fee. FreeLink only asks for documents once a match is confirmed. By sending this you agree FreeLink may store your name and phone to contact you. <a href="/policies/privacy/">Privacy notice</a>.</div>
      <div class="form-error" id="aErr" role="alert" hidden></div>
      <button class="btn btn-primary" type="submit" id="aSend">Send my interest</button>
    </form>`;
  $('#dlgX').onclick = () => dlg.close();
  $('#applyForm').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const name = $('#aName').value.trim();
    const phone = $('#aPhone').value.trim();
    const err = $('#aErr'); err.hidden = true;
    const showErr = (html) => { err.innerHTML = html; err.hidden = false; };
    if (!name) return showErr('Please add your name.');
    if (!/^(\+?88)?01[3-9]\d{8}$/.test(phone.replace(/[\s-]/g, ''))) return showErr('Please enter an 11-digit Bangladeshi mobile number, e.g. 01712345678.');
    const btn = $('#aSend'); btn.disabled = true; btn.textContent = 'Sending...';
    try {
      await submitInterest({ postId: p.id, subjectText, name, phone });
    } catch (e) {
      console.warn('Interest submit failed', e);
      showErr('Something went wrong. Please try again, or message us on <a href="' + whatsappLink('Hi FreeLink, I am interested in a tuition post' + (p.code ? ' (' + p.code + ')' : '') + '.') + '" target="_blank" rel="noopener">WhatsApp ' + WHATSAPP_LOCAL + '</a>.');
      btn.disabled = false; btn.textContent = 'Send my interest';
      return;
    }
    p.interestCount += 1;
    $('#applyBody').innerHTML = `<div class="success"><div class="big">you’re in!</div><h2 style="margin-top:8px">Interest sent${p.code ? ' for ' + esc(p.code) : ''}</h2>
      <p class="sumline" style="margin:8px 0 16px">FreeLink will call you to confirm the match. No fee now, no fee later. You keep every taka.</p>
      <button class="btn btn-primary" type="button" id="dlgOk">Back to the board</button></div>`;
    $('#dlgOk').onclick = () => dlg.close();
    render();
  });
  dlg.showModal();
  setTimeout(() => { const f = $('#aName'); if (f) f.focus(); }, 50);
}
dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
document.addEventListener('click', (e) => {
  const a = e.target.closest('[data-apply]');
  if (a) openApply(a.dataset.apply);
});

/* ---------- boot ---------- */
(async function init() {
  try {
    posts = await loadPosts();
  } catch (err) {
    console.warn('Could not load posts', err);
    $('#boardGrid').innerHTML = '<p class="empty">Could not load posts right now.</p>';
    return;
  }
  setupFilters();
  render();
})();
