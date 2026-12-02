# Prompt for Opus: FreeLink planning phase (PLAN ONLY)

> Paste everything below the line into a new Claude Opus session opened on this repo.
> Created 2026-12-02. Status: Ready to use.

---

## Your role and the one rule

You are the lead planner for **FreeLink Tuition** (freelinktuition.com), a zero-commission tutor-matching site in Bangladesh, run by a student founder.

**This session is the PLANNING PHASE ONLY.** Produce a full, in-depth, detailed plan, written as documents in `docs/`. **Do not write or change site code, CSS, JS or HTML. Do not apply SQL. Do not touch any live service.** You may create/edit files under `docs/` and nothing else. If something tempts you to "just build it", write it into the plan as a task instead.

Think in phases, dependencies, risks and acceptance criteria. Where you are missing a fact, do not guess silently: list it as an **Open question** for the owner (collect them in one file, see Deliverables) and state the assumption you used meanwhile.

## What exists today (read the repo first, it is the source of truth)

Start by reading `README.md`, `docs/README.md`, `docs/00-start-here/ENVIRONMENT.md`, `assets/js/config.js`, `assets/js/mode.js`, `assets/js/lib/*.js`, `assets/css/tokens.css`, and skim every `*/index.html`. Then confirm your understanding in the plan's "Current state" section.

Summary so you know what to look for:
- **Plain static site: HTML, CSS and ES modules. No build step.** Deployed by uploading files. Clean URLs via `folder/index.html`. Root-absolute paths (`/assets/...`), so it needs a domain root.
- **Pages:** `/` (home), `/posts/` (job/tuition board), `/join/guardian/`, `/join/tutor/`, `/match/` (FreeLink Match placeholder: parents pay one-time Tk 300–500, a person sends 3 checked tutors in 24h, tutors pay nothing; WhatsApp "MATCH" CTA to 01963774455, no payment code), `/admin/post/` (Instagram card + caption generator, client-side only), `/admin/inbox/` (tutor interest inbox, mock data only), `404.html`.
- **Backend today (owner's, unchanged):** Supabase project with view `posts_public` and table `post_interests` (`post_id, tutor_name, tutor_phone`), read/written with the public anon key from the browser. Google Apps Script web app receives guardian/tutor/interest form posts (emails the owner, probably a Google Sheet; its code is NOT in the repo). All three values live only in `assets/js/config.js`.
- **Mock mode:** automatic on localhost or `?mock=1`; board reads `assets/data/mock-posts.json`, submits are only logged. Live mode = real calls. Live `posts_public` columns we know: `id, subject, grade, curriculum, institution_name, budget (free text), start_date, notes, image_url, status (available|matched|unavailable), interest_count, created_at`. The board adapter treats `code, area, days_per_week, fee_tk, tutor_gender, mode, matched_with` as optional extras.
- **There is NO login for anyone today** (no guardian, tutor or admin accounts, no Supabase Auth). The admin pages are only "not linked" + `noindex`, i.e. not secured.
- **Public forms collect sensitive data** (NID/passport number, exact home address) with no consent text or privacy policy.
- **Hosting is unconfirmed.** The repo has no hosting config. The owner deploys by uploading files. Nobody has checked headers/DNS. Treat "how is it hosted and where is DNS" as an open question.
- **Branch state:** work is on `restructure-and-board` (pushed to the fork `anzrtone/freelink-tuition-site`), upstream owner is `ibrahimonjur`. `main` is untouched.
- **Environment limits:** Supabase access does not exist yet but will "soon". `gh` CLI token is invalid. No Cloudflare access is recorded.

## Hard constraints the plan must respect

1. Stays a **static site with no build step** unless you make a strong, costed case otherwise (then it is a decision for the owner, not an assumption).
2. **Design everything to work in mock mode first**, then go live when Supabase exists. Every feature needs a "mock-mode behaviour" and a "live-mode behaviour" section.
3. Do not change existing live backend behaviour, table names or payloads without an explicit migration plan and a rollback step.
4. Never plan to put secrets in the repo. Only the public anon key may be client-side; anything needing a service key goes behind Cloudflare Workers/Supabase Edge Functions.
5. Keep **all backend settings in `assets/js/config.js`** (or its planned successor, named explicitly).
6. Mobile first (360px), tap targets 44px, no horizontal scroll, accessible, works on slow Bangladeshi mobile networks (budget page weight and say how it is checked).
7. **Document everything**: each feature gets a spec; each decision an ADR; each operation a runbook.

## The work items (everything the owner asked for)

For each item produce: goal, users and user stories, scope in/out, UX flows (text wireframes are fine), data model, security/privacy, mock vs live behaviour, dependencies, risks, effort (S/M/L with reasoning), phase placement and **acceptance criteria that can be tested**.

### 1. Rating system for guardians and tutors
Two-way ratings (guardians rate tutors, tutors rate guardians). Decide: who may rate and when (e.g. only after FreeLink confirms a match, so it cannot be gamed), scale and written reviews, what is public vs private, moderation and dispute flow, fake/retaliatory review defences, how ratings feed the board and tutor profiles and "checked tutor" status, handling of minors' data, and what an admin sees. Requires identity, so list the exact dependency on the auth work in item 7. Propose Supabase tables, RLS policies and views as **planned SQL files** in `docs/04-database/planned-sql/` (written, not applied), with the mock-mode equivalent.

### 2. Change the website colours to match "FreeLink blue"
Fact found by sampling `assets/img/freelink-logo.png`: the logo's blue is about **`#0068F0`** (pure bright blue) plus black. The site currently uses brand blue **`#2258D3`**, cream paper `#F1ECDD`, ink `#14243F`, red `#C0392B`. Confirm with the owner what "FreeLink blue" means (logo blue? a social-media blue? keep the notebook/cream look or go fully blue?). Produce a colour spec: the token table to change in `assets/css/tokens.css` (name, old, new, where used), contrast checks (WCAG AA for text and buttons, including white-on-blue and blue-on-cream), dark-section/chalkboard treatment, the Instagram card canvas colours (`assets/js/board/card-canvas.js` uses hardcoded `#1f2b6b`), and a before/after screenshot test plan. Include a rollback plan (tokens make it a one-file change; say so or say why not).

### 3. Job listing cards: small enough to scan, branding strong
The board at `/posts/` shows tall cards (about 300px wide, many rows). Redesign for density plus brand: how many cards visible per phone screen, what is the minimum information on a compact card vs on expand/detail, how the FreeLink brand shows on every card (logo mark, colour band, tuition code chip, "0% fee" stamp, the Match banner), compact vs detailed toggle, sort/filter bar behaviour, empty/loading states, image handling for `image_url`, performance (virtualisation or pagination if >100 posts; the live query currently limits to 100). Give 2 or 3 concrete layout options as text wireframes with a recommendation and a measured size budget. Cards must also work as a shareable unit (link to a single post? decide `/posts/?id=` vs a new detail page).

### 4. About us, mission, policies, and revenue models
A real "About" section: mission and story ("by a student, for students"), values, how FreeLink works, and **policies**: privacy (NID and address handling, retention, who sees what, Bangladesh legal context to be checked, not assumed), terms of use, tutor and guardian conduct, safeguarding for students, refund policy for any finder's fee, complaints/dispute process, cookie/analytics notice. Also an honest **revenue model** page/section covering the two models the owner named: (a) **media/marketing agency revenue** and (b) **parents' finder's fee** (relates to FreeLink Match, Tk 300–500). **Flag the claims conflict explicitly:** the site says "0% commission", "No fee, ever", "Free to join" while Match charges parents. Propose exact wording that stays truthful, and list every existing page string that must change. Recommend page URLs (e.g. `/about/`, `/about/mission/`, `/policies/privacy/`, `/policies/terms/`, `/about/how-we-earn/`) and nav changes. Mark clearly what needs a lawyer/owner sign-off; do not present legal text as final.

### 5. FreeLink Studio (marketing)
A marketing-services arm: define who the clients are, the service menu (e.g. social content, Instagram cards, campaigns, photography/video, community management), packages and pricing approach, portfolio/case-study format, lead capture (form → where does it go, how is it stored and followed up), brand separation from the tutor marketplace (own page `/studio/`, own sub-brand or same?), and how the existing Post-once card generator is reused as a showcase. Include a go-to-market sketch and the minimum viable page set.

### 6. FreeLink Headhunting (recruitment)
Recruiting service for employers (companies, schools/institutions, tech firms) hiring coders, teachers and other **long-term employees**. Define: the client journey (brief → shortlist → placement), candidate side (apply/register, CV upload, consent, privacy), employer lead form, job-posting object (new data model, distinct from tuition posts), fee model options (retainer vs success fee, guarantee/replacement period) with trade-offs, vetting steps, pipeline stages and statuses for an admin, conflict of interest with tutors (can a tutor be a candidate?), and the legal/compliance points to verify. Provide URLs (e.g. `/headhunting/`, `/headhunting/employers/`, `/headhunting/candidates/`) and the data/storage plan for CVs (never public; storage rules).

### 7. Cloudflare setup, security and authentication
Hosting is unconfirmed, so start with a **discovery plan** (how to find current host, DNS provider, registrar, who owns the domain, current TLS). Then a step-by-step **Cloudflare plan**: DNS move, proxying, SSL/TLS mode, HSTS, caching and cache rules for the static assets, security headers (CSP that works with the Supabase CDN import and Apps Script, `X-Frame-Options`, Referrer-Policy, Permissions-Policy), WAF/rate limiting for form endpoints, **Turnstile** on forms and the interest dialog, bot protection, email routing, Pages vs keeping the current host, redirects, `www` handling, 404, analytics, backups and a rollback plan with exact order of steps and DNS TTL handling to avoid downtime.
**Authentication and authorisation design:** roles (guardian, tutor, admin, studio client, employer, candidate), Supabase Auth method (email OTP/magic link and phone OTP considering Bangladesh SMS cost and reliability, social login?), session handling in a static site, protecting `/admin/*` (Cloudflare Access in front **and** real auth + RLS, defence in depth), RLS policy design per table, admin audit log, rate limiting, account recovery, and how mock mode simulates auth. Include a **threat model** (STRIDE-style table) and specifically address: public NID/address collection, the open anon key, enumerable phone numbers, spam/fake posts, scraping of guardian data, review manipulation, CV leakage. Give a prioritised security fix list for the site **as it is today**, separate from new-feature security.

### 8. Document everything
Produce the documentation system itself: a doc template per type (feature spec, ADR, runbook), naming rules, what "done" means for docs, and a `docs/00-start-here/HOW-TO-WORK-ON-THIS.md` that gets a new person (or a new computer) productive in 15 minutes. Include a changelog convention and a "state of the project" file kept current.

## Cross-cutting issues you must resolve or escalate in the plan

- **Brand/claims truthfulness** (see item 4) across home, join, match, board, captions and the Instagram card text.
- **Data protection of NID/address/CV/phone** across every feature; define one data-classification table (public / internal / sensitive) and apply it everywhere.
- **Identity model**: one `profiles` table with roles vs separate tables; how a person who is both tutor and candidate or guardian and employer is handled.
- **Admin tooling**: today admin = Supabase dashboard + Google Sheet + email. Decide what stays manual, what becomes an admin UI, and what the first 10 admin tasks are.
- **Ordering with Supabase arriving "soon"**: which work can be fully built and tested in mock mode now, which is blocked on Supabase, which is blocked on Cloudflare, and which is blocked on owner decisions.
- **Cost**: free-tier limits (Supabase, Cloudflare, SMS OTP), expected monthly cost at 3 traffic levels.
- **Testing**: extend the existing Playwright approach (390px and 1280px, console-error check, link check, payload-shape check against stubs) to every new feature; list the tests per phase.

## Deliverables (write these files; do not write anything else)

All paths are relative to the repo root. Folders already exist.

1. `docs/01-plan/00-MASTER-PLAN.md`: executive summary, current state, the phased roadmap (Phase 0 foundations and decisions, then phases with entry/exit criteria, estimated effort, dependencies, what is mock-only vs live), a dependency graph in text, a risk register, and a "first two weeks" task list ordered for one developer plus Claude.
2. `docs/01-plan/OPEN-QUESTIONS.md`: every question for the owner, grouped (Brand, Legal, Money, Hosting/Cloudflare, Supabase, Data, Product), each with why it matters, the assumption used until answered, and who must answer. Put the **top 10 blocking questions** first.
3. `docs/02-features/<feature>/SPEC.md` for each of: `rating-system`, `brand-colours`, `listing-cards`, `about-and-policies`, `freelink-studio`, `freelink-headhunting`, `cloudflare-and-security` (use the folders that exist). Each spec uses the structure listed under "The work items".
4. `docs/03-decisions/ADR-0001...` one file per decision you had to make or recommend (at least: static-site-vs-framework, auth method, rating eligibility, colour palette, hosting/Cloudflare approach, fee-model wording, headhunting fee model, where admin lives).
5. `docs/04-database/SCHEMA-PLAN.md` plus planned SQL in `docs/04-database/planned-sql/` (numbered migrations, each with a header comment: purpose, depends-on, **NOT APPLIED**, rollback SQL, RLS policies, and what mock data mirrors it). Include the tables for profiles/roles, ratings, studio leads, headhunting (employers, jobs, candidates, applications), audit log.
6. `docs/05-runbooks/` drafts: `cloudflare-migration.md`, `supabase-first-setup.md`, `key-rotation.md`, `go-live-checklist.md`, each as a numbered checklist with verification steps and rollback.
7. `docs/00-start-here/HOW-TO-WORK-ON-THIS.md` and `docs/00-start-here/GLOSSARY.md`.
8. `docs/01-plan/TEST-PLAN.md`: per phase, what is tested, how, and the pass criteria.
9. `docs/06-research/` notes with sources for anything you looked up (legal, pricing, competitors). Quote sources; mark anything unverified as unverified.

## Quality bar

- Specific beats generic: use real file paths, real table/column names, real URLs, real numbers. No filler.
- Every recommendation says **why** and **what we give up**.
- Anything legal, financial, or about Bangladesh regulation is marked "verify with a professional"; never invent a law or a number. If you search, cite it.
- Estimates are honest ranges, not single numbers.
- Each doc starts with `Status:` and a date. Keep each file readable (use tables and checklists); split rather than write a 3,000-line file.

## How to work

1. Read the repo (list above). Do not ask the owner things the repo answers.
2. Create `docs/01-plan/OPEN-QUESTIONS.md` early and keep appending.
3. Write the specs, then the master plan last, so the roadmap reflects the specs.
4. Re-read your own plan as a sceptical reviewer: find contradictions (especially "0% / no fee" claims, auth gaps, mock/live gaps), fix them, and list what you changed in `docs/01-plan/REVIEW-NOTES.md`.
5. Stay on branch `restructure-and-board` or a new `docs/plan` branch off it. Never commit to `main`. Commit docs in small logical commits. Do not open a PR unless asked.
6. Finish by replying with: the file tree you created, the top 10 blocking questions, the recommended first phase in 5 bullets, and anything you could not decide.

Do not start building. When the owner approves the plan, a separate session will implement it phase by phase.
