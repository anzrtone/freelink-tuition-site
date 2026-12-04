Status: Draft · 2026-12-02

# Test plan

## Starting point

The planning prompt refers to an "existing Playwright approach" (390px and 1280px viewports, console-error check, link check, payload-shape check against stubs). **No test files exist in the repo** (checked 2026-12-02: no `tests/`, no `package.json`). The approach was presumably run ad hoc in an earlier session. Phase 0 therefore **creates** `tests/` and encodes that approach first, then extends it per phase.

## Structure (tooling only; the site never depends on it)

```
tests/
  package.json            devDependencies: @playwright/test, @axe-core/playwright
  playwright.config.mjs   projects: mobile-390 (390x844, isMobile), desktop-1280 (1280x800);
                          webServer: python -m http.server 8000 (python3 on macOS/Linux)
  helpers/
    stubs.mjs             page.route() stubs for *.supabase.co and script.google.com: record bodies, never forward
    pages.mjs             list of all public + admin URLs
    weight.mjs            sums transferred bytes from the network log
  smoke/                  every page: 200, one <h1>, no console errors, no horizontal scroll, header/footer present
  links/                  crawls internal links from every page; all 200 (or intended 404)
  payload/                form and interest payloads match the expected field names exactly
  a11y/                   axe-core: 0 serious/critical; colour-contrast specifically
  claims/                 banned phrases (ADR-0006)
  visual/                 screenshots into docs/02-features/<feature>/screenshots/
  rls/                    Node tests against LOCAL Supabase (Phase 3+)
  worker/                 Worker unit tests with stubbed fetch (Phase 2)
  fixtures/               shared JSON (e.g. rating-eligibility.json)
```

**Always mock mode** (localhost) unless a test says otherwise. Live checks are read-only and opt-in via `BASE_URL`.

**Live-mode-shaped tests without touching live services:** open `http://127.0.0.1:8000/?…` with the hostname changed via a hosts-style trick is fragile; instead run the server on a non-local hostname alias (`http://freelink.test:8000`, mapped in the test config's `--host-resolver-rules`), so `isMock` is false, and **stub every external request** with `page.route`. Any unstubbed external request fails the test.

## Global pass criteria (every phase, every page)

| ID | Check | Pass |
|---|---|---|
| G1 | Console | 0 errors, 0 CSP violations |
| G2 | Layout | `scrollWidth <= innerWidth` at 360, 390, 1280 |
| G3 | Tap targets | All buttons/links in `main` ≥ 44×44 px (excluding inline text links) |
| G4 | Links | All internal links resolve |
| G5 | a11y | axe 0 serious/critical |
| G6 | Network (mock) | 0 requests to non-same-origin hosts |
| G7 | Secrets | `grep` for `service_role`, `sk_live`, `secret` in `assets/` finds nothing |

## Phase 0: Foundations

| ID | What | How | Pass |
|---|---|---|---|
| P0-1 | Harness works | `npx playwright test smoke` | Green on current site at both viewports |
| P0-2 | Baseline payloads recorded | `payload/` captures guardian, tutor, interest payloads from today's code into `fixtures/payloads-baseline.json` | File committed; later phases diff against it |
| P0-3 | Baseline screenshots + weights | `visual/`, `weight.mjs` | Saved as "before" for brand + cards |

## Phase 1: Truth, safety, brand, cards, about (static)

| ID | What | How | Pass |
|---|---|---|---|
| P1-T1 | NID/address removed | DOM query on `/join/*/` | No inputs named `NID or passport number` / `Exact address`; payload diff vs baseline shows only those removed (+ `Area` added) |
| P1-T2 | Claims | `claims/` scans rendered text of all pages + `captions.js` output + card text | No banned phrase without "tutor" in the sentence; manual: pages that say "free" to guardians and link `/match/` show the price |
| P1-T3 | Consent line | every `form` | Contains a link to `/policies/privacy/` before submit |
| P1-C1 | Brand tokens | grep | Old hexes gone; hexes only in `tokens.css` |
| P1-C2 | Brand computed styles | `getComputedStyle` | `.btn-primary` bg `rgb(27, 42, 99)`; body links underlined |
| P1-C3 | Contrast | axe `color-contrast` | 0 violations on all pages, both viewports |
| P1-C4 | Card canvas | generate in `/admin/post/`, read pixels | bg `#1B2A63`±2; "TUTOR" `#6FA8FF`±4 |
| P1-V1 | Before/after screenshots | `visual/` | Saved; owner approval recorded in spec |
| P1-L1 | Board density | count `.ticket` in viewport at 390×844 compact | ≥5; each ≤132px tall |
| P1-L2 | `?id=` | open `/posts/?id=FL-0150` | Card expanded + in view; unknown id → "no longer listed" |
| P1-L3 | Live query shape | live-shaped run with stub | Request has `order=created_at.desc` and a limit/range |
| P1-L4 | Tutor name not public | text search | "Matched with" absent |
| P1-L5 | Page weight | throttled (1.6 Mbps, 150 ms) `/posts/` | ≤250 KB excl. post images; first card ≤3.0 s |
| P1-A1 | New pages | smoke on `/about/`, `/about/how-we-earn/`, `/policies/*` | G1–G5 pass; drafts carry `noindex` |
| P1-S1 | supabase-js pinned/self-hosted | grep `config.js` | No floating `@2` |

## Phase 2: Cloudflare edge

| ID | What | How | Pass |
|---|---|---|---|
| P2-1 | Redirects/TLS | `curl` script in runbook | http→https, www→bare, 200 on canonical |
| P2-2 | Headers | `curl -sI` | All listed headers present |
| P2-3 | CSP clean | Playwright with CSP injected via `route` (local) and on pages.dev | 0 violations |
| P2-4 | Turnstile mock | mock mode | Stub token in payload; no request to challenges.cloudflare.com |
| P2-5 | Worker | `worker/` unit tests | No token → 403, nothing forwarded; valid token → forwarded body byte-identical to baseline |
| P2-6 | Rate limit | manual, runbook | 11th POST/min blocked |
| P2-7 | Access | private window | `/admin/*` shows Access login |
| P2-8 | Email intact | `dig MX` diff | Identical before/after |

## Phase 3: Supabase foundations

| ID | What | How | Pass |
|---|---|---|---|
| P3-1 | RLS anon | `supabase/tests/rls.test.mjs` (PGlite; passing 2026-12-04) | anon select on `post_interests`, `profiles`, `profile_roles`, `audit_log` → 0 rows/error; anon insert interest with valid data → ok, invalid phone → error |
| P3-2 | RLS user | `supabase/tests/rls.test.mjs` (passing) | user reads only own profile; can't self-grant admin; can't set `tutor_details.checked_at` |
| P3-3 | RLS admin | `supabase/tests/rls.test.mjs` (passing) | admin RPCs work and write `audit_log` |
| P3-4 | Auth mock | Playwright with role switcher | `requireRole('admin')` redirects guests to `/login/?next=` |
| P3-5 | Login flow (live-shaped) | stubbed Supabase Auth endpoints | email → code → session stored → `/account/` shows email |
| P3-6 | Inbox live-shaped | stubbed | reads `post_interests` with auth header; no anon read |
| P3-7 | Edge Function `submit-interest` | Deno test locally | rejects missing token, >5 per phone/hour |
| P3-8 | Live read-only check (owner-approved) | anon key, select attempts | No data returned from protected tables |

## Phase 4: Matches, ratings, ID verification

| ID | What | Pass |
|---|---|---|
| P4-1 | All rating-system acceptance criteria | see spec |
| P4-2 | `can_rate` JS vs SQL parity on `fixtures/rating-eligibility.json` | identical results for every case |
| P4-3 | `id-docs` bucket | owner can upload, cannot read back; admin signed URL works; anon 403 |

## Phase 5: Studio

| ID | What | Pass |
|---|---|---|
| P5-1 | Studio spec acceptance criteria | see spec |
| P5-2 | Demo generates PNG with zero external requests | G6 |

## Phase 6: Headhunting

| ID | What | Pass |
|---|---|---|
| P6-1 | Headhunting spec acceptance criteria | see spec |
| P6-2 | CV bucket isolation tests | candidate A cannot read B; anon 403 |
| P6-3 | No CV or file goes to Apps Script | request log |

## When tests run

- Every commit that touches `assets/` or an HTML page: `smoke`, `payload`, `claims`, `a11y` (≈1–2 min).
- Before every upload: the full suite (go-live checklist A2).
- After every upload: `smoke` with `BASE_URL` (read-only).
- CI: not set up (no GitHub Actions requested; `gh` token unverified). Optional later.
