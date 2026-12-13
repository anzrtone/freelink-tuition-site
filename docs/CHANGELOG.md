Status: Built (kept current)

# Changelog

Newest first. One line per change that users or the team would notice. Headings: Added / Changed / Fixed / Removed / Security.

## 2026-12-13

- **Tuition IDs in the flyer format, on every post** (owner): codes now look like `FLT-052`, as on the Instagram flyers, and the card shows them the same way ("Tuition ID: FLT-052", light blue tag, top left, logo on the right; Bangla "টিউশন আইডি"). Migration `20261213000600_flt_post_codes.sql`: new format check, `next_post_code()` gives `FLT-` + 3 digits, a trigger gives any post an ID as soon as it is not pending (admin RPCs, the dashboard's table editor or any script), a check makes that a rule, old `FL-0007` codes become `FLT-007`, and board posts without one got one, oldest first. 8 new database tests (140 pass), rollback clean. Admin "new post" form, single-post links (`?id=FLT-052`) and the demo data use the new format. Applied on staging (the post is FLT-001); **not on live yet**. Before it goes on live, the numbering must continue after the last FLT number already used on Instagram: Owner: the last Instagram ID is **FLT-053**, so the migration continues from there (next post FLT-054). Staging's posts renumbered to FLT-054 (on the board) and FLT-055 (the removed duplicate). Live: `docs/04-database/live-snapshot/apply-step5-flt-codes.sql` (all-or-nothing, tested on a copy: the 2 live posts become FLT-054 and FLT-055, next FLT-056), not run yet.

## 2026-12-11

- **No raw errors, no blank waits** (owner). New `assets/js/lib/page-guard.js`, loaded on every page through the header: `friendly()` turns technical messages (network, expired login, row-level security, duplicates, rate limits, disabled login provider, Postgres errors) into plain English/Bangla, while our own short messages pass through; all account calls (`accounts-live.js`) now go through it. Account, admin, welcome and login show a spinner while they check the login, and a "This page didn't load" box with a Reload button if that fails or takes over 20 s. Any error nothing else caught shows a short note instead of failing silently. Pages served by Supabase itself (its own auth error pages) can't be styled; the fix there is not linking to options that aren't switched on (see the Google button).
- **Board card shows the website version once a post has text** (owner): the flyer picture now appears only on picture-only posts (no subject or class), and when it does it is shown whole (`object-fit: contain`, no more cropping of tall 4:5 Instagram flyers). On staging the first board post was filled in from its flyer (O Level, English medium, Edexcel, Chemistry and Physics, Suvastu Shahjadpur, ৳10,000) and the second, identical flyer posted 3 minutes later was removed as a duplicate (soft delete with a reason). The two live posts are still picture-only; the same edit happens from the admin dashboard once live login works.

## 2026-12-10

- **"Continue with Google" hidden on the real site** until Google is enabled in Supabase (new `GOOGLE_LOGIN = false` in `config.js`). The owner clicked it on staging and got Supabase's raw "provider is not enabled" error. Demo mode still shows it.
- **Login works with the email link** (owner: the staging project's email templates can't be edited without a custom SMTP sender). `sendCode` now asks Supabase for a link back to `/login/?next=…` (`emailRedirectTo`); supabase-js picks up the session there and the page moves on as before. The code box stays for projects whose template has `{{ .Token }}`. A used or expired link shows a clear message; opening the link in another tab logs the waiting tab in too. Login page text (English and Bangla) now talks about a link. Needs Supabase → Authentication → URL Configuration: Site URL and Redirect URLs for the site's address.
- **Privacy policy replaced with the owner's version** (PDF "FreeLink Privacy Policy", dated 10 Dec 2026). `/policies/privacy/` now carries its text word for word (sections: about, what we collect, how we use it incl. the Messenger/Instagram assistant and Gemini, sharing, storage and retention, deletion steps, children, changes, contact). Kept: the draft banner (lawyer review still pending) and the "English only for now" note on the Bangla site. Left out: the author name from the PDF header. "Privacy notice" link text renamed to "Privacy policy" (policies index, board interest form, How we earn, their Bangla dictionary keys). Gaps between the new text and what the website does are listed for the owner in the session (not changed in the text).

## 2026-12-09

- **Staging database prepared** (owner: a Developer role can't change the live project's login settings). `docs/04-database/live-snapshot/staging-setup.sql` builds the full live structure in a new, empty Supabase project (baseline + migrations 0050–0500, the 2 picture-only board posts, the public picture bucket; no people's data) and refuses to run on a project that already has tables. `assets/js/config.js` has a `STAGING` slot: once filled, every `*.vercel.app` address uses the staging project, shows a "Staging" bar, and never sends forms to the Google Sheet. freelinktuition.com keeps the live project.
- **Staging copy checked against a fresh live snapshot (2026-12-09):** tables, columns, indexes, constraints, 20 policies, 5 triggers, 29 functions (and who may run them), the view and the bucket all match. One difference was found and fixed: live never let visitors insert into `posts` directly, so the baseline migration now records `revoke insert on public.posts from anon`. Tests: 132 passed, rollback clean.
- **Staging project created and set up** (owner, via the Supabase connector, which can only see the owner's own organization, not live): `freelink-staging` (`gmjwarqxxqmubxgfozhj`, Singapore, free plan, $0). The seven migrations were applied in order (recorded in its migration history), then the 2 board posts and the picture bucket. Checked: 2 board posts, 0 interests, 20 policies, 29 functions, 6 triggers, 97 columns, grants and anon-runnable functions identical to live; with the public key the board reads, a write through the view gets 401, profiles return nothing. `config.js` STAGING slot filled: `*.vercel.app` uses staging once deployed. Still to do by the owner in the staging dashboard: sign-in settings (accounts-go-live A1, A3), then first admin.

## 2026-12-08

- **Live database hole closed.** Website visitors could add, edit and delete board posts through the `posts_public` view (it was writable and ran as its owner). Hotfix `20261203000050` applied by the owner; checked from outside. Tutors' phones and guardians' details were never readable. Findings: `docs/04-database/live-snapshot/SECURITY-CHECK-2026-12-08.md`.
- **Migrations tested against the real live schema.** The test baseline is now an exact copy of live. Found and fixed: 0300 would have left live's "accept any interest" rule in place, cancelling its checks. Security fixes: admins change data only through audited functions, suspended users are fully read-only, saved age cannot be changed by re-onboarding, spam brake on "I'm interested" (with clear messages on the board), audited tutor ID check. 132 database tests pass; every migration rolls back cleanly.
- **Migrations 0100–0500 applied on live** by the owner in three all-or-nothing steps (`docs/04-database/live-snapshot/apply-step1..3.sql`). The 4 existing logins got profiles. Interests are now checked; the owner's real test interest went through (board total 31 → 32). Accounts stay off on the site until auth settings, the first admin and the site upload.
- **The Vercel site is live** (owner): https://freelink-demo.vercel.app now reads the real board from Supabase, sends real interests and form submissions, and has accounts on (`ACCOUNTS_LIVE = true`). Mock data only runs on localhost or with `?mock=1`, which the admin dashboard opens with **Preview with demo data**; demo pages show a **Leave demo data** link. Logins need the Supabase sign-in settings (`accounts-go-live.md` A1, A3). The live interest inbox page points to the dashboard.
- **Accounts go-live runbook** (`docs/05-runbooks/accounts-go-live.md`): 6-digit code email templates, a custom email sender (Supabase's built-in one only reaches the team), allowed addresses, optional Google, and `apply-step4-first-admin.sql` (tested: refuses a placeholder, unknown or suspended email; logs the grant once).

## 2026-12-06

### Changed
- **The whole public site is in Bangla** (policies wait for the lawyer; admin stays English). Parents: home, guardian form, “what happens now” screen, Safety, How it works, Match. Tutors: the board (search, filters, “I’m interested” dialog) and the tutor form. Businesses: For businesses, Studio, Headhunting (prices and times from `business-facts.js` show in Bangla too). Also About, How we earn, 404, Log in, the welcome steps and every account view. Dictionaries are in `assets/i18n/bn/`. Board cards say খালি আছে / ম্যাচ হয়েছে / বন্ধ, সপ্তাহে 3 দিন, ৳9,000/মাস, 2 জন আগ্রহী. Names, subjects, areas and post codes people typed stay as typed, and everything sent to the team stays English.
- **Glossary agreed** (`docs/02-features/bangla/GLOSSARY.md`): English digits, “Matched” = ম্যাচ হয়েছে, class labels stay English (Class 9), policies stay English until the lawyer has reviewed them.
- **O Level, AS Level and A2 Level fill in “English medium”** on the home and guardian forms when the medium is still empty (`mediumFollowsClass` in `assets/js/lib/form-draft.js`). A medium the parent picked is never changed; switching back to another class clears only the one we filled in.

## 2026-12-05

### Changed
- **Bangla first** (ADR-0015): every page opens in Bangla; an **EN** button in the header and English · বাংলা in the footer switch and remember the choice. Header, footer, menu, the who-are-you switch, the saved-draft note and the welcome line are in Bangla (`assets/i18n/bn/common.json`); page text follows page by page. Bangla digits typed on a phone become 0–9. The header shows its full menu row from 1200px, and on phones the post button is short and Menu is icon-only.
- **Bangla style rules and glossary drafted** (`docs/02-features/bangla/GLOSSARY.md`): everyday Bangla with English only where parents already use it; fixed wording for buttons, menu and board cards; five open questions for the owner.
- **“How it works” is its own page** (`/how-it-works/`) instead of a jump to the middle of the home page: steps for parents, steps for tutors, and who pays for FreeLink. Linked from the menu and the footer.
- **Team demo on Vercel**: https://freelink-demo.vercel.app (project `freelink-demo`). Any `*.vercel.app` address always runs in mock mode (`mode.js`), so nothing reaches Supabase or the Apps Script from the demo. `.vercelignore` keeps docs, database files, scripts and local tools off it. Redeploy with `npx vercel deploy --prod` from the project folder.
- **Footer WhatsApp, Facebook and Instagram use FreeLink's own line icons** (new `fb` and `ig` in `icons.js`, plus the existing `wa`) instead of the full-colour brand badges, matching Call and email. The Studio “What do you get?” table became a simple list (what we do, and your part underneath).
- **Business prices, times and promises live in one file** (`assets/js/business-facts.js`) and fill every `data-fact` spot on Studio and Headhunting. Values still in [square brackets] are placeholders for the owner to set (highlighted yellow in mock mode only): Studio reel price, typical first project, ideas time, delivery time, rounds of changes; Headhunting fee, time to shortlist, replacement period, reference checks.
- **Studio says what you get, not what it promises.** New headline “Short videos for your business, made for you.”, a price and delivery line under it, and one way in (the brief) instead of a second one-field form. The placeholder reel box is gone. “Doing it yourself vs Studio” became “What we do / What you do”. Who it's for is one sentence. Steps and FAQ give times, rounds of changes and prices (new FAQs: how long, how many changes).
- **Headhunting gives its fee and timeline up front** (fee, time to shortlist, replacement period under the headline and in the FAQ), and the job-post comparison no longer puts down posting a job yourself.
- **Studio and Headhunting briefs can be sent without WhatsApp**: Call and Email buttons next to each brief.
- **Match lists what you learn about each tutor**: a new “What you learn about them” row (university and department, ID seen, subjects and classes taught, no complaints with us) and the FAQ now says you get a short profile of each. No police or background-check claim.
- **Half-filled forms are kept** (`assets/js/lib/form-draft.js`) on the home, guardian, tutor, account request, “I’m interested”, Studio and Headhunting forms. Saved in that browser only, filled back in with “We kept what you typed last time · Start over”, deleted after sending or after 7 days. Consent and age boxes are never kept.
- **Everyone lands on their own page** (`assets/js/lib/side.js`): after logging in or finishing the welcome steps, parents and students land on the home page (find a tutor), tutors on the board, businesses on the new `/business/` page. Admins keep the account page, and a specific page someone was heading to still wins. Tutors and businesses who open `/` from outside the site go to their page; a click inside the site never redirects. Guests aren’t shown an onboarding screen: their last “I need a tutor / I want to teach” tap is remembered instead.
- **The welcome steps end on the person's own page** with a short “You’re all set” line. A parent's class, medium and area fill in the home form.
- **New `/business/` page**: two plain choices, Studio and Headhunting, and a number to call.
- **Menu led by what parents need**: How it works, Posts, Match, Safety, About. Studio and Headhunting moved under **For businesses** (a small menu on desktop, a labelled group in the phone menu).
- **Guardian form speaks to parents.** The tick box now reads “I’m the child’s parent or guardian” (students 13–17 only with a parent’s OK) instead of the 13+ line. The phone field is “Phone or WhatsApp” and says we send tutors’ details on WhatsApp, or call. The post preview no longer shows an “I’m interested” button.
- **Home and guardian forms match**: the same sentence, the same class and medium dropdowns and the same wording, so answers carry over as they are. A typed “Other” medium (e.g. Cambridge) lands in the Other box. Class is now required on both.
- **“I need a tutor / I want to teach” always goes to the same place**: the home page for parents, the board for tutors.
- **The board shows the Match note once**, above the cards, instead of after every 6 cards.
- **Free safety checklist for parents** (`assets/js/lib/safety.js`, new page `/safety/`): what to check before the first class, once classes start, and what to do if something feels wrong (URGENT on WhatsApp, 999, Child Helpline 1098). The first part shows on the "what happens now" screen; the account page, home and footer link to the full page.
- **Match no longer sells through fear.** Its comparison is now "Free board or Match?": both work, the free side has no red crosses, and "checking them" on the free side links to the free checklist.
- **Days per week is required** on the home form, the guardian form, the account request form and the mock backend. The guardian form now shows its own message for missing fields and for phone numbers that aren't 11 digits starting 01 (the custom dropdowns hide the browser's own messages). The Apps Script and Sheet need a "Days per week" column.
- **After posting, parents see what happens next** (`assets/js/lib/request-done.js`) instead of "Thanks! We got your registration". It repeats back what they asked for and the number we'll contact, lays out today / usually within 1–2 days / then you choose, and gives WhatsApp buttons that already carry the request: correct a mistake, "no replies after 2 days?", and send it to Match without retyping. Logged-in parents get a link to the request in their account; the budget shows as "Tk 5,000". No request number is shown, because FL numbers are given on approval.
- **Home is for parents, not the job board** (guardian walk-through, 2026-12-05). The page opens with "Find a tutor for your child." and the fill-in-the-blanks request form, instead of a search over other parents' posts. The newest posts, "posted this week" links and tutors' salary numbers are gone from home; they stay on the board ("I want to teach"). "How does it work" became "What happens after you post?" and the cost section answers what it costs a parent. Empty blanks now look empty (grey hints like "which class?", dashed underline), and the form says what's missing instead of sending a blank request on.
- **FreeLink dropdowns.** Every select on the public pages and forms is now FreeLink’s own dropdown (`assets/js/lib/dropdown.js`): logo blue, rounded list with a soft shadow, tick on the chosen item, full keyboard and screen-reader support, and a sheet from the bottom of the screen on phones. The real select stays underneath, so field names and values are unchanged. Admin pages keep native selects.
- **“Other” takes your own words.** Picking Other (Studio business type, home and welcome curriculum, Headhunting role type) shows a text box, and what is typed is what gets sent. The home form’s curriculum list gained Other.
- **Match** “WhatsApp MATCH” bar is taller and roomier. WhatsApp buttons on blue now use a white WhatsApp mark (new `wa` icon) instead of the green logo; the footer keeps the green logo on white.
- **New look across the site (ADR-0014, from R-005 direction E "search first").** Plain white with the logo blue `#0267F3` instead of navy on cream; the system font instead of Space Grotesk, Inter and Caveat; no ruled paper, handwriting, stamps or offset shadows. Every main page opens with one plain question answered with real content. The forms are fill-in-the-blanks sentences, and comparisons are tables with red crosses and a blue FreeLink column. FreeLink's own line icons sit next to the words they name.
  - **Header**: logo, five links (Posts, Match, Studio, Headhunting, About), "Post a tuition", account. **Footer**: two plain lines.
  - **Home** shows the newest open posts (real board cards), "Posted this week" links and a sentence form that carries its answers over to the guardian form.
  - **Posts**: search box, one-tap "Areas with open posts", filters, cards with icons, and a tutor sentence form.
  - **Guardian form** has a live preview of the post card. **Tutor form**, **Login**, **Match**, **Studio**, **Headhunting** and **About** are rebuilt in the same style. All field names, IDs and endpoints are unchanged.
  - The post card is now one shared module (`assets/js/board/card.js`, `assets/css/ticket.css`) used by the board, home and the preview. Its structure is unchanged.
  - **How we earn** is rebuilt too: a who-pays table (stacks on phones), a "never do" list and a board vs Match table.
  - Account, admin and policy pages pick up the new colours and font, with the notebook decorations turned off in CSS. Their markup was not rebuilt.
- Copy fixes: the login page's Students line now describes school students; How we earn says Studio is paid "Per project" (no packages); the Studio FAQ says videos and designs are yours once the job is paid; Headhunting says "Healthcare or admin" and "sales staff" instead of niche roles.
- **Headhunting** now sells any role, not just teachers and developers. The example shortlist in the hero has one-row tabs for four general roles (teacher, developer, manager, sales), each with its own test (demo class, coding task, case interview, sales role-play). All examples are Bangladesh-based. "Roles we fill" shows those four families plus a wider list (accountants, support, designers, healthcare admin and more). The brief form's role types and the rest of the copy are role-neutral.
- **Studio**: the three packages are gone. One "No packages to decode. Just call us." section has a big phone number, Call and WhatsApp buttons and what a quote can include. The page now leads with what most businesses can't do themselves: our creators do the talking on camera (new hero "We get on camera. You get the customers."). Coaching the client's own team is now a small optional extra, not the pitch.
- **Student accounts** are for school students (13+) who want a tutor. Their account shows the steps and a one-tap WhatsApp message to a parent with their class and subjects already filled in. University students pick Tutor.

### Removed
- `assets/css/pages/match.css`, `services.css` and `about.css` (replaced by `info.css`).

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
