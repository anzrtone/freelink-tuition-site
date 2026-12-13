Status: Agreed with owner: direction E built on the site (ADR-0014) · 2026-12-05 · Related: ADR-0014, ADR-0004 (superseded), brand-colours SPEC, R-003, R-004

# R-005 Why the site reads as AI-made, and the directions that don’t

The owner's verdict: the colours and some of the vibe are right, but the design language looks AI-generated. This note collects outside research on what causes that look, audits the current site against it, and proposes mockup directions (three at first; the owner scrapped A). **No live page has been changed.** Mockups: [`design-mockups/`](design-mockups/index.html) (open through the dev server, e.g. `http://localhost:8000/docs/06-research/design-mockups/`). Screenshots: [`design-mockups/screens/`](design-mockups/screens/).

## 1. Research: what makes a site look AI- or template-made

Most of these sources are design blogs, agency posts and community rule lists, not formal studies. They agree with each other closely, which is the useful signal.

**Why it happens.** Models and starter kits produce the average of what they were trained on, so unconstrained output converges on the same few choices ([DEV: "Why every AI-built website looks the same"](https://dev.to/alanwest/why-every-ai-built-website-looks-the-same-blame-tailwinds-indigo-500-3h2p); [Vandelay Design](https://www.vandelaydesign.com/?p=61673); [21st.dev](https://21st.dev/blog/website-not-look-ai-generated)). A newer study reported by [Gigazine](https://www.gigazine.net/gsc_news/en/20260423-design-slop) warns that these patterns are heuristics, not proof of AI use. The point is that people *read* them as AI.

**The recurring tells** (each named by several sources):

| Tell | Sources |
|---|---|
| Centred or formula hero: big headline, sub-line, two buttons, a decorative object on the right | [925 Studios](https://www.925studios.co/blog/ai-slop-design-tells), [Laith ban list](https://github.com/Laith0003/ux-skill/wiki/Anti-AI-slop-ban-list), [DEV: fix the AI look](https://dev.to/alanwest/how-to-fix-the-ai-generated-look-in-your-frontend-1ahh) |
| Fixed page formula: hero, features grid, social proof, pricing, FAQ, footer | DEV: fix the AI look |
| "3 equal cards in a row", each with an icon on top | 925 Studios, Laith, [Utsubo](https://www.utsubo.com/blog/built-with-ai-trust-signals-2026), DEV |
| Interchangeable line icons, often in a circle, leading every feature | 925 Studios ("thin, interchangeable line icons"), Utsubo, Laith |
| Round stat numbers ("10,000+ users") instead of specific ones | Laith ("Round numbers everywhere"), DEV (use one concrete number) |
| Numbering (01/02/03) where order doesn't matter | Laith ("Use numbers only when order matters") |
| Decorative floating shapes, emoji or stickers as decoration | Laith, Utsubo |
| Uppercase eyebrow label above every section heading | Laith (limit to short labels) |
| Same radius, same border, same shadow on everything | DEV ("rounded-2xl shadow-lg p-6") |
| Generic fade-up on scroll for every block | Utsubo |
| Inter (or one sans) for everything | Utsubo ("Inter Everywhere, and Nothing Else"), DEV, [frontend-design skill gist](https://gist.github.com/edxeth/c9669f46a04687375fd9150c4874286e) |
| Purple/indigo gradients | All of the above. *Not our problem*: our palette is navy, cream, red. |
| Weightless copy rhythm: "X. Y. Z." triplets, filler verbs, throat-clearing intros, em-dashes everywhere | 925 Studios, Utsubo, Laith |
| No real proof: no real photos, names, screenshots or specific numbers | Utsubo ("No Real Proof") |

**Hard offset shadows (neo-brutalism).** Our hover lifts with a `4px 4px 0` solid shadow are the signature of neo-brutalism, which [NN/g](https://www.nngroup.com/articles/neobrutalism/) describes and which [UX Collective](https://uxdesign.cc/neo-brutalism-breaking-rules-loudly-28a8d815fb5d) and [SVGator](https://www.svgator.com/blog/what-is-neubrutalism/) say has hardened into its own formula.

**What reads as authentic instead:**
- **Real photos of real people.** NN/g eye-tracking: users ignore stock and decorative images and study photos of real staff and products ([NN/g, "Photos as web content"](https://www.nngroup.com/articles/photos-as-web-content/)). Utsubo makes the same point for 2026.
- **Specific numbers and named things** (a real post code, a real area, "Tk 9,000", "5 h ago") instead of "500+".
- **Hierarchy over symmetry**: one big thing and two small ones, uneven columns, content that doesn't fit a neat triptych (925 Studios, Laith).
- **One deliberate type pairing**, e.g. a distinctive display face with a plain body face (Utsubo, DEV, frontend-design skill).
- **Restraint**: one accent, one radius, decoration only where it carries meaning (Laith: "embed shapes meaningfully or remove them").
- **Local references taken from real objects**, not generic "hand-drawn" stock. For Bangladesh: the exercise-book (khata) cover label (tried as direction A and rejected by the owner), the newspaper "গৃহশিক্ষক চাই" (tutor wanted) small ads, rickshaw-art lettering and colour ([CS Monitor on Dhaka rickshaw art](https://www.csmonitor.com/Arts-Culture/2024/0606/bangladesh-dhaka-rickshaws-art); [Aramco World, "Transports of delight"](https://archive.aramcoworld.com/issue/199401/transports.of.delight-ricksha.art.of.bangladesh.htm); Dutt & Williams, *Moving Pictures: The Rickshaw Art of Bangladesh*, 2010).

## 2. Audit: what on the current site trips these wires

Severity: **H** = a strong "template" signal, seen across several pages. **M** = noticeable. **L** = minor.

### Shared (every page)

| # | Element | Where | Why it reads as generated | Sev |
|---|---|---|---|---|
| S1 | Numbered nav tabs "01 Home … 08 Contact" | `site-header.js` `LINKS`, `components.css` `nav.pages a .num` | Numbering with no meaning (Laith); 8 boxed tabs look like a UI kit | H |
| S2 | Rotated "For tutors / For guardians / For businesses" stickers over the tabs | `components.css` `nav.pages .nav-aud` (desktop block at the end) | Decorative sticker, slightly rotated, hard shadow: the "hand-made" cliché | H |
| S3 | "Tutors pay 0%" pill next to the logo | `components.css` `.tag`, `.brand .tag` | Pill badge in the header | M |
| S4 | Uppercase eyebrow with a red dash above **every** heading ("The exercise", "On the board", "Turn the page") | `base.css` `.eyebrow`, `.eyebrow::before`; 26 uses on the 5 service pages | Same label formula on every section; the metaphor names don't say anything | H |
| S5 | Hard offset shadow on hover (`translate(-2px,-2px)` + `4px 4px 0`) | `components.css` `.btn-primary:hover`, `.btn-ghost:hover`; `services.css` `.aud:hover`, `.gain`, `.pkg.star`, `.hh-card`, `.brief-form`, `.quote-band`; `about.css` `.value:hover`, `.contact-tile:hover`, `.rev:hover` | Neo-brutalism signature, used on nearly every box | H |
| S6 | 1.5px ink border + rounded corners on every box | `components.css` `.card`; `home.css` `.exercise`, `.grade`; most page CSS | Everything is the same bordered rounded card | H |
| S7 | Fade-up reveal on every section block | `base.css` `.reveal-on .reveal`; `class="reveal"` across pages | Generic scroll animation (Utsubo) | M |
| S8 | Caveat handwriting as an accent in headlines ("we don't", "for students.", "All ours.", "Just call us.") | `base.css` `.hand`; `home.css` `.corrected`; 12+ uses on service pages | The same "tidy headline + scrawled second half" move on every page | H |
| S9 | Ruled lines + red margin as a page background | `base.css` `.ruled`, `.ruled.margined` | Texture as decoration rather than as a real object | M |
| S10 | Footer: 4 even columns, icon list | `components.css` `.foot-grid`, `.foot-ico` | Standard template footer | L |

### Home (`index.html`, `assets/css/pages/home.css`)

| # | Element | Selector | Why | Sev |
|---|---|---|---|---|
| H1 | Hero formula: eyebrow, struck-out line + handwritten correction, lede, two buttons, tick note, decorative object right | `.hero-grid`, `h1.headline .strike/.corrected`, `.hero-note` | Exactly the formula hero, dressed as a notebook | H |
| H2 | Animated circular "0%" rubber stamp | `.stamp`, `@keyframes stampIn` | Decorative object in the hero slot | M |
| H3 | Four stat boxes "500+ / 100+ / 15+ / 20+" | `.grade-row`, `.grade` | Round "+" numbers, equal boxes (Laith). Also unverifiable | H |
| H4 | "Q1. Q2. Q3." in three equal cards, each with a handwritten ✓ in the corner | `.exercises`, `.exercise`, `.exercise::after` | Three-card row + decorative tick on every card | H |
| H5 | Six-item checklist on navy with green ticks in glowing circles | `.checklist`, `.check-item .mark` | Icon-in-circle feature grid; generic titles ("Flexible scheduling", "Quality tutors") | H |
| H6 | Copy rhythm: "Three steps, no shortcuts skipped", "Turn the page", "Ready to get started" | `index.html` section heads | Stock headline rhythm | M |
| H7 | Posts teaser section has no posts in it, only a button | `#posts` | The best real proof (live posts) isn't shown | M |
| H8 | Two equal join cards with pill labels | `.join-grid`, `.join-card`, `.tab-label` | Pair of equal cards + pill badge | L |

### Match (`match/index.html`, `assets/css/pages/match.css`)
- `.ico-badge` (navy circle with icon) on each of 4 equal promise tiles, lines 100–103. **H**
- `.stamp-24` round "3 in 24h" stamp. **M** (same move as H2)
- Hero `h1` with `.hand` second half, line 50. **M** (S8)
- `.steps .qnum` handwritten step numbers. **L**

### Studio (`studio/index.html`, `assets/css/pages/services.css`)
- Hero collage of three rotated fake Instagram cards `.ig-1/.ig-2/.ig-3` with gradient avatar dots `.ig-top i` and a yellow burst `.ig-burst`, plus a handwritten `.stack-label`. **H**: fake screenshots, decorative rotation, the only gradient on the site.
- Six `.aud` tiles with `.ico-badge`, lines 145–156, and three "Our speciality" `.spec-tag` stickers. **H**
- `.gain` / `.pkg.star` / `.aud-wide` navy boxes with red hard shadows. **M**
- `.hand` in 4 headings. **M**

### Headhunting (`headhunting/index.html`, `services.css`)
- `.hh-card` sample candidate cards with `.hh-checks` green pills and a `.pay-stamp` round stamp. **M** (the content is good; the dressing is the template)
- Four role tiles with `.ico-badge`, lines 178–181; three promise tiles with `.ico-badge`, lines 241–243; three more in the form aside, lines 256–258. **H**
- Pill tab switcher `.hh-tabs`. **L**

### Posts (`posts/index.html`, `posts.css`)
- The board itself is the most authentic thing on the site: real codes, areas, pay. Keep it as the core.
- `h1` with `.hand` ("tutors pay nothing."), line 21. **L**
- Success dialog `.dlg .success .big` in handwriting. **L**

### About (`about/index.html`, `about.css`)
- `.ab-hero h1 .hand` rotated −2°. **M**
- `.value` tiles with `.ico-badge` and hard-shadow hover, lines 82–97. **H**
- `.zero-stamp` (a third round stamp). **M**
- `.contact-tile` with `.ico-badge`, lines 151–159. **M**
- `.mission-quote em` highlighter gradient. **L**

**The pattern in one line:** each element on its own is fine, but the same five moves (eyebrow, handwritten half-headline, round stamp, icon-in-circle tiles, hard-shadow hover) repeat on every page, and none of them carries information. That repetition is what reads as generated.

## 3. Directions

### Palette change (owner, 2026-12-05)
After the first round the owner asked for **the logo's blue as the one blue everywhere, instead of navy**, and **a plain white base instead of the cream ("the tan looks AI")**. The mockups now use:

| Token | Was | Now | Contrast |
|---|---|---|---|
| `--brand` | navy `#1B2A63` | **logo blue `#0267F3`** (sampled from the most common pixels of `assets/img/freelink-logo.png`) | on white 4.96, white on it 4.96 (AA) |
| `--brand-hover` | `#2A3C85` | `#0252C4` | on white 6.35 |
| `--paper` | cream `#F1ECDD` | white `#FFFFFF` | |
| `--paper-dark` | `#E8E1CC` | cool grey `#F4F6F9` | |
| `--ink` | `#14243F` | near-black `#111418` | 15+ on white |
| `--stamp-red` | `#B33427` | unchanged | on white 6.11. **Never on blue (1.23).** |

The real logo (`assets/img/freelink-logo.png`, unchanged; cropped in CSS because the PNG has wide transparent padding) is in every mockup header, and the WhatsApp icon from `assets/img/brand/`. With the logo blue as brand, the logo and the site finally match, which closes OQ B-2 in ADR-0004. On blue sections only white text passes, so muted text on blue is gone.

**This reverses ADR-0004 (navy on cream).** The live site still uses navy and cream. Changing it means a new ADR superseding ADR-0004, new `tokens.css` values, and re-running the contrast tests (the "no red on navy" rule becomes "no red on blue"). That happens together with the chosen direction, not before.

Both remaining directions keep **stamp red `#B33427`** and the contrast rules above. They use only fonts already in `assets/fonts/` plus system fonts (Georgia, Nirmala UI for Bangla), so **nothing was downloaded**. Each mockup shows the header, the home hero and one feature section, at phone (390px) and desktop (1280px).

### A · Khata: scrapped (owner, 2026-12-05)
The exercise-book cover idea is dropped: the owner called it "silly", and it showed a tuition post in a made-up format. The mockup and its screenshots were deleted.

### Rule: a tuition post keeps the listing card's structure and layout
Anywhere a tuition post appears, it keeps the **structure and layout** of the board's listing card (`cardHtml()` in `assets/js/pages/posts.js`, `.ticket` in `assets/css/pages/posts.css`): code chip, title and FreeLink wordmark on line one; area line and pay on line two; status pill, interest count and age, and "I'm interested" on line three; when open, the curriculum line, subject chips, the Area/Days/Tutor/Posted list and the freelinktuition.com + "Share link" footer. **Its look (fonts, corners, borders, button and pill shapes, colours) follows the page's design** (owner clarification, 2026-12-05: keeping the board's look unchanged inside a different design "looks awkward"). In the mockups, `design-mockups/mock-cards.js` renders the card from the site's mock posts and each page sets `--c-*` variables in `mock.css` for its card look.

### B · Front page (the newspaper layout; was "Classifieds")
[mockup](design-mockups/b-classifieds.html) · [desktop](design-mockups/screens/b-classifieds-desktop.png) · [phone](design-mockups/screens/b-classifieds-phone.png)

Borrows from Bangladeshi newspaper small ads: a masthead with the date in English and Bangla, serif headlines, hairline rules, a two-column lead, and the newest posts in the side column **as real listing cards** (FL-0150 open, FL-0149 and FL-0148 collapsed). "Why FreeLink" becomes a money ledger (what a Tk 9,000 tuition pays the tutor in month one, with the 40–70% media-fee range from R-003) plus a slot for a real tutor quote, instead of six icon tiles.
- The most distinctive, and it puts real posts in the hero.
- Needs a proper serif to look its best (Georgia is a stand-in). Candidates to self-host, **only with the owner's OK to download**: Source Serif 4, Fraunces, or Noto Serif Bengali for the Bangla.

### C · Plain and real (no decoration, people and numbers first)
[mockup](design-mockups/c-plain-real.html) · [desktop](design-mockups/screens/c-plain-real-desktop.png) · [phone](design-mockups/screens/c-plain-real-phone.png)

Strips every ornament. A big plain sentence, one real phone photo of a real tutor (placeholder frame for now), a live strip from the board (7 open posts, newest 5 h ago, top pay Tk 12,000, all from the mock data), and the Match section as an uneven layout: price and promise on the left, an example shortlist on the right. The nav is grouped by audience (Parents, Tutors, Posts, Businesses) with WhatsApp visible.
- Closest to how real studios avoid the AI look; ages best.
- Depends on real photos and real quotes. Without them it looks empty. Least "vibe".

### Before → after (applies to whichever direction is picked)

| Before (today) | After | Why |
|---|---|---|
| 8 numbered boxed tabs + rotated "For …" stickers | Plain text nav, grouped by audience, one underline for the current page | Numbers meant nothing; stickers are decoration |
| Eyebrow + red dash on every section | Eyebrow only where it adds a fact (a price, a code), or none | Removes the most repeated template move |
| Handwritten second half in most headlines | Caveat dropped | A habit, not a meaning |
| Round stamps (0%, 3-in-24h, Pay on hire, zero-stamp) | The fact stated plainly, or shown in context (the ledger) | Same claim, carried by real numbers |
| "500+ tutors, 100+ students…" | Live, specific counts from the board ("7 open posts, newest 5 h ago") | Round "+" numbers are a top tell and unverifiable |
| Three or more equal cards with icon-in-circle | Lists, ledgers, uneven two-column layouts; icons only where they help scanning | The single most-cited AI pattern |
| Hard offset shadow on every hover | Colour or underline change on hover; no shadow | Neo-brutalism signature |
| Fade-up on every block | No scroll animation, or one on the hero only | Generic motion |
| Fake rotated Instagram cards (Studio) | Real reels/screenshots once there are clients, or a single plain example | Fake screenshots read as fake |
| Generic headings ("Ready to get started", "Quality tutors") | Specific ones ("How a post becomes a tutor", "Three checked tutors by tomorrow") | Copy rhythm |
| No people | Real tutor photos with name, university and area (with consent) | NN/g: real people get looked at, stock gets ignored |

## 4. Round 3: more variations and experimental directions (2026-12-05)
The owner still found B and C "way too AI" and asked for more variations and some experimental ones that "change up the whole game". Diagnosis: B and C changed the styling but kept the formula (headline, sub-line, two buttons, then a feature block). This round changes the **structure of the page itself**. They also move away from Space Grotesk and Inter for page text (both are on the "AI default" lists) and use system fonts as stand-ins: Segoe UI, Georgia, Bahnschrift, Nirmala UI. Proper self-hosted versions need the owner's OK to download.

All open from [`design-mockups/index.html`](design-mockups/index.html); screenshots in `design-mockups/screens/<name>-desktop.png` / `-phone.png`.

| | Direction | Idea | What it replaces | Risk |
|---|---|---|---|---|
| D | Board first | No hero. One sentence, real filters, then the posts: the home page is the board | The brochure home page | Feels like a tool; less room to explain Match, Studio and Headhunting |
| E | Search first | One question ("What does your child need, and where?") answered with real posts; the post form is a fill-in-the-blanks sentence | Hero + "how it works" | The search has to work well with few posts |
| F | The letter | A short signed letter from the founders in book type, with a post card in it and a plain price table | Hero + feature cards | Only works with the founders' real story and names (the text in the mockup is a placeholder) |
| G | The conversation | The home page is a chat steered by tap-answers; posts appear inside it as cards; desktop adds the live board beside it | The whole page formula | Can feel gimmicky; must not look like a fake WhatsApp |
| H | Bangla poster | Bangla first and huge, like a printed hoarding: giant ০%, full-bleed blue, condensed type, a sideways row of cards | English-first, small type | Bangla copy needs a native check; Bahnschrift is Windows-only (stand-in) |
| I | The calculator | No slogan: a working pay calculator (slider, 40–70% media fee from R-003), then real posts at that pay | Slogan + stats | Speaks mainly to tutors; parents need a second path |
| J | The area index | A big typographic index of neighbourhoods with live counts; tap one and its posts open beside it | Hero + filters | Thin when there are few posts per area; on phones the posts appear below the list |

All directions so far: B Front page, C Plain and real (variations from round 2), D–F (variations), G–J (experimental). A was scrapped.

## 5. Owner's pick: direction E, all main pages (2026-12-05)
The owner called E (search first) "my absolute favorite" and asked for previews of all the main pages. They are in `design-mockups/e-*.html`, sharing `e-site.css` (styles) and `e-shell.js` (header and footer), with screenshots in `design-mockups/screens/e/`.

**The design language, written down so the build can follow it:**
- Every page opens with **one plain question** (“What can you teach, and where?”, “Who do you need to hire?”) and answers it straight away with real content: posts, an example shortlist, prices.
- **Forms are fill-in-the-blanks sentences** (“My child is in Class 9, studying English Medium…”) on a pale-blue band; extra fields follow as plain label rows.
- **Plain question headings** for sections (“What does it cost?”, “How does it work?”), answered with lists, tables or numbered steps (numbers only where order matters). No icon tiles, eyebrows, stamps or hard shadows.
- The **parent / tutor switch** (black segmented control) on the pages where both sides apply.
- **System font**, white, logo blue `#0267F3`, near-black ink; red only for the "Tk 0" facts.
- Post cards keep the board card's structure in E's style (white, 1px border, soft shadow, 10px corners, 4px pills); the post-a-tuition page previews the card live.
- **Footer**: two plain lines (contact, then links), not a four-column grid.

| Page | Opening question | Content kept from the live page |
|---|---|---|
| Home | What does your child need, and where? | Board, post form, Match line |
| Posts | What can you teach, and where? | All posts, filters, 40–70% media-fee line, Match banner |
| Match | Rather not sort through replies? | Shortlist example, Tk 300/400/500, refund rule, comparison, steps, FAQ |
| Studio | What do you sell, and who should see it? | Services, specialities, 4 steps, "half to start", free first idea |
| Headhunting | Who do you need to hire? | Shortlist example, comparison, 5 steps, 60-day replacement, confidentiality |
| About | Who runs FreeLink, and why don’t tutors pay? | First-month example, four promises, contact (team photos are placeholders) |
| Post a tuition | Tell us what your child needs. | All guardian form fields, age check, consent |
| Become a tutor | What do you teach, and where? | All tutor form fields, age check, consent |
| Log in | What’s your email? | Code login, Google, audience list |

**Icons (owner: "needs more relevant iconography", 2026-12-05).** E now uses FreeLink's own icon set: the 43 inline line icons already on the live Match, Studio, About and Headhunting pages (24px grid, 1.8 stroke, round ends), plus three drawn in the same style (filter, laptop for online, user). Nothing was downloaded. They live in `design-mockups/e-icons.js`; the styles are `.i` in `e-site.css`. The rule that keeps them from reading as generated: **an icon always sits inline with the word it names and is never decoration on its own.** No circles, no tiles, no icon above a heading.
- Search boxes and sentence blanks get a meaning per value: book for subject, pin for area, school/cap for class, calendar for days, phone for "your number". Pay has no icon (owner removed the money icon); the "Tk" says it. Search values become small tinted tokens.
- The parent / tutor switch has home and graduation-cap icons, and the header's "Post a tuition" link has a pen.
- Steps and "what we do" rows get an icon beside the title that names the action: WhatsApp chat, camera, script, mic, scissors for editing, send, brief, search, pen for the test, lock for confidential.
- Comparison tables (Match, Headhunting): the do-it-yourself column has red crosses in soft grey text, and the FreeLink column sits in a pale-blue band under a solid blue header, with blue ticks.
- Studio leads with the live page's line "We get on camera. You get the customers." and its copy says plainly that FreeLink markets the business to win it customers.
- prices by class (school / book / cap), result lines (cap) and "checked" badges (tick) also get icons.
- Post cards keep their structure. On E pages only, the place line gets a pin, the detail list gets pin / calendar / person / clock, and the interested count gets a people icon.
- Footer and contact rows get WhatsApp, mail and pin.

**Before building:** a new ADR to supersede ADR-0004 (logo blue on white), the font decision (system font as in the mockups, or a self-hosted face with the owner's OK to download), and real team photos for About.

## Open questions for the owner
- **OQ D-1** Which direction (B–J), or which mix? Experimental ones can also be single sections inside a calmer page (e.g. I's calculator on the tutors page, J's area index on Posts).
- **OQ D-2** Which parts of today's vibe must stay? Candidates: the ruled paper, the red margin line, Caveat handwriting, the rubber stamps, the "notebook tab" nav, the solid-colour (now blue) sections. (Cream is decided: it goes.)
- **OQ D-3** Can we get real photos (tutors teaching, the team) and 2–3 real tutor or parent quotes with names? C depends on it; A and B are better with it.
- **OQ D-4** OK to download a serif (and a Bangla face) for B, or a replacement display face generally? Nothing is downloaded until you say so.
- **OQ D-5** The home stats (500+ tutors, 100+ students, 15+ subjects, 20+ areas): are these real? If not, they should go whichever direction is picked.
