-- =============================================================================
-- 20261203000050_hotfix_close_view_writes.sql
-- Purpose:     EMERGENCY. Stop website visitors changing board posts through the
--              posts_public view (security check 2026-12-08, problem 1).
--              Live had: anon + authenticated with INSERT/UPDATE/DELETE on posts_public,
--              a one-table view (so Postgres lets you write through it), owned by
--              postgres (skips RLS). Anyone with the public key could add, edit or
--              delete posts. The site only ever READS this view.
--              Also takes away TRUNCATE / TRIGGER / REFERENCES everywhere (never used by
--              the site; TRUNCATE ignores RLS) and UPDATE / DELETE on post_interests
--              and registrations from anon (no policy allows them; belt and braces).
-- Depends on:  the live tables (baseline). Safe to run on its own, before 0100.
-- Status:      APPLIED 2026-12-08 by the owner (SQL editor). Checked from outside: board reads, view writes refused.
-- Keeps:       anon/authenticated SELECT on posts_public (the board), anon INSERT on
--              post_interests ("I'm interested"), authenticated INSERT/SELECT on
--              registrations (its own policies decide which rows).
-- Check after: run the "check" block at the bottom; open the board, it still shows posts.
-- Rollback (puts back exactly what live had):
--   grant insert, update, delete, truncate, references, trigger on public.posts_public to anon, authenticated;
--   grant update, delete, truncate, references, trigger on public.posts, public.post_interests, public.registrations to anon, authenticated;
--   grant insert on public.registrations to anon;
-- =============================================================================

-- The board view: read only, for everyone.
revoke insert, update, delete, truncate, references, trigger
  on public.posts_public from anon, authenticated;

-- The tables: nothing the API never uses. RLS still decides rows for what is left.
revoke update, delete, truncate, references, trigger
  on public.posts, public.post_interests, public.registrations from anon, authenticated;
revoke insert on public.registrations from anon;   -- only signed-in users may (their policy says so too)

-- check (read only): every value should be false except the three marked true
-- select
--   has_table_privilege('anon', 'public.posts_public', 'SELECT')        as board_read_true,
--   has_table_privilege('anon', 'public.posts_public', 'UPDATE')        as view_update,
--   has_table_privilege('anon', 'public.posts_public', 'DELETE')        as view_delete,
--   has_table_privilege('anon', 'public.posts_public', 'INSERT')        as view_insert,
--   has_table_privilege('anon', 'public.post_interests', 'INSERT')      as interest_insert_true,
--   has_table_privilege('anon', 'public.post_interests', 'DELETE')      as interest_delete,
--   has_table_privilege('authenticated', 'public.registrations', 'INSERT') as reg_insert_true,
--   has_table_privilege('anon', 'public.posts', 'TRUNCATE')             as posts_truncate;
