Status: Draft, updated with the owner's first answers (2026-12-02) · Written last; reflects the specs, ADRs and schema plan.

> **Owner answers 2026-12-02:** keep the cream look (B-1 ✅); collect NID/address only where logically necessary (D-1 ✅); a lawyer will review (L-1 ✅); not a registered business yet (M-2); Studio and Headhunting are equal priority (P-1 ✅); Match structure: best-guess template drafted for tweaking (M-1 ✅, [freelink-match SPEC](../02-features/freelink-match/SPEC.md)). **Still open:** domain/DNS (H-1, "later"), Supabase access (S-1, "soon"), live schema (S-2), admin list (A-1, later). Phase 1 can start now.

# FreeLink master plan

## 1. Executive summary

FreeLink Tuition is a working static site (board, join forms, Match page) on Supabase + Google Apps Script. Before adding ratings, Studio and Headhunting, three problems on the **live site today** come first: it collects **NID numbers and home addresses** on public forms with no consent text; it promises **"No fee, ever"** while Match charges parents; and the database's **public key may expose tutors' phone numbers** (unverified until Supabase access exists).

The plan keeps the site **static with no build step** (ADR-0001) and runs in seven phases. Phases 0–1 need **no backend access at all**: they fix the false claims, remove the sensitive fields, switch to FreeLink blue **`#1B2A63`**, make the board 5× denser and add About/policy pages. Phase 2 puts the site behind **Cloudflare** (headers, Turnstile, protected admin) once someone with domain access is available. Phase 3 adds **logins and database security** when Supabase access arrives. Ratings (4), Studio (5) and Headhunting (6) build on that. Headhunting is last because it is blocked on a licensing question for a lawyer.

**Estimated total:** about **13–21 weeks** of one developer working with Claude, plus waiting on owner answers, a lawyer and access. Running cost stays **≈ $0–2/month** until traffic justifies Supabase Pro ($25/month).

**The owner's 10 most blocking decisions** are at the top of [OPEN-QUESTIONS.md](OPEN-QUESTIONS.md).

## 2. Current state (confirmed by reading the repo, 2026-12-02)

| Area | State | Evidence |
|---|---|---|
| Stack | Static HTML/CSS/ES modules, no build; clean URLs via `folder/index.html`; root-absolute paths | `README.md` |
| Pages | `/`, `/posts/`, `/join/guardian/`, `/join/tutor/`, `/match/`, `/admin/post/`, `/admin/inbox/`, `404.html` | repo tree |
| Config | All backend settings in `assets/js/config.js` (Supabase URL + anon key, Apps Script URL, table names, WhatsApp) | file |
| Data reads | `select * from posts_public limit 100`, no server-side order: **newest posts can be missed past 100** | `assets/js/lib/supabase.js:18` |
| Data writes | Anon insert into `post_interests {post_id, tutor_name, tutor_phone}`; Apps Script POST (`no-cors`, reply unreadable) | `supabase.js`, `apps-script.js` |
| Mock mode | localhost or `?mock=1`; mock store in localStorage seeded from `mock-posts.json` | `mode.js`, `mock-store.js` |
| Auth | **None.** Admin pages unlinked + `noindex` only | `site-header.js`, admin HTML |
| Sensitive data | NID/passport + exact address required on both join forms; no consent/privacy text | `join/*/index.html:31-35` |
| Claims | 20 strings say "0% / no fee / free" without scoping to tutors | about-and-policies SPEC table |
| Public privacy leak | Board shows "Matched with {tutor name}" | `assets/js/pages/posts.js:72` |
| Brand | `--brand #2258D3`; card canvas navy `#1f2b6b` with near-invisible "TUTOR" (1.20:1) | `tokens.css`, `card-canvas.js` |
| Weight | Logo PNG 124 KB (also favicon); 12 font files (228 KB total, only used ones load) | `du` |
| Third-party code | supabase-js from jsdelivr, floating `@2` | `config.js` |
| Hosting/DNS | Unknown; deploy by upload | no config in repo |
| Tests | **None in the repo** (prompt mentions an earlier ad-hoc Playwright approach) | repo tree |
| Branches | Work on `restructure-and-board` (fork `anzrtone/…`); planning on `docs/plan`; `main` untouched | git |
| Environment | Supabase access: none yet. Cloudflare: none. `gh` token: invalid (earlier machine), unchecked here | `ENVIRONMENT.md` |

## 3. Phased roadmap

Effort is for one developer + Claude, in working days, as honest ranges.

### Phase 0: Foundations and decisions (3–5 days, mostly waiting on owner)
- **Entry:** this plan delivered.
- **Work:** owner answers the top-10 questions; hosting discovery (runbook Stage 0, needs the owner); create `tests/` harness with baseline payloads/screenshots/weights (TEST-PLAN P0); owner exports Apps Script code into `docs/06-research/` (OQ S-6); competitor table (R-003 follow-up).
- **Exit:** top-10 questions answered or explicitly deferred; R-005 discovery written; tests green on today's site.
- **Mock/live:** docs + tests only.

### Phase 1: Truth, safety, brand, board, about (12–20 days) · *no backend access needed*
- **Entry:** D-1 ✅, B-1 ✅, M-1 ✅ (template). Only B-5 (approve exact wording) remains; work can start and the wording gets approved on the screenshots.
- **Work (order):** 1) remove NID/address + add Area + consent lines (ADR-0010); 2) claims wording, 20 strings (ADR-0006); 3) hide matched tutor name; 4) self-host pinned supabase-js; 5) brand colours `#1B2A63` incl. card "TUTOR" fix; 6) listing cards Option A + pagination + `?id=` + error state; 7) `/about/`, `/about/how-we-earn/`; 8) **`/match/` copy from the Match template** (tiers, 24h promise, refund summary) + `/policies/refunds/` draft; 9) policy drafts (unpublished/`noindex` until the lawyer reviews, L-1 ✅); 10) owner adds formula-escaping to Apps Script.
- **Exit:** all Phase 1 tests pass (TEST-PLAN P1); owner approved screenshots and wording; uploaded live.
- **Mock/live:** built and tested in mock; live behaviour unchanged except the removed fields (Apps Script receives two fewer fields; owner confirms the Sheet copes).

### Phase 2: Cloudflare edge (6–10 days + DNS waits) · *blocked on OQ H-1*
- **Entry:** registrar/DNS access; Cloudflare account; admin email list (A-1).
- **Work:** cloudflare-migration runbook Stages 1–7: Pages, nameservers, TLS, HSTS, headers (CSP report-only → enforced, plus the inline-script/style cleanups), Turnstile, Worker `/api/forms` (ADR-0012), rate limit, Access on `/admin/*`, email routing.
- **Exit:** TEST-PLAN P2 passes; 2 weeks with no CSP violations; email verified.
- **Mock/live:** Turnstile stubbed in mock; Worker unit-tested with stubbed fetch.
- **Revenue demand tests (owner: Studio and Headhunting equal priority, P-1):** once Turnstile works, ship `/studio/` (quote form, `form=studio`) and `/headhunting/` (employer-only brief form, `form=employer`), both → Worker → Apps Script. +2–4 days. Leads only, no payments (M-2), no candidate data.

### Phase 3: Supabase foundations: auth, RLS, admin (13–20 days) · *blocked on OQ S-1*
- **Entry:** Supabase access; supabase-first-setup steps 1–5 done (backup, schema snapshot, security check).
- **Work:** day-1 security check and, if needed, 0003 step A (`post_interests` anon insert-only); migrations 0001–0003; `auth.js` + mock auth + role switcher; `/login/` (email OTP), `/account/`; admin inbox live; admin post publishing to DB; audit log; Edge Function `submit-interest` then revoke anon insert; Google sign-in (3b); custom SMTP.
- **Exit:** TEST-PLAN P3 passes, including RLS tests on local Supabase and an owner-approved read-only live check.
- **Mock/live:** auth simulated in mock; RLS tested on local Supabase.

### Phase 4: Matches, ratings, ID verification (10–15 days)
- **Entry:** Phase 3 exit; OQ P-2, P-3, P-4, L-7 answered.
- **Work:** 0004, 0005, 0008; admin "confirm match"; rating page; moderation queue; tutor summary; ID verification flow; reveal job.
- **Exit:** rating-system acceptance criteria; one real match rated end to end.

### Phase 5: FreeLink Studio (5–8 days)
- **Entry:** OQ P-1, B-3, M-4 (M-2 before taking money).
- **Work:** `/studio/`, `/studio/demo/` (canvas refactor), quote form (Apps Script → later 0006 + Edge Function), `/admin/studio/`, FreeLink case study.
- **Exit:** Studio acceptance criteria; first outreach done.

### Phase 6: FreeLink Headhunting (15–25 days + legal) · *blocked on OQ L-4*
- **Entry:** licence question cleared; contracts drafted (L-1); M-2, M-5.
- **Work:** 0007; employer and candidate forms; CV upload to private bucket; admin pipeline; guarantee tracking.
- **Exit:** headhunting acceptance criteria; first brief handled end to end.
- **Optional early demand test:** static `/headhunting/` page with an employer-only form (no candidate data), S effort.

### Totals
| Phase | Effort | Blocked on |
|---|---|---|
| 0 | 3–5 d | owner |
| 1 | 12–21 d | nothing (B-5 wording approved during review) |
| 2 | 8–14 d (incl. Studio + Headhunting demand pages) | domain access (H-1, "later") |
| 3 | 13–20 d | Supabase access |
| 4 | 10–15 d | Phase 3 |
| 5 | 5–8 d | owner priorities |
| 6 | 15–25 d | lawyer |
| **Total** | **67–108 working days ≈ 13–22 weeks** | |

## 4. Dependency graph (text)

```
Owner answers (top 10) ─┬─► Phase 1 (claims, NID removal, brand, cards, about)
                        │        │
Tests harness (P0) ─────┘        ├─► (can go live by plain upload)
                                 │
Domain access (H-1) ──────► Phase 2 Cloudflare ──► Turnstile/Worker ──► Studio form (5, optional early)
                                 │                       │
Supabase access (S-1) ────► Phase 3 auth + RLS + audit ◄─┘
                                 │
                                 ├─► Phase 4 matches ─► ratings ─► "checked tutor"
                                 │        └─► ID verification (0008)
                                 ├─► Phase 5 Studio leads table (0006)
Lawyer (L-1, L-4) ───────────────┴─► Phase 6 Headhunting (0007)
Lawyer (L-1..L-3) ─────────────────► publish policy pages (any time after Phase 1)
```

What can be fully built and tested **now in mock mode**: all of Phase 1; the Worker (unit tests); `auth.js` with mock sessions; rating UI with mock data; Studio pages; Headhunting forms with mock data; RLS policies against **local** Supabase (Docker). **Blocked on Supabase:** applying migrations, live inbox, live login. **Blocked on Cloudflare:** headers, Turnstile verification, Access, Worker deployment. **Blocked on owner/lawyer:** wording, colours sign-off, policy publication, Match refund rule, Studio prices, Headhunting launch.

## 5. Cross-cutting decisions

| Issue | Resolution | Where |
|---|---|---|
| Brand/claims truthfulness | "0%/never pay" only about tutors; guardian "free" qualified; Match price shown nearby; automated banned-phrase test | ADR-0006, about-and-policies SPEC |
| Data protection | One classification P / I / S1 / S2 applied to every table and feature; NID never on forms; CVs in private bucket | SCHEMA-PLAN §2, ADR-0010 |
| Identity model | One `profiles` row, many `profile_roles`; per-role detail tables; per-role consent | ADR-0009, 0001 |
| Admin tooling | `/admin/*` behind Access + Auth + RLS; first 10 admin tasks listed; Supabase dashboard for emergencies only | ADR-0008 |
| Ordering vs Supabase "soon" | Phases 0–2 need no Supabase; everything else built in mock + local Supabase first | §4 |
| Testing | Playwright harness created in Phase 0; per-phase tests | TEST-PLAN |
| Docs | Templates, status lines, state file, changelog | ADR-0013 |

## 6. Cost at three traffic levels (monthly, USD; verify prices before buying: R-002)

| Item | Level 1: today (≈1–3k visits, <100 posts, no logins) | Level 2: growing (≈10–20k visits, ~300 posts/mo, ~1k logins) | Level 3: busy (≈100k visits, ~5k monthly active users) |
|---|---|---|---|
| Hosting (Cloudflare Pages) | $0 | $0 | $0 |
| Cloudflare (DNS, TLS, WAF free, Turnstile, Access ≤ small team) | $0 | $0 | $0–5 (Workers paid only if the free daily request quota is exceeded: unverified quota) |
| Supabase | $0 Free (risk: pauses after 1 week inactive) | **$25 Pro** recommended (no pausing, backups) | $25 + usage if egress/storage exceed Pro quotas |
| Transactional email (SMTP for OTP) | $0 | $0 (free tiers) | $10–20 |
| SMS OTP | $0 (not used) | $0 (not used) | if adopted: local gateway ≈ BDT 0.2–0.6/SMS → 5k logins ≈ BDT 1–3k (≈$10–25); international ≈ $0.29–0.46/SMS → $1,500–2,300. **Never use international SMS at this scale** |
| Domain | ≈$1 (≈$10–15/yr) | ≈$1 | ≈$1 |
| **Total** | **≈ $1** | **≈ $26** | **≈ $40–75** (without international SMS) |

## 7. Risk register

| # | Risk | Likelihood | Impact | Owner | Mitigation | Phase |
|---|---|---|---|---|---|---|
| R1 | NID/address data leaked from email/Sheet | Medium | High | Owner | Stop collecting; delete old data (D-2) | 1 |
| R2 | `post_interests` publicly readable (tutor phones) | Unknown | High | Dev | Day-1 RLS check; 0003 step A | 3 (day 1) |
| R3 | False "no fee" claims cause complaints | Medium | Medium | Owner | 20-string fix | 1 |
| R4 | Owner unavailable for decisions | High | High | Owner | Top-10 list; assumptions documented so work continues | 0 |
| R5 | Supabase access delayed indefinitely | Medium | High | Owner | Phases 0–2 and all mock work proceed; local Supabase for RLS | — |
| R6 | DNS move breaks site or email | Low | High | Dev | Runbook with TTL 300, MX copy, staged rollback | 2 |
| R7 | Free Supabase pauses → board down | Medium | Medium | Owner | Error state + WhatsApp fallback; Pro at Level 2 | 1–3 |
| R8 | CSP/Turnstile blocks real users on old phones | Low | Medium | Dev | Report-only first; managed Turnstile; fallback message | 2 |
| R9 | Rating abuse/defamation | Medium | Medium | Owner | ADR-0003 rules, moderation, lawyer L-7 | 4 |
| R10 | Headhunting operated without licence | Unknown | High | Owner | Hard blocker until L-4 | 6 |
| R11 | Founder bandwidth spread over 3 businesses | High | Medium | Owner | Studio capped at 3 clients; Headhunting last | 5–6 |
| R12 | Data stored abroad conflicts with BD law | Unknown | Medium | Lawyer | L-3 before Phase 3 go-live | 3 |
| R13 | Navy brand makes the site feel flat/dark | Medium | Low | Owner | Screenshot review; accents; B-6 | 1 |
| R14 | Two diverging site versions (live upload vs branch) | Medium | Medium | Owner | Confirm which version is live (STATE file); deploy from git only after Phase 2 | 0 |
| R15 | Apps Script changes needed but code not in repo | High | Medium | Owner | Owner pastes code into docs (S-6); Worker keeps payload identical | 0–2 |
| R16 | Taking money (Match, later Studio/Headhunting) before the business is registered (M-2 "not yet") | Medium | Medium | Owner | Match ledger for every taka; Studio/Headhunting take no payments until registered; accountant (M-7) before volume grows | 1+ |
| R17 | Phase 2 slips because domain access comes "later" (H-1) | High | Medium | Owner | Phase 1 and all mock/local work continue; Studio and Headhunting demand pages can ship on the current host without Turnstile only if the owner accepts more spam (not recommended) | 2 |

## 8. First two weeks (one developer + Claude)

Ordered. Items marked 👤 need the owner.

**Week 1**
1. ✅ Owner answered the top 10 (2026-12-02). 👤 Still to do: tweak the Match template placeholders; say when domain access (H-1) and Supabase (S-1) are coming. Developer meanwhile:
2. Create `tests/` harness: config, stubs, smoke/links/payload/claims/a11y; record baseline payloads, screenshots, page weights (TEST-PLAN P0). *(1.5–2 d)*
3. 👤 Hosting discovery with the owner on a call (runbook Stage 0) → `R-005`. *(0.5 d)*
4. 👤 Owner pastes Apps Script code into `docs/06-research/apps-script-current.md`; developer reviews (fields, Sheet columns, formula escaping). *(0.5 d)*
5. Phase 1 item 1: remove NID/address, add Area, consent lines; payload diff test. *(0.5 d)* **D-1 answered: ship first.**
6. Phase 1 item 3–4: hide matched tutor name; self-host pinned supabase-js. *(0.5 d)*

**Week 2**
7. Phase 1 item 2: 20-string claims fix + banned-phrase test (after B-5). *(0.5 d)*
8. Phase 1 item 5: brand colours (tokens, link underline, stray colours, card canvas incl. "TUTOR" fix); before/after screenshots → 👤 owner review. *(1–2 d)*
9. Phase 1 item 6 (start): listing cards compact row + expand + toggle in mock; density test. *(2–3 d, continues into week 3)*
10. Update `STATE-OF-THE-PROJECT.md` and `docs/CHANGELOG.md`; upload the safety + claims + colour changes as one release (go-live checklist).

## 9. Document map

| Need | File |
|---|---|
| Questions for the owner | [OPEN-QUESTIONS.md](OPEN-QUESTIONS.md) |
| Tests per phase | [TEST-PLAN.md](TEST-PLAN.md) |
| Self-review of this plan | [REVIEW-NOTES.md](REVIEW-NOTES.md) |
| Feature specs | `docs/02-features/*/SPEC.md` (7 requested features + `freelink-match` template) |
| Decisions | `docs/03-decisions/ADR-0001` … `ADR-0013` |
| Database | `docs/04-database/SCHEMA-PLAN.md`, `planned-sql/0001…0008` |
| Operations | `docs/05-runbooks/*.md` |
| Research and sources | `docs/06-research/R-001` … `R-004` |
| Onboarding | `docs/00-start-here/HOW-TO-WORK-ON-THIS.md`, `GLOSSARY.md`, `STATE-OF-THE-PROJECT.md` |
