Status: Proposed · 2026-12-02 · Related: SCHEMA-PLAN, planned-sql 0001

# ADR-0009 One `profiles` row per person, roles in `profile_roles`

## Context
People can be more than one thing: a tutor who is also a job candidate; a guardian who is also an employer or a Studio client; an admin who also tutors.

## Options
| Option | Pros | Cons |
|---|---|---|
| Separate tables per type (`tutors`, `guardians`, `candidates`) each linked to `auth.users` | Clear per-type columns | Duplicate name/phone/email; a person with two roles has two records that drift |
| One `profiles` table with a single `role` column | Simple | Can't hold two roles |
| **`profiles` (shared person data) + `profile_roles` (many) + per-role detail tables** (`tutor_details`, `hh_candidates`, …) | One identity, many roles; role-specific columns stay separate; RLS can check roles | One more join |

## Decision
`profiles(id = auth.users.id, display_name, phone, email, …)`, `profile_roles(profile_id, role, granted_by, granted_at)` with roles `guardian | tutor | admin | studio_client | employer | candidate`, plus detail tables per role. Users can add `guardian`, `tutor`, `candidate` to themselves; `admin` and `employer` are granted by admins.

## Consequences
- `is_admin()`, `has_role(text)` helper functions (security definer) used by policies.
- Consents are per role (being a tutor never implies being in the candidate pool).
- Existing `post_interests` rows have no profile; a nullable `tutor_profile_id` is added later (no backfill required).

## What we give up
Slightly more complex queries vs a single-role model.
