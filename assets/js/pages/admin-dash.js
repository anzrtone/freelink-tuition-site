import { guardStart } from '../lib/page-guard.js';
// Admin dashboard: approval queue, all posts, users, activity log, stats.
// Reads/writes only through lib/accounts.js (mock now; audited RPCs once live).
import '../mode.js';
import '../components/site-header.js';
import '../components/site-footer.js';
import { withMode } from '../mode.js';
import { $, $$, esc, ago, tk } from '../lib/format.js';
import { toast } from '../lib/toast.js';
import * as acc from '../lib/accounts.js';

let me;
let posts = [];
let interests = [];
let users = [];
const openInts = new Set();

const STATUS = { pending: 'Waiting', available: 'Open', matched: 'Matched', unavailable: 'Closed' };
const pill = (x) => x.deleted_at ? '<span class="pill deleted">Deleted</span>' : `<span class="pill ${x.status}">${STATUS[x.status] || x.status}</span>`;
const title = (x) => [x.grade, x.subject].filter(Boolean).join(' · ') || 'Untitled';
const money = (x) => (x.fee_tk ? tk(x.fee_tk) + '/mo' : x.budget || '');
const AUD = { guardian: 'Guardian', tutor: 'Tutor', student: 'Student', business: 'Business' };
const ROLE = { guardian: 'Guardian', tutor: 'Tutor', student: 'Student', admin: 'Admin', studio_client: 'Studio client', employer: 'Employer', candidate: 'Candidate' };
const intsFor = (id) => interests.filter((i) => i.post_id === id).sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at));

async function load() {
  [posts, interests, users] = await Promise.all([acc.adminListPosts(), acc.adminInterests(), acc.adminListUsers()]);
  const n = posts.filter((x) => x.status === 'pending' && !x.deleted_at).length;
  $('#qCount').textContent = n ? n : '';
}

/* ---------------- tabs ---------------- */
const TABS = ['overview', 'queue', 'posts', 'users', 'audit'];
function tab() { const t = location.hash.slice(1); return TABS.includes(t) ? t : 'overview'; }
async function show() {
  const t = tab();
  $$('.dash-tabs a').forEach((a) => (a.dataset.tab === t ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
  $$('.dash-panel').forEach((p) => { p.hidden = p.dataset.panel !== t; });
  await ({ overview: renderOverview, queue: renderQueue, posts: renderPosts, users: renderUsers, audit: renderAudit }[t])();
}
window.addEventListener('hashchange', show);

/* ---------------- overview ---------------- */
async function renderOverview() {
  const st = await acc.adminStats();
  const tile = (n, label, sub, cls = '', href = '') => `<${href ? `a href="${href}"` : 'div'} class="tile ${cls}"><b>${n ?? '–'}</b><span>${label}</span>${sub ? `<small>${sub}</small>` : ''}</${href ? 'a' : 'div'}>`;
  const aud = st.by_audience || {};
  const total = Object.values(aud).reduce((a, b) => a + b, 0) || 1;
  const order = ['guardian', 'tutor', 'student', 'business', 'not_onboarded'];
  const pending = posts.filter((x) => x.status === 'pending' && !x.deleted_at).slice(0, 3);
  $('[data-panel="overview"]').innerHTML = `
    <div class="tiles">
      ${tile(st.pending, 'Waiting for approval', st.pending ? 'Review now' : 'All clear', st.pending ? 'tile-hot' : '', '#queue')}
      ${tile(st.open, 'Open on the board', '', '', '#posts')}
      ${tile(st.new_posts_7d, 'New posts', 'last 7 days')}
      ${tile(st.interests_7d, 'Tutor interests', 'last 7 days')}
      ${tile(st.fill_rate_90d == null ? '–' : st.fill_rate_90d + '%', 'Fill rate', 'matched, last 90 days')}
      ${tile(st.stale_open_30d, 'Open 30+ days', st.stale_open_30d ? 'Consider closing' : '', st.stale_open_30d ? 'tile-warn' : '')}
      ${tile(st.users, 'Accounts', '+' + st.users_7d + ' this week', '', '#users')}
    </div>
    <div class="ov-grid">
      <div class="acc-card">
        <h2 class="h-sm">Who signed up</h2>
        <div class="aud-bar" role="img" aria-label="${order.map((k) => `${aud[k] || 0} ${k.replace('_', ' ')}`).join(', ')}">
          ${order.filter((k) => aud[k]).map((k) => `<span class="ab-${k}" style="flex:${aud[k]}"></span>`).join('')}
        </div>
        <ul class="aud-legend">${order.map((k) => `<li><i class="ab-${k}"></i>${k === 'not_onboarded' ? 'Not onboarded' : AUD[k] + 's'} <b>${aud[k] || 0}</b> <span>${Math.round(100 * (aud[k] || 0) / total)}%</span></li>`).join('')}</ul>
      </div>
      <div class="acc-card">
        <div class="acc-card-head"><h2 class="h-sm">Next in the queue</h2><a class="linkish" href="#queue">See all</a></div>
        ${pending.length ? `<ul class="mini-list">${pending.map((x) => `<li><b>${esc(title(x))}</b><span>${esc([x.area, money(x)].filter(Boolean).join(' · '))} · ${ago(Date.parse(x.created_at))}</span></li>`).join('')}</ul>` : '<p class="muted">Nothing waiting. 🎉</p>'}
      </div>
    </div>`;
}

/* ---------------- queue ---------------- */
function renderQueue() {
  const q = posts.filter((x) => x.status === 'pending' && !x.deleted_at).sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at));
  const owner = (x) => users.find((u) => u.id === x.owner_profile_id);
  $('[data-panel="queue"]').innerHTML = q.length ? `
    <p class="fine">Oldest first. Approving puts the request on the public board with the next FL code. Guardian name and phone are never shown publicly.</p>
    <ul class="queue">${q.map((x) => `
      <li class="q-card">
        <div class="q-top"><span class="req-code">Request · ${ago(Date.parse(x.created_at))}</span>${pill(x)}</div>
        <h3>${esc(title(x))}</h3>
        <dl class="q-meta">
          ${[['Curriculum', x.curriculum], ['Area', x.area], ['Pay', money(x)], ['Days', x.days_per_week ? x.days_per_week + '/week' : ''], ['Tutor', x.tutor_gender], ['Where', x.mode], ['Start', x.start_date], ['Notes', x.notes]]
            .filter(([, v]) => v).map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}
        </dl>
        <p class="q-who">From <b>${esc(x.guardian_name || 'Unknown')}</b> · <a href="tel:${esc(x.guardian_phone || '')}">${esc(x.guardian_phone || 'no phone')}</a>${owner(x) ? ` · account ${esc(owner(x).email)}` : ' · no account (form)'}</p>
        <div class="btn-row">
          <button class="btn btn-primary btn-sm" type="button" data-approve="${esc(x.id)}">Approve &amp; publish</button>
          <button class="btn btn-ghost btn-sm" type="button" data-edit="${esc(x.id)}">Edit first</button>
          <button class="btn btn-ghost btn-sm danger-btn" type="button" data-delete="${esc(x.id)}">Reject</button>
        </div>
      </li>`).join('')}</ul>` : `<div class="empty"><p><b>Nothing waiting for approval.</b> New requests from logged-in guardians land here before they reach the board.</p></div>`;
}

/* ---------------- posts ---------------- */
function filteredPosts() {
  const term = $('#pSearch').value.trim().toLowerCase();
  const st = $('#pStatus').value;
  return posts.filter((x) => {
    if (st === 'deleted' ? !x.deleted_at : st !== 'all' && x.deleted_at) return false;
    if (st === 'live' && x.status === 'pending') return false;
    if (['available', 'matched', 'unavailable', 'pending'].includes(st) && x.status !== st) return false;
    if (!term) return true;
    return [x.code, x.subject, x.grade, x.area, x.curriculum, x.guardian_name, x.guardian_phone].some((v) => String(v || '').toLowerCase().includes(term));
  });
}

function renderPosts() {
  const list = filteredPosts();
  $('#postsList').innerHTML = list.length ? `
    <p class="fine">${list.length} post${list.length === 1 ? '' : 's'}</p>
    <div class="ptable" role="table" aria-label="Posts">
      <div class="prow phead" role="row"><span role="columnheader">Code</span><span role="columnheader">Tuition</span><span role="columnheader">Status</span><span role="columnheader">Interested</span><span role="columnheader">Posted</span><span role="columnheader"><span class="sr-only">Actions</span></span></div>
      ${list.map((x) => {
        const ints = intsFor(x.id);
        const isOpen = openInts.has(x.id);
        return `
        <div class="prow${x.deleted_at ? ' is-deleted' : ''}" role="row">
          <span class="req-code" role="cell">${esc(x.code || '—')}</span>
          <span role="cell" class="p-what"><b>${esc(title(x))}</b><small>${esc([x.area, x.curriculum, money(x)].filter(Boolean).join(' · '))}</small>
            ${x.matched_with ? `<small>Matched with ${esc(x.matched_with)}</small>` : ''}${x.deleted_reason ? `<small class="del-why">Deleted: ${esc(x.deleted_reason)}</small>` : ''}</span>
          <span role="cell">${pill(x)}</span>
          <span role="cell"><button class="linkish" type="button" data-ints="${esc(x.id)}" aria-expanded="${isOpen}" ${ints.length ? '' : 'disabled'}>${ints.length} tutor${ints.length === 1 ? '' : 's'}</button></span>
          <span role="cell" class="muted">${ago(Date.parse(x.created_at))}</span>
          <span role="cell" class="p-actions">${actionsFor(x)}</span>
        </div>
        ${isOpen ? `<div class="ints" role="row"><ul>${ints.map((i) => `
          <li><b>${esc(i.tutor_name)}</b> <a href="tel:${esc(i.tutor_phone)}">${esc(i.tutor_phone)}</a>
            ${i.university ? `<span class="muted">${esc(i.university)}</span>` : ''}${i.tutor_profile_id ? '<span class="chip">has account</span>' : ''}
            <span class="muted">${ago(Date.parse(i.created_at))}</span>
            ${x.status === 'available' && !x.deleted_at ? `<button class="btn btn-ghost btn-sm" type="button" data-match="${esc(x.id)}" data-tutor="${esc(i.tutor_name)}">Mark matched</button>` : ''}</li>`).join('')}</ul></div>` : ''}`;
      }).join('')}
    </div>` : `<div class="empty"><p>No posts match.</p></div>`;
}

function actionsFor(x) {
  const b = (attr, label, cls = '') => `<button class="btn btn-ghost btn-sm ${cls}" type="button" ${attr}="${esc(x.id)}">${label}</button>`;
  if (x.deleted_at) return b('data-restore', 'Restore');
  const out = [];
  if (x.status === 'pending') out.push(b('data-approve', 'Approve'));
  out.push(b('data-edit', 'Edit'));
  if (x.status === 'available') out.push(b('data-close', 'Close'));
  if (['matched', 'unavailable'].includes(x.status)) out.push(b('data-reopen', 'Reopen'));
  out.push(b('data-delete', 'Delete', 'danger-btn'));
  return out.join('');
}

/* ---------------- users ---------------- */
function renderUsers() {
  const term = $('#uSearch').value.trim().toLowerCase();
  const f = $('#uAud').value;
  const list = users.filter((u) => {
    if (f === 'admin' && !u.roles.includes('admin')) return false;
    if (f === 'none' && u.primary_audience) return false;
    if (f === 'suspended' && u.status !== 'suspended') return false;
    if (['guardian', 'tutor', 'student', 'business'].includes(f) && u.primary_audience !== f && !u.roles.includes(f)) return false;
    return !term || [u.display_name, u.email, u.phone].some((v) => String(v || '').toLowerCase().includes(term));
  });
  $('#usersList').innerHTML = list.length ? `<p class="fine">${list.length} account${list.length === 1 ? '' : 's'}</p><ul class="ulist">${list.map((u) => {
    const self = u.id === me.user.id;
    const isAdm = u.roles.includes('admin');
    const extra = ['studio_client', 'employer'].filter((r) => !u.roles.includes(r));
    return `
    <li class="u-card${u.status === 'suspended' ? ' is-suspended' : ''}">
      <div class="u-main">
        <span class="u-av" aria-hidden="true">${esc((u.display_name || '?')[0].toUpperCase())}</span>
        <div><b>${esc(u.display_name)}</b>${self ? ' <span class="chip">you</span>' : ''}<small>${esc(u.email)}${u.phone ? ' · ' + esc(u.phone) : ''}</small>
          <small>${u.primary_audience ? AUD[u.primary_audience] + (u.age_band === '13-17' ? ' (13–17)' : '') : 'Not onboarded'}${u.onboarding?.org_name ? ' · ' + esc(u.onboarding.org_name) : ''} · joined ${ago(Date.parse(u.created_at))}</small></div>
      </div>
      <div class="u-roles">${u.roles.map((r) => `<span class="role-chip role-${r}">${ROLE[r] || r}${['admin', 'studio_client', 'employer'].includes(r) && !(r === 'admin' && self) ? ` <button type="button" class="x" aria-label="Remove ${ROLE[r]} role" data-revoke="${u.id}" data-role="${r}">×</button>` : ''}</span>`).join('') || '<span class="muted">No roles</span>'}
        ${u.status === 'suspended' ? '<span class="pill deleted">Suspended</span>' : ''}</div>
      <div class="btn-row u-actions">
        ${!isAdm ? `<button class="btn btn-ghost btn-sm" type="button" data-grant="${u.id}" data-role="admin">Make admin</button>` : ''}
        ${extra.map((r) => `<button class="btn btn-ghost btn-sm" type="button" data-grant="${u.id}" data-role="${r}">+ ${ROLE[r]}</button>`).join('')}
        ${self ? '' : u.status === 'active'
          ? `<button class="btn btn-ghost btn-sm danger-btn" type="button" data-suspend="${u.id}">Suspend</button>`
          : `<button class="btn btn-ghost btn-sm" type="button" data-unsuspend="${u.id}">Unsuspend</button>`}
      </div>
    </li>`;
  }).join('')}</ul>` : '<div class="empty"><p>No accounts match.</p></div>';
}

/* ---------------- audit ---------------- */
async function renderAudit() {
  const rows = await acc.adminAudit();
  const label = (a) => ({
    'post.create': 'published a post', 'post.update': 'edited a post', 'post.approve': 'approved a request', 'post.status': 'changed a post’s status',
    'post.delete': 'deleted a post', 'post.restore': 'restored a post', 'post.close_stale': 'closed old posts',
    'role.grant': 'gave a role', 'role.revoke': 'removed a role', 'user.suspended': 'suspended an account', 'user.active': 'unsuspended an account',
  }[a.action] || a.action);
  const target = (a) => {
    if (a.target_table === 'posts') { const x = posts.find((p) => p.id === a.target_id); return x ? (x.code || '') + ' ' + title(x) : ''; }
    const u = users.find((p) => p.id === a.target_id); return u ? u.display_name : '';
  };
  const detail = (d) => Object.entries(d || {}).map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : v}`).join(' · ');
  $('[data-panel="audit"]').innerHTML = rows.length ? `<ol class="audit">${rows.map((a) => `
    <li><span class="muted">${ago(Date.parse(a.created_at))}</span><span><b>${esc(a.actor_name)}</b> ${esc(label(a))} <b>${esc(target(a))}</b>${a.details && Object.keys(a.details).length ? `<small>${esc(detail(a.details))}</small>` : ''}</span></li>`).join('')}</ol>`
    : '<div class="empty"><p>No admin actions yet. Every approval, edit, delete and role change will be listed here.</p></div>';
}

/* ---------------- post editor ---------------- */
function openEditor(x) {
  const v = (k) => esc(x?.[k] ?? '');
  const opt = (k, list) => list.map((o) => `<option${(x?.[k] || '') === o ? ' selected' : ''}>${o}</option>`).join('');
  $('#dlgBody').innerHTML = `
    <button class="dlg-x" type="button" aria-label="Close" data-dlg-close>×</button>
    <h2 id="dlgTitle">${x ? 'Edit ' + esc(x.code || 'request') : 'New post'}</h2>
    <form class="form" id="postForm" novalidate>
      <div class="row2"><div class="field"><label for="fSubj">Subject(s)</label><input id="fSubj" name="subject" value="${v('subject')}" required></div>
        <div class="field"><label for="fGrade">Class</label><input id="fGrade" name="grade" value="${v('grade')}"></div></div>
      <div class="row2"><div class="field"><label for="fCurr">Curriculum</label><input id="fCurr" name="curriculum" value="${v('curriculum')}"></div>
        <div class="field"><label for="fArea">Area</label><input id="fArea" name="area" value="${v('area')}"></div></div>
      <div class="row2"><div class="field"><label for="fFee">Fee (Tk per month)</label><input id="fFee" name="fee_tk" inputmode="numeric" value="${v('fee_tk')}"></div>
        <div class="field"><label for="fBudget">Budget text</label><input id="fBudget" name="budget" value="${v('budget')}" placeholder="e.g. Tk 5,000 / month"></div></div>
      <div class="row2"><div class="field"><label for="fDays">Days per week</label><select id="fDays" name="days_per_week"><option value="">–</option>${[1, 2, 3, 4, 5, 6, 7].map((n) => `<option${Number(x?.days_per_week) === n ? ' selected' : ''}>${n}</option>`).join('')}</select></div>
        <div class="field"><label for="fGender">Tutor</label><select id="fGender" name="tutor_gender"><option value="">–</option>${opt('tutor_gender', ['Any', 'Female', 'Male'])}</select></div></div>
      <div class="row2"><div class="field"><label for="fMode">Where</label><select id="fMode" name="mode"><option value="">–</option>${opt('mode', ['Home tuition', 'Online'])}</select></div>
        <div class="field"><label for="fStart">Start</label><input id="fStart" name="start_date" value="${v('start_date')}"></div></div>
      <div class="field"><label for="fInst">Institution (optional)</label><input id="fInst" name="institution_name" value="${v('institution_name')}"></div>
      <div class="field"><label for="fNotes">Notes (public)</label><textarea id="fNotes" name="notes" rows="2">${v('notes')}</textarea></div>
      ${x ? '' : `<div class="row2"><div class="field"><label for="fGName">Guardian name (private)</label><input id="fGName" name="guardian_name"></div>
        <div class="field"><label for="fGPhone">Guardian phone (private)</label><input id="fGPhone" name="guardian_phone" type="tel"></div></div>`}
      <div class="form-error" id="fErr" role="alert" hidden></div>
      <div class="btn-row">
        <button class="btn btn-primary" type="submit">${x ? 'Save changes' : 'Publish to the board'}</button>
        ${x && x.status === 'pending' ? '<button class="btn btn-ghost" type="submit" data-and-approve>Save &amp; approve</button>' : ''}
      </div>
    </form>`;
  $('#postForm').dataset.id = x ? x.id : '';
  $('#dlg').showModal();
  setTimeout(() => $('#fSubj').focus(), 30);
}

function openDelete(x) {
  $('#dlgBody').innerHTML = `
    <button class="dlg-x" type="button" aria-label="Close" data-dlg-close>×</button>
    <h2 id="dlgTitle">${x.status === 'pending' ? 'Reject this request?' : 'Delete ' + esc(x.code || 'this post') + '?'}</h2>
    <p class="sumline">${esc(title(x))}. It leaves the board straight away. You can restore it later from “Deleted”.</p>
    <form class="form" id="delForm" novalidate>
      <div class="field"><label for="delWhy">Reason (kept in the activity log)</label><input id="delWhy" placeholder="e.g. duplicate, spam, guardian found a tutor"></div>
      <div class="form-error" id="delErr" role="alert" hidden></div>
      <button class="btn btn-red" type="submit">${x.status === 'pending' ? 'Reject' : 'Delete'}</button>
    </form>`;
  $('#delForm').dataset.id = x.id;
  $('#dlg').showModal();
  setTimeout(() => $('#delWhy').focus(), 30);
}

/* ---------------- actions ---------------- */
async function act(fn, ok) {
  try { const r = await fn(); if (ok) toast(typeof ok === 'function' ? ok(r) : ok); await load(); await show(); }
  catch (ex) { toast(ex.message || 'That didn’t work'); }
}
const byId = (id) => posts.find((x) => x.id === id);

document.addEventListener('click', (e) => {
  const t = e.target.closest('button');
  if (!t) return;
  const d = t.dataset;
  if ('dlgClose' in d) $('#dlg').close();
  if ('newPost' in d) openEditor(null);
  if (d.edit) openEditor(byId(d.edit));
  if (d.delete) openDelete(byId(d.delete));
  if (d.approve) act(() => acc.adminApprovePost(d.approve), (code) => `Approved · on the board as ${code}`);
  if (d.close) act(() => acc.adminSetPostStatus(d.close, 'unavailable'), 'Post closed');
  if (d.reopen) act(() => acc.adminSetPostStatus(d.reopen, 'available'), 'Post reopened');
  if (d.restore) act(() => acc.adminRestorePost(d.restore), 'Post restored');
  if (d.match) act(() => acc.adminSetPostStatus(d.match, 'matched', d.tutor), `Matched with ${d.tutor}`);
  if (d.ints) { openInts.has(d.ints) ? openInts.delete(d.ints) : openInts.add(d.ints); renderPosts(); }
  if ('closeStale' in d && confirm('Close every open post older than 30 days?')) act(() => acc.adminCloseStale(30), (n) => `${n} post${n === 1 ? '' : 's'} closed`);
  if (d.grant) {
    if (d.role === 'admin' && !confirm('Give this person full admin access?')) return;
    act(() => acc.adminSetRole(d.grant, d.role, true), `${ROLE[d.role]} role given`);
  }
  if (d.revoke) act(() => acc.adminSetRole(d.revoke, d.role, false), `${ROLE[d.role]} role removed`);
  if (d.suspend && confirm('Suspend this account? They can log in but can’t post or apply.')) act(() => acc.adminSetUserStatus(d.suspend, 'suspended'), 'Account suspended');
  if (d.unsuspend) act(() => acc.adminSetUserStatus(d.unsuspend, 'active'), 'Account active again');
});

document.addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = e.target;
  if (f.id === 'postForm') {
    const data = Object.fromEntries(new FormData(f).entries());
    if (!String(data.subject || '').trim()) { const er = $('#fErr'); er.textContent = 'Subject is required.'; er.hidden = false; return; }
    const id = f.dataset.id;
    const approve = e.submitter && 'andApprove' in e.submitter.dataset;
    $('#dlg').close();
    if (!id) return act(() => acc.adminCreatePost(data), 'Published to the board');
    return act(async () => { await acc.adminUpdatePost(id, data); if (approve) return acc.adminApprovePost(id); return null; },
      (code) => (code ? `Saved and approved · ${code}` : 'Changes saved'));
  }
  if (f.id === 'delForm') {
    const why = $('#delWhy').value.trim();
    if (why.length < 3) { const er = $('#delErr'); er.textContent = 'Give a short reason.'; er.hidden = false; return; }
    $('#dlg').close();
    act(() => acc.adminDeletePost(f.dataset.id, why), 'Deleted. Restore it from “Deleted” if needed.');
  }
});

$('#pSearch').addEventListener('input', renderPosts);
$('#pStatus').addEventListener('change', renderPosts);
$('#uSearch').addEventListener('input', renderUsers);
$('#uAud').addEventListener('change', renderUsers);

async function start() {
  if (!acc.accountsEnabled) { $('#soon').hidden = false; return; }
  me = await acc.getSession();
  if (!acc.isAdmin(me)) {
    const box = $('#denied');
    box.innerHTML = me
      ? `<b>Admins only.</b> You’re logged in as ${esc(me.user.email)}, which isn’t an admin account. <a href="${withMode('/account/')}">Go to my account</a>.`
      : `<b>Admins only.</b> <a href="${acc.loginUrl('/admin/')}">Log in</a> with an admin account.`;
    box.hidden = false;
    return;
  }
  $('#app').hidden = false;
  await load();
  await show();
}
guardStart(start);
