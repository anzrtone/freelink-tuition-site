Status: Accepted and built on staging · 2026-12-13 · Supersedes the board parts of ADR-0014 (search-first design) and the public-accounts parts of the accounts spec

# ADR-0016: The website registers tutors; tuitions live on social media

## Context

The founder changed direction on 2026-12-13:

- The website will **never** show tuition posts. Every tuition goes on Facebook and Instagram, to keep people engaging there.
- The website is **the first place tutors register**. Tutor data is the most important asset: FreeLink may later grow into, for example, a study-abroad agency, or work with other education organisations. These tutors are mostly motivated, hard-working students.
- Parents are sent to **Messenger or Instagram** to ask for a tutor, with a friendly "how it works" that shows what to send.
- FreeLink Studio and Headhunting (for businesses) stay as they are.

## Decisions (owner, 2026-12-13)

| Question | Decision |
|---|---|
| Board posts and "I'm interested" | Removed from the website. The post tables, view and post functions are **deleted outright in the staging project** (`freelink-staging`). The old live project (`aqxxhskxspopyoqudniw`) is **not touched**: the old site on freelinktuition.com still reads it until launch. |
| Where tutor registrations are saved | **Supabase first** (staging project; the main record, admin dashboard), **plus a copy to the Google Sheet** so the team's current workflow keeps working. |
| Logins | **Admins only.** No public accounts, login, welcome or My account pages. Tutors register with a form, no email needed. (This also removes the SMTP blocker for launch.) |
| Sharing or selling tutor data to partners | **Not now.** The privacy policy keeps "We do not sell your information". Any future sharing needs fresh, explicit permission from each tutor (and the lawyer's view); data collected under the current policy cannot simply be sold later. |

## Plan

1. **Database (staging), migration 0700:** drop `posts`, `post_interests`, `posts_public` and every post function, trigger and sequence (0300 board parts, 0500 post RPCs, 0600 FLT codes); drop the public-account RPCs (`complete_onboarding`, `submit_post_request`, `my_posts`, `my_interests`, `close_my_post`) and `tutor_details`. Keep `profiles`, `profile_roles`, `audit_log` and the admin role checks for admin login. New `tutors` table, written only through a `register_tutor(p jsonb)` function (visitors get no table grants): length and phone checks, one record per phone (a second registration updates it and is logged), a daily limit; admins read it and set a status (new, called, checked, inactive) and notes, all audited.
2. **Website:** remove `/posts/`, `/join/guardian/`, `/account/`, `/welcome/`, `/admin/inbox/` and the board code; `/login/` becomes a team-only login. Home: two clear paths, "I want to teach" (register) and "I need a tutor" (Messenger / Instagram). New **For parents** page: steps with example chat screenshots (what to send: class, subjects, area, days, budget, tutor preference), big Messenger and Instagram buttons. Tutor form saves to Supabase and the Sheet. Header, footer, How it works, About, Safety and the policies lose board wording. Bangla for everything.
3. **Admin dashboard:** tutor list (search, filter by area, subject, curriculum, status), detail with status and notes, CSV export. Keep `/admin/post/` (the card and caption maker for Instagram and Facebook) since posting now happens there.
4. **Tests, staging, deploy;** live stays on the old site until launch day.

## What was built (2026-12-13)

**Owner, 2026-12-13:** "Match is just repurposed… make it more clear like 'For parents' or 'Looking for a tutor?'… steps to how to contact us on social media… ensure no pages are redundant. No WhatsApp as of now, Instagram and Facebook Messenger are main points of contact."

- **Site map.** Home (two doors), **`/find-a-tutor/` "Looking for a tutor?"** (new; replaces `/match/`, `/how-it-works/` and `/join/guardian/`), `/join/tutor/` (register), `/safety/`, About, How we earn, For businesses, Studio, Headhunting, policies, `/login/` (team only), `/admin/`, `/admin/post/`. Removed: `/posts/`, `/join/guardian/`, `/match/`, `/how-it-works/`, `/account/`, `/welcome/`, `/admin/inbox/`. Old addresses redirect (`vercel.json`): `/posts/` → `/join/tutor/`; `/match/`, `/join/guardian/` → `/find-a-tutor/`; `/how-it-works/`, `/account/`, `/welcome/` → `/`; `/admin/inbox/` → `/admin/`.
- **Header:** Find a tutor · Safety · For businesses · About, and a "Become a tutor" button. No public Log in; the footer has a small "Team login".
- **Contact: Messenger and Instagram only** (plus call and email). No WhatsApp anywhere. `m.me` / `ig.me` can't carry a ready-made message reliably, so buttons that send a message (parents' builder, Studio and Headhunting briefs) **copy the message, open the app and say "paste it and press Send"** (`lib/social.js`). Links live in `config.js`.
- **Parents' page:** example chat, a fill-in-the-blanks builder that writes the message (class, medium, subjects, area, days, salary, tutor preference; nothing is saved or sent by the site), the 4 steps, an example Facebook/Instagram post with its Tuition ID, FreeLink Match kept as an optional section (`#match`) with its prices, FAQ.
- **Tutor form:** same fields and same Sheet payload, plus an optional gender (Supabase only, so the Sheet is unchanged). Saved to Supabase (`register_tutor`) and the Sheet; "Thanks" once either really took it (staging and mock never send to the Sheet).
- **Database (migration `20261213000700_tutor_registry.sql`, staging only):** as planned, with one change for safety: a second registration with the same phone **does not overwrite** the record (anyone can type someone else's number); it is kept in `later` (newest 5) and counted in `times_registered`. A double click within 10 minutes changes nothing. Flood brake: 300 new registrations an hour for the whole site. No rollback block (it deletes the board on purpose). Tests: `supabase/tests/tutors.test.mjs` (39); the old chain's tests now run up to 0600.
- **Admin:** Overview, Tutors (search, status and gender filters, detail with status and team notes, later sign-ups, delete with a reason, CSV of the filtered list), Team (make admin, suspend), Activity log. `/admin/post/` is now the "post card maker" (no board).

## Changes after review (owner, 2026-12-14)

- **No data sharing, and no opt-in box.** "We won't share data with anyone until foreseeable future." The tutor form has no "share my details with partners" box, and the privacy policy keeps "We do not sell your information".
- **FreeLink Match is how FreeLink earns from tuition.** It stays on the parents' page (`/find-a-tutor/#match`) and is now also a section on the home page (`/#match`, with an "Ask for Match on Messenger" button that opens Messenger with the request typed).
- **Gender is required** on the tutor form, and `register_tutor()` refuses a sign-up without Male or Female (migration `20261214000800_tutor_gender_required.sql`, staging only). The column stays nullable for older rows.
- **Instagram handle is `freelinkt`:** profile `instagram.com/freelinkt/`, messages `ig.me/m/freelinkt` (`config.js` and every page). The Facebook page stays `freelinktuition`.
- **Same-phone sign-ups** kept aside rather than overwriting: confirmed.
- **Studio and Headhunting** briefs are standard forms; "Send on Messenger" opens Messenger with the brief typed (`m.me/freelinktuition?text=…`, owner tested it works on a phone). Copy-and-paste stays only on the parents' page.
- **Instagram auto-posting:** scrapped.

Still open: nothing from this ADR. Live launch steps are in the launch plan.
