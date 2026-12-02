Status: Proposed · 2026-12-02 · Related: rating-system SPEC

# ADR-0003 Ratings only after an admin-confirmed match, double-blind, time-boxed

## Context
Open ratings attract fake praise, revenge reviews and harassment. FreeLink's users include families with minors. FreeLink already confirms matches by phone (OQ P-3), so it can be the source of truth for "this tuition happened".

## Options
| Option | Gaming risk | Friction |
|---|---|---|
| Any logged-in user rates anyone | High | Low |
| Anyone who sent an interest can rate | Medium (interests are free) | Low |
| **Only parties to an admin-confirmed `matches` row** | Low | Admin records matches |
| Verified payments only | Lowest | Needs payment rails we don't have |

## Decision
Only the guardian and tutor of a `matches` row with `status = 'confirmed'` can rate each other. First window day 21–90 after `started_on`; final window 30 days after `ended_on`. One rating per direction per window. Double-blind reveal (both submitted, or window closed). Guardian→tutor public after text moderation (average shown only at n ≥ 3); tutor→guardian private to admins.

## Consequences
- New `matches` table and admin action to confirm a match (Phase 4).
- `can_rate()` SQL function with a mirrored JS function for mock mode, tested on shared fixtures.
- Daily scheduled job sets `revealed_at` at window close.

## What we give up
Ratings for tuitions arranged outside FreeLink; instant feedback; public warnings about guardians (handled privately by admins).
