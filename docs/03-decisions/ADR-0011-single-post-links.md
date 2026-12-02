Status: Proposed · 2026-12-02 · Related: listing-cards SPEC

# ADR-0011 Single-post links are `/posts/?id=FL-0150`, not a new page

## Context
Cards should be shareable on WhatsApp/Facebook. Options: a query parameter on the board, or a dedicated detail page.

## Options
| Option | Pros | Cons |
|---|---|---|
| **`/posts/?id=FL-0150`** | No new page; works with the existing loader and filters; static | Generic link preview (no per-post OG tags) |
| `/posts/view/?id=FL-0150` (new page) | Cleaner single view | Duplicate rendering code; same OG limitation |
| `/posts/FL-0150/` (path) | Nice URLs | Needs a rewrite (Worker or `_redirects` 200 rewrite) and still no per-post OG without a Worker |

## Decision
`/posts/?id=<code>` with fallback `?id=<uuid>` when a post has no code. The board expands, scrolls to and highlights that card. Optional later: a Worker that rewrites OG tags for `?id=` requests.

## Consequences
`filters.js` reads `id`; `writeFilters` keeps it until the user changes a filter. Requires a `code` column in the live view or the uuid fallback (OQ S-2, planned SQL 0003).

## What we give up
Rich per-post link previews until the optional Worker exists.
