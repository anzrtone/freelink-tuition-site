Status: Proposed (needs owner agreement) · 2026-12-02

# ADR-0001 Stay a static site with no build step

## Context
The site is plain HTML, CSS and ES modules, deployed by uploading files (`README.md`). The new work (auth, ratings, Studio, Headhunting, admin tools) adds dynamic behaviour. A framework (Next.js, Astro, SvelteKit) is the usual answer.

## Options
| Option | Pros | Cons |
|---|---|---|
| **A. Stay static, no build** (ES modules, custom elements, Supabase from the browser, Edge Functions/Workers for secrets) | Owner keeps deploying by upload; nothing to install; small pages; works in mock mode with any static server | Some repeated `<head>` markup; no per-page server rendering (e.g. Open Graph per post); no type checking; no asset hashing |
| B. Static site generator (Astro/Eleventy) with a build | Shared layouts, hashed assets, per-post pages at build time | Build step; deploy needs Node; posts change hourly so build-time pages go stale |
| C. Framework with a server (Next.js) | SSR, OG tags, API routes | Hosting cost/complexity; much more JS; a rewrite; overkill for the traffic |

## Decision
**A.** Dynamic needs are met by Supabase (data, auth, RLS, storage), Supabase Edge Functions (writes needing secrets), one Cloudflare Worker (form proxy, optional per-post OG tags), and custom elements for the shared header/footer.

## Consequences
- Each new page is `folder/index.html` + one CSS + one JS entry, as today.
- Third-party code is vendored as files (e.g. `/assets/vendor/supabase-js-<version>.mjs`), not installed.
- Tests (Playwright) live in `tests/` with their own `package.json`. That is **tooling, not a site build**: the deployed site never depends on it.
- Revisit if ~40+ pages share copy-pasted head markup and drift causes bugs, or per-post SEO becomes a measured need. Switching cost then: M–L (2–4 weeks).

## What we give up
Per-post social previews (partly recovered by an optional Worker), type checking, automatic cache-busting (handled with short cache TTLs + purge on deploy).
