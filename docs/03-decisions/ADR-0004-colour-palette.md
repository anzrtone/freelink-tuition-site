Status: Agreed with owner (cream look kept, OQ B-1 answered 2026-12-02); B-2 logo and B-6 accent still open · 2026-12-02 · Related: brand-colours SPEC, R-004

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

## Note (2026-12-03): white look tried and reverted

On 2026-12-02 the owner asked for a white base like the Instagram posts (commit 92e4ff7). On 2026-12-03 they asked to go back to the cream notebook look, so that commit was reverted. Pages built during the trial (Match prices, About, Policies) use a few extra token names (`--accent`, `--card-line`, `--card-bg`, `--card-shadow`, `--accent-tint`); `tokens.css` maps them to cream equivalents (accent = the red stamp). The decision above (option A) stands.
