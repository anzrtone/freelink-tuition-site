import '../mode.js';
import '../components/site-header.js';
import '../components/site-footer.js';
import { $, $$, esc, tk, ago, agoShort, slug } from '../lib/format.js';
import { loadPage, loadOne, sortPosts } from '../lib/posts.js';
import { submitInterest } from '../lib/interests.js';
import { getSession, hasRole, loginUrl, accountsEnabled } from '../lib/accounts.js';
import { whatsappLink } from '../lib/registration-form.js';
import { toast } from '../lib/toast.js';
import { WHATSAPP_LOCAL } from '../config.js';
import { readFilters, writeFilters, applyFilters, optionsFor, matchOption, activeCount } from '../board/filters.js';

let posts = [];          // everything loaded so far (pages + a single-post fetch)
let offset = 0;          // how many rows the paged query has returned
let hasMore = false;
let target = null;       // the post a ?id= link points at (always shown first, opened and highlighted)
const open = new Set();  // ids of cards expanded in place
const filters = readFilters();
const dlg = $('#applyDlg');

const STATUS_LABEL = { available: 'Available', matched: 'Matched', unavailable: 'Unavailable' };
const VIEW_KEY = 'freelink-board-view';
const BANNER_EVERY = 6;  // one FreeLink Match banner above the grid, then one after every 6th card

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
  sel.innerHTML = `<option value="">${allLabel}</option>` + options.map((o) => `<option value="${esc(slug(o))}">${esc(o)}</option>`).join('');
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
function renderStats() {
  const openN = posts.filter((p) => p.status === 'available').length;
  const matched = posts.filter((p) => p.status === 'matched');
  $('#sOpen').textContent = openN;
  $('#sMatched').textContent = matched.length;
  const withFee = matched.filter((p) => p.fee !== null);
  $('#sSavedBox').hidden = withFee.length === 0;
  $('#sSaved').textContent = tk(withFee.reduce((s, p) => s + Math.round(p.fee * 0.5), 0));
  $('#stats').hidden = false;
}

const shortMode = (m) => (/home/i.test(m) ? 'Home' : m);
const safeImage = (u) => (/^https:\/\//i.test(u) ? u : '');   // only https images are rendered
const postKey = (p) => p.code || String(p.id);
const domId = (p) => 'post-' + slug(postKey(p));

function cardHtml(p) {
  const subjectText = p.subject || 'Tuition needed';
  const title = p.grade ? p.grade + ' · ' + subjectText : subjectText;
  const where = [p.area, p.days ? p.days + ' days' : '', shortMode(p.mode)];
  if (p.gender && !/^any/i.test(p.gender)) where.push(p.gender);
  const pay = p.fee !== null ? `${tk(p.fee)}<small>/mo</small>` : (p.budget ? esc(p.budget) : '');
  const n = p.interestCount;
  // The matched tutor's name is never shown publicly (it would tie a named tutor to a child's class and area).
  const interestText = p.status === 'matched' ? '' : n ? n + ' interested' : 'Be the first';   // the pill already says Matched
  const meta = [];
  if (p.area) meta.push(['Area', p.area]);
  if (p.institution) meta.push(['Institution', p.institution]);
  if (p.days) meta.push(['Days', p.days + ' days/week']);
  if (p.gender) meta.push(['Tutor', p.gender]);
  if (p.budget && p.fee === null) meta.push(['Budget', p.budget]);
  if (p.startDate) meta.push(['Start', p.startDate]);
  if (p.createdAt) meta.push(['Posted', ago(p.createdAt)]);
  const img = safeImage(p.imageUrl);
  const id = String(p.id);
  const isOpen = open.has(id);
  const did = 'd-' + slug(postKey(p));
  const hl = target && String(target.id) === id ? ' highlight' : '';
  return `<article class="ticket ${esc(p.status)}${isOpen ? ' open' : ''}${hl}" id="${esc(domId(p))}" data-id="${esc(id)}">
    <button class="t-sum" type="button" aria-expanded="${isOpen}" aria-controls="${esc(did)}">
      <span class="t-l1">${p.code ? `<span class="code">${esc(p.code)}</span>` : ''}<span class="t-title">${esc(title)}</span>${LOGO}</span>
      <span class="t-l2"><span class="t-where">${esc(where.filter(Boolean).join(' · '))}</span>${pay ? `<span class="t-fee">${pay}</span>` : ''}</span>
    </button>
    <div class="t-l3"><span class="pill ${esc(p.status)}">${STATUS_LABEL[p.status] || esc(p.status)}</span><span class="interest">${interestText ? `<span class="int-n">${interestText}</span>` : ''}${p.createdAt ? `<time class="int-age" datetime="${new Date(p.createdAt).toISOString()}" title="Posted ${ago(p.createdAt)}"><span class="sr-only">, posted </span>${agoShort(p.createdAt)}</time>` : ''}</span>
      ${p.status === 'available' ? `<button class="btn btn-primary btn-sm" type="button" data-apply="${esc(id)}">I’m interested</button>` : ''}</div>
    <div class="t-detail" id="${esc(did)}">
      ${p.curriculum || p.mode ? `<div class="cur">${esc([p.curriculum, p.mode].filter(Boolean).join(' · '))}</div>` : ''}
      ${p.subjects.length ? `<div class="chips">${p.subjects.map((s) => `<span class="chip">${esc(s)}</span>`).join('')}</div>` : ''}
      ${meta.length ? `<dl class="meta">${meta.map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl>` : ''}
      ${img ? `<img class="post-image" src="${esc(img)}" alt="${esc(subjectText)}" width="800" height="600" loading="lazy" decoding="async" onerror="this.remove()">` : ''}
      ${p.notes ? `<div class="notes">${esc(p.notes)}</div>` : ''}
      ${p.status === 'matched' ? '<div class="stamp-m" aria-hidden="true">MATCHED<small>0% FROM TUTOR</small></div>' : ''}
      <div class="t-brand"><span class="t-site"><b>freelinktuition.com</b><span>Tutors pay nothing</span></span><button class="t-share" type="button" data-share="${esc(postKey(p))}">Share link</button></div>
    </div>
  </article>`;
}

// FreeLink wordmark on every card (top right), so a screenshot of any single card shows it's ours.
// Decorative for screen readers (alt=""): the page and header already say FreeLink.
// Made by scripts/make-card-logo.mjs from the main logo; 181x48 at 2x.
const LOGO = '<img class="t-logo" src="/assets/img/freelink-wordmark.png" alt="" width="68" height="18" decoding="async">';

const bannerHtml = () => '<a class="match-banner" href="/match/">Don’t want to sort through replies? <b>Let a FreeLink matcher do it.</b></a>';

function render() {
  renderStats();
  let list = sortPosts(applyFilters(posts, filters), filters.sort);
  if (target) list = [target, ...list.filter((p) => String(p.id) !== String(target.id))];   // a linked post always shows, first
  const openN = list.filter((p) => p.status === 'available').length;
  $('#count').textContent = `Showing ${list.length} tuition${list.length === 1 ? '' : 's'} · ${openN} open`;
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
  const parts = [bannerHtml()];
  list.forEach((p, i) => {
    parts.push(cardHtml(p));
    if ((i + 1) % BANNER_EVERY === 0 && i + 1 < list.length) parts.push(bannerHtml());
  });
  grid.innerHTML = parts.join('');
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
    const text = p ? `${p.code ? p.code + ': ' : ''}${p.grade ? p.grade + ' · ' : ''}${p.subject || 'Tuition'} on FreeLink. Tutors pay nothing.` : 'Tuition on FreeLink';
    try {
      if (navigator.share) { await navigator.share({ title: 'FreeLink tuition', text, url }); return; }
      await navigator.clipboard.writeText(url);
      toast('Link copied');
    } catch (err) {
      if (err && err.name === 'AbortError') return;      // share sheet closed
      window.prompt('Copy this link:', url);
    }
  }
});

$('#loadMore').addEventListener('click', async () => {
  const btn = $('#loadMore');
  btn.disabled = true; btn.textContent = 'Loading...';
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
    toast('Couldn’t load more. Try again.');
  }
  btn.disabled = false; btn.textContent = 'Load more tuitions';
});

/* ---------- "I'm interested" dialog ---------- */
async function openApply(id) {
  const p = posts.find((x) => String(x.id) === String(id));
  if (!p) return;
  // Logged in: prefill from the account, and link the interest to it (shows in "My applications").
  const s = await getSession();
  const me = s && s.profile.status === 'active' ? s : null;
  const subjectText = p.subject || 'Tuition needed';
  $('#applyBody').innerHTML = `
    <button class="dlg-x" type="button" aria-label="Close" id="dlgX">×</button>
    <div class="eyebrow">Apply${p.code ? ' · ' + esc(p.code) : ''}</div>
    <h2 id="applyTitle">${esc(p.grade ? p.grade + ' · ' + subjectText : subjectText)}</h2>
    <div class="sumline">${esc([p.area, p.days ? p.days + ' days/week' : '', p.fee !== null ? tk(p.fee) + '/month' : p.budget].filter(Boolean).join(' · '))}</div>
    <form class="form" id="applyForm" novalidate>
      ${me ? `<p class="acct-line">Applying as <b>${esc(me.profile.display_name)}</b>. It will show in <a href="/account/">your account</a>.</p>`
        : accountsEnabled ? `<p class="acct-line"><a href="${loginUrl(location.pathname + '?id=' + encodeURIComponent(p.code || p.id) + '&apply=1')}">Log in</a> to apply in one tap next time. Or just fill this in.</p>` : ''}
      <div class="field"><label for="aName">Your name</label><input id="aName" autocomplete="name" required value="${me ? esc(me.profile.display_name) : ''}"></div>
      <div class="field"><label for="aPhone">Phone</label><input id="aPhone" type="tel" inputmode="tel" placeholder="01XXXXXXXXX" autocomplete="tel" required value="${me ? esc(me.profile.phone || '') : ''}"></div>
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
      await submitInterest({ postId: p.id, subjectText, name, phone, tutorProfileId: me && hasRole(me, 'tutor') ? me.user.id : null });
    } catch (e) {
      console.warn('Interest submit failed', e);
      showErr('Something went wrong. Please try again, or message us on <a href="' + whatsappLink('Hi FreeLink, I am interested in a tuition post' + (p.code ? ' (' + p.code + ')' : '') + '.') + '" target="_blank" rel="noopener">WhatsApp ' + WHATSAPP_LOCAL + '</a>.');
      btn.disabled = false; btn.textContent = 'Send my interest';
      return;
    }
    p.interestCount += 1;
    $('#applyBody').innerHTML = `<div class="success"><div class="big">you’re in!</div><h2 style="margin-top:8px">Interest sent${p.code ? ' for ' + esc(p.code) : ''}</h2>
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
