Status: Built on `feat/phase-1` · 2026-12-02 · **Base changed from cream to white** (see ADR-0004 revision; token values below the revision note are the cream-era originals except where `tokens.css` says otherwise) · Owner sign-off needed on OQ B-1, B-2, B-4, B-6

# Brand colours: FreeLink blue `#1B2A63`

Decision record: [ADR-0004](../../03-decisions/ADR-0004-colour-palette.md). Measurements: [R-004](../../06-research/R-004-brand-colour-sampling.md).

## Goal

Make the site's brand colour the owner's FreeLink blue **`#1B2A63`** (deep navy, the same navy as the Instagram cards), keep every text readable (WCAG AA), fix the near-invisible "TUTOR" on the Instagram card, and keep the change reversible.

## Users and stories

- As the **owner**, I want the site to look like my Instagram posts, so the brand is recognisable.
- As a **guardian on a cheap phone in sunlight**, I need text, links and buttons to stay readable and obviously clickable.
- As a **team member making Instagram posts**, I want the generated card to use the same blue, with every word readable.

## Scope

**In:** `assets/css/tokens.css` colour tokens; the stray hex values in page CSS; link styling (underline); `assets/js/board/card-canvas.js` colours; before/after screenshots; contrast checks.
**Out:** layout changes (listing-cards spec), font changes (OQ B-4: keep), logo redesign (OQ B-2), a full "navy backgrounds everywhere" redesign (only if the owner picks it in OQ B-1).

## What "FreeLink blue" means

Owner's swatch: **`#1B2A63`**, one flat colour. The Instagram card already uses ≈`#1f2b6b`, so this mostly brings the website in line with social media. The logo PNG's bright blue (≈`#0068F0`) is a **different colour**; OQ B-2 asks whether the logo changes to navy or keeps bright blue. Default look: **keep the cream notebook look, use navy as the brand colour** (OQ B-1 assumption).

## The key design problem

The navy is almost the same as the current body-text colour `--ink #14243F` (1.15:1) and the chalkboard `--chalk #0E1E3B` (1.23:1). So:

1. **Merge the dark colours:** chalkboard sections become the brand navy. One dark colour on the page, not three near-identical ones.
2. **Links are underlined** everywhere in body copy (they can't be distinguished from text by colour). Buttons stay solid navy with white text.
3. **Accents come from elsewhere:** the red stamp on cream (4.61 ✅) and the light blue `#6FA8FF` on navy (5.60 ✅). A warm accent is optional (OQ B-6).

## Token table (`assets/css/tokens.css`)

Usage counts are `var(--name)` occurrences in `assets/css/**` (measured 2026-12-02).

| Token | Old | New | Uses | Where / check |
|---|---|---|---|---|
| `--brand` | `#2258D3` | **`#1B2A63`** | 8 | Buttons, chips, headings accents. White on it 13.48 ✅; it on paper 11.41 ✅ |
| `--brand-dark` | `#163B8E` | **`#2A3C85`** (renamed meaning: hover state, **lighter** navy) | 2 | On a navy this dark, hover must go lighter to be visible. White on it 10.08 ✅. Rename to `--brand-hover` in the build session |
| `--brand-tint` (new) | — | **`#EAEDF7`** | 0 → chip and code-pill backgrounds, selected filter | Navy on it 11.52 ✅ |
| `--chalk` | `#0E1E3B` | **`#1B2A63`** (same as brand) | 7 | Dark sections become brand navy |
| `--chalk-line` | `#26407A` | `#2E3F80` | 2 | Decorative lines on navy |
| `--chalk-text` | `#ECEFF6` | `#ECEFF6` (keep) | 7 | On navy 11.71 ✅ |
| `--chalk-muted` (new; replaces hardcoded `#B9C3DE`) | — | `#B9C3DE` | 0 → 3 | On navy 7.65 ✅ |
| `--highlight` | `#6FA8FF` | `#6FA8FF` (keep) | 6 | Accent on navy 5.60 ✅ |
| `--rule-blue-strong` | `#2258D3` | `#1B2A63` | 2 | Strong ruled line |
| `--rule-blue` | `#7C93B8` | `#7C93B8` (keep) | 6 | Paper ruling, decorative |
| `--ink` | `#14243F` | `#14243F` (keep) | 31 | Body text 13.13 on paper ✅. Optionally unify with brand later; keep for now |
| `--paper`, `--paper-dark`, `--ink-soft`, `--ink-faint` | unchanged | | | Notebook look |
| `--stamp-red`, `--margin-red` | unchanged | | | **Never on navy** (2.48 ❌) |
| `--ok`, `--ok-bg` | unchanged | | | |

### Link style (new rule in `components.css`)

Body-copy links: `color: var(--brand); text-decoration: underline; text-underline-offset: 2px; text-decoration-thickness: 1.5px`. Hover: `var(--brand-hover)`. Focus: existing outline, re-coloured to `var(--brand)` at 40% (the filter focus ring at `assets/css/pages/posts.css:20` hardcodes `rgba(34,88,211,.3)`; replace with a token).

### Stray colours to move into tokens

| File:line | Value | Action |
|---|---|---|
| `assets/css/pages/home.css:50`, `:56`, `assets/css/pages/match.css:23` | `#B9C3DE` | `--chalk-muted` |
| `assets/css/pages/posts.css:20` | `rgba(34,88,211,.3)` (old brand) | `--focus-ring` token |
| `assets/css/pages/posts.css:61` (`.stamp-m` bg) | `rgba(232,225,204,.8)` | token |
| `assets/css/components.css:93` | `#7A8499` | reuse `--ink-faint` |
| `assets/css/components.css:97` | `#F7E4E1` / `#7A1F16` | `--err-bg` / `--err-ink` |
| `assets/css/components.css:126`, `:132` | `#C7CCD8`, `#A3ABBD`, `#3A4358` | footer tokens (the footer is on navy after the change: check each ≥4.5) |
| `admin-post.css:17`, `admin-inbox.css:9` | `#1d5434` | `--ok` |
| various | `#fff` | `--white` |

### Places where red currently sits on the dark chalk colour

After `--chalk` becomes navy, any red on a chalk section fails (2.48). Build session must check: `.stamp-m` (sits on cards, fine), the home "0%" stat, footer, Match page hero. Rule: **red only on cream/white.** The automated contrast test catches misses.

## Instagram card (`assets/js/board/card-canvas.js`)

| Element | Old | New | Check |
|---|---|---|---|
| Card background | `#1f2b6b` | `#1B2A63` | Nearly invisible change |
| "NO MEDIA FEE" (white) | `#fff` | `#fff` | 13.48 ✅ (wording → "TUTORS PAY NOTHING", ADR-0006) |
| **"TUTOR" (132px)** | `#141c4d` | **`#6FA8FF`** | **Fixes a live bug**: 1.20 → 5.60 ✅ |
| "WANTED" (white) | `#fff` | `#fff` | ✅ |
| Code pill stroke/fill | teal `#3a9a8f` / `#f3f8f7` | `#1B2A63` / `#EAEDF7` | navy on tint 11.52 ✅ (teal can stay if the owner likes it; it's on the white panel) |
| Labels in the white panel | `#1f2b6b` | `#1B2A63` | 13.48 ✅ |

Put the card colours in one exported constant (`CARD_COLOURS`) at the top of `card-canvas.js` with a comment pointing to `tokens.css`. So the honest answer to "one-file change?" is **two files** (`tokens.css` + `card-canvas.js`), plus one rule in `components.css` for underlined links.

## UX flow

No new flows. Mock and live identical.

## Mock vs live behaviour

| | Mock | Live |
|---|---|---|
| Behaviour | Same CSS and canvas | Same |
| Testing | Screenshots in mock mode (stable data) | Spot-check after upload |

## Data model / Security

None. (A logo SVG, if supplied, must be sanitised: no scripts, no external references.)

## Performance

No change from colours. Separately: swapping the 124 KB logo PNG for an SVG (~2–5 KB) saves ≈120 KB per first visit (OQ B-2).

## Dependencies

OQ B-1 (look), B-2 (logo colour/file), B-5 (card wording), B-6 (warm accent, optional).

## Risks

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Site feels dark/flat: navy is close to the text colour | Medium | Medium | Underlined links, red and light-blue accents, owner reviews screenshots; optional warm accent (B-6) |
| Red left on a navy section | Medium | Medium (unreadable) | Rule in `tokens.css` comment; automated contrast test |
| Logo bright blue clashes with navy | Medium | Low | OQ B-2; until answered the logo sits on cream where both read fine |

## Effort

**S** (1–2 days): token edits, link rule, moving stray colours, canvas constants, checking red-on-chalk spots, screenshots, owner review.

## Phase

**Phase 1** (no backend needed). The "TUTOR" card fix can ship on its own immediately (one line).

## Rollback

`git revert` the colour commit, or restore old values (table above) in `tokens.css`, `card-canvas.js` and the link rule. Re-upload those files. No data involved.

## Before/after screenshot test plan

1. Before any change, run the screenshot script (TEST-PLAN P1-V1) in mock mode at **390×844** and **1280×800** for `/`, `/posts/`, `/join/guardian/`, `/join/tutor/`, `/match/`, `/404.html`, `/admin/post/` (with a generated card), `/admin/inbox/`. Save to `docs/02-features/brand-colours/screenshots/before/`.
2. Apply. Re-run into `.../after/`.
3. Side-by-side pairs in `screenshots/README.md` for owner review.
4. One generated Instagram card PNG before and after.

## Acceptance criteria (testable)

- [ ] `grep -rniE "#2258D3|#163B8E|#1f2b6b|#141c4d|#0E1E3B|rgba\(34,88,211" assets/` returns nothing.
- [ ] `grep -rnoE "#[0-9a-fA-F]{3,8}" assets/css --include=*.css` finds hex values only in `assets/css/tokens.css`.
- [ ] axe-core via Playwright: **0 colour-contrast violations** on the 8 pages at both viewports, mock mode.
- [ ] Primary button computed background is `rgb(27, 42, 99)`.
- [ ] Links inside `main p` have `text-decoration-line: underline`.
- [ ] Generated Instagram card: pixel at (10,10) is `#1B2A63` ±2 per channel; the "TUTOR" word's pixels are `#6FA8FF` ±4.
- [ ] Owner has approved the before/after screenshots (recorded in this spec's status line).
