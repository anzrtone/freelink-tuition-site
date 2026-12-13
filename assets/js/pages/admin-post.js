// Post card maker (team). Client-side only: it draws the Instagram card and writes the Instagram and
// Facebook captions. It never writes to Supabase (ADR-0016: tuitions live on Facebook and Instagram only).
// The next Tuition ID is remembered in this browser as a suggestion; the team's own list is the source of truth.
import '../mode.js';
import '../components/site-header.js';
import '../components/site-footer.js';
import { $, $$, esc } from '../lib/format.js';
import { toast } from '../lib/toast.js';
import { nextCode, takeCode } from '../lib/mock-store.js';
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

function setup() {
  if (!$('#pCode').value) $('#pCode').value = nextCode();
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

  takeCode(code);
  $('#outEmpty').hidden = true; $('#outs').hidden = false;
  $('#doneMsg').innerHTML = `<span>✓</span><span>Card and captions for <b>${esc(code)}</b> are ready below. Nothing was saved or published.</span>`;
  await drawCard($('#card'), l);
  $('#capIG').textContent = captionIG(l);
  $('#capFB').textContent = captionFB(l);
  $('#dlCard').onclick = () => {
    try { downloadCard($('#card'), code); toast('Card downloaded'); } catch (x) { toast('Long-press the card to save it'); }
  };
  e.target.reset(); $('#pDays').value = '3';
  $('#pCode').value = nextCode();
});

document.addEventListener('click', (e) => {
  const c = e.target.closest('[data-copy]');
  if (c) copyText($('#' + c.dataset.copy).textContent);
});

setup();
