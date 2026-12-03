Status: Draft · 2026-12-02 · **Nothing here is applied.** Supabase access does not exist yet (OQ S-1). The live schema beyond `posts_public` and `post_interests` is unknown (OQ S-2).

# Schema plan

## 1. What exists today (known)

| Object | Kind | Known columns | Used by |
|---|---|---|---|
| `posts_public` | view (anon `select`) | `id, subject, grade, curriculum, institution_name, budget, start_date, notes, image_url, status, interest_count, created_at` (+ maybe `code, area, days_per_week, fee_tk, tutor_gender, mode, matched_with`) | `assets/js/lib/supabase.js` `fetchPosts()` |
| `post_interests` | table (anon `insert`) | `post_id, tutor_name, tutor_phone` (+ probably `id`, `created_at`) | `insertInterest()` |
| base table behind `posts_public` | table | unknown; **assumed `posts`** | owner via dashboard |

Rule: **no planned migration renames or drops these objects or changes the insert payload** without a migration + rollback (prompt constraint 3). Changes are additive.

## 2. Data classification (applies to every feature)

| Class | Meaning | Examples | Storage rules | Who sees |
|---|---|---|---|---|
| **P – Public** | Fine on the open web | Post subject/class/area/pay, tutor first name + initial (opt-in), published ratings | Any table/view; anon via explicit views only | Everyone |
| **I – Internal** | Personal but low-harm; needed to operate | Names, phone numbers, emails, interest records, Studio leads, employer contacts | Tables with RLS; never in public views; never in URLs | The person themselves; admins |
| **S1 – Sensitive** | Harm if leaked | CVs, salary expectations, references, private tutor→guardian ratings, rating reports, exact home address (if ever stored) | RLS + private storage; signed URLs ≤ 5 min; retention limits; access audited | Person + admins (+ employer only with candidate's per-share consent) |
| **S2 – Highly sensitive** | Identity documents | NID/passport numbers or scans | **Not collected on forms** (ADR-0010). If ever stored: private bucket `id-docs`, admin-only, deleted 30 days after verification; only "verified on DATE by NAME" kept | Admins (named) only |

Minors: **no data about students** beyond class, subject, curriculum, optional institution name.

## 3. Planned objects by migration

| File | Adds | Depends on | Phase |
|---|---|---|---|
| **Superseded 2026-12-03:** 0001–0003 are now `supabase/migrations/20261203000000…000500` (baseline of the live tables from the owner's export, profiles/roles with onboarding fields, audit log, posts/interests/registrations hardening + approval queue, account RPCs, admin RPCs). See `supabase/README.md`. | | | |
| `0001_profiles_roles.sql` (old) | `profiles`, `profile_roles`, `tutor_details`, helper functions `is_admin()`, `has_role()`, new-user trigger | Supabase Auth | 3 |
| `0002_audit_log.sql` | `audit_log`, `log_admin_action()` | 0001 | 3 |
| `0003_posts_hardening.sql` | RLS audit/tightening for `post_interests`; explicit-column `posts_public`; `code` column; `tutor_profile_id` on interests; admin RPCs for posts | 0001, 0002, **live schema known (S-2)** | 3 |
| `0004_matches.sql` | `matches` + admin RPCs | 0001–0003 | 4 |
| `0005_ratings.sql` | `ratings`, `rating_reports`, `can_rate()`, reveal trigger/job, public views | 0004 | 4 |
| `0006_studio_leads.sql` | `studio_leads` | 0001, 0002 | 5 |
| `0007_headhunting.sql` | `hh_*` tables, `cvs` bucket policies | 0001, 0002 | 6 |
| `0008_id_verification.sql` | `id_verifications`, `id-docs` bucket policies, `tutor_details.checked_at` | 0001, 0002 | 4 |

## 4. Entity overview (text diagram)

```
auth.users 1─1 profiles 1─* profile_roles
                  │ 1─1 tutor_details
                  │ 1─1 hh_candidates 1─* hh_applications *─1 hh_jobs *─1 hh_employers
                  │
posts (base) 1─* post_interests (*─0..1 profiles via tutor_profile_id)
posts 1─* matches (guardian_profile_id, tutor_profile_id → profiles)
matches 1─* ratings 1─* rating_reports
profiles 1─* id_verifications
studio_leads (standalone)
audit_log (actor → profiles)
```

## 5. Conventions

- Primary keys `uuid default gen_random_uuid()`; timestamps `timestamptz default now()`.
- Every table: `alter table … enable row level security;` **before** any grant; default deny.
- anon never reads tables directly; only explicit-column views with `security_invoker = false` deliberately, or `security definer` functions.
- Admin writes via `security definer` functions that call `log_admin_action()`.
- Each migration file header: purpose, depends-on, **NOT APPLIED**, rollback SQL, RLS summary, mock mirror.

## 6. Mock mirrors

| Table(s) | Mock file / store key |
|---|---|
| `posts_public`, `post_interests` | `assets/data/mock-posts.json` (exists) |
| `profiles`, `profile_roles` | `assets/data/mock-people.json` (new) + mock auth `freelink-mock-auth` |
| `matches`, `ratings` | `assets/data/mock-ratings.json` (new) |
| `studio_leads` | mock store key `studioLeads` (starts empty) |
| `hh_*` | `assets/data/mock-headhunting.json` (new) |
| `audit_log` | mock store key `audit` (append-only array) |

Mock files use **the exact column names** of the planned tables so the adapters stay thin.

## 7. How migrations get tested before going live

1. `supabase start` (local Docker) → apply a **snapshot of the live schema** (exported via `supabase db dump --schema-only` once access exists) → apply 0001…0008.
2. Run `tests/rls/*.test.mjs` (Node, uses supabase-js with anon / user / admin JWTs from the local instance).
3. Apply to live **one migration at a time**, in a quiet hour, after a backup (runbook supabase-first-setup), and run the same tests read-only where possible.

## 8. Retention jobs (Phase 3+, `pg_cron` if available on the plan: verify)

| Data | Rule |
|---|---|
| `post_interests` | delete 12 months after `created_at` |
| `studio_leads` lost/closed | delete 12 months after `updated_at` |
| `hh_candidates` + CV | delete 12 months after last activity (admin confirms list) |
| `id-docs` objects | delete 30 days after verification |
| `audit_log` | keep 24 months |
