# Supabase migrations

**Nothing in this folder has been applied.** The live project (`aqxxhskxspopyoqudniw`) is not connected to this repo yet, and the site still runs on mock data on localhost. Do not run these against live without the owner's go-ahead and a backup (runbook `docs/05-runbooks/supabase-first-setup.md`).

Written 2026-12-03 from the owner's export of the live tables (`registrations`, `posts`, `post_interests`). Design: `docs/02-features/accounts/SPEC.md`, `docs/04-database/SCHEMA-PLAN.md`.

| File | What it does |
|---|---|
| `20261203000000_baseline_live_schema.sql` | The tables that already exist live, for a **local** database only. On live, mark it applied (`supabase migration repair --status applied 20261203000000`) or replace it with `supabase db dump`. |
| `20261203000100_profiles_roles.sql` | `profiles` (with onboarding fields), `profile_roles` (guardian, tutor, student, admin, studio_client, employer, candidate), `tutor_details`, `is_admin()`, new-user trigger |
| `20261203000200_audit_log.sql` | Append-only `audit_log` and `log_admin_action()` |
| `20261203000300_posts_interests_registrations.sql` | RLS on the three live tables; `pending` status for the approval queue; owner, FL code, soft delete and the board's extra columns on `posts`; safe `posts_public` view; tutor link on interests; registrations linked by email |
| `20261203000400_account_rpcs.sql` | `complete_onboarding`, `submit_post_request`, `my_posts`, `close_my_post`, `my_interests` |
| `20261203000500_admin_rpcs.sql` | Admin post actions (create, edit, approve, status, delete, restore, close stale), roles, suspend, `admin_stats` — each one audit-logged |

## Day 1 of access (in this order)
1. Backup, then run the "BEFORE APPLYING" queries at the top of `…000300` and save the output in `docs/04-database/live-snapshot/`.
2. Check who writes `registrations` and `posts` (anon key vs service key) and uncomment the insert policies in `…000300` if needed. Set `post_code_seq` to the last FL number used.
3. Apply on a local copy first: `supabase start`, `supabase db reset`, then the RLS checks (TEST-PLAN P3).
4. `supabase link --project-ref aqxxhskxspopyoqudniw`, mark the baseline applied, `supabase db push`.
5. Grant the first admin in the SQL editor (see the end of `…000100`).
6. Set `ACCOUNTS_LIVE = true` in `assets/js/config.js` only after the above passes.

## Not tested yet
No Postgres is installed on the dev machine, so these files have not been run. Before live, run them on a local Supabase (Docker) or PGlite.
