// "Post once" generator. Client-side only: it draws the Instagram card and writes the captions.
// It NEVER writes to Supabase. In mock mode it can also add the listing to the local mock board.
// TODO(owner): needs authentication (Supabase Auth + row-level security) before it ever publishes to the live board.
import '../mode.js';
import '../components/site-header.js';
import '../components/site-footer.js';
import { isMock } from '../mode.js';
import { $, $$, esc } from '../lib/format.js';
import { toast } from '../lib/toast.js';
import * as mock from '../lib/mock-store.js';
import { drawCard, downloadCard } from '../board/card-canvas.js';
import { captionIG, captionFB } from '../board/captions.js';

function copyText(t) {
  const fallback = () => {
    const ta = document.createElement('textarea');
    ta.value = t; ta.style.cssText = 'position:fixed;opacity:0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); } catch (e) { /* ignore */ }
    ta.remove(); toast('Copied');
  };
  try {
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(t).then(() => toast('Copied'), fallback);
    else fallback();
  } catch (e) { fallback(); }
}

async function setup() {
  if (isMock) {
    $('#pSubmit').textContent = 'Generate and add to mock board';
    $('#lede').textContent = 'Type a guardian’s request once. In mock mode it is also added to the mock board, and you get the Instagram card and both captions.';
    $('#pCode').value = await mock.nextCode();
    const posts = await mock.listPosts();
    const areas = Array.from(new Set(posts.map((p) => p.area).filter(Boolean))).sort();
    $('#areaList').innerHTML = areas.map((a) => `<option value="${esc(a)}">`).join('');
  }
}

$('#postForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const err = $('#postErr'); err.hidden = true;
  const showErr = (m) => { err.textContent = m; err.hidden = false; };
  const code = $('#pCode').value.trim().toUpperCase();
  const subjects = $('#pSubj').value.split(',').map((s) => s.trim()).filter(Boolean);
  const area = $('#pArea').value.trim();
  const fee = parseInt($('#pFee').value, 10);
  if (!/^FLT-\d{3,}$/.test(code)) return showErr('Use a Tuition ID like FLT-052.');
  if (!subjects.length) return showErr('Add at least one subject.');
  if (!area) return showErr('Add the area.');
  if (!(fee >= 500)) return showErr('Add the monthly salary in taka.');

  const l = {
    code, grade: $('#pGrade').value, curriculum: $('#pCur').value, subjects, area,
    days: +$('#pDays').value, fee, gender: $('#pGender').value, mode: $('#pMode').value, notes: $('#pNote').value.trim(),
  };

  let published = false;
  if (isMock) {
    await mock.addPost({
      code, subject: subjects.join(', '), grade: l.grade, curriculum: l.curriculum, budget: 'Tk ' + fee.toLocaleString('en-IN') + ' / month',
      notes: l.notes || null, area, days_per_week: l.days, fee_tk: fee, tutor_gender: l.gender, mode: l.mode,
    });
    published = true;
  }

  $('#outEmpty').hidden = true; $('#outs').hidden = false;
  $('#doneMsg').innerHTML = published
    ? `<span>✓</span><span><b>${esc(code)}</b> added to the mock board. Card and captions are ready below.</span>`
    : `<span>✓</span><span>Card and captions for <b>${esc(code)}</b> are ready below. Nothing was saved or published.</span>`;
  await drawCard($('#card'), l);
  $('#capIG').textContent = captionIG(l);
  $('#capFB').textContent = captionFB(l);
  $('#dlCard').onclick = () => {
    try { downloadCard($('#card'), code); toast('Card downloaded'); } catch (x) { toast('Long-press the card to save it'); }
  };
  e.target.reset(); $('#pDays').value = '3';
  if (isMock) $('#pCode').value = await mock.nextCode();
});

document.addEventListener('click', (e) => {
  const c = e.target.closest('[data-copy]');
  if (c) copyText($('#' + c.dataset.copy).textContent);
});

setup();
