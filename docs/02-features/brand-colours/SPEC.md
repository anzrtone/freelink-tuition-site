Status: Draft · 2026-12-02 · Owner sign-off needed on OQ B-1, B-2, B-4

# Brand colours: FreeLink blue `#0059F5`

Decision record: [ADR-0004](../../03-decisions/ADR-0004-colour-palette.md). Measurements: [R-004](../../06-research/R-004-brand-colour-sampling.md).

## Goal

Make every blue on the site and on the Instagram card the owner's FreeLink blue **`#0059F5`**, while keeping text readable (WCAG AA) and keeping the change reversible in one file.

## Users and stories

- As the **owner**, I want the site to look like my logo and social posts, so the brand is recognisable.
- As a **guardian on a cheap phone in sunlight**, I need text and buttons to stay readable after the change.
- As a **team member making Instagram posts**, I want the generated card to use the same blue as the site.

## Scope

**In:** `assets/css/tokens.css` colour tokens; the few hardcoded hex values in page CSS; `assets/js/board/card-canvas.js` colours; logo export request; before/after screenshots; contrast checks.
**Out:** layout changes (see listing-cards spec), font changes (OQ B-4: keep), a full "all blue" redesign (only if the owner picks it in OQ B-1; then it becomes a separate spec).

## Decision on "what is FreeLink blue"

The owner supplied a swatch: sampled **`#0059F5`**. The logo PNG samples ≈`#0068F0` (an export difference). We use `#0059F5` everywhere and ask for the logo to be re-exported (OQ B-2). Default look: **keep the cream notebook look, swap the blue** (OQ B-1 assumption).

## Token table (`assets/css/tokens.css`)

Usage counts are `var(--name)` occurrences in `assets/css/**` (measured 2026-12-02).

| Token | Old | New | Uses | Where / why |
|---|---|---|---|---|
| `--brand` | `#2258D3` | **`#0059F5`** | 8 | Primary buttons, links, accents. White on it = 5.60 ✅ |
| `--brand-dark` | `#163B8E` | **`#0046C2`** | 2 | Button hover/active. White on it = 7.91 ✅ |
| `--brand-text` (new) | — | **`#0046C2`** | 0 → used for small blue text on `--paper-dark` and for links in body copy | `#0059F5` on `#E8E1CC` = 4.29 ❌; `#0046C2` on paper = 6.70 ✅ |
| `--rule-blue-strong` | `#2258D3` | **`#0059F5`** | 2 | The strong ruled line. Decorative |
| `--rule-blue` | `#7C93B8` | `#8FA6D6` (tint of new blue) | 6 | Paper ruling. Decorative (no text), ratio irrelevant. Optional: keep old if it looks fine |
| `--highlight` | `#6FA8FF` | `#6FA8FF` (keep) | 6 | Blue **on chalkboard**. 6.88 on chalk ✅. `#0059F5` on chalk = 2.96 ❌, so the brand blue must **never** be used for text on `--chalk` |
| `--chalk` | `#0E1E3B` | `#0B1C3F` (very slight shift toward the new blue) or keep | 7 | Dark sections. Keep unless screenshots look off |
| `--chalk-line` | `#26407A` | `#1E3F8A` | 2 | Decorative |
| `--paper`, `--paper-dark`, `--ink`, `--ink-soft`, `--ink-faint` | unchanged | unchanged | | Keeps the notebook look |
| `--stamp-red`, `--margin-red`, `--ok`, `--ok-bg` | unchanged | unchanged | | Not blue |

### Hardcoded colours outside tokens (move into tokens while here)

| File:line | Value | Action |
|---|---|---|
| `assets/css/pages/home.css:50`, `:56`, `assets/css/pages/match.css:23` | `#B9C3DE` | New token `--chalk-muted` (text on chalk; check ≥4.5 on `--chalk`) |
| `assets/css/components.css:93` | `#7A8499` | Token `--ink-muted` or reuse `--ink-faint` |
| `assets/css/components.css:97` | `#F7E4E1` / `#7A1F16` | Error box: tokens `--err-bg` / `--err-ink` |
| `assets/css/components.css:126`, `:132` | `#C7CCD8`, `#A3ABBD`, `#3A4358` | Footer greys: tokens |
| `assets/css/pages/admin-post.css:17`, `admin-inbox.css:9` | `#1d5434` | Use `--ok` |
| various | `#fff` | Use `--white` |

After this, **all colour lives in `tokens.css`** except the canvas (JS can't read CSS variables reliably when drawing off-screen; see below).

## Instagram card (`assets/js/board/card-canvas.js`)

Today: background `#1f2b6b` (navy), "TUTOR" in `#141c4d`, teal `#3a9a8f` code pill, label colour `#1f2b6b`.

| Element | Old | New | Check |
|---|---|---|---|
| Card background | `#1f2b6b` | `#0059F5` | — |
| "NO MEDIA FEE" (white, 34px bold) | `#fff` | `#fff` | 5.60 ✅ (also wording changes per ADR-0006: "TUTORS PAY NOTHING") |
| "TUTOR" (132px) | `#141c4d` | `#000000` (logo black) | 3.75 ✅ large text; `#141c4d` on new blue = 2.88 ❌ |
| "WANTED" (148px white) | `#fff` | `#fff` | ✅ |
| Code pill stroke/fill | teal `#3a9a8f` / `#f3f8f7` | `#0059F5` / `#EAF1FF` | blue text on `#EAF1FF` ≥4.5 (verify in build) |
| Labels inside white panel | `#1f2b6b` | `#0046C2` (`--brand-dark`) | on white 7.91 ✅ |

Implementation note (for the build session): put the card colours in **one exported constant object** at the top of `card-canvas.js` (`CARD_COLOURS`) with a comment pointing to `tokens.css`, so a future change is two files, both obvious. This is the honest answer to "is it a one-file change": **no, two files** (`tokens.css` + `card-canvas.js`), plus the logo image.

## UX flow

No new flows. Visual change only. Mock and live identical.

## Mock vs live behaviour

| | Mock | Live |
|---|---|---|
| Behaviour | Same CSS, same canvas | Same |
| Testing | Screenshots taken in mock mode (`localhost`) so data is stable | Spot-check after upload |

## Data model

None.

## Security / privacy

None. (Logo SVG, if supplied, must be sanitised: no scripts, no external references.)

## Performance

- Swapping the 124 KB logo PNG for an SVG (~2–5 KB) saves roughly 120 KB on **every first page view** (it is also the favicon). Largest single win on page weight. Depends on OQ B-2.
- No new fonts or images.

## Dependencies

- OQ B-1 (look), B-2 (logo file), B-5 (card wording). Nothing technical.

## Risks

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| `#0059F5` is more saturated than `#2258D3`; large blue areas may look loud on cream | Medium | Low | Use brand blue for accents and buttons, not big fills; review screenshots with owner |
| Someone later uses `--brand` for text on chalk | Medium | Medium (unreadable) | Comment in `tokens.css`; automated contrast test (TEST-PLAN P1-C3) |
| Logo PNG blue ≠ site blue until re-exported | High | Low | Re-export (OQ B-2) |

## Effort

**S** (0.5–1.5 days): token edits are minutes; the time goes to moving hardcoded colours into tokens, the canvas constants, screenshots and owner review.

## Phase

**Phase 1** (no backend needed).

## Rollback

`git revert` the colour commit, or restore the old values in `tokens.css` and `card-canvas.js` (old values are in the table above). Re-upload those two files. No data involved.

## Before/after screenshot test plan

1. Before any change, run the screenshot script (TEST-PLAN P1) in mock mode at **390×844** and **1280×800** for: `/`, `/posts/`, `/join/guardian/`, `/join/tutor/`, `/match/`, `/404.html`, `/admin/post/` (with a generated card), `/admin/inbox/`. Save to `docs/02-features/brand-colours/screenshots/before/`.
2. Apply the change. Re-run into `.../after/`.
3. Put pairs side by side in `screenshots/README.md` for owner review.
4. Export one generated Instagram card PNG before and after.

## Acceptance criteria (testable)

- [ ] `grep -rniE "#2258D3|#163B8E|#1f2b6b|#141c4d|#3a9a8f" assets/` returns nothing.
- [ ] `grep -rnoE "#[0-9a-fA-F]{3,8}" assets/css --include=*.css` finds hex values **only** in `assets/css/tokens.css`.
- [ ] Automated contrast check (axe-core via Playwright) reports **0 colour-contrast violations** on the 8 pages above at both viewports, in mock mode.
- [ ] Primary button computed background is `rgb(0, 89, 245)`.
- [ ] Generated Instagram card: sampled background pixel at (10,10) is `#0059F5` ±2 per channel.
- [ ] Owner has approved the before/after screenshots (recorded in this spec's status line).
