Status: Proposed (blocked on OQ H-1, H-4) · 2026-12-02 · Related: cloudflare-and-security SPEC Part B, runbook cloudflare-migration

# ADR-0005 Cloudflare DNS + Cloudflare Pages (direct upload)

## Context
Hosting and DNS are unknown (no config in the repo). The owner deploys by uploading files. We need TLS, security headers, bot protection on forms, rate limiting and protection for `/admin/*`, cheaply.

## Options
| Option | Cost | Headers/Turnstile/Access | Deploy | Risk |
|---|---|---|---|---|
| **A. Cloudflare DNS + Cloudflare Pages** | Free | `_headers` file (≤100 rules), Workers, Access, Turnstile all native | Drag-and-drop or `wrangler pages deploy .` (no build) | Host move + DNS move at once |
| B. Cloudflare DNS + proxy in front of the current host | Free | Transform Rules for headers; same Turnstile/Access | Unchanged upload | Depends on the old host's TLS; two places to debug |
| C. Keep everything as is | ? | Depends on host; usually no WAF/Turnstile/Access | Unchanged | Leaves today's gaps open |
| D. GitHub Pages / Netlify | Free tiers | Netlify headers yes; Access needs Cloudflare anyway | Git or drag-drop | Another vendor |

## Decision
**A**, after discovery. If discovery finds the current host provides something we'd lose (e.g. the domain's email hosting), use **B** first and move to Pages later.

## Consequences
- Order: discovery → lower TTLs → add zone → verify records (MX!) → Pages project on `*.pages.dev` → switch nameservers → custom domain → TLS Full (strict) → headers (CSP report-only first) → Turnstile + Worker → Access → rate limit.
- `docs/`, `prompts/`, `tests/` blocked from being served via `_redirects` (no build step to exclude them).
- Rollback: nameservers back to the old provider (old records left intact with TTL 300) within the first 30 days.

## What we give up
A second vendor dependency (Cloudflare) for everything at the edge. Free-plan limits: 1 rate-limit rule, Free WAF ruleset only (R-002).
