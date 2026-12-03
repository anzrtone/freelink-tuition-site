// Gentle fade-and-rise as content scrolls into view, on every public page.
//
// Elements that already have class="reveal" in the HTML are used as they are. On top of that,
// autoTag() marks the top-level blocks of each section (headings, text columns, tables, forms) and,
// when a block is a grid or flex row of cards, each card instead, so cards rise one after another.
// Elements that enter the view together are staggered 70 ms apart (at most 4 steps), so a row of
// cards ripples in; a single element scrolled into view on its own has no delay.
//
// Content is only hidden once this script runs (html.reveal-on), so with no JavaScript, or with
// "reduce motion" switched on, everything is simply visible. Opt out with data-no-reveal.
const SKIP = '[data-no-reveal], form *, .ab-ctas, .sv-trust, .opts, .niches, .hh-checks';
// Blocks that are one visual object: reveal as a whole even if they are grid/flex inside.
const WHOLE = '[role="img"], .card, .zero-stamp, .pay-note, .hh-card, .post-stack, .shortlist, .brief-form, .vs, table';
const STEP_MS = 70;
const MAX_STEPS = 4;

function tagBlock(el) {
  if (el.classList.contains('reveal') || el.closest(SKIP)) return;
  const cs = getComputedStyle(el);
  if (cs.position === 'absolute' || cs.position === 'fixed' || cs.display === 'none') return;
  const kids = [...el.children].filter((k) => getComputedStyle(k).position !== 'absolute');
  const isRow = (cs.display === 'grid' || cs.display === 'flex') && el.tagName !== 'FORM' && !el.matches(WHOLE);
  if (isRow && kids.length >= 2 && kids.length <= 16) kids.forEach((k) => k.classList.add('reveal'));
  else el.classList.add('reveal');
}

function autoTag() {
  document.querySelectorAll('main section > .wrap, main > .wrap').forEach((wrap) => {
    if (wrap.closest('[data-no-reveal]')) return;
    [...wrap.children].forEach(tagBlock);
  });
}

export function initReveal() {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || !('IntersectionObserver' in window)) {
    document.querySelectorAll('.reveal').forEach((e) => e.classList.add('visible'));
    return;
  }
  autoTag();
  document.documentElement.classList.add('reveal-on');
  const io = new IntersectionObserver((entries) => {
    let step = 0;
    entries
      .filter((e) => e.isIntersecting)
      .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top || a.boundingClientRect.left - b.boundingClientRect.left)
      .forEach((e) => {
        e.target.style.setProperty('--reveal-delay', `${Math.min(step++, MAX_STEPS) * STEP_MS}ms`);
        e.target.classList.add('visible');
        io.unobserve(e.target);
      });
  }, { threshold: 0, rootMargin: '0px 0px -8% 0px' });
  const pending = new Set(document.querySelectorAll('.reveal'));
  pending.forEach((el) => io.observe(el));

  // Safety net for fast flicks, jump links and restored scroll positions: anything that is
  // already at or above the fold is shown straight away, so content is never left hidden.
  const sweep = () => {
    const atBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4;
    const fold = window.innerHeight * (atBottom ? 1 : 0.92);   // at the end of the page, show the last bits too
    for (const el of pending) {
      if (el.classList.contains('visible')) { pending.delete(el); continue; }
      const r = el.getBoundingClientRect();
      if (r.height && r.top < fold) { el.classList.add('visible'); io.unobserve(el); pending.delete(el); }
    }
    if (!pending.size) window.removeEventListener('scroll', onScroll);
  };
  let last = 0, trailing;
  const onScroll = () => {
    const now = Date.now();
    if (now - last > 120) { last = now; sweep(); }
    clearTimeout(trailing); trailing = setTimeout(sweep, 150);   // catch where the scroll stopped
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('load', sweep);
}
