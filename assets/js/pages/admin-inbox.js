// Interest inbox. Mock data only for now.
// TODO(owner): reading post_interests needs auth + row-level security. Until then, live mode makes NO request.
import '../mode.js';
import '../components/site-header.js';
import '../components/site-footer.js';
import { isMock } from '../mode.js';
import { $, esc, tk, ago } from '../lib/format.js';
import { toast } from '../lib/toast.js';
import * as mock from '../lib/mock-store.js';

async function render() {
  const posts = await mock.listPosts();
  const interests = await mock.listInterests();
  const forPost = (id) => interests.filter((i) => i.post_id === id).sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at));
  const list = posts.slice().sort((a, b) => {
    if (a.status !== b.status) return a.status === 'available' ? -1 : 1;
    return forPost(b.id).length - forPost(a.id).length || Date.parse(b.created_at) - Date.parse(a.created_at);
  });
  $('#inboxList').innerHTML = list.map((p) => {
    const apps = forPost(p.id), n = apps.length, matched = p.status === 'matched';
    const rows = apps.map((a, i) => {
      const chosen = matched && p.matched_with === a.tutor_name;
      return `<tr><td class="who"><b>${esc(a.tutor_name)}</b><small>${esc(a.university || '')}</small></td>
        <td class="hide-sm"><a href="tel:${esc(String(a.tutor_phone).replace(/[^\d+]/g, ''))}">${esc(a.tutor_phone)}</a></td>
        <td class="hide-sm"><small>${a.note ? esc(a.note) : '<span style="color:var(--ink-faint)">' + ago(Date.parse(a.created_at)) + '</span>'}</small></td>
        <td class="act">${matched ? (chosen ? '<span class="chosen">✓ Matched</span>' : '') : `<button class="btn btn-sm btn-red" type="button" data-match="${esc(p.id)}" data-idx="${i}">Mark matched</button>`}</td></tr>`;
    }).join('');
    return `<div class="ibox"><div class="ibox-h"><span class="code">${esc(p.code)}</span><h2>${esc(p.grade)} · ${esc(p.subject)}</h2>
      <span class="sub">${esc(p.area || '')}${p.fee_tk ? ' · ' + tk(p.fee_tk) : ''}</span>
      <span class="n${matched ? ' ok' : ''}">${matched ? 'Matched' : n + ' interested'}</span></div>
      ${n ? `<table class="apps">${rows}</table>` : '<div class="noapps">No interest yet. Reposting the card usually helps.</div>'}
      ${matched ? `<div class="noapps"><button class="btn btn-sm" type="button" data-reopen="${esc(p.id)}">Reopen listing</button></div>` : ''}</div>`;
  }).join('');
}

document.addEventListener('click', async (e) => {
  const m = e.target.closest('[data-match]');
  if (m) {
    const apps = (await mock.listInterests()).filter((i) => i.post_id === m.dataset.match).sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at));
    const a = apps[Number(m.dataset.idx)];
    if (a) { await mock.setMatched(m.dataset.match, a.tutor_name); toast('Matched with ' + a.tutor_name + ' · stamped on the mock board'); render(); }
  }
  const r = e.target.closest('[data-reopen]');
  if (r) { await mock.reopen(r.dataset.reopen); toast('Listing is open again'); render(); }
});

if (isMock) render();
else $('#liveNotice').hidden = false;   // live mode: no Supabase read until auth + RLS exist
