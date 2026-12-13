// Half-filled forms are kept (owner 2026-12-05): what someone types is saved in this browser only,
// so leaving the page (a call, a lost connection, a closed tab) doesn't lose it. Coming back fills it
// in again with a "Start over" link. Nothing is sent anywhere. A draft is deleted after a successful
// send, by "Start over", or after 7 days. Never kept: hidden fields, the spam trap, passwords, files
// and the age / consent tick boxes (people confirm those again each time).
const PREFIX = 'freelink-draft:';
const MAX_AGE = 7 * 24 * 60 * 60 * 1000;

const isOther = (o) => !!o && o.textContent.trim().toLowerCase() === 'other';

/** Set a select by value; a value not in the list goes into its "Other" option and box, if it has one. */
export function setSelectValue(sel, v) {
  if ([...sel.options].some((o) => o.value === v)) { sel.value = v; return true; }
  const other = [...sel.options].find(isOther);
  if (!other || !v) return false;
  other.value = String(v).slice(0, 80);
  sel.value = other.value;
  sel.dispatchEvent(new Event('change', { bubbles: true }));
  const box = sel.closest('.dd')?.nextElementSibling;
  if (box?.classList.contains('dd-other')) box.value = other.value;
  return true;
}

// The fields we keep, in page order. The dropdowns' own "Other" text boxes are left out (they come and
// go, which would shift positions); what is typed in them already lives in the select's / box's value.
function fields(form) {
  return [...form.elements].filter((el) =>
    el.tagName !== 'BUTTON' && el.tagName !== 'FIELDSET' && !el.classList.contains('dd-other')
    && !['hidden', 'password', 'file', 'submit', 'button', 'reset'].includes(el.type)
    && el.name !== '_honey' && !el.closest('.age-ok, .consent'));
}

const keyFor = (form, key) => PREFIX + (key || location.pathname + '#' + [...document.forms].indexOf(form));

function read(k) {
  try {
    const d = JSON.parse(localStorage.getItem(k) || 'null');
    if (d && Date.now() - d.t < MAX_AGE) return d.v;
    localStorage.removeItem(k);
  } catch (e) { /* storage off or bad JSON */ }
  return null;
}

/**
 * Keep this form's answers while it is being filled in.
 * @param {HTMLFormElement} form
 * @param {{key?: string}} [opts] key: a fixed name for forms drawn by script (default: page + form position)
 * @returns {{clear: () => void}} call clear() after a successful send
 */
export function keepDraft(form, { key } = {}) {
  const k = keyFor(form, key);
  const saved = read(k);
  let restored = false;
  if (saved) {
    fields(form).forEach((el, i) => {
      const v = saved[i];
      if (v === undefined || v === null) return;
      if (el.type === 'checkbox' || el.type === 'radio') {
        if (v === false || el.checked) return;
        el.checked = true;
        if (typeof v === 'string' && v !== el.value) {   // a ticked "Other" with typed words
          el.value = v;
          const box = (el.closest('label') || el).nextElementSibling;
          if (box?.classList.contains('dd-other-choice')) box.value = v;
        }
        el.dispatchEvent(new Event('change', { bubbles: true }));
        restored = true;
      } else if (el.tagName === 'SELECT') {
        const def = Math.max(0, [...el.options].findIndex((o) => o.defaultSelected));
        if (v === '' || el.value === v || el.selectedIndex !== def) return;   // only fill a select nobody has touched
        if (setSelectValue(el, v)) { el.dispatchEvent(new Event('change', { bubbles: true })); restored = true; }
      } else if (v && !el.value.trim()) {
        el.value = v;
        restored = true;
      }
    });
  }

  let note = null;
  if (restored) {
    form.dispatchEvent(new Event('input', { bubbles: true }));   // live previews redraw
    note = document.createElement('p');
    note.className = 'draft-note';
    note.innerHTML = 'We kept what you typed last time. <button type="button">Start over</button>';
    note.querySelector('button').addEventListener('click', () => {
      clear();
      form.reset();
      form.querySelectorAll('.dd-other').forEach((b) => { b.value = ''; });
      form.dispatchEvent(new Event('input', { bubbles: true }));
      (fields(form)[0])?.focus();
    });
    form.prepend(note);
  }

  let timer = 0;
  function save() {
    clearTimeout(timer);
    const v = fields(form).map((el) => (el.type === 'checkbox' || el.type === 'radio')
      ? (el.checked ? (el.value !== 'on' ? el.value : true) : false)
      : el.value.trim());
    const any = v.some((x) => x === true || (typeof x === 'string' && x !== ''));
    try {
      if (any) localStorage.setItem(k, JSON.stringify({ t: Date.now(), v }));
      else localStorage.removeItem(k);
    } catch (e) { /* storage full or off: nothing to do */ }
  }
  const later = () => { clearTimeout(timer); timer = setTimeout(save, 300); };
  form.addEventListener('input', later);
  form.addEventListener('change', later);
  window.addEventListener('pagehide', () => { if (timer) save(); });

  function clear() {
    clearTimeout(timer); timer = 0;
    try { localStorage.removeItem(k); } catch (e) { /* ignore */ }
    note?.remove(); note = null;
  }
  return { clear };
}

/** Delete a saved draft by its fixed key (for forms whose page redraws them after sending). */
export function clearDraft(key) {
  try { localStorage.removeItem(PREFIX + key); } catch (e) { /* ignore */ }
}

/**
 * O Level, AS Level and A2 Level are English-medium classes (owner 2026-12-06): picking one fills in
 * "English medium" if the medium is still empty. If the class then moves away from those, a medium we
 * filled in is cleared again; one the parent picked themselves is never touched.
 */
export function mediumFollowsClass(form) {
  const g = form.elements.Grade, c = form.elements.Curriculum;
  if (!g || !c) return;
  const EN = 'English medium';
  let ours = false;
  g.addEventListener('change', () => {
    if (/\bLevel$/i.test(g.value)) {
      if (!c.value) { c.value = EN; ours = true; c.dispatchEvent(new Event('change', { bubbles: true })); }
    } else if (ours && c.value === EN) {
      c.value = ''; ours = false; c.dispatchEvent(new Event('change', { bubbles: true }));
    }
  });
  c.addEventListener('change', () => { if (c.value !== EN) ours = false; });
}
