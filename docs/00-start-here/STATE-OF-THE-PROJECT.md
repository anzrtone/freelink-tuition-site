Status: Built (kept current) · last updated 2026-12-02

# State of the project

Update this at the end of every working session. Keep it short; details live in the linked docs.

## Live (on freelinktuition.com, as far as we know)

| What | Notes |
|---|---|
| Home, board, join forms, Match page, 404 | As in the repo's `main`/live upload. The restructured version on branch `restructure-and-board` may not be uploaded yet: **owner to confirm which version is live.** |
| Supabase `posts_public` + `post_interests` | Owner's project; RLS state unknown (OQ S-2) |
| Apps Script form receiver | Code not in repo (OQ S-6) |

## In progress

| What | Where | Status |
|---|---|---|
| Planning phase | branch `docs/plan` | Plan written, awaiting owner review |

## Blocked

| What | Blocked on |
|---|---|
| Cloudflare move | OQ H-1 (domain/DNS/host access) |
| Supabase work, RLS audit | OQ S-1 (access) |
| Policy publication | OQ L-1 (lawyer) |
| Headhunting launch | OQ L-4 (licensing) |
| Claims wording fix | OQ M-1, B-5 (owner) |

## Known risks right now

1. NID/passport numbers and exact addresses are collected on public forms (ADR-0010).
2. `post_interests` may be readable with the public key (unverified).
3. Site says "No fee, ever" while Match charges parents (ADR-0006).

## Next up

See `docs/01-plan/00-MASTER-PLAN.md` → "First two weeks".
