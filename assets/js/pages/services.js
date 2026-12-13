// FreeLink Studio (/studio/) and FreeLink Headhunting (/headhunting/).
// The brief forms do not post anywhere: they turn the answers into a WhatsApp message to FreeLink
// and open WhatsApp, so nothing reaches our servers and the visitor presses Send themselves.
// (The planned Worker -> Apps Script `form=studio` / `form=employer` path replaces this later.)
// Mock mode: the message is shown on the page and logged, and WhatsApp is not opened.
import { isMock } from '../mode.js';
import '../components/site-header.js';
import '../components/site-footer.js';
import { initReveal } from '../lib/reveal.js';
import { WHATSAPP_INTL } from '../config.js';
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
    draft.clear();   // the message is in WhatsApp now
    const url = `https://wa.me/${WHATSAPP_INTL}?text=${encodeURIComponent(text)}`;
    if (isMock) {
      console.info('[mock] WhatsApp message not opened:\n' + text);
      status.hidden = false;
      status.innerHTML = '<b>Mock mode:</b> WhatsApp was not opened. This is the message it would contain:';
      const pre = document.createElement('pre');
      pre.textContent = text;
      status.append(pre);
      return;
    }
    window.open(url, '_blank', 'noopener');
    status.hidden = false;
    status.textContent = 'WhatsApp opened with your message ready. Press Send there and we’ll reply within 24 hours.';
  });
}

// "Get a quote" on a Studio package ticks that package in the brief form.
document.addEventListener('click', (e) => {
  const a = e.target.closest('[data-pick]');
  if (!a) return;
  const box = document.querySelector(`#brief input[type="checkbox"][value="${a.dataset.pick}"]`);
  if (box) box.checked = true;
});
