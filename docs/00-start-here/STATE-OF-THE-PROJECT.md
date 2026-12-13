Status: Built (kept current) · last updated 2026-12-08 (Supabase access, live security check, hotfix)

# State of the project

Update this at the end of every working session. Keep it short; details live in the linked docs.

## Live (on freelinktuition.com, as far as we know)

| What | Notes |
|---|---|
| Home, board, join forms, Match page, 404 | As in the repo's `main`/live upload. The restructured version on branch `restructure-and-board` may not be uploaded yet: **owner to confirm which version is live.** |
| Supabase `posts_public` + `post_interests` | RLS on all tables (snapshot 2026-12-08). View-write hole closed by hotfix 0050 the same day. **Migrations 0100–0500 applied 2026-12-08** (accounts tables, audit log, interest checks + spam brake, account and admin functions). Accounts ON on the Vercel site (https://freelink-demo.vercel.app, live since 2026-12-08); sign-in settings still to do, see step 4 in `docs/04-database/live-snapshot/SECURITY-CHECK-2026-12-08.md` |
| Apps Script form receiver | Code not in repo (OQ S-6) |

## In progress

| What | Where | Status |
|---|---|---|
| Planning phase | branch `docs/plan` | Done. Owner answered the top 10 (2026-12-02) |
| **Phase 1 build** | branch `feat/phase-1` (from `docs/plan`) | Built and checked in mock mode: cream notebook look with navy brand (a white look was tried and reverted), board rework, About/How we earn/Policies pages, Match prices, form privacy fixes. **Not uploaded.** Needs owner review of copy and look before upload |
| Accounts + admin dashboard | `/login/`, `/welcome/`, `/account/`, `/admin/`; `supabase/migrations/` | Built and checked in **mock mode** (2026-12-03). Live is off (`ACCOUNTS_LIVE = false`) until the migrations are applied and tested on day 1 of Supabase access (S-1). SQL tested on PGlite with a Supabase stand-in (`npm run test:db`, 2026-12-04); not yet run on Supabase |
| **New look (ADR-0014, R-005 direction E)** | branch `feat/phase-1`, uncommitted | Built and checked in mock mode (2026-12-05): logo blue on white, system font, question-first pages, sentence forms, icons. Home, Posts, Match, Studio, Headhunting, About, both join forms and Login rebuilt; account, admin and policy pages restyled through shared CSS only. **Not committed or uploaded.** Instagram card canvas still navy |
| FreeLink Match structure | `docs/02-features/freelink-match/SPEC.md` | Best-guess template; owner to tweak placeholders |

## Blocked

| What | Blocked on |
|---|---|
| Cloudflare move, Turnstile (Studio/Headhunting pages are live since 2026-12-03 with WhatsApp brief forms; server-side forms wait for this) | OQ H-1 (domain access: owner "will tell later") |
| Policy publication | Lawyer review (L-1: yes, engaged later) |
| Headhunting full launch | OQ L-4 (licensing), M-2 (not registered yet) |
| Any Studio/Headhunting payments | M-2 (not registered yet) |

## Known risks right now

1. NID/passport numbers and exact addresses are still collected on the **live** forms until `feat/phase-1` is uploaded (fixed on the branch, ADR-0010). The Apps Script/Sheet must accept the new "Area" field: owner to check before upload.
2. ~~`post_interests` readable with the public key~~: checked 2026-12-08, it is not. Interest checks and the spam brake are live since 2026-12-08.
3. Live site says "No fee, ever" while Match charges parents (fixed on `feat/phase-1`, ADR-0006).
4. Policy pages are drafts with no legal review; they carry a Draft banner and `noindex`.
5. Board paging and `?id=` links are tested in mock mode only; the live Supabase query (`order` + `range`, `eq('code')`) has not been run against the real view.

## Next up

1. Owner reviews the `feat/phase-1` branch locally (look, copy, Match prices) and checks the Apps Script handles "Area".
2. Owner fills the TODO(owner) comments: founding story/team on `/about/`, the safeguarding checks list, Supabase region.
3. With permission: self-host supabase-js, add Playwright tests (both need downloads).
4. Then see `docs/01-plan/00-MASTER-PLAN.md` → Phase 2.
