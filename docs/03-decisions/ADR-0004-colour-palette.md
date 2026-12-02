Status: Agreed with owner, **revised 2026-12-02: white base replaces cream** (owner, with Instagram screenshots); B-2 logo still open; B-6 answered by the royal-blue accent · 2026-12-02 · Related: brand-colours SPEC, R-004

# ADR-0004 FreeLink blue is navy `#1B2A63`; keep the notebook look

## Context
The owner asked for the site to use "FreeLink blue" and supplied a swatch: **`#1B2A63`** (an earlier swatch, `#0059F5`, was withdrawn as the wrong blue). The Instagram card already uses ≈`#1f2b6b`; the site uses `#2258D3`; the logo uses a bright ≈`#0068F0`.

## Options
| Option | Contrast | Effort | Notes |
|---|---|---|---|
| **A. Navy as brand on the cream notebook look; chalkboard sections merged into navy; links underlined** | Navy on cream 11.41, white on navy 13.48. Navy vs ink 1.15 and vs chalk 1.23, hence merge + underline | S | Matches Instagram; minimal layout change |
| B. Navy brand, keep `--chalk #0E1E3B` separately | Same text contrast | S | Two near-identical dark navies on one page look like an error |
| C. Navy-heavy redesign (navy page backgrounds) | Fine with light text | L | Loses the notebook identity; only if owner chooses (B-1) |

## Decision
**A.** `--brand: #1B2A63`; hover goes **lighter** (`#2A3C85`); `--chalk` = brand navy; new `--brand-tint #EAEDF7` for chips; links underlined; accents are the red stamp (on cream only) and `#6FA8FF` (on navy). Instagram card background → `#1B2A63` and "TUTOR" → `#6FA8FF` (fixes today's 1.20:1 near-invisible text).

## Consequences
- Touches `tokens.css`, one link rule in `components.css`, and `card-canvas.js`; plus moving ~10 stray colours into tokens.
- **Red must never sit on navy** (2.48:1): automated contrast tests enforce it.
- The logo's bright blue no longer matches the brand colour (OQ B-2).

## What we give up
The brighter `#2258D3`, which stood out from body text. The site gets darker and calmer; "pop" now comes from the red stamp, the light blue on navy, or an optional warm accent (B-6).

## Revision (2026-12-02): white base instead of cream

The owner sent screenshots of the FreeLink Instagram grid ("TUTOR WANTED" navy cards with white panels; "WE'RE HIRING." posts on white with navy and royal-blue type) and asked: *integrate more of this white look instead of creme*.

**Changed**
- Page background `--paper` `#F1ECDD` → **`#FFFFFF`**; soft surface `--paper-dark` → **`#F4F6FB`** (filters, inputs).
- Cards are white with a light border `--card-line #D6DCE9`, a soft navy shadow, and rounder corners (14–16px), like the Instagram panels. Inputs keep their dark borders (they need 3:1 against white).
- New accent **`--accent #1F4AE0`** (royal blue from the hiring posts; 6.74 on white, 6.24 on the surface). It replaces the red stamp as the decorative accent: eyebrow dash, nav numbers, handwritten words, stat numbers, focus ring.
- Red `--stamp-red` is now only for errors, the "agencies take a cut" strike-through, and the MATCHED stamp.
- Headings switch to **Poppins** (already self-hosted for the Instagram card), with `h1` at weight 800, to match the posts' heavy type.
- The notebook ruling and red margin line are gone. The `.ruled` and `.margined` classes stay as harmless hooks.

**Unchanged**
- Navy `#1B2A63` is still the brand colour, used for buttons, dark sections and the footer. Light text on navy, and `#6FA8FF` as the accent on navy.
- The handwritten Caveat words (now blue). Easy to drop later if the owner wants it fully clean.

**Checked**
- Automated contrast check: 0 failures on all 8 pages at 390px and at 1280px.
- No horizontal scroll at either width.
