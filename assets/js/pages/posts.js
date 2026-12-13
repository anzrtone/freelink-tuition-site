import '../mode.js';
import '../components/site-header.js';
import '../components/site-footer.js';
import { $, $$, esc, tk, ago, agoShort, slug } from '../lib/format.js';
import { loadPage, loadOne, sortPosts } from '../lib/posts.js';
import { submitInterest } from '../lib/interests.js';
import { getSession, hasRole, loginUrl, accountsEnabled } from '../lib/accounts.js';
import { whatsappLink } from '../lib/registration-form.js';
import { toast } from '../lib/toast.js';
import { keepDraft } from '../lib/form-draft.js';
import { WHATSAPP_LOCAL } from '../config.js';
import { cardHtml as renderCard } from '../board/card.js';
import { readFilters, writeFilters, applyFilters, optionsFor, matchOption, activeCount } from '../board/filters.js';

// Bangla page: lines built here with numbers, codes or names are written in Bangla directly (GLOSSARY.md);
// plain fixed lines are translated from assets/i18n/bn/posts.json. Areas and codes stay as typed (.notranslate).
const BN = document.documentElement.getAttribute('data-lang') === 'bn';
const L = (en, bn) => (BN ? bn : en);
const money = (n) => (BN ? '৳' + Number(n).toLocaleString('en-IN') : tk(n));

let posts = [];          // everything loaded so far (pages + a single-post fetch)
let offset = 0;          // how many rows the paged query has returned
let hasMore = false;
let target = null;       // the post a ?id= link points at (always shown first, opened and highlighted)
const open = new Set();  // ids of cards expanded in place
const filters = readFilters();
const dlg = $('#applyDlg');

const VIEW_KEY = 'freelink-board-view';

/* ---------- compact / detailed view ---------- */
function storedView() {
  try { const v = localStorage.getItem(VIEW_KEY); if (v === 'compact' || v === 'detailed') return v; } catch (e) { /* private mode */ }
  return matchMedia('(min-width: 960px)').matches ? 'detailed' : 'compact';
}
let view = storedView();
function setView(v, save) {
  view = v;
  if (save) { try { localStorage.setItem(VIEW_KEY, v); } catch (e) { /* ignore */ } }
  $$('.view-switch [data-view]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === v)));
  open.clear();
  if (v === 'detailed') posts.forEach((p) => open.add(String(p.id)));
  else if (target) open.add(String(target.id));
}

/* ---------- filter controls ---------- */
function fillSelect(boxId, selectId, options, current, allLabel) {
  const box = $(boxId), sel = $(selectId);
  box.hidden = options.length === 0;                     // hide filters the data can't support
  sel.innerHTML = `<option value="">${allLabel}</option>` + options.map((o) => `<option class="notranslate" value="${esc(slug(o))}">${esc(o)}</option>`).join('');
  sel.value = matchOption(options, current);
}

function refreshFilterOptions() {
  fillSelect('#fAreaBox', '#fArea', optionsFor(posts, 'area'), filters.area, 'All areas');
  fillSelect('#fCurBox', '#fCur', optionsFor(posts, 'curriculum'), filters.curriculum, 'All');
  const hasFee = posts.some((p) => p.fee !== null);
  $('#fFeeBox').hidden = !hasFee;
  $('#fSortPay').hidden = !hasFee;
  $('#fSortPay').disabled = !hasFee;
  if (!hasFee && filters.sort === 'pay') filters.sort = 'newest';
  $('#fSort').value = filters.sort;
}

function updateFilterCount() {
  const n = activeCount(filters);
  $('#fCount').textContent = n ? ` (${n})` : '';
}

function syncControls() {
  $('#q').value = filters.q;
  $('#fArea').value = filters.area ? $('#fArea').value : '';
  $('#fCur').value = filters.curriculum ? $('#fCur').value : '';
  $('#fFee').value = String(filters.minfee || 0);
  if ($('#fFee').value !== String(filters.minfee || 0)) $('#fFee').value = '0';
  $('#fSort').value = filters.sort;
  $('#fMatched').checked = filters.showMatched;
  updateFilterCount();
}

function setupFilters() {
  refreshFilterOptions();
  syncControls();

  const sync = () => {
    filters.q = $('#q').value;
    filters.area = $('#fArea').value;
    filters.curriculum = $('#fCur').value;
    filters.minfee = Number($('#fFee').value) || 0;
    filters.sort = $('#fSort').value || 'newest';
    filters.showMatched = $('#fMatched').checked;
    filters.id = '';                                     // a single-post link stops applying once you filter
    target = null;
    $('#notice').hidden = true;
    writeFilters(filters);
    updateFilterCount();
    render();
  };
  ['#q', '#fArea', '#fCur', '#fFee', '#fSort', '#fMatched'].forEach((s) => { $(s).addEventListener('input', sync); $(s).addEventListener('change', sync); });

  $('#fToggle').addEventListener('click', () => {
    const isOpen = $('#filters').classList.toggle('open');
    $('#fToggle').setAttribute('aria-expanded', String(isOpen));
  });
  $$('.view-switch [data-view]').forEach((b) => b.addEventListener('click', () => { setView(b.dataset.view, true); render(); }));
}

function clearFilters() {
  Object.assign(filters, { q: '', area: '', curriculum: '', minfee: 0, showMatched: true, sort: 'newest', id: '' });
  target = null;
  $('#notice').hidden = true;
  writeFilters(filters);
  syncControls();
  render();
}

/* ---------- render ---------- */
// "Areas with open posts": the commonest areas on the board, as one-tap filters.
function renderAreaSugg() {
  const box = $('#areaSugg');
  if (!box || box.dataset.done) return;
  const counts = new Map();
  posts.filter((p) => p.status === 'available' && p.area).forEach((p) => {
    const parts = p.area.split('(')[0].split(',');   // "Sector 7, Uttara" -> Uttara; "Gulshan 2" -> Gulshan
    const a = parts[parts.length - 1].replace(/\s+\d+$/, '').trim();
    counts.set(a, (counts.get(a) || 0) + 1);
  });
  const top = [...counts.entries()].sort((x, y) => y[1] - x[1]).slice(0, 6);
  if (!top.length) return;
  box.dataset.done = '1';
  box.insertAdjacentHTML('beforeend', top.map(([a]) => `<a class="notranslate" href="?area=${encodeURIComponent(slug(a))}" data-area="${esc(a)}">${esc(a)}</a>`).join(''));
  box.hidden = false;
  box.addEventListener('click', (e) => {
    const link = e.target.closest('[data-area]');
    if (!link) return;
    e.preventDefault();
    filters.area = slug(link.dataset.area);
    filters.id = ''; target = null;
    writeFilters(filters);
    refreshFilterOptions();
    syncControls();
    render();
    $('#boardGrid').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
}

function renderStats() {
  const openN = posts.filter((p) => p.status === 'available').length;
  const matched = posts.filter((p) => p.status === 'matched');
  $('#sOpen').textContent = openN;
  $('#sMatched').textContent = matched.length;
  const withFee = matched.filter((p) => p.fee !== null);
  $('#sSavedBox').hidden = withFee.length === 0;
  $('#sSaved').textContent = money(withFee.reduce((s, p) => s + Math.round(p.fee * 0.5), 0));
  $('#stats').hidden = false;
}

const postKey = (p) => p.code || String(p.id);
const domId = (p) => 'post-' + slug(postKey(p));
const cardHtml = (p) => renderCard(p, { isOpen: open.has(String(p.id)), highlight: !!(target && String(target.id) === String(p.id)) });

const bannerHtml = () => '<a class="match-banner" href="/match/"><span data-i="target"></span>Parents: don’t want to sort through replies? <b>Let a FreeLink matcher do it.</b></a>';

function render() {
  renderStats();
  renderAreaSugg();
  let list = sortPosts(applyFilters(posts, filters), filters.sort);
  if (target) list = [target, ...list.filter((p) => String(p.id) !== String(target.id))];   // a linked post always shows, first
  const openN = list.filter((p) => p.status === 'available').length;
  $('#count').textContent = L(`Showing ${list.length} tuition${list.length === 1 ? '' : 's'} · ${openN} open`, `${list.length}টি টিউশন দেখানো হচ্ছে · ${openN}টি খালি`);
  const grid = $('#boardGrid');
  grid.setAttribute('aria-busy', 'false');
  grid.classList.toggle('is-detailed', view === 'detailed');
  $('#loadMore').hidden = !hasMore;
  if (!posts.length) {
    grid.innerHTML = '<div class="empty"><p>No posts yet. Guardian requests will show up here.</p><p><a href="/join/tutor/">Join as a tutor</a> to hear about new tuitions first.</p></div>';
    return;
  }
  if (!list.length) {
    grid.innerHTML = '<div class="empty"><p><b>No tuitions match those filters.</b><br>Try another area, or clear the search.</p><button class="btn btn-ghost btn-sm" type="button" id="clearF">Clear filters</button></div>';
    $('#clearF').onclick = clearFilters;
    return;
  }
  // One Match note, above the cards (guardian walk-through, 2026-12-05: it used to repeat every 6 cards).
  grid.innerHTML = bannerHtml() + list.map((p) => cardHtml(p)).join('');
}

const skeletons = () => '<div class="skel" aria-hidden="true"></div>'.repeat(4) + '<p class="sr-only">Loading open posts...</p>';

function renderError() {
  const grid = $('#boardGrid');
  grid.setAttribute('aria-busy', 'false');
  grid.innerHTML = `<div class="empty"><p><b>Couldn’t load tuitions.</b> Check your connection and try again.</p>
    <p><button class="btn btn-primary btn-sm" type="button" id="retry">Retry</button></p>
    <p>Or message us on <a href="${whatsappLink('Hi FreeLink, I would like to see the open tuitions.')}" target="_blank" rel="noopener">WhatsApp ${WHATSAPP_LOCAL}</a>.</p></div>`;
  $('#retry').onclick = () => { grid.setAttribute('aria-busy', 'true'); grid.innerHTML = skeletons(); start(); };
}

/* ---------- expand in place, share ---------- */
document.addEventListener('click', async (e) => {
  const sum = e.target.closest('.t-sum');
  if (sum) {
    const card = sum.closest('.ticket');
    const id = card.dataset.id;
    const nowOpen = !open.has(id);
    if (nowOpen) open.add(id); else open.delete(id);
    card.classList.toggle('open', nowOpen);
    sum.setAttribute('aria-expanded', String(nowOpen));
    return;
  }
  const sh = e.target.closest('[data-share]');
  if (sh) {
    const url = location.origin + '/posts/?id=' + encodeURIComponent(sh.dataset.share);
    const p = posts.find((x) => postKey(x) === sh.dataset.share);
    const text = p ? `${p.code ? p.code + ': ' : ''}${p.grade ? p.grade + ' · ' : ''}${p.subject || L('Tuition', 'টিউশন')}${L(' on FreeLink. Tutors pay nothing.', ', FreeLink-এ। টিউটরদের কোনো ফি নেই।')}` : L('Tuition on FreeLink', 'FreeLink-এ টিউশন');
    try {
      if (navigator.share) { await navigator.share({ title: 'FreeLink tuition', text, url }); return; }
      await navigator.clipboard.writeText(url);
      toast(L('Link copied', 'লিংক কপি হয়েছে'));
    } catch (err) {
      if (err && err.name === 'AbortError') return;      // share sheet closed
      window.prompt(L('Copy this link:', 'লিংকটি কপি করুন:'), url);
    }
  }
});

$('#loadMore').addEventListener('click', async () => {
  const btn = $('#loadMore');
  btn.disabled = true; btn.textContent = L('Loading...', 'লোড হচ্ছে...');
  try {
    const page = await loadPage(offset);
    offset += page.posts.length;
    hasMore = page.hasMore;
    const known = new Set(posts.map((p) => String(p.id)));
    const fresh = page.posts.filter((p) => !known.has(String(p.id)));
    posts = posts.concat(fresh);
    if (view === 'detailed') fresh.forEach((p) => open.add(String(p.id)));
    refreshFilterOptions();
    render();
  } catch (err) {
    console.warn('posts fetch failed', err);
    toast(L('Couldn’t load more. Try again.', 'আর লোড করা গেল না। আবার চেষ্টা করুন।'));
  }
  btn.disabled = false; btn.textContent = L('Load more tuitions', 'আরও টিউশন দেখুন');
});

/* ---------- "I'm interested" dialog ---------- */
async function openApply(id) {
  const p = posts.find((x) => String(x.id) === String(id));
  if (!p) return;
  // Logged in: prefill from the account, and link the interest to it (shows in "My applications").
  const s = await getSession();
  const me = s && s.profile.status === 'active' ? s : null;
  const subjectText = p.subject || L('Tuition needed', 'টিউশন দরকার');
  $('#applyBody').innerHTML = `
    <button class="dlg-x" type="button" aria-label="${L('Close', 'বন্ধ')}" id="dlgX">×</button>
    <div class="eyebrow">${L('Apply', 'আবেদন')}<span class="notranslate">${p.code ? ' · ' + esc(p.code) : ''}</span></div>
    <h2 id="applyTitle" class="notranslate">${esc(p.grade ? p.grade + ' · ' + subjectText : subjectText)}</h2>
    <div class="sumline notranslate">${esc([p.area, p.days ? L(p.days + ' days/week', 'সপ্তাহে ' + p.days + ' দিন') : '', p.fee !== null ? money(p.fee) + L('/month', '/মাস') : p.budget].filter(Boolean).join(' · '))}</div>
    <form class="form" id="applyForm" novalidate>
      ${me ? (BN ? `<p class="acct-line"><b class="notranslate">${esc(me.profile.display_name)}</b> হিসেবে আবেদন করছেন। এটি <a href="/account/">আপনার অ্যাকাউন্টে</a> দেখা যাবে।</p>`
          : `<p class="acct-line">Applying as <b>${esc(me.profile.display_name)}</b>. It will show in <a href="/account/">your account</a>.</p>`)
        : accountsEnabled ? `<p class="acct-line"><a href="${loginUrl(location.pathname + '?id=' + encodeURIComponent(p.code || p.id) + '&apply=1')}">Log in</a> to apply in one tap next time. Or just fill this in.</p>` : ''}
      <div class="field"><label for="aName">Your name</label><input id="aName" autocomplete="name" required value="${me ? esc(me.profile.display_name) : ''}"></div>
      <div class="field"><label for="aPhone">Phone</label><input id="aPhone" type="tel" inputmode="tel" placeholder="01XXXXXXXXX" autocomplete="tel" required value="${me ? esc(me.profile.phone || '') : ''}"></div>
      <label class="consent age-ok"><input type="checkbox" id="aAge"> I’m 13 or older. If I’m under 18, a parent or guardian knows and agrees.</label>
      <div class="fine">No NID, no address, no fee. FreeLink only asks for documents once a match is confirmed. By sending this you agree FreeLink may store your name and phone to contact you. <a href="/policies/privacy/">Privacy policy</a>.</div>
      <div class="form-error" id="aErr" role="alert" hidden></div>
      <button class="btn btn-primary" type="submit" id="aSend">Send my interest</button>
    </form>`;
  $('#dlgX').onclick = () => dlg.close();
  const draft = keepDraft($('#applyForm'), { key: 'apply' });
  $('#applyForm').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const name = $('#aName').value.trim();
    const phone = $('#aPhone').value.trim();
    const err = $('#aErr'); err.hidden = true;
    const showErr = (html) => { err.innerHTML = html; err.hidden = false; };
    if (!name) return showErr('Please add your name.');
    if (!/^(\+?88)?01[3-9]\d{8}$/.test(phone.replace(/[\s-]/g, ''))) return showErr('Please enter an 11-digit Bangladeshi mobile number, e.g. 01712345678.');
    if (!$('#aAge').checked) return showErr('Please confirm you’re 13 or older (and, if under 18, that a parent or guardian agrees).');
    const btn = $('#aSend'); btn.disabled = true; btn.textContent = L('Sending...', 'পাঠানো হচ্ছে...');
    try {
      await submitInterest({ postId: p.id, subjectText, name, phone, tutorProfileId: me && hasRole(me, 'tutor') ? me.user.id : null });
    } catch (e) {
      console.warn('Interest submit failed', e);
      btn.disabled = false; btn.textContent = L('Send my interest', 'আগ্রহ পাঠান');
      // The database's own answers (migration 0300): one per phone per post, 15 a day, closed posts.
      const msg = String(e?.message || '');
      if (e?.code === '23505' || /already interested/.test(msg)) return showErr(L('This number has already sent interest for this tuition. FreeLink has it.', 'এই নম্বর থেকে এই টিউশনে আগেই আগ্রহ পাঠানো হয়েছে। FreeLink সেটি পেয়েছে।'));
      if (/too many/.test(msg)) return showErr(L('You’ve sent a lot of interests today. Please try again tomorrow.', 'আজ আপনি অনেকগুলো আগ্রহ পাঠিয়েছেন। কাল আবার চেষ্টা করুন।'));
      if (/enough interested/.test(msg)) return showErr(L('This tuition already has enough interested tutors.', 'এই টিউশনে ইতিমধ্যে যথেষ্ট টিউটর আগ্রহী।'));
      if (e?.code === '42501' || /row-level security/.test(msg)) return showErr(L('This tuition is no longer open.', 'এই টিউশনটি আর খালি নেই।'));
      showErr('Something went wrong. Please try again, or message us on <a href="' + whatsappLink('Hi FreeLink, I am interested in a tuition post' + (p.code ? ' (' + p.code + ')' : '') + '.') + '" target="_blank" rel="noopener">WhatsApp ' + WHATSAPP_LOCAL + '</a>.');
      btn.disabled = false; btn.textContent = L('Send my interest', 'আগ্রহ পাঠান');
      return;
    }
    draft.clear();
    p.interestCount += 1;
    $('#applyBody').innerHTML = `<div class="success"><div class="big">You’re in.</div><h2 style="margin-top:8px">${BN ? (p.code ? `<span class="notranslate">${esc(p.code)}</span>-এর জন্য আগ্রহ পাঠানো হয়েছে` : 'আগ্রহ পাঠানো হয়েছে') : 'Interest sent' + (p.code ? ' for ' + esc(p.code) : '')}</h2>
      <p class="sumline" style="margin:8px 0 16px">FreeLink will pass your details to the guardian. If they choose you, they’ll contact you directly. No fee now, no fee later. You keep every taka.</p>
      <button class="btn btn-primary" type="button" id="dlgOk">Back to the board</button></div>`;
    $('#dlgOk').onclick = () => dlg.close();
    render();
  });
  dlg.showModal();
  setTimeout(() => { const f = me && $('#aName').value && $('#aPhone').value ? $('#aSend') : $('#aName'); if (f) f.focus(); }, 50);
}
dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
document.addEventListener('click', (e) => {
  const a = e.target.closest('[data-apply]');
  if (a) openApply(a.dataset.apply);
});

/* ---------- boot ---------- */
let filtersReady = false;
async function start() {
  try {
    const page = await loadPage(0);
    posts = page.posts; offset = page.posts.length; hasMore = page.hasMore;
    if (filters.id) {
      const key = filters.id.toUpperCase();
      target = posts.find((p) => String(p.code).toUpperCase() === key || String(p.id) === filters.id) || await loadOne(filters.id);
      if (target && !posts.some((p) => String(p.id) === String(target.id))) posts.push(target);
    }
  } catch (err) {
    console.warn('posts fetch failed', err);   // also what a paused free-tier Supabase project looks like
    renderError();
    return;
  }
  setView(view, false);
  if (!filtersReady) { setupFilters(); filtersReady = true; } else refreshFilterOptions();
  render();
  if (filters.id) {
    if (target) {
      const el = document.getElementById(domId(target));
      if (el) {
        // after layout settles (fonts, browser scroll restoration), jump to the card; scroll-margin keeps it clear of the sticky header
        requestAnimationFrame(() => setTimeout(() => { el.scrollIntoView({ block: 'start' }); el.querySelector('.t-sum').focus({ preventScroll: true }); }, 50));
      }
      document.title = `${target.code ? target.code + ' · ' : ''}${target.grade ? target.grade + ' ' : ''}${target.subject || 'Tuition'} — FreeLink Tuition`;
      if (new URLSearchParams(location.search).get('apply') === '1' && target.status === 'available') openApply(target.id);
    } else {
      const note = $('#notice');
      note.innerHTML = '<b>This tuition is no longer listed.</b> Here are the ones on the board now.';
      note.hidden = false;
    }
  }
}
start();
