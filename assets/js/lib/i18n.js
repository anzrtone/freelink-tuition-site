// English -> Bangla in place, from dictionaries (owner 2026-12-05). Bangla is the default for every
// visitor; wording follows docs/02-features/bangla/GLOSSARY.md. Brought over from the feat/bangla branch.
//
// How it works
//   - Language is decided by assets/js/lang-boot.js (in <head>); this module only acts when it is 'bn'.
//   - Dictionaries: assets/i18n/bn/common.json (header, footer, shared form/library text) and
//     assets/i18n/bn/<page>.json (that page, including what its scripts render). Keys are English.
//   - "Units": the smallest element that holds a whole sentence (e.g. <p>, <h2>, <a>, <label>) is
//     translated as one piece, so Bangla can use its own word order. In a key, inline tags are written
//     without attributes (<b>, <a>, <span class="…"> -> <span>) and icons/inputs inside it as {0}, {1}…
//     The Bangla value uses the same tags and placeholders; attributes are copied back from the page.
//   - Text that scripts build with names or numbers uses wildcards {a}, {b}… in the key and value.
//   - Anything not in a dictionary stays in English (so new copy never breaks the page).
//     On localhost, missing strings are collected in window.__i18nMissing (see docs/05-runbooks/translating.md).
//   - Values that get SENT (form option values, checkbox values, Messenger message labels) stay English,
//     so the team still receives English.

const html = document.documentElement;
export const lang = html.getAttribute('data-lang') === 'bn' ? 'bn' : 'en';
const KEY = 'freelink-lang';
const isLocal = ['localhost', '127.0.0.1', '[::1]', '::1'].includes(location.hostname);

/** Switch language: remember it, keep ?lang= in the URL (shareable), reload. */
export function setLang(next) {
  try { localStorage.setItem(KEY, next); } catch (e) { /* ignore */ }
  const u = new URL(location.href);
  u.searchParams.set('lang', next);
  location.replace(u.toString());
}

const SKIP = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE', 'SVG', 'svg', 'TEXTAREA', 'CODE', 'PRE', 'CANVAS']);
const INLINE = new Set(['A', 'B', 'STRONG', 'EM', 'I', 'SPAN', 'SMALL', 'BR', 'MARK', 'U', 'ABBR', 'TIME', 'SUP', 'SUB', 'S', 'DEL', 'INS']);
const ATOMIC = new Set(['svg', 'SVG', 'IMG', 'INPUT', 'SELECT', 'TEXTAREA', 'BUTTON', 'CANVAS', 'VIDEO', 'PICTURE']);
const ATTRS = ['placeholder', 'aria-label', 'title', 'alt'];

const norm = (s) => s.replace(/\s+/g, ' ').trim();
const hasWords = (s) => /[A-Za-z]/.test(s);

let dict = new Map();
let patterns = [];        // [{re, value, names}]
const missing = new Map(); // key -> page
let observer = null;

function addEntries(obj) {
  for (const [k, v] of Object.entries(obj || {})) {
    if (k.startsWith('_') || typeof v !== 'string' || !v) continue;
    const key = norm(k);
    if (/\{[a-z]\}/.test(key)) {
      const names = [];
      const src = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\\\{([a-z])\\\}/g, (_, n) => { names.push(n); return '(.+?)'; });
      patterns.push({ re: new RegExp('^' + src + '$'), value: v, names });
    } else dict.set(key, v);
  }
}

function lookup(key) {
  if (!key || !hasWords(key) || /[অ-হড়-য়]/.test(key)) return null;   // already Bangla letters (৳ alone doesn't count)
  const hit = dict.get(key);
  if (hit !== undefined) return hit;
  for (const p of patterns) {
    const m = key.match(p.re);
    if (m) {
      let out = p.value;
      p.names.forEach((n, i) => {
        const part = m[i + 1];
        out = out.split('{' + n + '}').join(dict.get(norm(part)) ?? part);   // translate the filled-in part too, if known
      });
      return out;
    }
  }
  if (isLocal) missing.set(key, location.pathname);
  return null;
}

/* ---------- units ---------- */
function isInlineOnly(el) {
  for (const c of el.children) {
    if (ATOMIC.has(c.tagName)) continue;
    if (!INLINE.has(c.tagName) || c.hasAttribute('translate') || c.classList.contains('notranslate')) return false;
    if (!isInlineOnly(c)) return false;
  }
  return true;
}
const hasDirectText = (el) => [...el.childNodes].some((n) => n.nodeType === 3 && hasWords(n.nodeValue));

/** Serialise a unit to its key, collecting atomic children in order. */
function keyOf(el, atoms) {
  let out = '';
  for (const n of el.childNodes) {
    if (n.nodeType === 3) out += n.nodeValue.replace(/[<>]/g, (c) => (c === '<' ? '&lt;' : '&gt;'));
    else if (n.nodeType === 1) {
      if (ATOMIC.has(n.tagName)) { out += '{' + atoms.length + '}'; atoms.push(n); }
      else if (n.tagName === 'BR') out += '<br>';
      else { const t = n.tagName.toLowerCase(); out += '<' + t + '>' + keyOf(n, atoms) + '</' + t + '>'; }
    }
  }
  return out;
}

function applyUnit(el) {
  const atoms = [];
  const key = norm(keyOf(el, atoms));
  const val = lookup(key);
  if (val == null) return;
  // Originals of each inline tag, in order, so their attributes (href, class…) can be copied back.
  const originals = {};
  el.querySelectorAll('*').forEach((c) => { if (!ATOMIC.has(c.tagName) && !c.closest('svg')) (originals[c.tagName] ||= []).push(c); });
  const tpl = document.createElement('template');
  tpl.innerHTML = val;
  const used = {};
  tpl.content.querySelectorAll('*').forEach((c) => {
    const i = used[c.tagName] = (used[c.tagName] ?? -1) + 1;
    const src = originals[c.tagName]?.[i];
    if (src) for (const a of src.attributes) if (!c.hasAttribute(a.name)) c.setAttribute(a.name, a.value);
  });
  // Put the original icons/inputs back where {0}, {1}… are.
  const walker = document.createTreeWalker(tpl.content, NodeFilter.SHOW_TEXT);
  const texts = [];
  while (walker.nextNode()) texts.push(walker.currentNode);
  for (const t of texts) {
    if (!/\{\d+\}/.test(t.nodeValue)) continue;
    const frag = document.createDocumentFragment();
    t.nodeValue.split(/(\{\d+\})/).forEach((part) => {
      const m = part.match(/^\{(\d+)\}$/);
      if (m && atoms[+m[1]]) frag.append(atoms[+m[1]]);
      else if (part) frag.append(part);
    });
    t.replaceWith(frag);
  }
  el.replaceChildren(tpl.content);
}

function applyAttrs(el) {
  for (const a of ATTRS) {
    const v = el.getAttribute(a);
    if (v && hasWords(v)) { const t = lookup(norm(v)); if (t != null) el.setAttribute(a, t); }
  }
  // An <option> without a value would start sending its (Bangla) label: pin the English value first.
  if (el.tagName === 'OPTION' && !el.hasAttribute('value')) el.setAttribute('value', el.textContent.trim());
}

function visit(el) {
  if (el.nodeType !== 1 || SKIP.has(el.tagName) || el.getAttribute('translate') === 'no' || el.classList.contains('notranslate')) return;
  applyAttrs(el);
  if (el.tagName === 'OPTION' || el.tagName === 'TITLE') {
    const t = lookup(norm(el.textContent)); if (t != null) el.textContent = t; return;
  }
  if (hasDirectText(el) && isInlineOnly(el)) {
    applyUnit(el);
    el.querySelectorAll('[placeholder],[aria-label],[title],[alt]').forEach(applyAttrs);
    el.querySelectorAll('button').forEach(visit);   // a button inside a sentence ("… Start over") has its own text
    return;
  }
  for (const c of [...el.childNodes]) {
    if (c.nodeType === 3) {
      if (!hasWords(c.nodeValue)) continue;
      const t = lookup(norm(c.nodeValue));
      if (t != null) {
        const lead = c.nodeValue.match(/^\s*/)[0], trail = c.nodeValue.match(/\s*$/)[0];
        c.nodeValue = lead + t + trail;
      }
    } else visit(c);
  }
}

function translateAll(root) {
  observer?.disconnect();
  visit(root);
  observe();
}

function observe() {
  if (!observer) {
    observer = new MutationObserver((records) => {
      const targets = new Set();
      for (const r of records) {
        if (r.type === 'attributes') targets.add(r.target);
        else if (r.type === 'characterData') targets.add(r.target.parentElement);
        else {
          if (r.target.nodeType === 1) targets.add(r.target);
        }
      }
      observer.disconnect();
      for (const t of targets) if (t && t.isConnected) visit(t);
      observe();
    });
  }
  observer.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
}

function pageFile() {
  const named = document.querySelector('meta[name="i18n-page"]');   // e.g. 404.html, served at any missing path
  if (named) return named.content;
  const p = location.pathname.replace(/index\.html$/, '').replace(/^\/|\/$/g, '');
  if (!p) return 'home';
  if (p === '404.html' || p === '404') return '404';
  return p.split('/').join('-');   // e.g. about/how-we-earn -> about-how-we-earn
}

async function load(name) {
  try {
    const r = await fetch('/assets/i18n/bn/' + name + '.json', { cache: 'no-cache' });
    return r.ok ? await r.json() : {};
  } catch (e) { return {}; }
}

async function start() {
  if (lang !== 'bn') return;
  const [common, page] = await Promise.all([load('common'), load(pageFile())]);
  addEntries(common); addEntries(page);
  if (document.readyState === 'loading') await new Promise((r) => document.addEventListener('DOMContentLoaded', r, { once: true }));
  const titleT = lookup(norm(document.title)); if (titleT) document.title = titleT;
  const md = document.querySelector('meta[name="description"]');
  if (md) { const t = lookup(norm(md.content)); if (t) md.content = t; }
  if (location.pathname.startsWith('/policies/') && !document.querySelector('.bn-only-en')) {
    const main = document.querySelector('main');
    if (main) main.insertAdjacentHTML('afterbegin', '<div class="bn-only-en wrap" lang="bn"><p>এই পাতাটি এখনো শুধু ইংরেজিতে আছে। আইনজীবী পর্যালোচনার পর বাংলা সংস্করণ আসবে।</p></div>');
  }
  translateAll(document.body);
  html.classList.remove('i18n-wait');
  if (isLocal) {
    window.__i18nMissing = missing;
    window.__i18nReport = () => Object.fromEntries([...missing.keys()].map((k) => [k, '']));
  }
}

/** For code that builds text itself: t('Sending...') -> Bangla if known. */
export function t(s) { return lang === 'bn' ? (lookup(norm(s)) ?? s) : s; }

export const ready = start();
