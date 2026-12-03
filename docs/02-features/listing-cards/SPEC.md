Status: Built on `feat/phase-1` (mock-tested; live query untested) · 2026-12-02 · Decision records: [ADR-0011 single-post links](../../03-decisions/ADR-0011-single-post-links.md)

# Listing cards: compact, scannable, strongly branded

## Goal

On a 360–390px phone, a tutor should see **3 or more tuitions per screen** (today: about 1), know in two seconds what each is (class, subject, area, pay, status), and see FreeLink branding on every card, including when a card is shared on its own.

## Current state (measured from code, 2026-12-02)

- Board grid: `assets/css/pages/posts.css:27-28`. One column under 640px, then `auto-fill, minmax(300px, 1fr)`.
- Card markup: `cardHtml()` in `assets/js/pages/posts.js:61-88`. Every card renders: code + status pill + age row; optional image (`max-height:220px`); grade heading + curriculum; subject chips; a `<dl>` with up to 6 rows (Area, Institution, Days, Tutor, Budget, Start); notes; footer with fee + interest count + button; a MATCHED stamp; and a **full-width "Let a FreeLink matcher do it" banner on every card**.
- Estimated height of a typical mock card at 390px: **~430–520px** with no image, **~650–740px** with an image. The 844px-tall viewport (minus header and filters) shows about **one card**. To be measured precisely in Phase 1 with Playwright (`boundingBox()` on `.ticket`). The estimate comes from the CSS paddings, line heights and row counts.
- Live query: `select * from posts_public limit 100` (`assets/js/lib/supabase.js:18`). No ordering server-side; sorting happens client-side (`sortPosts`), so with more than 100 rows **the newest posts may not be fetched at all**. That is a real bug to fix with the pagination work below.
- Filters: URL-driven (`assets/js/board/filters.js`). Selects hide when the data lacks the field.
- Public tutor name on matched cards: "Matched with {matched_with}" is shown publicly. That is a **privacy issue** (a tutor's name tied to a guardian's area and child's class). See the security section.

## Users and stories

- **Tutor (main user, on a phone):** "Show me open tuitions near me that pay enough, fast, and let me say I'm interested in one tap."
- **Guardian:** "Check my request is posted and looks right; share it to a family WhatsApp group."
- **Owner:** "Every card someone screenshots or shares should carry the FreeLink brand and the code (FL-0150) so replies come to us."

## Scope

**In:** card layout (compact + detail), compact/detailed toggle, sort, filter bar behaviour on mobile, empty/loading/error states, image handling, pagination, single-post link, per-card branding, size budget.
**Out:** tutor profiles and ratings on cards (rating-system spec, Phase 4), posting by guardians (OQ P-7), Bangla translation (not requested; noted as a future item).

## Layout options (text wireframes at 390px width)

### Option A: Compact row ("ticket stub"), recommended

```
┌───────────────────────────────────────────┐
│▌FL-0150  AS Level · Economics       5h ago│  ▌ = 4px brand-blue left band
│▌Dhanmondi 4 · 3 days · Home   Tk 9,000/mo │
│▌● Available · 2 interested   [Interested]│  button 44px tall
└───────────────────────────────────────────┘
          ~112–128px tall, 10px gap
```
- Tap anywhere on the card (except the button) → expands in place to the detail view (Option A detail below), `aria-expanded` toggles.
- Per-card brand: blue left band, the **FL code chip in brand blue**, and the "0% to tutors" mark in the detail view only (it would be noise on every compact row).
- **5–6 cards per screen** at 390×844 under a collapsed filter bar.

Detail (expanded in place):
```
┌───────────────────────────────────────────┐
│▌FL-0150  AS Level · Economics       5h ago│
│▌English Medium (Cambridge) · Home tuition │
│▌[Economics]                               │
│▌Area      Dhanmondi 4                     │
│▌Days      3 days/week                     │
│▌Tutor     Any                             │
│▌Start     —                               │
│▌Notes …                                   │
│▌Tk 9,000/month       [I'm interested]     │
│▌Tutors pay FreeLink nothing. ⧉ Share link │
└───────────────────────────────────────────┘
```

### Option B: Two-column mini cards

```
┌──────────────────┐ ┌──────────────────┐
│FL-0150     5h    │ │FL-0149     9h    │
│AS Level          │ │Class 9           │
│Economics         │ │Maths D, Add Ma…  │
│Dhanmondi 4       │ │Gulshan 2         │
│Tk 9,000          │ │Tk 7,000          │
│[Interested]      │ │[Interested]      │
└──────────────────┘ └──────────────────┘
```
- ~175px wide each at 390px. About **4–6 visible**. Subject text truncates; buttons get cramped (44px tap target fits but the label must shorten to "Apply").
- Pros: grid looks like a board. Cons: truncation hides the subject (the thing tutors scan for), harder to read for long Bangla/English mixes.

### Option C: Keep today's card, trim it

- Remove the per-card Match banner (move one banner above the grid and one after every 6th card), collapse the `<dl>` to one line, hide notes behind "More".
- About **2 cards per screen**. Least work, smallest gain.

### Recommendation: **Option A**

Why: it doubles as a list a tutor can scan top-to-bottom (how people read WhatsApp/Facebook tuition posts), keeps the subject and pay fully visible, and fits the notebook "ticket" look. **What we give up:** the "board of cards" visual on wide screens. Mitigation: at ≥960px, show Option A rows in **two columns**, and the detail view in a side panel or in place.

## Branding on every card and on shared links

| Element | Compact | Detail | Shared link / screenshot |
|---|---|---|---|
| Brand-blue left band | ✅ | ✅ | ✅ |
| FL code chip (navy `#1B2A63` bg, white text, 13.48) | ✅ | ✅ | ✅ (in page title too) |
| "Tutors pay FreeLink nothing" line | — | ✅ | ✅ |
| FreeLink wordmark (top right of every card, owner request 2026-12-03) | ✅ | ✅ | ✅ any screenshot of a single card shows it |
| "freelinktuition.com · Tutors pay nothing" footer | — | ✅ | ✅ |
| MATCHED stamp | small red pill instead of the big rotated stamp | rotated stamp (kept, it's on-brand) | ✅ |
| FreeLink Match banner | **one** banner above the grid + one after every 6th card | — | one banner below the post |

The wording "0% FEE" on the MATCHED stamp becomes "0% FROM TUTORS" (ADR-0006).

## Single-post link

`/posts/?id=FL-0150` (ADR-0011). The board opens with that card expanded, scrolled into view, and highlighted. If the code isn't found: message "This tuition is no longer listed" + the board. Works without any new page or server code. **Limitation:** link previews in WhatsApp/Facebook will show the generic board title and image, because a static page cannot set per-post Open Graph tags. Option for later: a Cloudflare Worker that rewrites `<meta property="og:*">` for `?id=` requests (Phase 2+, optional, S effort).

The live view may not have `code` (it's an "extra" field). Fallback: `?id=<uuid>`. OQ S-2 confirms whether a code column exists; if not, the schema plan adds one (`docs/04-database/planned-sql/0003_posts_hardening.sql`).

## Sort and filter bar

- **Sort:** "Newest" (default), "Highest pay" (only when `fee_tk` exists), "Open first" (today's behaviour). Stored in the URL as `?sort=`.
- **Mobile filter bar:** collapsed to one row: search field + a "Filters (2)" button that opens a sheet with the selects. The current bar takes about 300px of height at 390px before the first card.
- **Sticky:** the one-row bar sticks under the header while scrolling (48px). Not the whole filter sheet.
- **Compact/Detailed toggle:** a two-state segmented control next to "Filters", stored in `localStorage` (`freelink-board-view`), default **Compact** on phones, **Detailed** at ≥960px.

## States

| State | What shows |
|---|---|
| Loading | 4 skeleton rows (compact height, no animation if `prefers-reduced-motion`) |
| Empty (no posts) | Existing message, plus "Join as a tutor to hear first" link |
| Empty (filters) | Existing message, plus a "Clear filters" button |
| Error (live fetch fails) | "Couldn't load tuitions. Check your connection." + Retry button + WhatsApp link |
| Supabase paused (free tier) | Same as error; logged with `console.warn('posts fetch failed', err)` for diagnosis |

## Images (`image_url`)

- Not shown in the compact row (cost and height). Shown in detail at `aspect-ratio: 4/3`, `loading="lazy"`, `decoding="async"`, explicit `width`/`height` to prevent layout shift.
- Only `https:` URLs rendered; anything else is ignored (defence against odd values). CSP `img-src` must list the image host (OQ S-5).
- Broken image → hide the `<img>` on `error`.

## Performance and pagination

- **Budget for `/posts/` first load on a 3G-like connection** (Playwright with network throttling at 1.6 Mbps down, 150 ms RTT): HTML+CSS+JS ≤ **120 KB** transferred, fonts ≤ 90 KB (2–3 files actually used), logo ≤ 10 KB (after SVG), **total ≤ 250 KB excluding post images**; first card visible ≤ **3.0 s** (mock mode, throttled). How checked: TEST-PLAN P1-L1 (Playwright network log sums `encodedDataLength`).
- **Pagination:** fetch `order=created_at.desc`, 30 at a time, "Load more" button (not infinite scroll: more predictable on slow phones and kinder to screen readers). Client-side filters then apply to what's loaded; when a filter is active, the query moves the filter server-side (`.ilike('area', '%mirpur%')`). Virtualisation is **not needed** below ~500 rendered rows; compact rows are cheap.
- Mock mode: `mock-store.listPosts()` gains `{ offset, limit }` arguments to mirror the live call.

## Data model

No new table. Read-only use of `posts_public`. Adds an optional `code` column (planned SQL 0003). The board must keep working when extras are missing (it does today).

## Security / privacy

- **Stop showing the matched tutor's name publicly.** Show "Matched ✓" only. The name is shown to admins in the inbox. (Change in `cardHtml`, and the view should stop exposing `matched_with` to anon: planned SQL 0003.)
- `notes` is free text typed by the owner from guardian requests. It may contain phone numbers or addresses. Admin posting UI (Phase 3) gets a warning when notes contain digits that look like a phone number.
- All fields keep going through `esc()`.

## Mock vs live behaviour

| | Mock | Live |
|---|---|---|
| Data | `mock-posts.json` via mock store, paged in memory | `posts_public`, `order(created_at desc).range(a,b)` |
| `?id=` | finds by `code` or `id` in mock store | `.eq('code', x)` or `.eq('id', x)` single fetch, then the page |
| Interest button | logs, as today | as today (later: Edge Function, see security spec) |

## Dependencies

- Brand colours spec (tokens) should land first or together.
- ADR-0006 wording for the stamp and footer line.
- OQ S-2 (columns), S-5 (image host).

## Risks

| Risk | Mitigation |
|---|---|
| Compact rows hide info tutors rely on (gender preference, institution) | Gender shown in compact as a small icon/abbreviation when not "Any"; usability check with 3 tutors (owner arranges) |
| Server-side ordering changes which posts appear | That's the fix; compare old vs new list in mock mode with >100 mock rows |
| `?id=` links to deleted posts | Friendly "no longer listed" state |

## Effort

**M** (3–6 days): new card markup and CSS, toggle, filter sheet, pagination in two data sources, `?id=` handling, tests.

## Phase

**Phase 1** (mock-buildable, ships with plain upload). Live pagination works with the existing view; no Supabase admin access needed.

## Acceptance criteria (testable)

- [ ] At 390×844, mock mode, Compact view: **≥5** `.ticket` elements fully within the viewport after scrolling past the page heading (Playwright counts boxes intersecting the viewport).
- [ ] Compact `.ticket` height ≤ **132px** with 1-line subject; tap target of the button ≥ 44×44px.
- [ ] No horizontal scroll at 360px (`document.documentElement.scrollWidth <= 360`).
- [ ] `/posts/?id=FL-0150&mock=1` opens with that card expanded and in view; unknown id shows "This tuition is no longer listed".
- [ ] Live request URL (stubbed in tests) contains `order=created_at.desc` and a `limit`/`offset` or `Range` header.
- [ ] "Matched with <name>" never appears on the public board (text search on rendered page).
- [ ] Each card contains an element with class `code` styled with background `rgb(27, 42, 99)` (`--brand`).
- [ ] Throttled first load of `/posts/` transfers ≤ 250 KB excluding images (TEST-PLAN P1-L1).
- [ ] axe-core: 0 serious/critical violations on `/posts/` in both views.
