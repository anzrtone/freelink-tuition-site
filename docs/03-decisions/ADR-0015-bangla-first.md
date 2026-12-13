Status: Agreed with owner (2026-12-05: "Bangla as the first language for all visitors"; plan and glossary approved 2026-12-06) · 2026-12-06 · Related: [glossary](../02-features/bangla/GLOSSARY.md), [translating runbook](../05-runbooks/translating.md)

# ADR-0015 Bangla first, English on request

## Context
Most parents read Bangla first, and the site exists to make finding a tutor easy for them. An earlier attempt (branch `feat/bangla`, its own ADR draft) added an English/Bangla switch that followed the phone's language. The pages were redesigned after that, so its translations are out of date, but its switch works.

## Decision
- **Bangla is the default for every visitor**, whatever the phone's language. `?lang=en` or the header's **EN** button (and the footer's English link) switch to English; the choice is remembered in the browser (`freelink-lang`). Admin pages are always English.
- **Same pages, dictionaries in JSON** (`assets/i18n/bn/common.json` plus one file per page), applied before the page shows (`assets/js/lang-boot.js` hides a Bangla page for up to 2.5 s until `assets/js/lib/i18n.js` has swapped the text). Engine brought over from `feat/bangla`.
- **Wording follows the glossary**: everyday Bangla, English only where parents already use it (Class 9, SSC, English medium, brand names).
- **What is sent stays English**: form values, field names, WhatsApp briefs to the team, Sheet and Supabase payloads.
- **English digits** in Bangla text; every text box turns Bangla digits typed on a phone (০১৭…) into 0–9 as they're typed.
- **Font**: the phone's own Bangla font (Noto Sans Bengali on Android, Nirmala UI on Windows, Kohinoor Bangla on Apple) with more line height. No font is downloaded yet.
- **Header**: the full menu row shows from 1200px (Bangla labels are longer); on phones the post button reads "পোস্ট করুন" and Menu is icon-only.

## Consequences
- Every English line added to a page needs its Bangla in that page's JSON, or it shows in English. `__i18nReport()` on localhost lists what's missing.
- Search engines see the English HTML (Bangla is applied in the browser). If Bangla search traffic matters, pre-rendered pages can be generated from the same JSON later.
- A native-speaker review is up to the owner (glossary answers, 2026-12-06). Policies stay English until the lawyer has reviewed them.
