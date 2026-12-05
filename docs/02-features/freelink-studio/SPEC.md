Status: Draft · 2026-12-02 · Blocked for payments on OQ M-2 (business registration); pricing on OQ M-4; naming on OQ B-3. Planned SQL: `0006_studio_leads.sql`.

> **Owner decision 2026-12-03:** this is an existing revenue stream, so the public page is live now instead of waiting for the phase above. `/studio/` is built (static page, WhatsApp-composed brief form, no backend, no payments taken on the site). Placeholders marked `TODO(owner)` in the page.

# FreeLink Studio (marketing services)

## Goal

Turn the skill FreeLink already uses on itself (Instagram tuition cards, captions, a recognisable social presence) into a paid service for small local organisations. This is the "media/marketing agency revenue" line on the how-we-earn page. It must not confuse the tuition audience or touch tutors' money.

## Who the clients are (assumption, owner to confirm)

| Segment | Why they'd buy | Typical need |
|---|---|---|
| Coaching centres and tutoring academies | Same audience as FreeLink (parents, students) | Admission-season posts, result posters, Facebook page management |
| Schools (esp. English-medium) and kindergartens | Admission campaigns | Event photos/video, posters, page refresh |
| Small shops and student-run businesses | Cheap, fast design | Post packs, menu/price cards |
| University clubs and event organisers | Events | Event branding, reels, countdown posts |

Out (MVP): large brands, paid-ads management with client ad budgets (needs business registration, invoicing and trust), website building (maybe later).

**Conflict to manage:** coaching centres compete with home tutors for the same families. Studio never promotes a coaching centre on FreeLink Tuition's own channels without a clear "Sponsored" label, and never shares FreeLink's guardian/tutor data with clients. Written into the Studio terms.

## Service menu (MVP)

| Service | Deliverable | Notes |
|---|---|---|
| Post pack | 8 or 12 designed posts/month + captions (Bangla/English) | Core product; reuses the card-generator approach |
| Campaign | 2–4 week admission/event campaign: plan, 15–20 posts, 2–3 short reels | Seasonal (Jan, Jun–Jul admissions) |
| Page setup/refresh | Profile, cover, highlights, 9-post grid | One-off |
| Photo/video day | Half-day shoot, 30 edited photos or 3 reels | Depends on team skills; optional |
| Community management | Reply to comments/DMs within 24h, weekly report | Only once there's capacity |

## Packages and pricing approach

- Three tiers shown as **"from Tk X"** once the owner sets X (OQ M-4). Until then the page says "Tell us what you need, we'll quote within 24 hours."
- Price from: hours × internal rate, sanity-checked against 3 local agencies/freelancers (Phase 5 research task, `docs/06-research/R-006-studio-pricing.md`).
- Payment: 50% up front, 50% on delivery, bKash/bank. **No payments until OQ M-2 (registered business) is answered**; leads can still be collected.
- Free first sample post for qualified leads (cheap for us: card generator).

## Portfolio / case-study format

`/studio/work/` (Phase 5b). Each case study is a static section:
1. Client (name only with permission) and segment.
2. Problem (one sentence).
3. What we made (3–6 images, compressed WebP ≤ 120 KB each, lazy-loaded).
4. Result in numbers **only if measured** (reach, enquiries); otherwise no numbers.
5. Quote from client (with permission).
First case study: **FreeLink Tuition itself** (Instagram cards, posts board), so there's a portfolio on day one.

## Lead capture

```
/studio/ → "Get a quote" form
  Name* · Organisation* · Phone (WhatsApp)* · Email · What do you need? (checkboxes from menu)
  · Budget range (select) · When? (select) · Message (500)
  · consent line → [Send]   (Turnstile)
       │
       ├─ Phase 2–4: Worker /api/forms → Apps Script (form=studio) → email to owner + "Studio leads" Sheet tab
       └─ Phase 5+:  Edge Function submit-studio-lead → studio_leads table → admin list /admin/studio/
```
Follow-up: owner replies on WhatsApp within 24h (target shown on page). Lead status in the admin list: `new → contacted → quoted → won | lost` with a note and `next_action_on` date. Leads older than 12 months with status `lost` are deleted (retention).

Data classification: business contact details = **internal (I)**; no sensitive data expected. The form asks nothing about students.

## Brand separation

Recommendation (OQ B-3 assumption): **FreeLink Studio**, same logo mark and blue, plus the word "Studio" in the wordmark; lives at **`/studio/`** on the same domain.
- Why same domain: no second hosting/DNS/SSL; shares the brand trust the Instagram page built; cheapest.
- What we give up: tuition visitors might wonder why a tutor site sells marketing. Mitigation: Studio is linked from the **footer** and the how-we-earn page, not the main nav; its pages use a slightly different header (no "Posts/Join" nav, a "Back to FreeLink Tuition" link).
- If Studio grows: a subdomain `studio.freelinktuition.com` or its own domain later; the `/studio/` URLs 301 there.

## Reuse of the Post-once card generator as a showcase

The generator (`/admin/post/`, `assets/js/board/card-canvas.js`) is internal. The showcase is a **public demo** at `/studio/demo/`: a visitor types a headline and three facts, picks one of three colour themes, and downloads a 1080×1350 PNG with a small "Made with FreeLink Studio" footer. Same canvas code, refactored so the drawing function takes a theme object (that refactor also delivers the `CARD_COLOURS` constant from the brand-colours spec). Fully client-side: no data leaves the browser. Fonts are already self-hosted.

## Go-to-market sketch

1. Month 0: page live with FreeLink-as-case-study and the demo; owner posts "we now do this for you" on FreeLink's Instagram/Facebook.
2. Month 1: direct WhatsApp outreach to 20 coaching centres/schools the owner already knows; offer a free sample post.
3. Month 2–3: 2–3 paying clients at intro price in exchange for case-study permission.
4. Measure: leads/month, lead→paid conversion, hours per client. Stop or reprice if hours per client make it unprofitable.

## Minimum viable page set

| URL | Content | Phase |
|---|---|---|
| `/studio/` | Hero, service menu, how it works (brief → draft in 48h → revisions → deliver), FreeLink case study, quote form, FAQ | 5 (can be pulled into 2 once Turnstile exists) |
| `/studio/demo/` | Card demo | 5 |
| `/studio/work/` | Case studies | 5b |
| `/policies/studio-terms/` | Payment, revisions, usage rights, data separation | 5 (lawyer) |

## Data model

`studio_leads(id, name, organisation, phone, email, services text[], budget_range, wanted_by, message, status, next_action_on, notes, source, created_at, updated_at)`: anon has no access; inserts via Edge Function; admins read/update with audit. SQL in `0006_studio_leads.sql`.

## Security / privacy

Turnstile + rate limit; consent line; leads not shared outside FreeLink; no file uploads in MVP (clients send assets on WhatsApp/Drive), which avoids storing arbitrary files.

## Mock vs live behaviour

| | Mock | Live |
|---|---|---|
| Quote form | Logged; stored in mock store `studioLeads` so `/admin/studio/` mock list shows it | Phase 2–4: Worker → Apps Script `form=studio`; Phase 5+: Edge Function → table |
| Demo | Same (client-side only) | Same |

## Dependencies

Turnstile/Worker (Phase 2) for the form; OQ M-2, M-4, B-3; Apps Script owner adds a `form=studio` branch (OQ S-6).

## Risks

| Risk | Mitigation |
|---|---|
| Distracts the founder from the tuition core | Cap: max 3 clients until tuition metrics are stable; owner decides |
| Promising work the team can't deliver (video) | Menu shows only services with a named person able to do them |
| Taking money without a registered business | No payments until M-2 |
| Coaching-centre clients vs tutor mission | Sponsored labelling, data separation, terms |

## Effort

**M** (4–7 days): `/studio/` page + form + Apps Script branch + demo refactor + admin list (mock) + copy. Case studies S each.

## Phase

Owner (OQ P-1, 2026-12-02): Studio and Headhunting are **equal priority**, both revenue models. So:
- **Phase 2 (demand test):** `/studio/` page + quote form → Worker → Apps Script (`form=studio`), as soon as Turnstile exists. Leads only; **no payments** until the business is registered (OQ M-2 "not yet").
- **Phase 5 (full):** demo, case studies, `studio_leads` table, admin list.

## Acceptance criteria (testable)

- [ ] `/studio/` renders at 360px with no horizontal scroll; form fields have labels; submit ≥44px.
- [ ] Mock: submitting the form logs a payload with `form=studio` and all fields; nothing is sent (no network request to Apps Script/Worker in the Playwright log).
- [ ] Live (stubbed): POST goes to `FORMS_ENDPOINT` with a Turnstile token field.
- [x] Studio is linked from the footer, `/about/how-we-earn/` and (owner decision 2026-12-03, replacing "not from the main nav") a main nav tab "Need reels? Studio".
- [ ] `/studio/demo/` downloads a 1080×1350 PNG; no network requests other than same-origin assets during generation.
- [ ] Page weight `/studio/` ≤ 300 KB excluding portfolio images; portfolio images ≤ 120 KB each.
- [ ] `/admin/studio/` lists leads (mock) with status changes persisted in the mock store.

## Owner change 2026-12-05
No packages on the page. One "call us for a quote" section with the phone number, plus a short list of everything we do. The main pitch is that our own creators speak and appear on camera for the client. Coaching the client's team is an optional extra, mentioned once. Price ranges (M-4) are no longer needed on the page.
