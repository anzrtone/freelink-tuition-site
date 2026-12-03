Status: Draft TEMPLATE · 2026-12-02 · Owner answer to OQ M-1: "make general templates and guesses for the best structure, we'll tweak it later." **Every price, time limit and rule below is a placeholder to tweak, not a decision.** Refund wording needs the lawyer (OQ L-1, L-6).

# FreeLink Match: structure template

## Goal

Give guardians who don't want to sort through tutor replies a paid, human shortlist: **3 checked tutors within 24 hours**, for a one-time fee. Tutors never pay. This is the "parents' finder's fee" revenue line (about-and-policies SPEC, how-we-earn page).

## What exists today

`/match/` is a landing page with a WhatsApp "MATCH" call to action (01963774455). It shows "Tk 300–500", "3 tutors within 24 hours", "Tutors pay nothing", and says *"Payment details are being finalised. Nothing is charged through this website yet."* No payment code (`match/index.html`, `assets/js/pages/match.js`). **So Match is most likely not charging yet**, which makes now the right time to fix the structure before money moves.

## Users and stories

- **Busy guardian:** "I'll pay a little so someone trustworthy picks good tutors for me, fast."
- **Tutor:** "Being shortlisted costs me nothing and gets me work."
- **Matcher (FreeLink team member):** "I need a clear checklist, message templates and a record of who paid, who was sent, and refunds."

## 1. Pricing structure (placeholder)

Recommendation: **price by level**, not by negotiation. Simple, predictable, and easy to show before payment.

| Tier | Covers | Price (placeholder) | Why |
|---|---|---|---|
| **Junior** | Play group to Class 5 | **Tk 300** | Largest pool of tutors; quickest to fill |
| **Secondary** | Class 6–10, SSC, O Level | **Tk 400** | Subject specialists needed |
| **Senior** | HSC, A Level, admission test, IELTS/SAT-type prep | **Tk 500** | Hardest to fill; needs strong university tutors |
| Extra subject in the same request | — | Tk 0 (up to 3 subjects for one student) | Keeps it simple |
| Second student, same household, same visit | — | +Tk 100 | Real extra work, small charge |

Alternatives considered: flat Tk 400 for all (simplest; under-prices senior, over-prices junior); "pay what you think" (unpredictable revenue, awkward for guardians). Owner to choose (OQ M-3).

## 2. Payment timing (placeholder)

Recommendation: **pay after a short intake call, before the shortlist is sent.**

| Option | For guardian | For FreeLink |
|---|---|---|
| **Pay after intake call, before shortlist** (recommended) | Knows exactly what they're paying for; refund rule protects them | Paid for the work; few "no-shows" |
| Pay after receiving the shortlist | Zero risk | People take the 3 names and don't pay |
| Pay when they hire a tutor | Fair | Hard to know when they hired; chasing payments |

Methods: bKash / Nagad "Send Money" to the FreeLink number, with the request code (e.g. `M-0007`) as the reference. **Until the business is registered (OQ M-2 "not yet"), money goes to a personal wallet.** Keep a simple ledger (below) and talk to an accountant (OQ M-7) before volume grows.

## 3. Service promise (placeholder)

| Promise | Value |
|---|---|
| Shortlist size | 3 tutors |
| Time to shortlist | Within **24 hours** of payment (count only 9:00–21:00 BST? Owner to decide; recommendation: a plain 24 hours, except the 3 days around Eid, stated on the page) |
| "Checked" means | Phone call done, student/university ID seen, subjects and availability confirmed, no open complaints. (Not a police check: say so, OQ L-5, P-2) |
| Replacement | If none of the 3 suit the guardian, **one free replacement shortlist** within 7 days |
| Contact | Guardian receives the tutors' first names, university, subjects, area, expected fee, and phone **after each tutor agrees** |

## 4. Refund rules (placeholder, lawyer to review)

| Situation | Refund |
|---|---|
| FreeLink sends fewer than 3 tutors within 24 hours | **Full refund** (or guardian may choose to wait, recorded) |
| Guardian cancels before the shortlist is sent | Full refund |
| Shortlist sent, no tutor suitable, replacement shortlist also unsuitable | **50% refund** |
| Guardian hires one of the shortlisted tutors | No refund (service delivered) |
| Tutor hired from the shortlist quits within the first 14 days | Free new shortlist (no cash refund) |
| Refund method and time | Same wallet, within **7 days** |

## 5. Flow (WhatsApp-first, no website payment code)

```
Guardian                       Matcher (FreeLink)                         Tutors
────────                       ──────────────────                         ──────
"MATCH" on WhatsApp  ───────►  Send template T1 (intake questions)
Answers class, subjects,
area, days, budget, gender
preference, start date ─────►  Quote tier + send T2 (price, promise,
                               refund rule, payment number, code M-0007)
Pays via bKash/Nagad ───────►  Confirms payment, logs it (ledger) → T3
                               Picks candidates from tutor list/board ──► T4 "Are you available?"
                                                                     ◄─── Yes + expected fee
                               Checks each (checklist §3)
                ◄───────────── T5 Shortlist of 3 (within 24h)
Chooses / asks replacement ──► If hired: T6 (follow-up date, safety tips)
                               Records outcome; if matched → (Phase 4) `matches` row
```

## 6. Message templates (placeholders, English; Bangla versions to write)

- **T1 intake:** "Hi! Thanks for choosing FreeLink Match. Please tell us: 1) Class and curriculum 2) Subjects 3) Area 4) Days per week and time 5) Budget per month 6) Tutor preference (any/male/female) 7) When to start."
- **T2 quote:** "Thanks! This is a {tier} request: Tk {price}, one time. We'll send you 3 checked tutors within 24 hours of payment. If we can't, you get a full refund. Pay by bKash/Nagad Send Money to {number}, reference {code}. Full refund rules: freelinktuition.com/policies/refunds/"
- **T3 paid:** "Payment received for {code}. Your 3 tutors will arrive by {time}."
- **T4 tutor check:** "Hi {tutor}, FreeLink here. A guardian in {area} needs {class} {subjects}, {days} days/week, around Tk {budget}. Are you available? Reply YES and your expected fee. You pay FreeLink nothing."
- **T5 shortlist:** "Here are your 3 tutors for {code}: 1) {name}, {university}, {subjects}, expects Tk {fee}, {phone} … Talk to them directly and agree terms. Not happy with any? Reply REPLACE for one free new shortlist within 7 days."
- **T6 follow-up:** "Glad you found a tutor! Tips: meet first with an adult present, check their student ID, agree the payment date in writing. We'll check in on {date}."

## 7. Records (until Supabase; then tables)

Sheet "Match ledger" (Phase 1–3), one row per request:
`code · date · guardian first name · phone · area · tier · price · paid_at · method · txn id · shortlist_sent_at · tutors sent (codes) · outcome (hired/replaced/refunded/cancelled) · refund amount · refund_at · notes`

Data class: I (internal); the transaction ID and phone are personal data, so keep the Sheet private to the matchers. Phase 3+: `match_requests` table (to add to the schema plan when the owner confirms this structure; admin-only RLS, audited).

## 8. Website changes this implies (Phase 1)

- `/match/`: show the **tier table**, the **24-hour promise**, the **refund summary** and a link to `/policies/refunds/`, *before* the WhatsApp button.
- Keep "Payment details are being finalised" until the owner turns Match on; then replace it with "Pay by bKash/Nagad after a short chat. Full refund if we can't deliver."
- Pages that say "free" to guardians and mention Match show "optional, from Tk 300" (ADR-0006).

## 8b. Page structure (built 2026-12-03, owner asked for stronger value marketing)

1. Hero: "Skip the search. Get 3 checked tutors in 24 hours." with an **example shortlist card** (fictional first names, labelled "Example") and the price/refund line before the WhatsApp button.
2. "What you get": 4 icon cards (24 hours, checked by a person, 3 options, free replacement).
3. **Comparison table, "The usual search vs. FreeLink Match"**: 7 rows (finding, sorting, checking, days and fee, time, if it doesn't work out, cost). A real `<table>`; on phones each row becomes a card.
4. Prices and promise (placeholders above), 5. How it works, 6. FAQ (subscription? do tutors pay? free board? what "checked" means, how to pay), 7. closing call to action.

Claims kept honest: no numbers we can't back up (no "saves 10 hours"); "checked" is defined and says "not a police check"; "Payment details are being finalised" stays until Match charges. Icons are inline SVG drawn for the site (no icon library, nothing downloaded).

## 9. Mock vs live behaviour

| | Mock | Live |
|---|---|---|
| `/match/` | Static page, same as live | Static page |
| WhatsApp link | Opens `wa.me` link (no data sent by the site) | Same |
| Requests/ledger | n/a | Sheet now; table in Phase 3+ |

## 10. Risks

| Risk | Mitigation |
|---|---|
| Taking money before the business is registered (M-2 "not yet") | Keep volume small; ledger every taka; accountant before scaling |
| Guardians feel "free" was misleading | ADR-0006 wording; price shown before any chat |
| Shortlisted tutors not actually available | T4 check before sending; replacement rule |
| 24-hour promise missed at busy times | Pause new Match requests (message on the page) when backlog > 5 |

## 11. Effort and phase

- Page copy + refund page draft + templates: **S** (0.5–1 day), **Phase 1**.
- `match_requests` table + admin view: **M**, Phase 3–4 (only if the owner confirms the structure).

## 12. Acceptance criteria

- [ ] Owner has adjusted the placeholders (tiers, prices, timing, refunds) and marked this spec "Agreed with owner".
- [ ] `/match/` shows price tiers, the 24h promise and a refund link above the call to action (mock-mode test).
- [ ] `/policies/refunds/` exists (draft, `noindex` until the lawyer reviews).
- [ ] Ledger Sheet exists with the columns in §7 (owner confirms).
