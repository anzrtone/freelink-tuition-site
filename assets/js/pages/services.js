// FreeLink Studio (/studio/) and FreeLink Headhunting (/headhunting/).
// The brief forms do not post anywhere: "Send on Messenger" opens m.me/freelinktuition?text=… with the
// answers already typed in the chat box (Meta's documented `text` parameter), and the visitor presses Send.
// No copy-and-paste here (owner 2026-12-14; that stays only on the parents' page). Instagram has no such
// parameter, so its button is a plain link that opens the chat.
// Mock mode: the message is shown on the page and logged, and nothing is opened.
import { isMock } from '../mode.js';
import { MESSENGER_URL } from '../config.js';
import '../components/site-header.js';
import '../components/site-footer.js';
import { initReveal } from '../lib/reveal.js';
import { keepDraft } from '../lib/form-draft.js';
import { FACTS, isPlaceholder } from '../business-facts.js';

// Prices, times and promises come from one file (business-facts.js). Placeholders still in
// [brackets] are highlighted in mock mode so the owner can find them.
for (const el of document.querySelectorAll('[data-fact]')) {
  const v = FACTS[el.dataset.fact];
  if (v === undefined) { console.warn('[facts] unknown key', el.dataset.fact); continue; }
  if (el.textContent !== v) { if (isMock) console.warn('[facts] HTML fallback differs for', el.dataset.fact); el.textContent = v; }
  if (isMock && isPlaceholder(v)) { el.classList.add('fact-tbd'); el.title = 'Placeholder: set it in assets/js/business-facts.js'; }
}

initReveal();

/** Plain-text message from a form: "Label: value" per answered field, checkbox groups joined. */
function composeMessage(form) {
  const lines = [form.dataset.waTitle || 'FreeLink enquiry', ''];
  for (const el of form.querySelectorAll('[data-q]')) {
    const label = el.dataset.q;
    let value = '';
    if (el.tagName === 'FIELDSET') {
      value = [...el.querySelectorAll('input:checked')].map((i) => i.value).join(', ');
    } else {
      value = el.value.trim();
    }
    if (value) lines.push(`${label}: ${value}`);
  }
  return lines.join('\n');
}

for (const form of document.querySelectorAll('form[data-wa]')) {
  const status = form.querySelector('.wa-status');
  const draft = keepDraft(form);
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!form.reportValidity()) return;
    const text = composeMessage(form);
    const url = `${MESSENGER_URL}?text=${encodeURIComponent(text).slice(0, 2000)}`.replace(/%[0-9A-F]?$/i, '');
    if (isMock) {
      console.info('[mock] would open', url);
      if (status) { status.hidden = false; status.replaceChildren(Object.assign(document.createElement('p'), { textContent: 'Mock mode: Messenger was not opened. The message it would carry:' }), Object.assign(document.createElement('pre'), { textContent: text })); }
      return;
    }
    draft.clear();
    window.open(url, '_blank', 'noopener');
  });
}

// "Get a quote" on a Studio package ticks that package in the brief form.
document.addEventListener('click', (e) => {
  const a = e.target.closest('[data-pick]');
  if (!a) return;
  const box = document.querySelector(`#brief input[type="checkbox"][value="${a.dataset.pick}"]`);
  if (box) box.checked = true;
});
