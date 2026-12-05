Status: Built (kept current)

# Changelog

Newest first. One line per change that users or the team would notice. Headings: Added / Changed / Fixed / Removed / Security.

## 2026-12-05

### Changed
- Copy fixes: the login page's Students line now describes school students; How we earn says Studio is paid "Per project" (no packages); the Studio FAQ says videos and designs are yours once the job is paid; Headhunting says "Healthcare or admin" and "sales staff" instead of niche roles.
- **Headhunting** now sells any role, not just teachers and developers. The example shortlist in the hero has one-row tabs for four general roles (teacher, developer, manager, sales), each with its own test (demo class, coding task, case interview, sales role-play). All examples are Bangladesh-based. "Roles we fill" shows those four families plus a wider list (accountants, support, designers, healthcare admin and more). The brief form's role types and the rest of the copy are role-neutral.
- **Studio**: the three packages are gone. One "No packages to decode. Just call us." section has a big phone number, Call and WhatsApp buttons and what a quote can include. The page now leads with what most businesses can't do themselves: our creators do the talking on camera (new hero "We get on camera. You get the customers."). Coaching the client's own team is now a small optional extra, not the pitch.
- **Student accounts** are for school students (13+) who want a tutor. Their account shows the steps and a one-tap WhatsApp message to a parent with their class and subjects already filled in. University students pick Tutor.

### Fixed
- Match page on phones: the 24-hour stamp no longer pokes past the screen edge and causes sideways scrolling.

### Added
- WhatsApp, Facebook and Instagram logos (brand colours, white mark) on every WhatsApp button, the footer's social links and the About contact tile (`assets/img/brand/`). The footer's Contact list has a WhatsApp line and matching icons.
- **Age check (13+) everywhere people give us their details.** Onboarding asks "How old are you?" (Under 13 / 13–17 / 18 or older). Under 13 can't make an account, though they can still use the site. 13–17 must also tick that a parent or guardian agrees. Guardian and business accounts are 18+. The join forms and "I'm interested" have a required "I'm 13 or older. If I'm under 18, a parent or guardian knows and agrees." box, which isn't sent, so the Apps Script payload is unchanged. Database: `profiles.age_band` and `guardian_consent_at`, enforced in `complete_onboarding` and locked after the first answer. `npm run test:db` now runs 103 checks.

## 2026-12-04

### Added
- `npm run test:db`: applies every Supabase migration to an in-memory Postgres (PGlite) with a stand-in for Supabase's auth and roles. It runs 96 checks as anon, each kind of user and admin, then checks that the rollback steps return to the baseline exactly (`supabase/tests/`). PGlite is installed with `--no-save`, so the site still has no dependencies.

### Security
- Migrations: database functions are now revoked from `anon` and `authenticated` as well as `public`. Supabase grants every new function to both by default, so the public could call `next_post_code()` and use up FL numbers.

### Fixed
- Migrations: the profile protection trigger no longer blocks the owner's SQL editor or the service key, which have no `auth.uid()`. Before, suspending a user or fixing an email by hand was silently undone. The `…000100` rollback now drops tables before the `is_admin()` function their policies use.

## 2026-12-03

### Added
- **Accounts (mock mode only; live switch `ACCOUNTS_LIVE` is off).** `/login/` (email + 6-digit code, or "Continue with Google"; the first login creates the account, no passwords), `/welcome/` onboarding (Guardian / Tutor / Student / Business, then 2–3 questions for that type: students pick school or university; then name, phone, area and consent), and `/account/`, which pitches each type differently: guardians track their requests (status and how many tutors applied), close them and see FreeLink Match; tutors get a saved profile, "tuitions that fit you" with one-tap apply, and their application history; school students get a "send this to a parent" pitch; university students get "become a tutor"; businesses get Studio and Headhunting cards. Everyone can edit details, add a role, download their data or delete the account. The header shows "Log in" or an account menu; the mock bar has an "Act as" switcher with eight sample people. Logging in stays optional: every form and WhatsApp works without it, and logged-in users get prefilled forms (guardian requests also land in the approval queue, tutor details update their profile).
- **Admin dashboard `/admin/`** (admins only): overview tiles (waiting, open, new posts, interests, fill rate, stale posts, sign-ups by type), approval queue (approve and publish with the next FL code, edit first, or reject with a reason), all posts (search, status filter, create, edit, close, reopen, mark matched from the list of interested tutors, delete and restore, close everything older than 30 days), users (make admin, Studio client or Employer roles, suspend; you can't remove your own admin role or suspend yourself) and an activity log of every admin action.
- **Supabase migrations** in `supabase/migrations/`, written against the owner's export of the live tables (`registrations`, `posts`, `post_interests`). **Not applied.** See `supabase/README.md`.
- Custom scrollbar: slim navy thumb on a paper track, red on hover (Chrome, Edge, Safari, Firefox).
- Scroll animations on every public page: blocks and cards fade and rise 18px as they come into view, cards in a row ripple in 70 ms apart. Hidden only once the script runs, skipped entirely with "reduce motion", and a scroll safety net shows anything already above the fold so nothing is ever left invisible (`assets/js/lib/reveal.js`).
- `/studio/` (FreeLink Studio) and `/headhunting/` (FreeLink Headhunting) pages, live now at the owner's request (both are existing revenue streams). Studio sells full video production (ideas, scripts, filming, our own on-camera creators for camera-shy clients, editing, motion graphics) for every industry, with schools, coaching centres and study abroad agencies as the speciality plus posts and campaigns; Headhunting sells vetted shortlists of teachers and developers with a pay-on-hire fee. Brief forms open WhatsApp with the answers filled in; nothing is sent to our servers. Linked from the footer, How we earn and two new nav tabs after FreeLink Match. The nav groups tabs by audience: "For tutors" over Join (which now goes straight to /join/tutor/), "For guardians" over FreeLink Match, and one "For businesses" sticker over Studio and Headhunting; all four audience tabs have a pale blue tint (on phones these are small headings in the menu). Between 1200 and 1439px the "Tutors pay 0%" badge beside the logo is hidden so the 8 tabs fit.
- `npm run dev` starts a local dev server (plain Node, no dependencies, no `npm install`). Clean URLs, real 404 page, no caching.

### Changed
- Footer link "How we make money" is now "How we earn".
- Free board copy no longer promises a phone call (owner: FreeLink only calls for FreeLink Match). Everywhere it said "we call you", it now says FreeLink passes interested tutors' details to the guardian, who contacts them directly: home, About, posts board, the "I'm interested" confirmation and the guardian join page.
- About page redesigned: ruled hero with a taped "first month's pay" note (media cut vs. FreeLink), navy mission band, four icon value cards, colour-coded how-it-works steppers (tutors navy, guardians red) and contact tiles. Own stylesheet `assets/css/pages/about.css`; the policy pages keep `prose.css`.
- How we earn page redesigned in the same style: a red "Tutors pay Tk 0" stamp, one card per revenue line (who pays, what for, when, and a green "Tutors pay nothing" strip), a navy "What we never do" band, a free-board vs. paid-Match comparison and a WhatsApp strip.
- FreeLink Match page rebuilt to sell the value: example shortlist in the hero, icon cards for what you get, a side-by-side "usual search vs. Match" table, FAQ and a closing call to action.
- Back to the cream notebook look (the white look from 2026-12-02 is reverted at the owner's request). Headings are Space Grotesk again; the red stamp is the accent.
- Board cards carry the FreeLink wordmark top right (so a screenshot of any card shows it is FreeLink) and an expanded-card footer with freelinktuition.com. The post age moved next to the interest count ("2 interested · 5h"); the full "Posted 5h ago" is in the details.
- Tagline: "By students, for students" (was "By a student, for students").

## 2026-12-02 (Phase 1, branch `feat/phase-1`)

### Added
- `/about/` and `/about/how-we-earn/` (honest list of who pays FreeLink; tutors never do).
- `/policies/` with seven draft policies (privacy, terms, conduct, safeguarding, refunds, complaints, cookies). Marked "Draft, under review" and `noindex` until a lawyer reviews them.
- FreeLink Match page: price tiers (Tk 300/400/500, placeholders), the 24-hour promise, what "checked" means, and the refund summary, all shown before the WhatsApp button.
- Board: compact ticket rows (5 per phone screen) that expand in place, Compact/Detailed switch, sort (newest, highest pay, open first), "Load more" (30 at a time), single-post links `/posts/?id=FL-0150`, Share link button, loading skeletons, error state with Retry.
- Consent line with a privacy-notice link on the guardian, tutor and "I'm interested" forms.
- Footer "About" column with About, How we make money, Policies, Privacy and Refunds.

### Changed
- Look: white base instead of cream, to match the Instagram posts. Navy `#1B2A63` stays the brand colour; royal blue `#1F4AE0` is the new accent; headings use Poppins (ADR-0004 revision).
- Main nav: "How it works" and "Why us" replaced by "About".
- Wording: "0%" and "never pay" now only refer to tutors; guardians are told posting is free and Match is optional (ADR-0006).
- The board fetches the newest posts first from the server. Before, an unordered `limit 100` could leave the newest posts out.
- supabase-js pinned to 2.120.0 instead of the floating `@2`.

### Removed
- NID/passport number and exact address fields from the public guardian and tutor forms (ADR-0010). The forms now ask for an area instead.
- The matched tutor's name from public board cards.

## 2026-12-02 (planning)

### Added
- FreeLink Match structure template (pricing tiers, flow, refund rules, message templates, ledger), all placeholders for the owner to tweak.
- Planning-phase documentation: master plan, open questions, seven feature specs, ADR-0001 to ADR-0013, schema plan and planned SQL (not applied), runbooks, test plan, start-here guides (branch `docs/plan`).
