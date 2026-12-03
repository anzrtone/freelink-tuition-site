Status: Draft · 2026-12-02

# How to work on FreeLink (productive in 15 minutes)

## 1. What this is (1 minute)

FreeLink Tuition (freelinktuition.com) matches Bangladeshi families with student tutors. Tutors never pay. The site is **plain static HTML, CSS and ES modules, no build step**, backed by Supabase (posts and interests) and a Google Apps Script (form emails). Read `README.md` at the repo root for the folder map.

## 2. Get the code (3 minutes)

```powershell
git clone https://github.com/anzrtone/freelink-tuition-site.git freelink
cd freelink
git switch restructure-and-board
```
Upstream (the owner's repo) is `ibrahimonjur/freelink-tuition-site`. **Never commit to `main`.** Make a branch off `restructure-and-board` for your work (e.g. `docs/plan`, `feat/listing-cards`).

On Windows, keep line endings as they are in the repo (LF):
```powershell
git config core.autocrlf false
```

## 3. Run it (2 minutes)

```powershell
npm run dev
```
Open http://localhost:8000/ (it moves to 8001, 8002… if the port is busy). No `npm install` needed: the dev server is plain Node with no dependencies (`scripts/dev-server.mjs`). Without Node, `python -m http.server 8000` also works (on macOS/Linux `python3`; on Windows `python3` may open the Microsoft Store). `file://` does not work.

You are now in **mock mode** automatically (localhost). A dark "Mock mode" bar shows at the top. Nothing is sent to Supabase or Google. Add `?mock=1` to force mock mode on any host.

## 4. Find your way around (4 minutes)

| You want to… | Look at |
|---|---|
| Know what's live, in progress, blocked | `docs/00-start-here/STATE-OF-THE-PROJECT.md` |
| Know what to build next and why | `docs/01-plan/00-MASTER-PLAN.md` |
| Know what's undecided | `docs/01-plan/OPEN-QUESTIONS.md` |
| Build a feature | its `docs/02-features/<feature>/SPEC.md` (acceptance criteria at the bottom) |
| Understand a past decision | `docs/03-decisions/ADR-*.md` |
| Touch the database | `supabase/migrations/` (accounts, written against the live schema) + `docs/04-database/SCHEMA-PLAN.md` + `planned-sql/0004…` (nothing applied yet) |
| Do an operation (deploy, DNS, keys) | `docs/05-runbooks/` |
| Change backend settings | `assets/js/config.js`: **the only place** |
| Words you don't know | `docs/00-start-here/GLOSSARY.md` |

## 5. Rules (2 minutes)

1. Never commit to `main`. Never open a PR unless asked.
2. Never send test data to the live Supabase project or the live Apps Script. Test in mock mode.
3. All backend settings stay in `assets/js/config.js`.
4. No secrets in the repo. The Supabase anon key is public by design; service keys never.
5. Every feature works in mock mode first, then live.
6. Mobile first: 360px wide, 44px tap targets, no horizontal scroll.
7. Write it down: decisions → ADR; operations → runbook; changes → `docs/CHANGELOG.md`; end of session → update `STATE-OF-THE-PROJECT.md`.

## 6. Test (2 minutes)

Tests live in `tests/` (created in Phase 0; see `docs/01-plan/TEST-PLAN.md`). They are tooling, not part of the site.
```powershell
cd tests
npm install
npx playwright install chromium
npx playwright test
```

## 7. Finishing a piece of work (1 minute)

- [ ] Acceptance criteria in the spec checked off (or listed as not done).
- [ ] Tests pass in mock mode.
- [ ] `docs/CHANGELOG.md` line added (Added / Changed / Fixed / Removed / Security).
- [ ] `STATE-OF-THE-PROJECT.md` updated.
- [ ] Small, logical commits with clear messages.

## Doc conventions

- First line of every doc: `Status: Draft | Proposed | Agreed with owner | Built | Superseded · YYYY-MM-DD`.
- Templates: `docs/00-start-here/templates/`.
- Names: `ADR-NNNN-kebab-title.md`, `R-NNN-kebab.md`, `NNNN_snake_name.sql`, runbooks `kebab.md`. ADR numbers are never reused; a replaced ADR is marked `Superseded by ADR-NNNN`.
- "Done" for a doc: reviewed once by someone other than the author (owner, developer, or a fresh Claude session asked to review it sceptically).
