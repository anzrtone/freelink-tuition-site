Status: Draft · 2026-12-02 · Blocked on OQ H-1 (domain/DNS/host) for anything live. Decision records: [ADR-0002 auth](../../03-decisions/ADR-0002-auth-method.md), [ADR-0005 hosting](../../03-decisions/ADR-0005-hosting-cloudflare.md), [ADR-0008 admin](../../03-decisions/ADR-0008-where-admin-lives.md), [ADR-0010 sensitive data](../../03-decisions/ADR-0010-sensitive-data-collection.md)

# Cloudflare, security and authentication

Runbooks: [cloudflare-migration](../../05-runbooks/cloudflare-migration.md), [supabase-first-setup](../../05-runbooks/supabase-first-setup.md), [key-rotation](../../05-runbooks/key-rotation.md), [go-live-checklist](../../05-runbooks/go-live-checklist.md). Planned SQL: `docs/04-database/planned-sql/`.

## Goal

1. Find out how the site is hosted today, then put it behind Cloudflare with no downtime.
2. Add the protections a site that holds people's phone numbers needs: TLS, security headers, bot checks on forms, rate limits.
3. Design logins and permissions (guardians, tutors, admins, later studio clients, employers, candidates) that work on a static site, with Supabase Row Level Security (RLS) doing the real enforcement.
4. Fix the security problems on the site **as it is today**, separately from new features.

## Part A: Security fixes for the site as it is today (prioritised)

These do not wait for new features. Order = risk × ease.

| # | Problem (evidence) | Risk | Fix | Needs | Effort | Phase |
|---|---|---|---|---|---|---|
| 1 | **NID/passport number and exact home address collected on public forms** (`join/guardian/index.html:33-34`, `join/tutor/index.html:33,35`), sent to Apps Script → email + Sheet, no consent text | Identity theft, stalking, legal exposure (R-001) | Remove both fields; collect ID only after a confirmed match through a private channel (ADR-0010); add consent line | Owner yes (OQ D-1) | S | 1 |
| 2 | **`post_interests` may be readable with the public anon key.** The browser inserts `{post_id, tutor_name, tutor_phone}` with the anon key (`assets/js/lib/supabase.js:25`). If RLS allows anon `select`, anyone can download every tutor's name and phone in one request. Unknown until access exists (OQ S-2) | Mass phone harvesting, spam, scams targeting tutors | First action when Supabase access exists: check policies (runbook supabase-first-setup step 4). Target: anon may `insert` only, never `select`/`update`/`delete`; `with check` limits lengths | Supabase access | S | 3 (check on day 1 of access) |
| 3 | **`posts_public` may expose more than the board needs** (`select *`). If the base table holds guardian name/phone and the view includes them, they're public | Guardian data leak | Confirm view columns (OQ S-2); view lists columns explicitly; drop `matched_with` from anon view | Supabase access | S | 3 |
| 4 | **Public site names the matched tutor** ("Matched with {name}" in `assets/js/pages/posts.js:72`) | Ties a named tutor to a child's class + area | Show "Matched ✓" only | none | S | 1 |
| 5 | **False "No fee, ever" claims** vs paid Match | Consumer complaint, trust | About-and-policies spec, 20-string table | Owner wording | S | 1 |
| 6 | **Forms only have a honeypot** (`_honey`) | Spam/fake registrations; flooding the owner's inbox; fake interests | Turnstile on all forms + the interest dialog; server-side verification (Part C) | Cloudflare | M | 2 |
| 7 | **No security headers known** (no hosting config in repo) | Clickjacking, MIME sniffing, weaker XSS defence | Headers via Cloudflare (Part B step 8) | Cloudflare | S | 2 |
| 8 | **supabase-js loaded from a floating CDN tag** `@supabase/supabase-js@2/+esm` (`assets/js/config.js`) | A CDN or package compromise runs code on the site with access to the session | Pin an exact version; better, self-host the ESM file under `/assets/vendor/` (still no build step: the file is committed as-is) and drop jsdelivr from CSP | none | S | 1 |
| 9 | **Google Sheets formula injection**: a form value like `=HYPERLINK(...)` becomes a live formula in the owner's Sheet | Phishing the owner via their own Sheet | Apps Script prefixes values starting with `= + - @` with `'` (owner edits the script; code not in repo, OQ S-6) | Owner | S | 1 |
| 10 | **Admin pages are "hidden", not protected** (`/admin/post/`, `/admin/inbox/`). Today they do nothing sensitive live (post generator is client-side; inbox shows a notice in live mode) | Low today; high the moment they read/write live data | Cloudflare Access now (Phase 2); real auth + RLS before they touch live data (Phase 3) | Cloudflare | S | 2 |
| 11 | **Supabase Free project pauses after 1 week of inactivity** (R-002) → board shows an error | Availability | Error state with WhatsApp fallback (listing-cards spec); weekly health check; Pro plan when traffic is steady (OQ S-4) | — | S | 1–3 |
| 12 | **Apps Script replies are unreadable** (`no-cors`), so script-side failures look like success | Lost registrations | Worker proxy returns real status (Part C) or script returns CORS JSON | Cloudflare or owner | S | 2 |

## Part B: Discovery, then Cloudflare

### B1. Discovery plan (no changes made)

Run from any computer (commands in the runbook). Record answers in `docs/06-research/R-005-hosting-discovery.md`.

| Question | How to find out |
|---|---|
| Registrar and domain owner | `whois freelinktuition.com` (registrar, expiry date, nameservers); owner confirms who has the registrar login (OQ H-1) |
| Current DNS provider | `nslookup -type=NS freelinktuition.com` / `dig NS` |
| All existing DNS records (to copy) | Export from the DNS provider's panel. Also `dig A/AAAA/CNAME/MX/TXT` for `@`, `www`, and common subdomains (`mail`, `_dmarc`, `google._domainkey`) |
| Who serves the site | `dig A freelinktuition.com` → IP → `whois <ip>` (hosting company); `curl -sI https://freelinktuition.com` → `server:` header |
| Current TLS | `curl -vI https://freelinktuition.com 2>&1 | grep -i "issuer\|expire"` or SSL Labs test (web) |
| Current headers | `curl -sI https://freelinktuition.com` and `/posts/` |
| Email on the domain? | MX records exist? (OQ H-2). **Losing MX on migration breaks email** |
| How files get uploaded | Owner shows the upload method (cPanel? GitHub Pages? Netlify drop?) |

Note: from this development machine the proxy blocked `freelinktuition.com` last time (ENVIRONMENT.md). Discovery may need the owner's computer.

### B2. Cloudflare plan (step order matters; details + rollback in the runbook)

Recommended target (ADR-0005): **Cloudflare DNS + Cloudflare Pages**, deployed by **direct upload** (drag-and-drop the folder or `wrangler pages deploy .`). No build step. Fallback if the owner wants to keep the current host: Cloudflare DNS + proxy in front of the current host (headers and Turnstile work the same).

1. **Create Cloudflare account** (owner's email; developer invited as member). Free plan.
2. **Lower TTL** on existing DNS records to 300s at the current provider, **24–48h before** the switch (so a rollback propagates in minutes).
3. **Add site to Cloudflare** → it scans records → compare against the discovery export; add anything missing (especially MX, TXT/SPF, DKIM, DMARC). Set mail records to **DNS only (grey cloud)**.
4. **Create Pages project** `freelink` and upload the repo root. `docs/`, `prompts/` and `tests/` must not be served. A copy-to-`dist/` script would count as a build step, so instead: **deploy the root and add `_redirects` rules** `/docs/* /404.html 404`, `/prompts/* /404.html 404`, `/tests/* /404.html 404`. Test on `freelink.pages.dev`.
5. **Switch nameservers** at the registrar to Cloudflare's two nameservers. Wait for "Active".
6. **Attach custom domain** to Pages: `freelinktuition.com` (canonical, OQ H-3) and `www` → 301 to bare domain (Redirect Rule).
7. **SSL/TLS:** mode **Full (strict)** (Pages has a valid cert; if proxying an old host, it needs a valid cert or a Cloudflare Origin Certificate). "Always Use HTTPS" on. Minimum TLS 1.2. **HSTS:** start `max-age=86400` (1 day) without preload; raise to 6 months after 2 weeks with no issues; `includeSubDomains` only when every subdomain is HTTPS; **no preload** until stable for months (preload is hard to undo).
8. **Security headers** in a `_headers` file at repo root (Pages; max 100 rules) or a Transform Rule (proxy option):
   ```
   /*
     Content-Security-Policy-Report-Only: (see B3)
     X-Content-Type-Options: nosniff
     X-Frame-Options: DENY
     Referrer-Policy: strict-origin-when-cross-origin
     Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()
     Cross-Origin-Opener-Policy: same-origin
   /admin/*
     X-Robots-Tag: noindex, nofollow
     Cache-Control: no-store
   ```
   CSP ships **Report-Only for 1–2 weeks**, then enforced.
9. **Caching:** Pages caches static assets at the edge. Filenames have no content hashes (no build step), so nothing is marked `immutable`. `/assets/fonts/*` and `/assets/img/*`: `public, max-age=2592000` (30 days; fonts never change, and a changed image gets a new filename); `/assets/css/*` and `/assets/js/*`: `max-age=3600` (no file hashing without a build step, so short TTL + Cloudflare purge on deploy); HTML: `max-age=0, must-revalidate`. `/assets/data/mock-posts.json`: 1 hour.
10. **Turnstile:** create one widget (managed mode) for the domain + `localhost`. Site key goes in `assets/js/config.js` (public). Secret goes in the Worker/Edge Function secret store only.
11. **Worker `/api/*` route** (Part C): forms → Worker → Apps Script.
12. **Rate limiting** (Free = 1 rule): `/api/*` POST, more than 10 requests per 1 minute per IP → block 1 minute. Supabase Edge Functions do their own per-phone limits.
13. **WAF:** Free Managed Ruleset on. Bot Fight Mode: test first (it can challenge real mobile users on shared carrier IPs; Bangladeshi mobile networks use heavy CGNAT). Default **off**, revisit if spam appears.
14. **Cloudflare Access** on `freelinktuition.com/admin/*`: one-time PIN to listed emails (OQ A-1). Free for small teams (verify seat limit, R-002).
15. **Email Routing** (if no mailbox exists, OQ H-2): `hello@` → owner's Gmail. SPF/DMARC TXT records added.
16. **404:** Pages serves `404.html` automatically for missing paths.
17. **Analytics:** Cloudflare Web Analytics (cookieless) optional, owner choice; update cookies notice if on.
18. **Backups:** the site = the git repo (fork + upstream). DNS: export zone file monthly to `docs/05-runbooks/dns-backups/` (no secrets in it). Supabase: see supabase-first-setup.
19. **Rollback** (any step): switch nameservers back at the registrar (records at the old provider were left untouched, with TTL 300). Keep the old host's files in place for 30 days after the switch.

### B3. Content-Security-Policy (target)

```
default-src 'self';
script-src 'self' https://challenges.cloudflare.com;
style-src 'self';
img-src 'self' data: blob: https://<image host from OQ S-5>;
font-src 'self';
connect-src 'self' https://aqxxhskxspopyoqudniw.supabase.co;
frame-src https://challenges.cloudflare.com;
form-action 'self';
base-uri 'self';
frame-ancestors 'none';
object-src 'none';
upgrade-insecure-requests
```
What must change in code for this to work (build-session tasks):
- **Two inline scripts** (`index.html:13`, `match/index.html:13`, `document.documentElement.classList.add('js')`) → move into a tiny `/assets/js/js-class.js` or allow by hash (`'sha256-…'`). Recommend the hash: one line, no extra request.
- **Inline `style="…"` attributes** generated in `assets/js/pages/posts.js` (2) and `admin-inbox.js` (1) → replace with classes, so `style-src 'self'` works without `'unsafe-inline'`.
- **supabase-js** self-hosted (Part A #8) → no jsdelivr in `script-src`. If kept on jsdelivr instead: add `https://cdn.jsdelivr.net`.
- **Apps Script** called via the same-origin Worker `/api/forms` → no `script.google.com` / `script.googleusercontent.com` in `connect-src`. If called directly (before the Worker exists): add both (Apps Script redirects to `script.googleusercontent.com`).
- `img-src blob: data:` is needed by the Instagram card generator (`toDataURL`/`toBlob`).
- Report endpoint: `report-to` a free collector, or skip reports and test with Playwright console errors (CSP violations print to the console). **Decision:** Playwright console check; no third-party collector.

## Part C: Forms and writes with Turnstile

| Flow | Today | Target (Phase 2) | Target (Phase 3) |
|---|---|---|---|
| Guardian/tutor registration | Browser → Apps Script (`no-cors`) | Browser (Turnstile token) → **Worker `POST /api/forms`** → verifies token with Turnstile siteverify → forwards the **same URL-encoded payload** to Apps Script → returns `{ok}` with real status | Same, plus optional Supabase copy |
| "I'm interested" | Browser → Supabase insert (anon) + Apps Script | Browser → Worker `/api/forms` for the email part (Turnstile); Supabase insert unchanged | Browser (Turnstile) → **Supabase Edge Function `submit-interest`** → verifies token, rate-limits (max 5 per phone per hour, 30 per IP per hour), inserts with service role; **anon insert revoked** |

**Payload compatibility:** Apps Script receives byte-identical fields (`form`, `Name`, `Phone`, …, `_honey`). The Worker adds nothing except a header. Rollback = set `FORMS_ENDPOINT` in `config.js` back to the Apps Script URL.

**`config.js` additions** (all public values): `TURNSTILE_SITE_KEY`, `FORMS_ENDPOINT` (`/api/forms` or the Apps Script URL), `INTEREST_ENDPOINT` (Phase 3: Edge Function URL). Mock mode: Turnstile widget replaced by a stub that returns `'mock-token'`; nothing is sent.

## Part D: Authentication and authorisation

### Roles

| Role | Who | Gets | Phase |
|---|---|---|---|
| `guardian` | Parent/relative posting tuition needs | Own requests, own matches, rate tutors after a match | 3 |
| `tutor` | Student tutor | Own profile, own interests, rate guardians after a match | 3 |
| `admin` | Owner + named team (OQ A-1) | Everything in admin UI; audit-logged | 3 |
| `studio_client` | Business buying marketing | (No login in MVP; leads only) | 5+ |
| `employer` | Company hiring through Headhunting | Own jobs, shortlist view (later) | 6 |
| `candidate` | Job seeker | Own profile, CV, applications | 6 |

**One person, many roles** (ADR-0009): one `auth.users` row → one `profiles` row → many `profile_roles` rows. A tutor who is also a job candidate has `tutor` + `candidate`. Admin is a role too, but only settable by another admin (or SQL in the dashboard), never by the user.

### Login method (ADR-0002)

- **Email one-time code** (Supabase Auth email OTP, 6 digits) as the main method. Why codes not magic links: links opened from Gmail on Android often open in a different browser than the one the user started in (or an in-app browser from Facebook/WhatsApp), losing the session; a typed code works everywhere.
- **Google sign-in** as the second button (free; most Android users have a Google account). Phase 3b.
- **Phone OTP: not at launch.** Supabase's built-in SMS providers are international (≈USD 0.29–0.46 per SMS to Bangladesh, R-002); a local gateway (≈BDT 0.2–0.6) needs a custom SMS hook. Revisit if guardians struggle with email (measure: % of guardians who abandon at the email step). Phone remains a **contact field**, verified by FreeLink's call, not a login.
- **Admins:** email OTP + Cloudflare Access in front (two independent gates). Optional later: Supabase MFA (TOTP) for admins.

### Sessions on a static site

- supabase-js keeps the session in `localStorage` and refreshes tokens itself. Each page that needs a user imports `assets/js/lib/auth.js` (new), which exposes `getUser()`, `requireRole(role)` (redirects to `/login/?next=…` if missing), `signOut()`.
- **Pages are not secret; data is.** Hiding a page in JS is cosmetic. Every read/write is checked by RLS using `auth.uid()` and role checks. That is the real security boundary.
- New pages: `/login/` (email → code), `/account/` (profile, roles, delete my account).

### Protecting `/admin/*` (defence in depth, ADR-0008)

1. **Cloudflare Access** blocks the HTML/JS for anyone not on the list (Phase 2).
2. **Supabase Auth**: admin pages call `requireRole('admin')`.
3. **RLS**: every admin read/write goes through policies using `public.is_admin()` (security-definer function reading `profile_roles`). Even with the anon key and a stolen page, no data comes back.
4. **Audit log**: every admin write goes through RPC functions that insert into `audit_log` (planned SQL 0002). Table is insert-only for admins; nobody can update/delete rows from the API.

### RLS design (summary; full SQL in planned-sql)

| Table | anon | authenticated (own rows) | admin |
|---|---|---|---|
| `posts` (base) | none (reads go via view) | none | all, via RPC + audit |
| `posts_public` (view) | select (explicit safe columns) | select | select |
| `post_interests` | insert only (0003 step A, Phase 3 day 1), then none once the `submit-interest` Edge Function is live (0003 step B) | select own (by `tutor_profile_id`) | select all |
| `profiles` | none | select/update own (not `is_*` flags) | all |
| `profile_roles` | none | select own | insert/delete |
| `matches` | none | select where party | all |
| `ratings` | none | insert own when eligible; select own given & received (after reveal) | all + moderation |
| `tutor_rating_summary` (view) | select (only published) | select | select |
| `studio_leads` | insert via Edge Function only | none | all |
| `hh_*` (headhunting) | none / insert via Edge Function | candidate: own; employer: own org | all |
| `audit_log` | none | none | select; insert via functions |
| storage `cvs`, `id-docs` | none | upload own; read own | read all (signed URLs, 5-min expiry) |

### Account recovery

Email OTP *is* recovery (no passwords). Lost email access → admin verifies by phone call and changes the email from the dashboard; logged in `audit_log`. Google sign-in users recover through Google.

### Mock-mode auth

`assets/js/lib/auth.js` in mock mode returns a fake session from `localStorage` key `freelink-mock-auth`. The mock bar gains **"Act as: Guest · Tutor · Guardian · Admin"**. RLS can't be simulated in the browser, so mock mode also ships `tests/rls/` (Phase 3) that runs the planned SQL against a **local Supabase** (`supabase start`, Docker) and asserts each policy. That is how the policies are tested before touching the real project.

## Part E: Threat model (STRIDE)

| # | Threat | STRIDE | Asset | Today | Mitigation (phase) |
|---|---|---|---|---|---|
| T1 | Attacker downloads all NIDs/addresses (from email, Sheet, or a future table) | Information disclosure | NID, address | Collected and emailed | Stop collecting (1); delete old data per OQ D-2; later private `id-docs` bucket, admin-only, 30-day deletion (4) |
| T2 | Anyone uses the public anon key to read tables | Info disclosure | Tutor phones, guardian data | Unknown RLS | RLS audit day 1 (3); explicit views; anon only on views |
| T3 | Enumerating phone numbers via `post_interests` select or via error messages | Info disclosure | Tutor phones | Possible | Revoke anon select (3); Edge Function returns generic responses |
| T4 | Spam/fake registrations flood the owner | DoS / Spoofing | Owner time | Honeypot only | Turnstile + rate limit (2) |
| T5 | Fake "interested" entries to look popular or to harass | Spoofing / Tampering | Board trust | Possible | Turnstile (2); Edge Function limits per phone (3) |
| T6 | Fake tuition posts | Spoofing | Tutors' safety (lure to an address) | Only FreeLink posts today | Keep FreeLink-only posting (OQ P-7); if self-serve later: admin approval queue |
| T7 | Scraping of guardian data from the board | Info disclosure | Area + child class | Board shows area, class, notes | No names/phones on board (already); notes warning (3); `noindex` not needed for posts (we want tutors to find them) |
| T8 | Review manipulation (fake, retaliatory, bought) | Tampering / Repudiation | Ratings | — | Rating only on confirmed matches; double-blind reveal; moderation (4) |
| T9 | CV leakage | Info disclosure | Candidates' CVs | — | Private bucket, signed URLs, employer sees only shortlisted, retention 12 months (6) |
| T10 | Admin account takeover | Elevation | Everything | No admin auth | Cloudflare Access + OTP + RLS + audit log; optional MFA (2–3) |
| T11 | XSS via post fields or reviews | Tampering / Elevation | Sessions | `esc()` used for all fields | Keep `esc()`; CSP without `unsafe-inline` (2); reviews rendered as text only (4) |
| T12 | CDN/package compromise (supabase-js from jsdelivr) | Tampering | Sessions | Floating `@2` | Self-host pinned (1) |
| T13 | Clickjacking of forms | Tampering | — | No headers | `frame-ancestors 'none'` + XFO (2) |
| T14 | Owner phished through Sheet formulas | Tampering | Owner's Google account | Possible | Apps Script escaping (1) |
| T15 | Admin denies doing something | Repudiation | Disputes | No log | `audit_log` (3) |
| T16 | Board outage from Supabase pause | DoS | Availability | Possible | Error state + health check + Pro plan (1–3) |
| T17 | DNS hijack / domain expiry | Spoofing | Whole site | Unknown registrar | Registrar 2FA, auto-renew, expiry date recorded (Phase 0 discovery) |
| T18 | Leaked service key | Elevation | Database | No service key exists client-side | Keys only in Supabase/Cloudflare secret stores; rotation runbook |

## Mock vs live behaviour (summary)

| Feature | Mock | Live |
|---|---|---|
| Turnstile | Stub token, widget area shows "Mock check" | Real widget, verified server-side |
| Forms | Logged, not sent | Worker → Apps Script |
| Auth | Fake session + role switcher | Supabase Auth |
| RLS | Tested against local Supabase in `tests/rls/` | Real policies |
| Headers/CSP | Local server sends none; Playwright test injects the CSP via `route` to catch violations | Cloudflare |

## Dependencies

H-1 (domain) → all of Part B. S-1/S-2 (Supabase) → Parts A #2–3, C (Phase 3), D. A-1 (admin list) → Access. Turnstile needs the domain on Cloudflare (or works on any domain with the widget; verification needs a Worker or Edge Function).

## Risks

| Risk | Mitigation |
|---|---|
| DNS move breaks email | Copy MX/TXT first; mail records grey-clouded; test sending/receiving before and after |
| CSP breaks a page | Report-Only first; Playwright console check on every page |
| Turnstile blocks real users on slow/old phones | Managed mode; fallback message with WhatsApp link if the widget fails to load in 10 s |
| Bot Fight Mode challenges CGNAT mobile users | Off by default |
| Owner loses registrar access | Discovery records registrar; 2FA; second admin contact |

## Effort

Discovery S (0.5 day, owner time). Cloudflare move M (2–4 days incl. waiting). Headers/CSP S–M (1–2 days + code cleanups). Turnstile + Worker M (2–4 days). Auth foundations L (1.5–3 weeks: login pages, auth.js, profiles, RLS, local Supabase tests). Today-fixes S each.

## Phase

Part A items in Phases 1–3 as marked. Part B + C (forms) Phase 2. Part D Phase 3.

## Acceptance criteria (testable)

- [ ] `curl -sI https://freelinktuition.com/` shows `strict-transport-security`, `x-content-type-options: nosniff`, `x-frame-options: DENY`, `referrer-policy`, `permissions-policy`, and (after the report-only period) `content-security-policy`.
- [ ] `http://` and `https://www.` both 301 to `https://freelinktuition.com/`.
- [ ] Playwright: 0 console errors (incl. CSP violations) on all public pages in live-like mode with the CSP injected.
- [ ] `/admin/post/` from a browser without an Access session returns the Cloudflare Access login, not the page.
- [ ] Form POST to `/api/forms` without a valid Turnstile token returns 403 and nothing reaches Apps Script (Worker unit test with a stubbed fetch).
- [ ] 11th `/api/forms` POST from one IP within a minute is blocked.
- [ ] With only the anon key: `select` on `post_interests`, `profiles`, `ratings`, `audit_log` returns 0 rows or a permission error (tests/rls against local Supabase, then once against live with a read-only check approved by the owner).
- [ ] Join forms contain no NID/passport or exact-address fields; each has the consent line.
- [ ] MX records resolve identically before and after migration (`dig MX` output diffed).
- [ ] DNS rollback rehearsed on paper: runbook steps reviewed by the owner.
