import { guardStart } from '../lib/page-guard.js';
// Admin dashboard (ADR-0016): the tutor registry, the team (admins) and the activity log.
// Reads/writes only through lib/accounts.js: mock data on localhost, RLS + audited RPCs live
// (supabase/migrations …000700_tutor_registry.sql).
import '../mode.js';
import '../components/site-header.js';
import '../components/site-footer.js';
import { $, $$, esc, ago } from '../lib/format.js';
import { toast } from '../lib/toast.js';
import * as acc from '../lib/accounts.js';

let me;
let tutors = [];
let users = [];

const STATUS = { new: 'New', called: 'Called', checked: 'Checked', inactive: 'Inactive' };
const pill = (s) => `<span class="pill t-${s}">${STATUS[s] || s}</span>`;
const studies = (t) => [t.university, t.cgpa && 'CGPA ' + t.cgpa, t.hsc_grades && 'HSC ' + t.hsc_grades, t.ssc_grades && 'SSC ' + t.ssc_grades].filter(Boolean).join(' · ');

async function load() {
  [tutors, users] = await Promise.all([acc.adminListTutors(), acc.adminListUsers()]);
  const n = tutors.filter((t) => t.status === 'new').length;
  $('#tCount').textContent = n || '';
}

/* ---------------- tabs ---------------- */
const TABS = ['overview', 'tutors', 'team', 'audit'];
const tab = () => { const t = location.hash.slice(1); return TABS.includes(t) ? t : 'overview'; };
async function show() {
  const t = tab();
  $$('.dash-tabs a').forEach((a) => (a.dataset.tab === t ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
  $$('.dash-panel').forEach((p) => { p.hidden = p.dataset.panel !== t; });
  await ({ overview: renderOverview, tutors: renderTutors, team: renderUsers, audit: renderAudit }[t])();
}
window.addEventListener('hashchange', show);

/* ---------------- overview ---------------- */
async function renderOverview() {
  const st = await acc.adminStats();
  const by = st.by_status || {};
  const tile = (n, label, sub, cls = '', href = '') => `<${href ? `a href="${href}"` : 'div'} class="tile ${cls}"><b>${n ?? '–'}</b><span>${label}</span>${sub ? `<small>${sub}</small>` : ''}</${href ? 'a' : 'div'}>`;
  const latest = tutors.slice(0, 5);
  $('[data-panel="overview"]').innerHTML = `
    <div class="tiles">
      ${tile(by.new || 0, 'New, not called yet', by.new ? 'Call them' : 'All clear', by.new ? 'tile-hot' : '', '#tutors')}
      ${tile(st.tutors, 'Tutors registered', '', '', '#tutors')}
      ${tile(st.new_7d, 'Registered', 'last 7 days')}
      ${tile(st.new_30d, 'Registered', 'last 30 days')}
      ${tile(by.checked || 0, 'Checked', 'phoned and ID seen')}
      ${tile(by.called || 0, 'Called', 'not checked yet')}
      ${tile(by.inactive || 0, 'Inactive', '')}
      ${tile(st.admins, 'Admins', '', '', '#team')}
    </div>
    <div class="acc-card">
      <div class="acc-card-head"><h2 class="h-sm">Latest registrations</h2><a class="linkish" href="#tutors">See all</a></div>
      ${latest.length ? `<ul class="mini-list">${latest.map((t) => `<li><b>${esc(t.name)}</b><span>${esc([t.subjects, t.area].filter(Boolean).join(' · '))} · ${ago(Date.parse(t.created_at))}</span></li>`).join('')}</ul>` : '<p class="muted">No tutors yet.</p>'}
    </div>`;
}

/* ---------------- tutors ---------------- */
function filtered() {
  const term = $('#tSearch').value.trim().toLowerCase();
  const st = $('#tStatus').value;
  const g = $('#tGender').value;
  return tutors.filter((t) => (!st || t.status === st) && (!g || t.gender === g)
    && (!term || [t.name, t.phone, t.area, t.subjects, t.curriculum, t.university, t.college, t.school, t.notes, t.admin_notes]
      .some((v) => String(v || '').toLowerCase().includes(term))));
}
function renderTutors() {
  const list = filtered();
  $('#tutorsList').innerHTML = list.length ? `<p class="fine">${list.length} tutor${list.length === 1 ? '' : 's'}</p><ul class="ulist">${list.map((t) => `
    <li class="u-card t-card">
      <div class="u-main">
        <span class="u-av" aria-hidden="true">${esc((t.name || '?')[0].toUpperCase())}</span>
        <div><b>${esc(t.name)}</b>
          <small><a href="tel:${esc(t.phone)}">${esc(t.phone)}</a>${t.gender ? ' · ' + esc(t.gender) : ''} · ${esc(t.area || 'No area')} · registered ${ago(Date.parse(t.created_at))}${t.times_registered > 1 ? ` · <b>signed up ${t.times_registered}×</b>` : ''}</small>
          <small>${esc([t.subjects, t.curriculum].filter(Boolean).join(' · '))}</small>
          ${studies(t) ? `<small>${esc(studies(t))}</small>` : ''}
          ${t.admin_notes ? `<small class="t-note">Note: ${esc(t.admin_notes)}</small>` : ''}</div>
      </div>
      <div class="u-roles">${pill(t.status)}</div>
      <div class="btn-row u-actions"><button class="btn btn-ghost btn-sm" type="button" data-open="${esc(t.id)}">Open</button></div>
    </li>`).join('')}</ul>` : `<div class="empty"><p>${tutors.length ? 'No tutors match.' : 'No tutors have registered yet. The form is at /join/tutor/.'}</p></div>`;
}

function openTutor(t) {
  const row = (k, v) => (v ? `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>` : '');
  $('#dlgBody').innerHTML = `
    <button class="dlg-x" type="button" aria-label="Close" data-dlg-close>×</button>
    <h2 id="dlgTitle">${esc(t.name)}</h2>
    <p class="sumline"><a href="tel:${esc(t.phone)}">${esc(t.phone)}</a> · registered ${new Date(t.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}${t.times_registered > 1 ? ` · signed up ${t.times_registered} times` : ''}</p>
    <dl class="q-meta">
      ${row('Gender', t.gender)}${row('Area', t.area)}${row('Subjects', t.subjects)}${row('Curriculum', t.curriculum)}
      ${row('University', t.university)}${row('CGPA', t.cgpa)}${row('HSC / A Level', t.hsc_grades)}${row('SSC / O Level', t.ssc_grades)}
      ${row('College', t.college)}${row('School', t.school)}${row('They wrote', t.notes)}
    </dl>
    ${(t.later || []).length ? `<details class="t-later"><summary>Later sign-ups with this number (${t.later.length})</summary><p class="fine">Someone sent the form again with this phone number. The details above were not changed.</p>
      ${t.later.map((l) => `<p><b>${esc(l.name)}</b> · ${esc(new Date(l.at).toLocaleDateString('en-GB'))}<br><small>${esc([l.area, l.subjects, l.university, l.notes].filter(Boolean).join(' · '))}</small></p>`).join('')}</details>` : ''}
    <form class="form" id="tutorForm" novalidate>
      <div class="field"><label for="fStatus">Status</label><select id="fStatus">${Object.entries(STATUS).map(([k, v]) => `<option value="${k}"${t.status === k ? ' selected' : ''}>${v}</option>`).join('')}</select></div>
      <div class="field"><label for="fNotes">Team notes (only admins see these)</label><textarea id="fNotes" rows="3" maxlength="2000" placeholder="e.g. Called 12 Dec, ID seen, good for O Level Physics">${esc(t.admin_notes || '')}</textarea></div>
      <div class="btn-row">
        <button class="btn btn-primary" type="submit">Save</button>
        <button class="btn btn-ghost btn-sm danger-btn" type="button" data-del="${esc(t.id)}">Delete…</button>
      </div>
    </form>`;
  $('#tutorForm').dataset.id = t.id;
  $('#dlg').showModal();
}
function openDelete(t) {
  $('#dlgBody').innerHTML = `
    <button class="dlg-x" type="button" aria-label="Close" data-dlg-close>×</button>
    <h2 id="dlgTitle">Delete ${esc(t.name)}?</h2>
    <p class="sumline">Their record is removed for good. Use this when a tutor asks us to delete their data, or for spam.</p>
    <form class="form" id="delForm" novalidate>
      <div class="field"><label for="delWhy">Reason (kept in the activity log)</label><input id="delWhy" placeholder="e.g. asked to delete their data, spam"></div>
      <div class="form-error" id="delErr" role="alert" hidden></div>
      <button class="btn btn-red" type="submit">Delete</button>
    </form>`;
  $('#delForm').dataset.id = t.id;
  $('#dlg').showModal();
  setTimeout(() => $('#delWhy').focus(), 30);
}

// CSV of what the filters show (Excel opens it; the BOM keeps Bangla text readable).
function downloadCsv() {
  const cols = ['name', 'phone', 'gender', 'area', 'subjects', 'curriculum', 'university', 'cgpa', 'hsc_grades', 'ssc_grades', 'college', 'school', 'notes', 'status', 'admin_notes', 'times_registered', 'created_at'];
  const cell = (v) => { let s = String(v ?? ''); if (/^[=+\-@]/.test(s)) s = "'" + s; return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  const rows = filtered();
  const csv = '﻿' + [cols.join(','), ...rows.map((t) => cols.map((c) => cell(t[c])).join(','))].join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  a.download = `freelink-tutors-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  toast(`${rows.length} tutor${rows.length === 1 ? '' : 's'} downloaded`);
}

/* ---------------- team ---------------- */
function renderUsers() {
  $('#usersList').innerHTML = users.length ? `<ul class="ulist">${users.map((u) => {
    const self = u.id === me.user.id;
    const isAdm = u.roles.includes('admin');
    return `
    <li class="u-card${u.status === 'suspended' ? ' is-suspended' : ''}">
      <div class="u-main">
        <span class="u-av" aria-hidden="true">${esc((u.display_name || '?')[0].toUpperCase())}</span>
        <div><b>${esc(u.display_name)}</b>${self ? ' <span class="chip">you</span>' : ''}<small>${esc(u.email)} · joined ${ago(Date.parse(u.created_at))}</small></div>
      </div>
      <div class="u-roles">${isAdm ? `<span class="role-chip role-admin">Admin${self ? '' : ` <button type="button" class="x" aria-label="Remove admin" data-revoke="${u.id}">×</button>`}</span>` : '<span class="muted">Not an admin</span>'}
        ${u.status === 'suspended' ? '<span class="pill deleted">Suspended</span>' : ''}</div>
      <div class="btn-row u-actions">
        ${!isAdm ? `<button class="btn btn-ghost btn-sm" type="button" data-grant="${u.id}">Make admin</button>` : ''}
        ${self ? '' : u.status === 'active'
          ? `<button class="btn btn-ghost btn-sm danger-btn" type="button" data-suspend="${u.id}">Suspend</button>`
          : `<button class="btn btn-ghost btn-sm" type="button" data-unsuspend="${u.id}">Unsuspend</button>`}
      </div>
    </li>`;
  }).join('')}</ul>` : '<div class="empty"><p>No logins yet.</p></div>';
}

/* ---------------- audit ---------------- */
async function renderAudit() {
  const rows = await acc.adminAudit();
  const label = (a) => ({
    'tutor.update': 'updated a tutor', 'tutor.delete': 'deleted a tutor',
    'role.grant': 'made someone an admin', 'role.revoke': 'removed an admin', 'user.suspended': 'suspended a login', 'user.active': 'unsuspended a login',
  }[a.action] || a.action);
  const target = (a) => {
    if (a.target_table === 'tutors') return tutors.find((t) => t.id === a.target_id)?.name || '';
    return users.find((p) => p.id === a.target_id)?.display_name || '';
  };
  const detail = (d) => Object.entries(d || {}).filter(([, v]) => v != null).map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : v}`).join(' · ');
  $('[data-panel="audit"]').innerHTML = rows.length ? `<ol class="audit">${rows.map((a) => `
    <li><span class="muted">${ago(Date.parse(a.created_at))}</span><span><b>${esc(a.actor_name)}</b> ${esc(label(a))} <b>${esc(target(a))}</b>${a.details && Object.keys(a.details).length ? `<small>${esc(detail(a.details))}</small>` : ''}</span></li>`).join('')}</ol>`
    : '<div class="empty"><p>No admin actions yet. Every status change, note, delete and admin change is listed here.</p></div>';
}

/* ---------------- actions ---------------- */
async function act(fn, ok) {
  try { await fn(); if (ok) toast(ok); await load(); await show(); }
  catch (ex) { toast(ex.message || 'That didn’t work'); }
}
const byId = (id) => tutors.find((t) => t.id === id);
document.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  const d = b.dataset;
  if ('dlgClose' in d) $('#dlg').close();
  if ('csv' in d) downloadCsv();
  if (d.open) openTutor(byId(d.open));
  if (d.del) openDelete(byId(d.del));
  if (d.grant && confirm('Give this person full admin access? They will see every tutor’s details.')) act(() => acc.adminSetRole(d.grant, 'admin', true), 'Admin access given');
  if (d.revoke && confirm('Remove admin access?')) act(() => acc.adminSetRole(d.revoke, 'admin', false), 'Admin access removed');
  if (d.suspend && confirm('Suspend this login? They will not see anything.')) act(() => acc.adminSetUserStatus(d.suspend, 'suspended'), 'Login suspended');
  if (d.unsuspend) act(() => acc.adminSetUserStatus(d.unsuspend, 'active'), 'Login active again');
});
document.addEventListener('submit', (e) => {
  const f = e.target;
  if (f.id === 'tutorForm') {
    e.preventDefault();
    $('#dlg').close();
    act(() => acc.adminUpdateTutor(f.dataset.id, { status: $('#fStatus').value, admin_notes: $('#fNotes').value.trim() }), 'Saved');
  }
  if (f.id === 'delForm') {
    e.preventDefault();
    const why = $('#delWhy').value.trim();
    if (why.length < 3) { const er = $('#delErr'); er.textContent = 'Give a short reason.'; er.hidden = false; return; }
    $('#dlg').close();
    act(() => acc.adminDeleteTutor(f.dataset.id, why), 'Deleted');
  }
});
$('#tSearch').addEventListener('input', renderTutors);
$('#tStatus').addEventListener('change', renderTutors);
$('#tGender').addEventListener('change', renderTutors);

async function start() {
  if (!acc.accountsEnabled) { $('#soon').hidden = false; return; }
  me = await acc.getSession();
  if (!acc.isAdmin(me)) {
    const box = $('#denied');
    box.innerHTML = me
      ? `<b>Admins only.</b> You’re logged in as ${esc(me.user.email)}, which isn’t an admin. Ask an admin to add you on the Team tab.`
      : `<b>Admins only.</b> <a href="${acc.loginUrl('/admin/')}">Log in</a> with an admin account.`;
    box.hidden = false;
    return;
  }
  $('#app').hidden = false;
  await load();
  await show();
}
guardStart(start);
