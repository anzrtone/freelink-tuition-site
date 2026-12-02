Status: Proposed (numbers are placeholders: OQ M-5, M-7; legal: L-4) · 2026-12-02 · Related: freelink-headhunting SPEC

# ADR-0007 Headhunting: success fee with a replacement guarantee

## Context
FreeLink Headhunting is a new brand with no track record, selling first to small employers (schools, small tech firms) in the owner's network.

## Options
| Model | For the employer | For FreeLink |
|---|---|---|
| **Success fee** (pay on start date) | No risk; easy yes | Unpaid work if no hire |
| Retainer + success | Upfront commitment | Funds sourcing; hard sell for a new brand |
| Fixed fee per hire | Simple | Underprices senior roles |
| Subscription | Predictable | Needs volume we don't have |

## Decision
**Success fee** for MVP, placeholder **one month's gross salary** of the hire (or an agreed % of first-year salary), invoiced on the start date. **60-day replacement guarantee** (one free replacement search, no cash refund). Non-circumvention clause: 12 months. Retainer offered only for senior or hard-to-fill roles once there are 3+ placements as references. Candidates never pay.

## Consequences
- `hh_placements.guarantee_ends_on` drives an admin "guarantee ends soon" list.
- Contract templates need a lawyer (L-1); licensing must be cleared first (L-4).
- Market norms for Bangladesh to be researched (R-007) before quoting.

## What we give up
Cash flow on unsuccessful searches. Mitigation: limit to 2–3 open roles at once.
