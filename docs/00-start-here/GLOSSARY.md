Status: Draft · 2026-12-02

# Glossary

| Term | Meaning here |
|---|---|
| **Guardian** | Parent or relative looking for a tutor for a student. |
| **Tutor** | Usually a university student who teaches school students at home or online. |
| **Tuition (post)** | One tutoring job request, shown on `/posts/` with a code like **FL-0150**. |
| **Interest** | A tutor saying "I'm interested" in a post (`post_interests` row + email to the owner). |
| **Match** | FreeLink confirms a guardian and tutor will work together. Recorded in `matches` (planned). |
| **FreeLink Match** | Optional paid service: guardians pay a one-time Tk 300–500 and a person sends 3 checked tutors within 24h. Tutors pay nothing. |
| **Media / media fee** | Traditional tuition agencies ("tuition media") that take 40–70% of a tutor's first month's pay (R-003). FreeLink's pitch is the opposite. |
| **Checked tutor** | A tutor whose ID FreeLink has verified after a match (exact meaning: OQ P-2, ADR-0010). |
| **FreeLink Studio** | Planned marketing-services arm (`/studio/`). |
| **FreeLink Headhunting** | Planned recruitment arm for long-term jobs (`/headhunting/`). |
| **Mock mode** | The site running with fake data and no network calls (localhost or `?mock=1`). |
| **Live mode** | The real site talking to Supabase and Apps Script. |
| **Supabase** | Hosted Postgres database + auth + file storage used by the site. |
| **anon key** | Supabase's public key, shipped to every browser. Safe only because of RLS. |
| **service role key** | Supabase's all-powerful secret key. Never in the browser or repo. |
| **RLS (Row Level Security)** | Postgres rules that decide which rows each user may read/write. The real security boundary. |
| **Policy** | One RLS rule on one table. |
| **View** | A saved query that looks like a table (e.g. `posts_public`). |
| **Edge Function** | Small server-side function hosted by Supabase; holds secrets. |
| **Apps Script** | Google's scripting platform; FreeLink's web app receives form posts and emails the owner. |
| **Cloudflare** | DNS, CDN and security service planned in front of the site. |
| **Cloudflare Pages** | Cloudflare's static hosting (planned host). |
| **Worker** | Cloudflare's small server-side function (planned `/api/forms` proxy). |
| **Turnstile** | Cloudflare's CAPTCHA alternative that checks a visitor is human. |
| **Cloudflare Access** | Puts a login screen in front of paths like `/admin/*`. |
| **CSP (Content-Security-Policy)** | Header that tells the browser which scripts/styles/connections a page may use. |
| **HSTS** | Header that tells browsers to always use HTTPS for the domain. |
| **TTL** | How long DNS answers are cached. Lowered before a DNS move so mistakes can be undone fast. |
| **OTP** | One-time password/code (e.g. a 6-digit code sent by email). |
| **NID** | Bangladesh National ID card number. Highly sensitive (class S2). |
| **Data classes P / I / S1 / S2** | Public / Internal / Sensitive / Highly sensitive (SCHEMA-PLAN §2). |
| **ADR** | Architecture Decision Record: one file per decision in `docs/03-decisions/`. |
| **Runbook** | Step-by-step checklist for an operation, with verification and rollback. |
| **OQ X-n** | An open question in `docs/01-plan/OPEN-QUESTIONS.md` (e.g. OQ H-1). |
| **Phase 0–6** | Roadmap stages in the master plan. |
| **WCAG AA** | Accessibility standard; text contrast ≥4.5:1 (≥3:1 for large text). |
| **BST** | Bangladesh Standard Time (UTC+6). |
| **bKash / Nagad** | Bangladeshi mobile-money services. |
| **BTRC** | Bangladesh Telecommunication Regulatory Commission (rules for SMS). |
