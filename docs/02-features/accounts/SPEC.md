Status: Built in mock mode · 2026-12-03 (live waits for S-1) · Decision records: [ADR-0002](../../03-decisions/ADR-0002-auth-method.md), [ADR-0008](../../03-decisions/ADR-0008-where-admin-lives.md), [ADR-0009](../../03-decisions/ADR-0009-identity-model.md) · Migrations: `supabase/migrations/20261203000100` … `000500` (not applied)

# Accounts, onboarding and the admin dashboard

## Goal
Give every visitor one FreeLink account. A short onboarding asks who they are (guardian, tutor, student, business) so the site can pitch them the right thing. The team gets an admin dashboard to run the board (approve, edit, close, reopen, delete posts) without the Supabase dashboard.

Owner request 2026-12-03: "a log in accounts system … onboarding for all new regular users … asking if they are a business or guardian or tutor or student so we can focus pitch them each … admin account admin dashboard administrate all board posts and manage posts".

## Owner answers 2026-12-05 (supersede the student answer below)
- **Student = a school student looking for a tutor.** Not university students: they pick Tutor. Students can't post a request themselves (a parent pays and decides). Their account is a warm lead: the steps, a link to the board, and a one-tap WhatsApp message to a parent with their class and subjects. Onboarding stores class, curriculum and subjects only.
- **13+ everywhere.** Owner: "we should confirm that everywhere anyway". Onboarding asks the age band. Under 13 is refused (the site stays usable). 13–17 also confirm a parent or guardian agrees, because Bangladesh's Personal Data Protection Ordinance 2025 is reported to define a child as under 18 and to require parental consent. Guardian and business accounts are 18+. The join forms and "I'm interested" carry a required 13+ box. Needs lawyer review (L-1, L-8): whether a tick-box is enough "verifiable" consent, and whether the 2026 amendment changed the age.

## Owner answers 2026-12-03
- **Student = both, ask which.** "School or university?" School students: pitched to pass the request to a parent (FreeLink Match); store level only, no school name. University students: pitched to become tutors (feeds tutor onboarding). Minimum age still waits on L-8.
- **Login is optional.** Request forms, "I'm interested" and WhatsApp keep working without an account; logging in adds prefill, history and tracking.
- **v1 extras, all four:** guardian request tracking · tutor profile + application history · admin approval queue (new posts wait for approval before the board) · admin users + simple stats tiles.
- **Mock first.** Build and test everything in mock mode now; live wiring waits for Supabase access (S-1).

## Build notes 2026-12-03
- Live schema from the owner's export: `registrations` (role guardian/tutor, user_email, name, phone, details jsonb), `posts` (status available/matched/unavailable, guardian_name/phone/address, board columns, interest_count), `post_interests` (post_id, tutor_name, tutor_phone). The view `posts_public`, RLS policies and triggers were not in the export (S-2 still partly open).
- Migrations replace planned-sql 0001–0003. Choices made: `student` added to `app_role`; Business is `profiles.primary_audience`, not a role (studio_client/employer stay admin-granted); short onboarding answers in `profiles.onboarding` (jsonb) instead of one table per type, except `tutor_details`; approval queue = `posts.status = 'pending'`, hidden by `posts_public`; soft delete (`deleted_at`, `deleted_reason`); `posts_public` counts interests itself; registrations get linked to an account by email when onboarding finishes.
- Code: `assets/js/lib/accounts.js` (facade) → `accounts-mock.js` (now) or `accounts-live.js` (Supabase Auth + RPCs, written, untested). Switch: `ACCOUNTS_LIVE` in `config.js`.
- Logged-in guardians submitting the join form create a pending post as well as the usual Apps Script email, so the team may see both. Decide on day 1 of live whether the queue replaces the email.
- Live "delete my account" needs the service key, so it currently asks the person to message FreeLink (Edge Function `delete-account` planned).
- SQL tested 2026-12-04 on PGlite with a Supabase stand-in (`npm run test:db`: 96 RLS/RPC checks plus a rollback check; see `supabase/README.md`). Two bugs were found and fixed: functions were still callable by anon through Supabase's default grants, and the profile trigger blocked the SQL editor. Not yet run on real Supabase.
- Not done yet: custom SMTP; Google OAuth client; Cloudflare Access on `/admin/`.

## What already exists (do not redesign)
- Login method decided: email 6-digit code first, Google second, phone SMS later only if needed (ADR-0002).
- One profile per person, many roles (ADR-0009). Draft SQL in `0001`.
- Admin lives at `/admin/*` behind Supabase Auth + RLS + (later) Cloudflare Access; all admin writes go through logged RPCs into `audit_log` (ADR-0008).
- `/admin/post/` (card generator) and `/admin/inbox/` (mock only) exist, unprotected and unlinked.

## Users and stories
- **Guardian:** I want to see my requests, who is interested, and buy FreeLink Match in one place.
- **Tutor:** I want a saved profile so "I'm interested" is one tap, and to see what I applied to.
- **Student:** (meaning to be confirmed, see Questions) school student who needs help, or university student who could tutor.
- **Business:** I want to brief Studio or Headhunting and follow progress.
- **Admin:** I want to manage every board post and see who is interested, with a record of who changed what.

## Scope (v1)
**In:**
1. `/login/`: email → 6-digit code; "Continue with Google". Same page creates an account on first use (no separate sign-up form).
2. `/welcome/` onboarding (first login only, about 30 seconds):
   - Step 1 "Which describes you?" four big cards: Guardian (parent) · Tutor · Student · Business. One pick sets the primary pitch; more roles can be added later.
   - Step 2 (short, per type): Guardian: area + class of child. Tutor: university, subjects, areas. Student: school or university level. Business: "What do you need?" Studio / Hiring / Both + organisation name.
   - Step 3: name, phone (optional for some), consent lines; then land on a tailored home.
3. `/account/` dashboard, tailored by role:
   - Guardian: my requests and their status, interested-tutor count, "Get FreeLink Match" upsell, close my request.
   - Tutor: my profile, my applications, suggested open tuitions for my subjects/areas.
   - Student: pitch matching the agreed meaning (see Questions).
   - Business: Studio and Headhunting pitch cards + "Send a brief" (prefilled).
   - Everyone: edit details, add another role, privacy (download / delete my data), sign out.
4. Header: "Log in" when signed out; avatar/initial menu when signed in. Pages pitch by role (e.g. home hero CTA changes for a logged-in tutor).
5. `/admin/` dashboard (admin role only):
   - **Posts:** table of all posts with search and filters (status, curriculum, area, date). Actions: create, edit, approve/publish, hide, close, reopen, mark matched, delete (soft delete + reason). Bulk close of stale posts.
   - **Interests:** per post, who applied (the existing inbox, made live).
   - **Users:** list, search, roles (grant/revoke admin), suspend.
   - **Audit log:** who did what, when.
   - Home tiles: posts open / new today / interests this week / stale posts (older than N days).

**Out (later, listed in Brainstorm):** ratings, ID verification, Studio client portal, Headhunting employer portal, payments, notifications by email/WhatsApp, analytics charts.

## UX flows (360–390px)
```
[Log in] → email → code (6 boxes, resend in 60s) → first time? → /welcome/
/welcome/  ① Which describes you?  [Guardian] [Tutor] [Student] [Business]
           ② 2–3 questions for that type
           ③ Name · phone · consent → "You're in" → tailored /account/
returning user → back to the page they came from (?next=)
```
Empty states: guardian with no requests → "Post your first request (free)". Tutor with no applications → three matching open tuitions.
Errors: wrong/expired code, too many attempts (Supabase rate limit), offline.

## Data model (changes to the draft SQL)
| Change | Why | Class |
|---|---|---|
| Add `student` and maybe `business` to `app_role`, or map Business → `studio_client`/`employer` | Onboarding has four choices; ADR-0009 has no student role | I |
| `profiles.primary_audience` (`guardian|tutor|student|business`), `profiles.onboarded_at` | Decide the pitch; resend unfinished users to `/welcome/` | I |
| `profiles.status` (`active|suspended`), admin-only column | Admin can suspend abusive accounts | I |
| `posts.owner_profile_id` (nullable), `posts.deleted_at`, `posts.hidden_reason` | Guardian "my requests"; soft delete | I |
| `post_interests.tutor_profile_id` (already planned in 0003) | Tutor "my applications" | I |
| Business detail: `business_details(profile_id, org_name, needs text[])` | Pitch Studio vs Headhunting | I |
Allowing users to self-add `studio_client` changes ADR-0009 (today admin-granted). Proposal: self-chosen `business` interest is just `primary_audience`; real `studio_client`/`employer` roles stay admin-granted once there is a deal.

## Security / privacy
- Pages are not secret; data is. RLS on every table; `is_admin()` checks; admin writes only via `security definer` RPCs that write `audit_log`.
- Admin pages without Cloudflare Access (blocked on H-1) are still safe because no data comes back without an admin session, but Access stays planned as a second lock.
- Students may be minors (L-8, D-4): minimum age and what we store must be settled before a Student option goes live.
- No passwords stored. Supabase built-in email has low hourly limits: custom SMTP needed before launch.
- Account deletion deletes the profile and detaches (not deletes) posts/interests; logged.

## Mock vs live behaviour
| | Mock (localhost / `?mock=1`) | Live |
|---|---|---|
| Login | Any email; code is always shown on screen; session in `localStorage` `freelink-mock-auth` | Supabase Auth email OTP / Google |
| Role switcher | Mock bar: "Act as: Guest · Guardian · Tutor · Student · Business · Admin" | none |
| Data | `assets/data/mock-people.json` + mock store; admin edits persist in `localStorage` | Supabase tables via RLS |

## Dependencies
- **S-1 Supabase access** for anything live (still open). Everything above can be built and tested in mock mode now, as the master plan already allows.
- L-8 (minimum age), D-4 (students' data), A-1 (admin list), custom SMTP sender, Google OAuth client (owner's Google account).

## Risks
| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Making login required scares guardians away | Medium | High | Keep forms and WhatsApp working without login; login adds convenience |
| Email codes land in spam / slow | Medium | Medium | Custom SMTP with SPF/DKIM; Google button |
| Student accounts from under-age users | Medium | High | Age question + rules from L-8; store only level, not school name |
| Admin page reachable but data protected only by RLS | Low | High | RLS tests on local Supabase; Access once domain is on Cloudflare |

## Effort (estimate)
- Mock build: auth lib + login + onboarding + account (5–7 days); admin dashboard posts + interests + users + audit (5–8 days).
- Live wiring once Supabase access exists: migrations 0001–0003 updated, RLS tests, SMTP, Google (5–8 days).

## Phase
Phase 3 in the master plan. The mock build can start now (before Supabase and Cloudflare); going live waits for S-1.

## Brainstorm: more things accounts unlock (not in v1 unless the owner picks them)
**Guardians:** status timeline per request · see interested tutors' profiles in the account instead of only by phone · buy and track FreeLink Match, with refund status · repost or renew a closed request in one tap · rate the tutor after a match · several children under one account (class only, no names) · saved details prefill every form.
**Tutors:** saved profile prefills "I'm interested" · application history and outcome · alerts for new posts matching subjects/areas · availability on/off · "checked tutor" badge after verification · ratings and an opt-in public profile · referral rewards for bringing guardians · shareable profile link for WhatsApp.
**Students:** school students: study resources, pass the request to a guardian with one link · university students: "earn by tutoring" funnel into tutor onboarding.
**Businesses:** Studio client portal (brief status, drafts to approve, content calendar, invoices, file uploads) · Headhunting employer portal (job briefs, anonymised shortlist review, interview status) · candidates: CV on file, job applications, alerts.
**Admins:** approval queue before posts go public · duplicate/spam detection · stale-post auto-close · tutor verification queue · rating moderation · Match orders pipeline · Studio and Headhunting lead pipelines (kanban) · broadcast to tutors in an area · analytics (posts per week, fill rate, time to match, Match revenue) · CSV export · data deletion requests · post-card generator wired to real posts.
**Platform:** fewer fake "I'm interested" clicks when tied to accounts · notification preferences (email / WhatsApp) · privacy centre (download / delete my data) · referral codes · personalised home page.
