Status: Draft · 2026-12-02

# Review notes: sceptical re-read of the plan

What I looked for: contradictions between docs, especially the "0% / no fee" claims, auth gaps, and mock/live gaps. I also checked the SQL for policies that wouldn't work as written. Each item says what was wrong and what changed.

## Fixed during review

| # | Problem found | Where | Change made |
|---|---|---|---|
| 1 | **Wrong brand colour.** The first swatch (`#0059F5`) was withdrawn by the owner; the correct FreeLink blue is navy `#1B2A63`. Contrast and design implications are completely different (navy nearly equals the ink and chalk colours) | brand-colours SPEC, R-004, ADR-0004, listing-cards SPEC, OQ B-1/B-2 | Re-measured; rewrote spec, research note and ADR; merged chalk into brand; links underlined; added OQ B-6 (warm accent) |
| 2 | **Anon interest inserts would always fail** under planned 0003: the policy's `exists (select … from posts)` runs as anon, who can't read `posts` under RLS | `0003_posts_hardening.sql` | Added `post_is_open()` security-definer helper; added a note to align the phone regex with what the browser actually sends |
| 3 | **Planned view silently changed live behaviour** by hiding `unavailable` posts | 0003 | Removed the filter; made it an explicit owner option |
| 4 | `tutor_details` policy contained a no-op check (`checked_at is not distinct from checked_at`), so users could mark themselves "checked" | `0001_profiles_roles.sql` | Replaced with a `before insert or update` trigger that only lets admins set `checked_at/checked_by` |
| 5 | Security spec RLS table said anon insert-only on `post_interests` arrives in **Phase 2**, while 0003 and the master plan put it at **Phase 3 day 1** | cloudflare-and-security SPEC | Aligned to Phase 3 day 1 (step A), Edge Function later (step B) |
| 6 | ADR-0006 referred to a "build-check", contradicting ADR-0001 (no build) | ADR-0006 | Now "a test in the suite, run before every upload" |
| 7 | Caching advice said `immutable` and then said not to use it | cloudflare-and-security SPEC B2 step 9 | Rewritten: no `immutable` without hashed filenames; 30 days for fonts/images |
| 8 | `CHANGELOG.md` was planned at the repo root, but this session may only write under `docs/` | ADR-0013, runbooks | Moved to `docs/CHANGELOG.md` everywhere |
| 9 | Terms outline said "18+ to register", but some tutors may be under-18 HSC students | about-and-policies SPEC | Added OQ L-8; outline now points to it |
| 10 | **Ratings gap:** most guardians/tutors have no account at match time, so `matches` party columns are null and nobody could ever rate | rating-system SPEC | Added the account-linking flow and an audited `admin_link_match_party` RPC to build in 0004 |
| 11 | Headhunting CV section had a confusing sentence about uploads "before auth exists" | headhunting SPEC | Clarified: login exists by Phase 6; early demand test collects no candidate data |
| 12 | "Existing Playwright approach" in the prompt, but no tests in the repo | TEST-PLAN, master plan | Stated plainly; Phase 0 creates the harness and baselines first |

## Claims check (0% / free), re-verified

- Every "0%", "never pay", "no commission", "no media fee" in the new docs is scoped to **tutors**. ✅
- Guardian-facing "free" is always "free to post/join", with Match described as optional + priced. ✅
- How-we-earn page lists Match, Studio, Headhunting, and possibly sponsored posts (OQ P-8). ✅
- Instagram card wording changes to "TUTORS PAY NOTHING". ✅
- Remaining risk: "kept by tutors vs. a typical 50% media fee" relies on reported ranges (R-003, 40–70%). Acceptable with "typical"; revisit if challenged.

## Auth / mock / live gaps, re-verified

| Check | Result |
|---|---|
| Every admin write path goes through an RPC that writes `audit_log` | ✅ for posts, matches, ID verification, headhunting stages. **Gap left for the build session:** Studio lead status changes and rating moderation need RPCs (noted in 0006 and the rating spec) |
| Every feature has mock and live behaviour | ✅ all seven specs |
| RLS can be tested without touching live | ✅ local Supabase via Docker (TEST-PLAN P3) |
| Secrets never client-side | ✅ only anon key, Turnstile site key, endpoints in `config.js` |
| Admin protected in depth | ✅ Access + Auth + RLS + audit (ADR-0008) |
| Pages under `/docs/`, `/prompts/`, `/tests/` not served after the Pages move | ✅ `_redirects` rules in runbook |

## Known weaknesses I did not resolve (need owner, lawyer, or live access)

1. **Live schema unknown** (OQ S-2): all of 0003 is an assumption about a base table called `posts`.
2. **Bangladesh law**: R-001 sources disagree on amendments and on a possible 2026 Act. Every legal statement is marked for professional verification.
3. **Effort ranges** assume owner answers arrive within days. Waiting time is not included.
4. **Free-tier numbers** (Cloudflare Workers quota, Access seat limit, Supabase email limits) are unverified; R-002 flags each.
5. **Which site version is live** (old single-file vs restructured branch) is not known (STATE file, R14).
6. **Navy palette look**: contrast is fine, but whether it *looks* right needs the owner's eye on screenshots.
