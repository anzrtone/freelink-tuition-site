Status: Proposed · 2026-12-02 · Related: docs/README.md, docs/00-start-here/HOW-TO-WORK-ON-THIS.md

# ADR-0013 Documentation system: numbered folders, templates, status lines, one state file

## Context
The owner's rule: "If it is not written down, it does not exist." Work will span sessions, computers and people (owner, developer, Claude).

## Decision
- Keep the folder structure in `docs/README.md`.
- Templates in `docs/00-start-here/templates/` (feature spec, ADR, runbook).
- Every doc starts with `Status: <Draft | Proposed | Agreed with owner | Built | Superseded> · YYYY-MM-DD`.
- Naming: ADRs `ADR-NNNN-kebab-title.md` (never renumbered; superseded ADRs stay, with a link to the replacement); research `R-NNN-…`; runbooks `kebab.md`; planned SQL `NNNN_snake_name.sql`.
- `docs/00-start-here/STATE-OF-THE-PROJECT.md` is the one file that says what's live, what's in progress, what's blocked. Updated at the end of every working session.
- `CHANGELOG.md` at repo root, newest first, one line per user-visible change, grouped by date (Keep-a-Changelog style headings: Added / Changed / Fixed / Removed / Security).
- "Done" for docs: spec acceptance criteria checked; ADR status updated; runbook rehearsed once; STATE and CHANGELOG updated.

## Consequences
Small overhead per session (≈10 minutes). New contributors are productive from `HOW-TO-WORK-ON-THIS.md`.

## What we give up
Nothing significant; the cost is discipline.
