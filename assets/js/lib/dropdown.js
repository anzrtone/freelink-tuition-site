// FreeLink's own dropdown (ADR-0014). It sits on top of a real <select>, which stays in the page,
// hidden, as the one source of truth: forms, FormData, the Messenger brief and URL prefill
// filters keep reading and setting select.value exactly as before.
//   Button: aria-haspopup="listbox"; Enter, Space, Alt+Down, Up or Down open it.
//   List: role="listbox" with aria-activedescendant; arrows, Home/End, PageUp/PageDown, typing a
//   letter jumps, Enter or Space picks, Escape closes, Tab picks and moves on.
//   Phones (under 560px wide): the list opens as a sheet at the bottom of the screen, 48px rows.
// "Other": picking an option called Other (or a checkbox with value "Other") shows a text box, and
// what the visitor types becomes the value that is sent. Nothing is downloaded.
// Opt out with <select data-native>. Admin pages and the mock bar keep native selects.

const SHEET_MAX = 560;
let uid = 0;
let openDd = null;

const nativeValue = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value');
const nativeIndex = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'selectedIndex');
const isOther = (opt) => !!opt && (opt.hasAttribute('data-other') || opt.textContent.trim().toLowerCase() === 'other');
const chevron = '<svg class="dd-chev" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 9.5l6 6 6-6"/></svg>';
const tick = '<svg class="dd-tick" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

/** The select's name for screen readers: its label without the option text, else data-q or aria-label. */
function nameOf(sel) {
  const lab = sel.labels?.[0];
  if (lab) {
    const c = lab.cloneNode(true);
    c.querySelectorAll('select, .dd-btn, .dd-other, svg').forEach((n) => n.remove());
    const t = c.textContent.replace(/\s+/g, ' ').trim();
    if (t) return t;
  }
  return sel.getAttribute('aria-label') || sel.dataset.q || 'Choose';
}

function enhance(sel) {
  if (sel.dd || sel.multiple || sel.size > 1 || sel.hasAttribute('data-native') || sel.closest('.mock-bar')) return;
  const id = `dd${++uid}`;
  const label = nameOf(sel); // before the button exists: a wrapping <label> then points at the button
  const wrap = document.createElement('span');
  wrap.className = 'dd';
  sel.before(wrap);
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'dd-btn';
  btn.id = `${id}-btn`;
  btn.setAttribute('aria-haspopup', 'listbox');
  btn.setAttribute('aria-expanded', 'false');
  btn.setAttribute('aria-controls', `${id}-list`);
  btn.innerHTML = `<span class="dd-val"></span>${chevron}`;
  wrap.append(btn, sel);
  sel.classList.add('dd-native');
  sel.tabIndex = -1;
  sel.setAttribute('aria-hidden', 'true');

  const list = document.createElement('div');
  list.className = 'dd-list';
  list.id = `${id}-list`;
  list.setAttribute('role', 'listbox');
  list.tabIndex = -1;
  list.hidden = true;
  document.body.append(list);
  const shade = document.createElement('div');
  shade.className = 'dd-shade';
  shade.hidden = true;
  document.body.append(shade);

  let active = -1;
  let typed = '';
  let typedAt = 0;
  const opts = () => [...sel.options].filter((o) => !o.hidden);

  function render() {
    const o = sel.options[nativeIndex.get.call(sel)];
    const text = o ? o.textContent.trim() : '';
    const val = btn.querySelector('.dd-val');
    val.textContent = text;
    val.classList.toggle('notranslate', !!o?.classList.contains('notranslate'));
    btn.classList.toggle('is-empty', !o || o.value === '' );
    btn.disabled = sel.disabled;
    btn.setAttribute('aria-label', `${label}: ${text || 'not chosen'}`);
    syncOther();
  }

  function build() {
    const name = label;
    const cur = sel.options[nativeIndex.get.call(sel)];
    list.innerHTML = `<p class="dd-title" aria-hidden="true">${name.replace(/[<&]/g, (c) => (c === '<' ? '&lt;' : '&amp;'))}</p>`;
    list.setAttribute('aria-label', name);
    opts().forEach((o, i) => {
      const li = document.createElement('div');
      li.className = 'dd-opt' + (o.classList.contains('notranslate') ? ' notranslate' : '');   // typed data (areas) stays as is
      li.id = `${id}-o${i}`;
      li.setAttribute('role', 'option');
      li.setAttribute('aria-selected', String(o === cur));
      if (o.disabled) li.setAttribute('aria-disabled', 'true');
      if (o.value === '' && /…$/.test(o.textContent.trim())) li.classList.add('is-hint');
      li.innerHTML = `<span></span>${tick}`;
      li.firstChild.textContent = o.textContent.trim();
      li.addEventListener('pointerdown', (e) => e.preventDefault());
      li.addEventListener('click', () => { if (!o.disabled) { pick(i); close(true); } });
      li.addEventListener('pointermove', () => setActive(i, false));
      list.append(li);
    });
  }

  function setActive(i, scroll = true) {
    const items = list.querySelectorAll('.dd-opt');
    if (!items.length) return;
    active = Math.max(0, Math.min(items.length - 1, i));
    items.forEach((li, j) => li.classList.toggle('is-active', j === active));
    list.setAttribute('aria-activedescendant', items[active].id);
    if (scroll) items[active].scrollIntoView({ block: 'nearest' });
  }

  function pick(i) {
    const o = opts()[i];
    if (!o || o.disabled) return;
    const changed = !o.selected;
    o.selected = true;
    render();
    if (changed) {
      sel.dispatchEvent(new Event('input', { bubbles: true }));
      sel.dispatchEvent(new Event('change', { bubbles: true }));
    }
    if (isOther(o)) otherBox()?.focus();
  }

  function place() {
    const sheet = window.innerWidth < SHEET_MAX;
    list.classList.toggle('is-sheet', sheet);
    shade.hidden = !sheet;
    if (sheet) { list.style.cssText = ''; return; }
    const r = btn.getBoundingClientRect();
    const vw = document.documentElement.clientWidth;
    const vh = window.innerHeight;
    const w = Math.min(Math.max(r.width + 24, 200), 360, vw - 16);
    const below = vh - r.bottom - 8;
    const up = below < 220 && r.top > below;
    const room = (up ? r.top : below) - 8;
    list.style.cssText = `position:fixed;min-width:${w}px;max-width:${Math.min(420, vw - 16)}px;left:${Math.max(8, Math.min(r.left - 12, vw - w - 8))}px;max-height:${Math.max(160, Math.min(340, room))}px;${up ? `bottom:${vh - r.top + 6}px` : `top:${r.bottom + 6}px`}`;
  }

  function open() {
    if (sel.disabled) return;
    if (openDd && openDd !== api) openDd.close(false);
    build();
    list.hidden = false;
    place();
    btn.setAttribute('aria-expanded', 'true');
    wrap.classList.add('is-open');
    const items = opts();
    const cur = items.findIndex((o) => o.selected);
    setActive(cur < 0 ? 0 : cur);
    list.focus({ preventScroll: true });
    openDd = api;
  }

  function close(refocus) {
    if (list.hidden) return;
    list.hidden = true;
    shade.hidden = true;
    btn.setAttribute('aria-expanded', 'false');
    wrap.classList.remove('is-open');
    if (openDd === api) openDd = null;
    const o = sel.options[nativeIndex.get.call(sel)];
    if (refocus && !(isOther(o) && document.activeElement === otherBox())) btn.focus({ preventScroll: true });
  }

  btn.addEventListener('click', () => (list.hidden ? open() : close(true)));
  btn.addEventListener('keydown', (e) => {
    if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) { e.preventDefault(); open(); }
  });
  list.addEventListener('keydown', (e) => {
    const n = list.querySelectorAll('.dd-opt').length;
    switch (e.key) {
      case 'ArrowDown': e.preventDefault(); setActive(active + 1); break;
      case 'ArrowUp': e.preventDefault(); if (e.altKey) { pick(active); close(true); } else setActive(active - 1); break;
      case 'Home': e.preventDefault(); setActive(0); break;
      case 'End': e.preventDefault(); setActive(n - 1); break;
      case 'PageDown': e.preventDefault(); setActive(active + 8); break;
      case 'PageUp': e.preventDefault(); setActive(active - 8); break;
      case 'Enter': case ' ': e.preventDefault(); pick(active); close(true); break;
      case 'Escape': e.preventDefault(); close(true); break;
      case 'Tab': pick(active); close(true); break;
      default:
        if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
          const now = Date.now();
          typed = (now - typedAt > 700 ? '' : typed) + e.key.toLowerCase();
          typedAt = now;
          const items = opts();
          const from = typed.length === 1 ? active + 1 : active;
          for (let k = 0; k < items.length; k++) {
            const j = (from + k) % items.length;
            if (items[j].textContent.trim().toLowerCase().startsWith(typed)) { setActive(j); break; }
          }
        }
    }
  });
  list.addEventListener('blur', () => setTimeout(() => { if (!list.contains(document.activeElement)) close(false); }, 0));
  shade.addEventListener('click', () => close(true));

  // Keep the button in step when page code changes the select.
  Object.defineProperty(sel, 'value', { configurable: true, get() { return nativeValue.get.call(this); }, set(v) { nativeValue.set.call(this, v); render(); } });
  Object.defineProperty(sel, 'selectedIndex', { configurable: true, get() { return nativeIndex.get.call(this); }, set(v) { nativeIndex.set.call(this, v); render(); } });
  sel.addEventListener('change', render);
  sel.addEventListener('focus', () => btn.focus());
  sel.addEventListener('invalid', () => btn.classList.add('is-invalid'));
  sel.form?.addEventListener('reset', () => setTimeout(render, 0));
  new MutationObserver(render).observe(sel, { childList: true, subtree: true, attributes: true, attributeFilter: ['disabled', 'hidden', 'label'] });

  // "Other": a text box after the dropdown; its text becomes the Other option's value.
  let other = null;
  function otherBox() { return other; }
  function syncOther() {
    const o = sel.options[nativeIndex.get.call(sel)];
    const on = isOther(o);
    if (on && !other) {
      other = document.createElement('input');
      other.className = 'dd-other';
      other.type = 'text';
      other.maxLength = 80;
      other.placeholder = 'type it here';
      other.setAttribute('aria-label', `${label}: your own answer`);
      other.addEventListener('input', () => {
        const opt = [...sel.options].find(isOther);
        if (opt) opt.value = other.value.trim() || 'Other';
        btn.classList.remove('is-invalid');
      });
      wrap.after(other);
    }
    if (!other) return;
    other.hidden = !on;
    other.required = on && sel.required;
    if (on) btn.classList.remove('is-invalid');
  }

  const api = { close, place, sel, list };
  sel.dd = api;
  render();
}

/** Checkbox or radio called "Other" in a choice group: show a box and send what is typed. */
function wireOtherChoice(box) {
  if (box.ddOther) return;
  box.ddOther = true;
  const label = box.closest('label');
  const input = document.createElement('input');
  input.type = 'text';
  input.className = 'dd-other dd-other-choice';
  input.maxLength = 80;
  input.placeholder = 'Other: type it here';
  input.setAttribute('aria-label', 'Other: your own answer');
  input.hidden = true;
  (label || box).after(input);
  const sync = () => {
    input.hidden = !box.checked;
    if (box.checked && document.activeElement === box) input.focus();
  };
  input.addEventListener('input', () => { box.value = input.value.trim() || 'Other'; });
  box.addEventListener('change', sync);
  box.form?.addEventListener('change', () => { if (box.type === 'radio') input.hidden = !box.checked; });
  sync();
}

function scan(root = document) {
  if (location.pathname.startsWith('/admin')) return;
  root.querySelectorAll('select').forEach(enhance);
  root.querySelectorAll('.opts input[type="checkbox"][value="Other" i], .opts input[type="radio"][value="Other" i]').forEach(wireOtherChoice);
}

let watching = false;
/** Enhance every select now and any added later. Called by the site header. */
export function initDropdowns() {
  scan();
  if (watching) return;
  watching = true;
  new MutationObserver((list) => {
    if (list.some((m) => [...m.addedNodes].some((n) => n.nodeType === 1 && (n.matches?.('select, .opts') || n.querySelector?.('select, .opts'))))) scan();
  }).observe(document.body, { childList: true, subtree: true });
  document.addEventListener('pointerdown', (e) => {
    if (!openDd) return;
    if (openDd.list.contains(e.target) || openDd.sel.parentNode.contains(e.target)) return;
    openDd.close(false);
  });
  const replace = () => openDd?.place();
  window.addEventListener('resize', replace);
  window.addEventListener('scroll', (e) => { if (openDd && !openDd.list.contains(e.target)) openDd.place(); }, true);
}
