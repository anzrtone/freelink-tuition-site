Status: Proposed · 2026-12-02 · Related: cloudflare-and-security SPEC Part D

# ADR-0008 Admin lives at `/admin/*` on the same static site, behind Cloudflare Access + Supabase Auth + RLS

## Context
Admin today = Supabase dashboard + Google Sheet + email + WhatsApp. `/admin/post/` (card generator) and `/admin/inbox/` (mock only) exist but are unprotected (`noindex`, unlinked).

## Options
| Option | Pros | Cons |
|---|---|---|
| Supabase dashboard only | Nothing to build | Raw tables, no audit log, easy to break data, every admin needs dashboard access (too powerful) |
| Separate admin app (e.g. Retool/Appsmith) | Fast forms | Another vendor, cost, data leaves our control |
| **`/admin/*` pages on the site** | Same code style, mock-testable, audit-logged writes via RPC | We build the UI |

## Decision
`/admin/*` on the same site. Three gates: **Cloudflare Access** (only listed emails get the files), **Supabase Auth** with `admin` role (`requireRole('admin')`), **RLS** with `is_admin()` on every table. All admin writes go through `security definer` RPC functions that also insert into `audit_log`. The Supabase dashboard is kept for owner-only emergencies and schema migrations.

### What stays manual vs becomes admin UI
| Stays manual (for now) | Becomes admin UI |
|---|---|
| Calling guardians/tutors; WhatsApp follow-up | Post a tuition (from `/admin/post/`, writes to `posts`) |
| Match payment collection | Interest inbox (live `post_interests`) |
| Studio quotes | Mark matched / reopen (writes `matches`, `posts.status`) |
| Lawyer/accountant work | Rating moderation |
| | Studio leads list, Headhunting pipeline |

### First 10 admin tasks (order of build)
1. Publish a tuition post (card + caption + DB row) · 2. See interests per post · 3. Mark a post matched with a chosen tutor (creates `matches`) · 4. Reopen/close a post · 5. Edit a post · 6. Mark a tutor "checked" (after ID verification) · 7. Moderate rating text · 8. Resolve a rating report · 9. Handle a data deletion request (delete person's rows, logged) · 10. View the audit log.

## Consequences
Phase 2 adds Access (protects files). Phase 3 makes the inbox and post publishing live with auth + RLS + audit. Admin list from OQ A-1.

## What we give up
Build time for admin screens (included in Phase 3–4 estimates).
