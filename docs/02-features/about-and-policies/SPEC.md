Status: Built on `feat/phase-1` (policies are drafts: noindex + Draft banner) · 2026-12-02 · **All policy text produced from this spec is DRAFT and not legal advice. Nothing is published until owner sign-off and lawyer review (OQ L-1).**

Decision records: [ADR-0006 fee-model wording](../../03-decisions/ADR-0006-fee-model-wording.md), [ADR-0010 sensitive data](../../03-decisions/ADR-0010-sensitive-data-collection.md)

# About us, mission, policies and how we earn

## Goal

1. Tell people who FreeLink is and why it exists ("by students, for students").
2. Publish the policies a site that collects phone numbers (and, today, NID numbers and home addresses) must have.
3. Explain **honestly** how FreeLink makes money, and fix every claim on the site that the money model contradicts.

## The claims conflict (must fix first)

The site promises absolutes that FreeLink Match breaks:

- "No fee, ever." (guardian page, home "how it works")
- "Free to join. Free to browse. Always zero commission."
- "0% · Commission, ever"
- "No fee now, no fee later." (interest dialog, said to tutors: true for tutors)

…while `/match/` says parents pay **Tk 300–500**. A guardian who reads "No fee, ever" and then is asked for Tk 500 has been misled. This also exposes FreeLink to consumer-protection complaints (OQ L-6).

**What is actually true** (assuming OQ M-1 answers "Match charges parents; tutors never pay"):

1. Tutors never pay FreeLink anything. No commission, no media fee, no cut of their salary. ✅ absolute, keep it loud.
2. Guardians can register and get a post on the board for free. ✅
3. Guardians can **optionally** pay a one-time Tk 300–500 for FreeLink Match. ⚠️ must be said wherever "free" is said to guardians.
4. FreeLink also earns from marketing services (FreeLink Studio) and, later, recruitment (FreeLink Headhunting). Those are separate customers and never touch tutors' pay.

Rule (ADR-0006): **"0%" and "never pay" are only ever said about tutors.** Guardian-facing "free" is always qualified with "to post" and paired with the Match price when Match is mentioned on the same page.

## Every existing string that must change

Found with `grep -rniE "commission|no fee|free to|0%|fee, ever|media fee|never pay|pay nothing"` on 2026-12-02.

| # | File:line | Current | Proposed | Why |
|---|---|---|---|---|
| 1 | `index.html:6` (`<title>`) | FreeLink Tuition — Zero Commission Tutor Matching in Bangladesh | FreeLink Tuition — Tutor matching in Bangladesh. Tutors pay nothing. | "Zero commission" is ambiguous for guardians |
| 2 | `index.html:7` (meta description) | …No media fee, no commission, no middleman taking a cut. | …Tutors pay no media fee and no commission. Guardians post for free. | Scopes the claim |
| 3 | `index.html:32` (hero lede) | No media fee, no commission, no middleman taking a cut. You talk to your tutor. Your tutor keeps… | Tutors pay no media fee and no commission, so they keep every taka. Guardians post for free, or let a FreeLink matcher shortlist for a one-time fee. | Adds the truthful guardian line |
| 4 | `index.html:37` | Free to join. Free to browse. Always zero commission. | Free to join. Free to browse. Tutors never pay. | |
| 5 | `index.html:42-43` | **0%** · Commission, ever | **0%** · Taken from tutors, ever | Keeps the big number, makes it true |
| 6 | `index.html:91` | Zero media fee · Student tutors keep 100 percent… No commission, no hidden cut. | (keep; it is about tutors) add "from tutors" after "No commission" | Already tutor-scoped |
| 7 | `index.html:92` | Free to join · …completely free for guardians and tutors alike. | Free to join · Creating a profile and browsing is free for guardians and tutors. FreeLink Match is an optional paid extra for guardians. | Truthful |
| 8 | `index.html:123` and `join/guardian/index.html:7`, `:24` | Search by subject, area, and budget, then reach out directly. No fee, ever. | Tell us what you need and we post it for free. Want us to shortlist? Try FreeLink Match. | "No fee, ever" is false for Match users. Also "search… reach out directly" doesn't describe the real flow (FreeLink posts, tutors apply) |
| 9 | `posts/index.html:21` | Open tuitions. *no media fee.* | Open tuitions. *tutors pay nothing.* | Tutor-facing board, keep the spirit |
| 10 | `posts/index.html:27` | kept by tutors vs. a 50% media fee | kept by tutors vs. a typical 50% media fee | Market range 40–70% (R-003); "typical" is defensible |
| 11 | `assets/js/pages/posts.js:84` | MATCHED · 0% FEE | MATCHED · 0% FROM TUTOR | |
| 12 | `assets/js/pages/posts.js:113` | No NID, no address, no fee. FreeLink only asks for documents once a match is confirmed. | (keep) | True for tutors; consistent with ADR-0010 |
| 13 | `assets/js/pages/posts.js:137` | No fee now, no fee later. You keep every taka. | (keep) | Said to tutors only |
| 14 | `assets/js/components/site-header.js:25`, `:26` | tag "0% commission" | tag "Tutors pay 0%" | Header shows on every page incl. Match |
| 15 | `assets/js/components/site-footer.js:10`, `:31` | …No media fee. | …Tutors pay no media fee. | |
| 16 | `assets/js/board/captions.js:19` | 0% commission. No media fee. You keep every taka you earn. | (keep: caption addressed to tutors) | |
| 17 | `assets/js/board/captions.js:33` | No media fee, no commission, ever. 🙌 | Tutors: no media fee, no commission, ever. 🙌 | Captions are read by guardians too |
| 18 | `assets/js/board/card-canvas.js:25` | NO MEDIA FEE | TUTORS PAY NOTHING | Card is public on Instagram |
| 19 | `match/index.html:42` | Tutors keep 100%… FreeLink never takes a cut. | (keep) | True |
| 20 | `match/index.html:40` | One-time, for parents. No monthly charge… | add: "Full refund if we can't send 3 checked tutors in 24 hours." (once OQ M-1/L-6 agree) | Refund promise must be visible before payment |

Final wording needs owner approval (OQ B-5). The build session changes all 20 in one commit so the site never shows a mix.

## Pages and URLs

| URL | Content | Phase |
|---|---|---|
| `/about/` | Story, mission, values, team (first names + roles), how FreeLink works (3 steps for tutors, 3 for guardians) | 1 |
| `/about/how-we-earn/` | The honest revenue page (below) | 1 |
| `/policies/` | Index of policies with last-updated dates | 1 |
| `/policies/privacy/` | Privacy notice | 1 (draft, unpublished until L-1) |
| `/policies/terms/` | Terms of use | 1 (draft) |
| `/policies/conduct/` | Tutor and guardian code of conduct | 1 |
| `/policies/safeguarding/` | Safeguarding for students | 1 |
| `/policies/refunds/` | Refund policy for FreeLink Match | 1 (blocked by M-1/M-3) |
| `/policies/complaints/` | Complaints and disputes | 1 |
| `/policies/cookies/` | Cookie and analytics notice (short: we set no tracking cookies today; mock mode uses localStorage) | 1 |

Folder-per-page (`/about/how-we-earn/index.html`), same as the rest of the site. One shared CSS file `assets/css/pages/prose.css` for long-form text.

**Nav changes** (`assets/js/components/site-header.js` `LINKS`): replace "02 How it works" and "03 Why us" (both home anchors) with "02 About" (`/about/`). Keep Posts, Join, FreeLink Match, Contact. Later: "Studio" and "Hire" (Headhunting) go in the **footer** first, not the main nav, to keep the tuition audience focused (see Studio and Headhunting specs). Footer gets a "Policies" column with all policy links.

**Every form** gets a consent line directly above the submit button, linking to `/policies/privacy/`:
> By sending this you agree that FreeLink may store your details and contact you about tuition. Read our [privacy notice](/policies/privacy/).

(Exact text: lawyer, OQ L-1. The line must exist even before review.)

## Content outline per page

### About (`/about/`)
- One-paragraph story: who founded it, why (media fees taking 40–70% of a tutor's first month, R-003).
- Mission (one sentence): "Connect families with good student tutors without taking a cut of the tutor's pay."
- Values (4): Tutors keep their pay. Honest about money. Safety for students. Real people, fast replies.
- How it works: tutors (browse → say interested → FreeLink passes their details to the guardian), guardians (tell us → we post → we send you the interested tutors' details, you contact them; or Match). **Owner 2026-12-03:** FreeLink only phones people for FreeLink Match; the free board never involves a call.
- Contact: WhatsApp 01963774455, email (OQ H-2).

### How we earn (`/about/how-we-earn/`)
| Revenue line | Who pays | What for | When | Tutors affected? |
|---|---|---|---|---|
| **FreeLink Match** (parents' finder's fee) | Guardians who choose it | A person shortlists 3 checked tutors within 24h | One-time, before the shortlist (refund if not delivered) | No |
| **FreeLink Studio** (media/marketing services) | Businesses, schools, coaching centres | Social content, campaigns, design | Per package | No |
| **FreeLink Headhunting** (later) | Employers | Finding long-term employees | On successful hire (ADR-0007) | No. Tutors may apply as candidates for free |
| *Not* a revenue line | | We never charge tutors, never take a share of tuition fees, never sell your data | | |

Plus a short "Why does Match cost money if the board is free?" answer: a person spends time calling and checking tutors.

Open point: does "media revenue" also mean **sponsored posts on FreeLink's own Instagram/Facebook** (e.g. a coaching centre pays to be featured)? If yes, the page must say sponsored posts are labelled "Sponsored". Added as an assumption; owner to confirm (append to OQ as P-8).

### Privacy notice (outline, DRAFT)
1. Who we are and how to contact us.
2. What we collect, by form (table): guardian form, tutor form, interest dialog, Match (WhatsApp), Studio lead form, Headhunting forms. After ADR-0010, NID and exact address are **not** collected on public forms.
3. Why (purpose per field) and the basis (consent).
4. Where it is stored: Google (Apps Script email + Sheet), Supabase (region from OQ S-3), WhatsApp. Name the countries. Flag cross-border question (OQ L-3).
5. Who sees it: table per role. Public board shows only the post (class, subject, area, pay); never the guardian's name/phone; never the tutor's name.
6. How long: registrations 12 months if unmatched (OQ D-3); NID (once collected after a match) deleted 30 days after verification; interest records 12 months; reviews while the account exists.
7. Your rights: access, correction, deletion; how to ask (WhatsApp/email), response time (target 14 days).
8. Children: we don't collect students' names; guardians speak for minors.
9. Security summary (no detail that helps attackers).
10. Changes and date.
**Bangladesh legal context:** the Personal Data Protection Ordinance 2025 and its status are summarised in R-001. Lawyer must confirm (OQ L-2, L-3). Do **not** cite section numbers in the published text until confirmed.

### Terms of use (outline, DRAFT)
Service description (FreeLink introduces; it is not the employer of tutors); eligibility (minimum age: **open question L-8**: some tutors are HSC students under 18, so "18+" may exclude real tutors; guardians register on behalf of students); accuracy of info; acceptable use (no scraping, no fake posts, no contacting people outside the purpose); FreeLink can remove posts/accounts; Match terms → refunds page; liability limits (lawyer); governing law Bangladesh (lawyer).

### Tutor and guardian code of conduct
Tutors: punctual, honest about qualifications, no requests for advance payment from guardians on FreeLink's behalf, no contact with students outside agreed sessions/channels, report concerns. Guardians: pay tutors on the agreed date, safe environment, a guardian or adult present at home for young students (recommended), respectful conduct. Both: no harassment; disputes → complaints process. Breach → warning, suspension, removal; serious → police.

### Safeguarding for students
What FreeLink checks and **what it does not** (be exact; OQ P-2, L-5). Advice to guardians (adult at home for under-12s, meet the tutor first, check student ID). How to report a concern (WhatsApp, marked urgent; response target same day). What FreeLink does on a report (suspend tutor from board immediately pending review; inform guardian; police if a crime is alleged). Never ask for or store students' photos.

### Refund policy (FreeLink Match)
Structure template now in [freelink-match SPEC](../freelink-match/SPEC.md) §4 (owner asked for best-guess templates, 2026-12-02). Lawyer review still needed (L-6). Short version: full refund if fewer than 3 tutors are sent within 24 hours of payment; partial/no refund once 3 tutors were sent; refund method = same channel (bKash/Nagad) within 7 days. Clear "how to ask".

### Complaints and disputes
Steps: (1) message FreeLink with post code; (2) acknowledgement in 24h; (3) FreeLink hears both sides; (4) outcome in 7 days; (5) escalation to the owner. Covers rating disputes (rating-system spec).

### Cookies and analytics
Today: no analytics found in the code (OQ H-5). Supabase-js stores an auth session in localStorage only once login exists. Mock mode stores test data in localStorage. If Cloudflare Web Analytics is added (cookieless), say so. No banner needed while no tracking cookies exist; re-check if analytics changes.

## Data model

None for static pages. Policy versions: each policy page shows `Last updated: YYYY-MM-DD` and the repo history is the version log. When auth exists, `profiles.terms_accepted_at` + `terms_version` record acceptance (planned SQL 0001).

## Security / privacy

- This spec is the privacy fix for today's site **together with** ADR-0010 (remove NID/address from public forms).
- Policy pages are static, no forms, no third-party scripts.

## Mock vs live behaviour

Static pages behave identically. The consent line is on the forms in both modes; tests check it exists.

## Dependencies

OQ M-1, M-3, B-5 (wording), L-1/L-2/L-3/L-6 (legal review before publishing policies), D-1 (NID removal).
The **claims wording fix (20 strings) does not wait for the lawyer**: it removes false statements, so ship it in Phase 1.

## Risks

| Risk | Mitigation |
|---|---|
| Publishing unreviewed legal text | Pages built behind `noindex` and not linked until L-1; or published with a visible "Draft, under review" banner if the owner prefers transparency (owner call) |
| Wording drifts again in new pages | Add a test that fails if "No fee, ever", "Commission, ever" (without "tutor") or "zero commission" appear (TEST-PLAN P1-T2) |
| Bangla speakers can't read English policies | Note as future item: Bangla versions after legal review |

## Effort

- Claims fix: **S** (half a day + test).
- About + How we earn pages: **S–M** (1–3 days incl. owner review of copy).
- Policy drafts: **M** (3–5 days writing) + lawyer time (unknown, outside our control).

## Phase

Phase 1 (claims fix, about, how-we-earn, consent lines, policy drafts unpublished). Policies go public when L-1 returns (could be Phase 2 or 3).

## Acceptance criteria (testable)

- [ ] Rendered text of every public page (mock mode) contains none of: "No fee, ever", "Commission, ever", "Always zero commission", "Zero Commission Tutor Matching", "NO MEDIA FEE" (case-insensitive) except where the sentence also contains "tutor".
- [ ] Every page that says "free" to guardians and links to `/match/` also shows the Match price on that page (manual checklist in TEST-PLAN P1-T2).
- [ ] `/about/`, `/about/how-we-earn/`, `/policies/` and all 7 policy URLs return 200 locally and have `<title>`, `<meta name="description">`, one `<h1>`.
- [ ] Every `<form>` on the site has a visible link to `/policies/privacy/` before its submit button.
- [ ] Footer on every page links to `/policies/`.
- [ ] Policy pages carry "Last updated" and, until L-1 is answered, `noindex` + "Draft" banner.
- [ ] Owner has approved the 20-string table (status line updated).
