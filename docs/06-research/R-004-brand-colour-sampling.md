Status: Built (measurements as taken) · 2026-12-02 · Revised the same day after the owner corrected the swatch

# R-004 Brand colour sampling and contrast

## Samples

| Source | Method | Result |
|---|---|---|
| **Owner's corrected "FreeLink blue" swatch** (second image in chat, 63×62 px) | Every pixel counted, System.Drawing | **`#1B2A63`** (one flat colour, 100% of pixels) |
| ~~Owner's first swatch~~ (withdrawn: "wrong blue") | Dominant pixel | `#0059F5`. **Not used** |
| `assets/img/freelink-logo.png` (1027×577) | Sampled grid | Black `#000000` + bright blue ≈`#0068F0` |
| Instagram card background today | `assets/js/board/card-canvas.js:22` | `#1f2b6b`, already almost the same navy |
| Current site token `--brand` | `assets/css/tokens.css:25` | `#2258D3` |
| Current site `--ink` / `--chalk` | `tokens.css:22`, `:31` | `#14243F` / `#0E1E3B` |

**FreeLink blue = `#1B2A63`** (deep navy). The social card already uses it (≈`#1f2b6b`), so the site is being brought in line with the Instagram identity. **The logo's bright blue (`#0068F0`) is a different colour.** Whether the logo changes to navy, or keeps bright blue as a second brand colour, is an owner question (OQ B-2).

## Contrast ratios (WCAG 2.x formula, computed with a script)

AA needs 4.5:1 for normal text, 3:1 for large text (≥24px, or ≥18.66px bold) and for UI components.

### Navy on light backgrounds: all pass easily

| Foreground | Background | Ratio | AA normal |
|---|---|---|---|
| `#FFFFFF` | `#1B2A63` | 13.48 | ✅ |
| `#1B2A63` | `#F1ECDD` (paper) | 11.41 | ✅ |
| `#1B2A63` | `#E8E1CC` (paper-dark) | 10.32 | ✅ |
| `#1B2A63` | `#FFFFFF` | 13.48 | ✅ |
| `#1B2A63` | `#E3EEE4` (ok-bg) | 11.31 | ✅ |
| `#1B2A63` | `#EAEDF7` (proposed pale navy tint) | 11.52 | ✅ |
| `#FFFFFF` | `#2A3C85` (proposed hover, lighter navy) | 10.08 | ✅ |
| `#2A3C85` | `#F1ECDD` | 8.53 | ✅ |

### Light colours on navy (for dark sections and the Instagram card)

| Foreground | Background | Ratio | AA normal | AA large |
|---|---|---|---|---|
| `#ECEFF6` (chalk-text) | `#1B2A63` | 11.71 | ✅ | ✅ |
| `#B9C3DE` (muted chalk text) | `#1B2A63` | 7.65 | ✅ | ✅ |
| `#6FA8FF` (highlight) | `#1B2A63` | 5.60 | ✅ | ✅ |
| `#F5B800` (example warm accent, not in the palette) | `#1B2A63` | 7.53 | ✅ | ✅ |
| `#3A9A8F` (card teal today) | `#1B2A63` | 3.98 | ❌ | ✅ |
| `#C0392B` (stamp-red) | `#1B2A63` | **2.48** | ❌ | ❌ |
| `#000000` | `#1B2A63` | **1.56** | ❌ | ❌ |
| `#141C4D` (card "TUTOR" today) | `#1B2A63` | **1.20** | ❌ | ❌ |

### Navy against the existing dark colours: problem

| Pair | Ratio | Meaning |
|---|---|---|
| `#1B2A63` vs `#14243F` (ink, body text) | **1.15** | The brand colour and body text look almost the same. Links can't be told apart by colour alone |
| `#1B2A63` vs `#0E1E3B` (chalk, dark sections) | **1.23** | Two nearly identical dark navies on one page look like a mistake |

## Conclusions

1. `#1B2A63` is excellent for buttons, headings, chips and text on every light background. No extra "text-safe" variant is needed.
2. Because it is nearly the same as `--ink` and `--chalk`, **merge rather than add**: dark sections become `#1B2A63`, and links get an underline (they can't rely on colour).
3. On navy, use white, `#ECEFF6`, `#B9C3DE` or `#6FA8FF`. **Never put red or black on navy.**
4. **Existing bug:** the Instagram card's "TUTOR" (`#141c4d` on `#1f2b6b`) is 1.20:1, practically invisible. Fix whatever palette is chosen.
5. A navy-only palette has little "pop". The red stamp (`#C0392B` on cream 4.61 ✅) remains the accent on light backgrounds; `#6FA8FF` is the accent on navy. A warm accent (e.g. a yellow) is an owner choice, not assumed (OQ B-6).

Script used (Node, inline): luminance per WCAG 2.x, ratio = (L1+0.05)/(L2+0.05).
