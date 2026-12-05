Status: Draft · 2026-12-02 · **Blocked for launch on OQ L-4 (recruitment licensing), M-2 (business registration), L-1 (contracts).** Decision record: [ADR-0007 headhunting fee model](../../03-decisions/ADR-0007-headhunting-fee-model.md). Planned SQL: `0007_headhunting.sql`.

> **Owner decision 2026-12-03:** this is an existing revenue stream, so the public page is live now instead of waiting for the phase above. `/headhunting/` is built (static page, WhatsApp-composed brief form, no backend, no payments taken on the site). Placeholders marked `TODO(owner)` in the page.

# FreeLink Headhunting (recruitment)

## Goal

Help employers (companies, schools/institutions, tech firms) hire **long-term employees** (coders, teachers, other roles) by giving them a short, vetted shortlist. Revenue comes from employers. Candidates never pay.

## Users and stories

- **Employer:** "I need a maths teacher for Class 6–8 by March / a junior React developer. Send me 3–5 people worth interviewing."
- **Candidate:** "I want to be considered for good jobs without paying an agency, and I want to know who sees my CV."
- **Admin (recruiter):** "I need one place to track briefs, candidates, shortlists, interviews and placements, and to know when a guarantee period ends."

## Client journey (employer)

```
1 Brief      Employer fills /headhunting/employers/ form (or call) → admin calls within 1 working day
2 Agreement  Fee terms + role spec confirmed in writing (contract template: lawyer, L-1)
3 Sourcing   Admin searches candidate pool + targeted outreach (LinkedIn, university groups, FreeLink tutor alumni)
4 Vetting    Screening call → skills check (coding task / demo lesson) → reference check (2) → ID check at offer stage
5 Shortlist  3–5 candidates sent as anonymised profiles first; full CV shared only after the candidate agrees to this employer
6 Interviews Employer interviews; admin coordinates
7 Offer      Employer offers; candidate accepts; start date
8 Placement  Invoice on start date (success fee); guarantee period starts
9 Guarantee  If the hire leaves/is let go in the guarantee period → free replacement search (or partial refund: ADR-0007)
```

## Candidate side

- `/headhunting/candidates/`: register: name, phone, email, current role, skills (tags), years of experience, desired roles, expected salary range, location, notice period, CV upload (PDF ≤ 2 MB), LinkedIn/GitHub (optional), **explicit consent** to (a) store the CV for up to 12 months and (b) be contacted about roles. Separate checkbox for (c) "share my profile with employers only after asking me each time" (default, cannot be unchecked in MVP).
- Candidate can ask for deletion at any time (`/account/` once auth exists; by WhatsApp/email before).
- No public candidate profiles, ever.

**Can a tutor be a candidate?** Yes. Tutors are often final-year students looking for first jobs; that's an asset. Rules: separate consent (being a tutor does not put you in the candidate pool); tutoring ratings are **not** shared with employers unless the candidate asks; a tutor's active tuitions are never disclosed. One account, two roles (ADR-0009).

## Employer lead form (`/headhunting/employers/`)

Organisation*, contact name*, phone*, email*, role title*, type (teacher/coder/other), number of hires, location / remote, salary range (BDT/month)*, start by, must-have skills, message. Consent line. Turnstile.

## Job-posting object (distinct from tuition posts)

Tuition posts are short-lived, public, low-value, many. Jobs are fewer, often confidential, long-lived, with a pipeline. Different table: `hh_jobs`, never in `posts`.

| Field | Notes |
|---|---|
| `id`, `employer_id` | |
| `title`, `category` (teaching / software / other), `seniority` | |
| `location`, `work_mode` (onsite/hybrid/remote) | |
| `salary_min`, `salary_max` (BDT/month), `salary_public` bool | |
| `description`, `requirements` | |
| `status`: `draft → open → shortlisting → interviewing → offer → filled \| on_hold \| cancelled` | |
| `is_public` bool | Most jobs confidential; public ones listed at `/headhunting/jobs/` (Phase 6b) |
| `fee_model`, `fee_amount_or_pct`, `guarantee_days` | From the agreement |
| `opened_at`, `filled_at` | |

## Pipeline stages (applications)

`hh_applications.stage`: `sourced → contacted → screening → assessment → shortlisted → shared_with_employer → interview → offer → placed → guarantee_passed | withdrawn | rejected`. Every stage change → `audit_log` + `hh_application_events(application_id, from_stage, to_stage, note, actor, at)`.

Admin UI (`/admin/headhunting/`): board view per job (columns = stages), candidate search by skill/location, a "guarantee ends soon" list.

## Fee model options (ADR-0007)

| Model | How it works | Pros | Cons |
|---|---|---|---|
| **Success fee** (recommended for MVP) | Paid only when the hire starts. Placeholder: **one month's gross salary** or a % of first-year salary (OQ M-5) | Easy sell to small employers; no risk for them | FreeLink carries the risk of unpaid work |
| Retainer + success | e.g. ⅓ up front, rest on hire | Commits the employer; funds sourcing | Harder sell for a new brand |
| Fixed fee per role | Flat amount per hire | Simple for teachers/junior roles | Underprices senior roles |
| Subscription | Monthly fee for ongoing hiring | Predictable | Needs volume we don't have |

Guarantee/replacement: **60 days** placeholder (one free replacement search; no cash refund) (OQ M-5). Market norms in Bangladesh not researched yet: **Phase 6 research task** (`R-007`).

## Vetting steps

| Step | Teachers | Coders | Other |
|---|---|---|---|
| Screening call (15 min) | ✓ | ✓ | ✓ |
| Skills | 10-min demo lesson (video call) | Take-home task or live exercise (≤2h, unpaid tasks kept short) | Role-specific |
| References | 2 | 2 | 2 |
| ID check | At offer stage, via private upload, deleted 30 days after placement (ADR-0010 pattern) | same | same |
| Safeguarding (teachers of minors) | Ask for any legally available background check (L-5) | — | — |

## Legal/compliance points to verify (lawyer)

1. **Licence** to operate a recruitment agency in Bangladesh, domestic only (OQ L-4). Overseas placement is clearly regulated separately; **we exclude overseas placement entirely.**
2. Contract templates: employer terms (fee, guarantee, non-circumvention: employer must not hire a shortlisted candidate directly for 12 months without paying), candidate terms.
3. Data protection: CVs = personal data; consent wording, retention, cross-border storage (Supabase region) (R-001, L-3).
4. Anti-discrimination: job descriptions must not ask for religion/gender unless legally justified (check local law); FreeLink can refuse such briefs.
5. VAT/tax on fees (OQ M-7).

## CV storage plan (never public)

- Supabase Storage bucket **`cvs`**, **private**. Path `cvs/{candidate_profile_id}/{uuid}.pdf`.
- Upload: candidate (logged in) uploads to their own folder only (storage policy on `auth.uid()`). Login exists by then, because Phase 6 runs after Phase 3. The optional early demand-test page collects **no** candidate data, so it needs no upload.
- Read: candidate reads own; admin reads all via **signed URLs with 5-minute expiry**; employers **never** get bucket access. Shared CVs are sent as a watermarked PDF ("Shared with {employer} by FreeLink on {date}") by admin, or as a signed link that expires in 72h.
- Validation: PDF only, ≤ 2 MB, MIME + magic-bytes check in the Edge Function; filename discarded.
- Retention: deleted 12 months after last candidate activity, or on request; a scheduled function lists due deletions for admin confirmation.
- No CV ever goes to Apps Script, email attachments, or the Google Sheet.

## URLs

| URL | Purpose | Phase |
|---|---|---|
| `/headhunting/` | What it is, who for, how it works, fee summary, FAQ | 6 |
| `/headhunting/employers/` | Employer brief form | 6 |
| `/headhunting/candidates/` | Candidate registration (needs login for CV upload) | 6 |
| `/headhunting/jobs/` | Public job list (only `is_public` jobs) | 6b |
| `/admin/headhunting/` | Pipeline | 6 |

Linked from footer + how-we-earn page + a main nav tab "Hiring staff? Headhunting" (owner decision 2026-12-03).

## Data model (SQL in `0007_headhunting.sql`)

`hh_employers`, `hh_employer_contacts`, `hh_jobs`, `hh_candidates` (1:1 with `profiles` where role `candidate`), `hh_candidate_skills`, `hh_applications`, `hh_application_events`, `hh_placements(application_id, start_date, fee_amount, invoice_status, guarantee_ends_on)`. Storage bucket `cvs`.

## Security / privacy

Data class: CV, salary expectations, references = **S1 (sensitive)**. ID scans = **S2**. RLS: candidates own rows only; employers (Phase 6b, if they get logins) see only `shared_with_employer`+ applications for their own jobs, through a view that excludes contact details until `interview` stage; admins all, with audit. Threats T9 (CV leakage) and T10 in the security spec.

## Mock vs live behaviour

| | Mock | Live |
|---|---|---|
| Employer form | Logged + stored in mock store | Edge Function → `hh_employers` + `hh_jobs (draft)` |
| Candidate registration | Mock auth session; CV "upload" stores only the filename and size in mock store, file never read | Supabase Auth + Storage upload + `hh_candidates` |
| Admin pipeline | `assets/data/mock-headhunting.json` (3 employers, 5 jobs, 20 candidates with fake names) | Tables via RLS |

## Dependencies

Phase 3 auth + storage; L-4 (blocker), M-2, M-5, L-1; Turnstile; admin UI pattern from Phase 3–4.

## Risks

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Operating without a required licence | Unknown | High | Hard blocker: no launch before L-4 |
| CV leak | Low | High | Private bucket, signed URLs, no email attachments, audit |
| Employer bypasses fee (hires directly) | Medium | Medium | Anonymised shortlist first; non-circumvention clause |
| Founder bandwidth | High | Medium | Start with 1–2 roles from the owner's network (teachers) before coders |
| Tutors' trust if they feel "sold" to employers | Low | Medium | Separate opt-in; never share tutoring data |

## Effort

**L** (3–5 weeks) for forms, candidate auth + CV upload, admin pipeline, mock data, tests. Plus lawyer time (outside our control).

## Phase

Owner (OQ P-1, 2026-12-02): Headhunting is **equal priority** with Studio. So:
- **Phase 2 (demand test, S effort):** static `/headhunting/` page + **employer-only** brief form → Worker → Apps Script (`form=employer`). Wording: "We're opening soon; tell us what you're hiring for." No candidate data, no CVs, no fees taken. The licence question (L-4) doesn't block *asking* employers about demand, but the lawyer should confirm even that before it goes public.
- **Phase 6 (full):** candidates, CVs, pipeline, placements. Still blocked on L-4 and business registration (M-2 "not yet").

## Acceptance criteria (testable)

- [ ] `cvs` bucket is private: unauthenticated GET of a known object path returns 400/403 (local Supabase test).
- [ ] Candidate A cannot list or download candidate B's CV (storage policy test).
- [ ] Upload of a non-PDF or >2 MB file is rejected by the Edge Function.
- [ ] No page under `/headhunting/` posts to Apps Script with a file or a CV field (Playwright request log).
- [ ] Every `hh_applications.stage` change creates an `hh_application_events` row and an `audit_log` row (trigger test).
- [ ] A candidate registration without the consent checkboxes cannot be submitted.
- [ ] `/headhunting/jobs/` shows only `is_public = true` jobs (mock and RLS test).
- [ ] Mock mode makes no network request outside same-origin.

## Owner change 2026-12-05
FreeLink headhunts all kinds of roles, not just teachers and developers. Roles already filled and paid for: Japanese language teacher, software developer, dental coder, manager. The page shows **general** roles, not those niche ones (owner, same day): the hero shortlist has tabs for teacher, developer, manager and sales, and "Roles we fill" shows those four families plus a wider list. Every example is Bangladesh-based, with no foreign firms.
