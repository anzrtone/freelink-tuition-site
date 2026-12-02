Status: Built (measurements as taken) · 2026-12-02

# R-004 Brand colour sampling and contrast

## Samples

| Source | Method | Result |
|---|---|---|
| Owner-supplied "FreeLink blue" swatch (image attached in chat, 9×41 px) | Dominant pixel colour, System.Drawing | **`#0059F5`** (≈80% of pixels; neighbours `#0158F5`, `#0057F6`) |
| `assets/img/freelink-logo.png` (1027×577) | Dominant colours, sampled grid | Black `#000000`, blue `#0267F3` / `#0168F5` (the planning prompt quotes ≈`#0068F0`) |
| Current site token `--brand` | `assets/css/tokens.css:25` | `#2258D3` |

The owner's swatch and the logo PNG differ slightly (`#0059F5` vs ≈`#0068F0`). Likely an export/compression difference. **We treat the owner's swatch as the source of truth** (ADR-0004). The logo file should be re-exported in `#0059F5` (OPEN-QUESTIONS B-2).

## Contrast ratios (WCAG 2.x formula, computed with a script)

AA needs 4.5:1 for normal text, 3:1 for large text (≥24px, or ≥18.66px bold) and for UI components.

| Foreground | Background | Ratio | AA normal | AA large / UI |
|---|---|---|---|---|
| `#FFFFFF` | `#0059F5` | 5.60 | ✅ | ✅ |
| `#0059F5` | `#F1ECDD` (paper) | 4.75 | ✅ (narrow) | ✅ |
| `#0059F5` | `#E8E1CC` (paper-dark) | **4.29** | ❌ | ✅ |
| `#0059F5` | `#FFFFFF` | 5.60 | ✅ | ✅ |
| `#0059F5` | `#E3EEE4` (ok-bg) | 4.70 | ✅ | ✅ |
| `#0059F5` | `#0E1E3B` (chalk) | **2.96** | ❌ | ❌ |
| `#0046C2` (proposed brand-dark) | `#F1ECDD` | 6.70 | ✅ | ✅ |
| `#FFFFFF` | `#0046C2` | 7.91 | ✅ | ✅ |
| `#000000` | `#0059F5` | 3.75 | ❌ | ✅ (large only) |
| `#141C4D` (card "TUTOR" text today) | `#0059F5` | **2.88** | ❌ | ❌ |
| `#6FA8FF` (highlight) | `#0E1E3B` | 6.88 | ✅ | ✅ |
| `#14243F` (ink) | `#F1ECDD` | 13.13 | ✅ | ✅ |
| `#C0392B` (stamp-red) | `#F1ECDD` | 4.61 | ✅ | ✅ |
| `#7C93B8` (rule-blue) | `#F1ECDD` | 2.65 | decorative only | ❌ (fine: it's paper ruling, not text) |
| For comparison: `#FFFFFF` on old `#2258D3` | | 6.17 | ✅ | ✅ |
| For comparison: `#0068F0` (logo) on paper | | **4.20** | ❌ | ✅ |

**Conclusion:** `#0059F5` works for buttons (white text) and for normal text on the main cream. Small blue text on `--paper-dark`, and any blue on the chalkboard, must use a darker or lighter variant. That is why the spec adds `--brand-text` and keeps `--highlight` for dark sections.

Script used (Node, inline): luminance per WCAG 2.x, ratio = (L1+0.05)/(L2+0.05).
