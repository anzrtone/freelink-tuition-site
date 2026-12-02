Status: Draft · 2026-12-02 · Use for every release that changes what the public sees.

# Runbook: go-live checklist

## A. Before upload
1. [ ] Working on a branch, not `main`; changes reviewed (diff read top to bottom).
2. [ ] `tests/` pass locally in mock mode: smoke (390 + 1280), links, console errors, payload shapes, axe, page weight (TEST-PLAN).
3. [ ] No secrets: `git diff main... | grep -iE "service_role|secret|password|sk_live"` returns nothing.
4. [ ] `assets/js/config.js` values are the intended live ones (and only changed if this release is meant to change them).
5. [ ] Claims test passes (no banned "free/0%" phrases, ADR-0006).
6. [ ] If forms changed: payload diff vs previous version reviewed (same field names unless a migration says otherwise).
7. [ ] If SQL is part of the release: the migration has been applied per supabase-first-setup step 6 **before** the site upload that depends on it.
8. [ ] `docs/CHANGELOG.md` entry written; `STATE-OF-THE-PROJECT.md` updated.

## B. Upload
1. [ ] Upload (Pages direct upload or current method).
2. [ ] Purge cache for changed CSS/JS (Cloudflare) if applicable.

## C. After upload (within 15 minutes)
1. [ ] Open `/`, `/posts/`, `/join/guardian/`, `/join/tutor/`, `/match/` on a real phone on mobile data.
2. [ ] Board shows posts (not the error state).
3. [ ] No mock-mode bar on the live domain.
4. [ ] `curl -sI https://freelinktuition.com/` headers as expected (after Phase 2).
5. [ ] Run `tests/smoke` with `BASE_URL` set to live (read-only checks, no submits).
6. [ ] Owner confirms emails still arrive for the next real submission (watch for 24h).

## D. Rollback
1. [ ] Pages: Deployments → previous deployment → "Rollback to this deployment" (instant). Old host: re-upload the previous release folder (keep the last release zipped).
2. [ ] If a migration was applied: run its rollback block only if the old site needs the old schema (additive migrations usually don't).
3. [ ] Write what happened in `docs/05-runbooks/incidents/YYYY-MM-DD.md`.

## E. First public launch of each phase (extra)
- Phase 1: owner approved wording (B-5) and colours (screenshots); policy pages in draft state unless L-1 done.
- Phase 2: cloudflare-migration Stages 0–7 complete.
- Phase 3: RLS tests pass against live (read-only); admin login tested by every admin; audit log rows appear.
- Phase 4: one real match rated end-to-end by owner-recruited testers.
- Phase 5/6: lawyer sign-off on Studio terms / Headhunting contracts and licence (L-4).
