Status: Draft · 2026-12-02 · Depends on auth (cloudflare-and-security spec, Part D) and a `matches` record. Decision record: [ADR-0003 rating eligibility](../../03-decisions/ADR-0003-rating-eligibility.md). Planned SQL: `0004_matches.sql`, `0005_ratings.sql`.

# Two-way rating system (guardians ⇄ tutors)

## Goal

After a tuition really happened, guardians rate tutors and tutors rate guardians. Ratings help families choose, help tutors avoid bad payers, and feed FreeLink's "checked tutor" status, without becoming a tool for fake praise, revenge or exposing children.

## Users and stories

- **Guardian:** "After a month with a tutor, I want to say how it went so other parents know." / "I want to see a tutor's rating before agreeing."
- **Tutor:** "I want to warn FreeLink about a guardian who didn't pay, without being punished for it." / "Good ratings should help me get more tuitions."
- **Admin:** "I need to see disputes, hide abusive reviews, and see which tutors to promote to 'checked' or to remove."

## Core rules (ADR-0003)

| Rule | Decision | Why | What we give up |
|---|---|---|---|
| Who may rate | Only the two parties of a **match confirmed by an admin** (`matches.status = 'confirmed'`) | Can't be gamed by strangers or fake accounts | Can't rate tutors found outside FreeLink |
| When | Window opens **21 days after `matches.started_on`** and closes **90 days** after it. One more window at the end of the match (`status = 'ended'`), 30 days | 3 weeks is enough to judge; time limit stops old grudges | Very short tuitions (<3 weeks) can only be rated at end |
| How many | One rating per direction per window (max 2 per match per direction) | Stops flooding | — |
| Scale | **1–5 stars overall** + 3 fixed yes/no questions per direction + optional text (max 500 chars) | Simple on phones; yes/no questions are harder to fake than stars | Less nuance than multi-axis stars |
| Reveal | **Double-blind**: neither side sees the other's rating until both have submitted or the window closes | Prevents retaliation ("you gave me 2, I'll give you 1") | Delay before ratings appear |
| Public vs private | Guardian → tutor: **stars + yes/no + text public** (after moderation), shown with guardian's first name + area only. Tutor → guardian: **private** (admins only) | Tutors are offering a service to the public; guardians are private families, often with minors | Tutors can't warn each other publicly; FreeLink acts on it instead |
| Minimum to show | Tutor average shown only with **≥3 published ratings**; below that "New on FreeLink" | One rating is noise and identifies the rater | New tutors look less established |
| Moderation | Text reviews held for admin approval (target 48h); stars + yes/no publish immediately at reveal | Text is where defamation and personal data appear | Admin workload (~2 min per review) |

### Questions

Guardian → tutor: "Came on time most days?", "Child understood lessons better?", "Would you hire again?"
Tutor → guardian: "Paid on the agreed date?", "Safe and respectful environment?", "Schedule respected?"

## UX flows (text wireframes)

**Rating prompt** (Phase 4 sends a WhatsApp/email link; no push notifications):
```
/account/ratings/
┌──────────────────────────────────────┐
│ Rate your tuition                    │
│ FL-0150 · AS Economics · Dhanmondi   │
│ Tutor: Arif H.                       │
│ ★★★★☆  (tap 1–5, 44px each)          │
│ Came on time most days?   [Yes][No]  │
│ Child understood better?  [Yes][No]  │
│ Would you hire again?     [Yes][No]  │
│ Anything to add? (optional, 500)     │
│ [                                  ] │
│ Your name shows as "Rahima, Mirpur". │
│ Don't include phone numbers or your  │
│ child's name.                        │
│ [Submit rating]                      │
└──────────────────────────────────────┘
```
After submit: "Thanks. Your rating will appear when Arif rates too, or on 12 Feb."

**Tutor profile summary** (Phase 4, public page `/tutors/?id=…` or card detail):
```
Arif H. · Dhaka University · ✓ Checked by FreeLink
★ 4.6 (7 ratings) · 6/7 would hire again
"Very patient with my son, always on time." — Rahima, Mirpur · Jan 2027
```

**Dispute:** either party taps "Report this rating" → reason (false / abusive / personal info / other) → admin queue. Rating stays visible unless it's abusive or contains personal info (then hidden at once pending review). Outcome in 7 days (complaints policy).

**Admin view** (`/admin/ratings/`): tabs "Pending text (n)", "Reported (n)", "Low ratings (≤2★ or any 'No' on safety)", "Tutor→guardian flags". Actions: approve text, hide text (keeps stars), hide whole rating (reason required), contact parties. Every action → `audit_log`.

## How ratings feed other features

| Feature | Use |
|---|---|
| "Checked tutor" badge | Requires ID verified (ADR-0010) **and** no unresolved safety flag. Ratings don't grant it; a safety "No" from a guardian suspends it pending review |
| Board / Match | Match shortlists prefer tutors with ≥4.0 and ≥3 ratings (admin judgement, not automatic). Board cards show nothing about ratings in Phase 4 (cards are per post, not per tutor) |
| Tutor → guardian | Two "Paid on time? No" from different tutors → admin warning on that guardian's future posts (admin-only flag) |

## Data model (summary; SQL in `0004_matches.sql`, `0005_ratings.sql`)

- `matches(id, post_id, guardian_profile_id, tutor_profile_id, status: proposed|confirmed|ended|cancelled, started_on, ended_on, confirmed_by, created_at)`
- `ratings(id, match_id, rater_profile_id, ratee_profile_id, direction: g2t|t2g, window: first|final, stars 1–5, q1 bool, q2 bool, q3 bool, body text ≤500, body_status: none|pending|approved|hidden, hidden_reason, revealed_at, created_at)`; unique `(match_id, direction, window)`.
- `rating_reports(id, rating_id, reporter_profile_id, reason, details, status, resolved_by, resolved_at)`
- View `tutor_rating_summary(tutor_profile_id, n_published, avg_stars, n_would_hire_again)` exposing **only** g2t, revealed, not hidden, and only when n ≥ 3.
- View `public_tutor_reviews` exposing approved text with rater first name + area only.
- Eligibility check in a `security definer` function `can_rate(match_id)` used by the insert policy.

## Security / privacy

- **Minors:** questions avoid the child; the form warns not to name the child; moderation strips names. No student data stored.
- **Public display of tutors:** first name + last initial, university (if the tutor opts in, OQ P-4). Never phone.
- **Guardians are never publicly rated.**
- **Defamation risk:** text moderation; takedown process; legal review of policy (OQ L-7).
- **Fake/retaliatory defences:** eligibility via admin-confirmed matches; double-blind; one per window; report flow; admins see rater and ratee history; pattern check query (same guardian rating many tutors 1★) in admin "Low ratings" tab.
- **RLS:** a user sees ratings they gave; ratings about them only after `revealed_at`; t2g never visible to the guardian (Phase 4 decision; revisit if tutors want feedback to be visible).

## Mock vs live behaviour

| | Mock | Live |
|---|---|---|
| Data | `assets/data/mock-ratings.json` (matches + ratings) loaded into the mock store under a new key; role switcher picks "Act as guardian of FL-0147" | Supabase tables via RLS |
| Eligibility | Same `canRate()` logic in `assets/js/lib/ratings.js`, mirroring the SQL function; unit-tested against the same fixtures | `can_rate()` SQL function; tested in `tests/rls/` |
| Reveal | Computed on read in JS | `revealed_at` set by trigger when both submitted, or by a daily scheduled function (`pg_cron`) at window close |
| Notifications | Logged | Admin sends WhatsApp manually in Phase 4 (template text in admin UI); automated email later |

## Dependencies

- **Auth (Phase 3)**: profiles, roles, `/login/`, `/account/`. Hard dependency: no ratings without identity.
- **Matches**: admins must record matches (`/admin/matches/`, new in Phase 4, or the inbox's "Mark matched" action writes a `matches` row).
- **Linking people who had no account at match time.** Today's guardians and tutors register through forms, not accounts, so `matches.guardian_profile_id` / `tutor_profile_id` will often be null. Flow: when the rating window opens, the admin sends the rating link; the person signs in with email OTP; the admin links the new profile to the match (`admin_link_match_party(match_id, role, profile_id)`, an audited RPC to add in 0004 during the build), after checking the phone number matches. Until linked, that party cannot rate (by design).
- Tutor public profile opt-in (OQ P-4); legal review (OQ L-7).
- `pg_cron` available on Supabase (verify on the plan in use).

## Risks

| Risk | Likelihood | Mitigation |
|---|---|---|
| Too few ratings to show anything (n≥3 rule) | High early | "New on FreeLink" label is fine; admins nudge after 21 days |
| Guardians don't create accounts just to rate | Medium | Rating link with a one-time code by email; Phase 3 email OTP makes signup the same step |
| Admin moderation backlog | Medium | Stars publish without moderation; only text waits |
| Defamation complaint | Low–Medium | Moderation + takedown + lawyer (L-7) |

## Effort

**L** (2–3 weeks): matches admin flow, ratings tables/RLS/functions/views, rating page, profile summary, admin moderation, mock data, tests.

## Phase

**Phase 4** (after auth in Phase 3).

## Acceptance criteria (testable)

- [ ] A user who is not a party to a confirmed match cannot insert a rating (RLS test, local Supabase): error.
- [ ] A party can insert exactly one rating per direction per window; a second insert fails on the unique constraint.
- [ ] Insert before day 21 or after day 90 of `started_on` fails (`can_rate` returns false).
- [ ] Before both submit and before window close, the ratee's `select` returns no row for the rating about them.
- [ ] `tutor_rating_summary` returns no row for a tutor with 2 published ratings, and a row with correct average for 3.
- [ ] A t2g rating is never returned to the guardian or anon (`select` as guardian → 0 rows).
- [ ] Text body with status `pending` does not appear in `public_tutor_reviews`.
- [ ] Every admin hide/approve writes an `audit_log` row with actor, action, rating id.
- [ ] Mock mode: `canRate()` JS and `can_rate()` SQL agree on all fixture cases (shared fixture file `tests/fixtures/rating-eligibility.json`).
- [ ] Rating page usable at 360px; star buttons ≥44px; axe 0 serious violations.
