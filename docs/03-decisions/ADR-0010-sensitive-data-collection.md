Status: Proposed (owner yes needed: OQ D-1, D-2) · 2026-12-02 · Related: cloudflare-and-security SPEC Part A #1, R-001

# ADR-0010 No NID or exact address on public forms; ID only after a confirmed match

## Context
`join/guardian/` and `join/tutor/` require "NID or passport number" and "Exact address" from anyone, sent to Apps Script → email + Sheet, with no consent text. The interest dialog already promises "No NID, no address… FreeLink only asks for documents once a match is confirmed", which contradicts the join forms.

## Options
| Option | Risk | Friction |
|---|---|---|
| Keep as is | High: national ID numbers and home addresses of families sitting in email and a Sheet | Low |
| Keep but add consent text | Still high | Low |
| **Remove from public forms; collect ID only after a match, through a private channel; collect area (not exact address) up front** | Low | FreeLink asks later, when it matters |

## Decision
1. Remove NID/passport and exact address fields from both join forms. Add **Area** (e.g. "Mirpur 10") instead of exact address.
2. After a match is confirmed: Phase 1–2: FreeLink asks on WhatsApp to **see** ID (video call or photo viewed and deleted), records only "ID verified on DATE by NAME" (no number). Phase 4+: private Supabase Storage bucket `id-docs`, admin-only signed URLs, auto-deleted 30 days after verification.
3. Existing NIDs in email/Sheet: owner decides (D-2); recommended: delete those of people never matched; for matched people, keep only "verified" status.

## Consequences
- Apps Script will stop receiving two fields. Its code should tolerate missing fields (it receives whatever FormData sends). **Owner checks** (OQ S-6) that the Sheet doesn't break on missing columns.
- "Checked tutor" claims must say exactly what was checked.

## What we give up
Up-front ID data some guardians may find reassuring. FreeLink can say instead: "Every tutor's ID is checked before you meet them."
