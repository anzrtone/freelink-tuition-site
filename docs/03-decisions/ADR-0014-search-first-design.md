Status: Agreed with owner (direction E picked and build asked for, 2026-12-05) · 2026-12-05 · Supersedes ADR-0004 · Related: R-005

# ADR-0014 Logo blue on white, "search first" page design

## Context
The owner said the cream notebook look "looks AI" and asked for a plain white base with the logo's blue (`#0267F3`) as the main blue, replacing navy everywhere. R-005 researched what makes sites look template-made, audited the site and mocked up ten directions. The owner picked direction E, "search first", as their "absolute favorite" and asked for it to be built on the real site.

## Options
| Option | Notes |
|---|---|
| Keep ADR-0004 (navy on cream, notebook) | Owner rejected it |
| B, C, D, F (other R-005 variations) | Shown; not picked |
| **E. Search first** | Every page opens with one plain question answered by real content; forms are fill-in-the-blanks sentences |

## Decision
**E**, as specified in R-005 section 5 and mocked up in `docs/06-research/design-mockups/e-*.html`:
- **Colours.** White `#fff` page, `#F4F6F9` soft grey, ink `#111418`, brand `#0267F3` (hover `#0252C4`), pale tint `#EAF1FE`. Red `#B33427` only on white and only for crosses and warnings; **never red on blue** (1.23:1). White on brand is 4.96, and brand on white is 4.96.
- **Type.** The system font (`system-ui`, Segoe UI, Roboto). Nothing to download. The self-hosted Space Grotesk, Inter and Caveat files stay in `assets/fonts/` but are no longer used by the site; Poppins stays for the Instagram card.
- **No notebook look.** No ruled paper, margins, handwriting, stamps, eyebrow dashes, icon-in-circle tiles or hard offset shadows.
- **Icons.** FreeLink's own line icons (`assets/js/lib/icons.js`), always inline with the word they name.
- **Dropdowns** are FreeLink’s own (`assets/js/lib/dropdown.js`) on top of the real select: blue, rounded, ticked, keyboard and screen-reader ready, a bottom sheet on phones. Choosing “Other” opens a text box whose words are sent. On blue buttons the WhatsApp mark is white, never the green logo.
- **Comparisons** are tables: the do-it-yourself column has red crosses in grey text, and the FreeLink column has blue ticks in a pale-blue band.
- **Post cards** keep the board card's structure and layout (memory rule), restyled: white, 1px border, soft shadow.
- **Header:** logo, five plain links, "Post a tuition", account. **Footer:** two plain lines.

## Consequences
- The token names in `tokens.css` stay, so account, admin and policy pages change colour without markup changes. `--chalk` (dark sections) becomes near-black ink, so the old light-on-dark pairs still pass.
- Home, Posts, Match, Studio, Headhunting, About, the two join forms and Login get new markup. Every form keeps the same field names, IDs and endpoint.
- The Instagram card (`assets/js/board/card-canvas.js`) still draws in navy; moving it to the logo blue is a follow-up.
- Closes OQ B-2 (the logo and brand blue now match).

## What we give up
The notebook identity and its handwritten accents. The site gets plainer on purpose: the content (posts, prices, examples) carries the page.
