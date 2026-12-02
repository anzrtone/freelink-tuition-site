-- =============================================================================
-- 0003_posts_hardening.sql
-- Purpose:     Tighten what anon can do with posts and interests, without changing
--              names or the existing insert payload {post_id, tutor_name, tutor_phone}.
--              Adds an optional post code, explicit-column public view, admin RPCs.
-- Depends on:  0001, 0002, AND the real live schema (OQ S-2). The base table is
--              ASSUMED to be public.posts. Adjust before applying.
-- Status:      *** NOT APPLIED *** (written 2026-12-02)
-- Phase:       3 (step A can run on day 1 of Supabase access after a backup)
-- RLS summary:
--   posts           : anon none; admin all (writes via RPC + audit).
--   posts_public    : anon select, explicit safe columns only; no matched_with.
--   post_interests  : step A: anon INSERT only (no select/update/delete), length checks.
--                     step B (after the submit-interest Edge Function is live):
--                     revoke anon insert; tutor selects own rows; admin all.
-- Mock mirror: assets/data/mock-posts.json (already uses these column names)
--
-- Rollback:
--   Step A: drop policy if exists interests_anon_insert on public.post_interests;
--           drop function if exists public.post_is_open(uuid);
--           (then re-create whatever policies existed before: SAVE THEM FIRST with
--            select * from pg_policies where tablename in ('posts','post_interests');)
--   Step B: create policy interests_anon_insert ... (as in step A) to re-open anon inserts,
--           and point INTEREST_ENDPOINT in assets/js/config.js back to direct insert.
--   View:   restore the saved definition: select pg_get_viewdef('public.posts_public', true);
--   Code:   alter table public.posts drop column if exists code;
--   RPCs:   drop function if exists public.admin_publish_post(jsonb), public.admin_set_post_status(uuid, text);
-- =============================================================================

-- ---------- 0. BEFORE ANYTHING: save current state (run, copy output into docs/04-database/live-snapshot/) ----------
-- select tablename, policyname, cmd, roles, qual, with_check from pg_policies
--   where schemaname = 'public' and tablename in ('posts','post_interests');
-- select pg_get_viewdef('public.posts_public', true);
-- select column_name, data_type from information_schema.columns
--   where table_schema = 'public' and table_name in ('posts','post_interests');

-- ---------- Step A: post_interests: anon may insert, nothing else ----------
alter table public.post_interests enable row level security;

-- Drop any permissive anon select policy found in step 0 (name unknown until then):
-- drop policy "<name found>" on public.post_interests;

-- anon cannot read public.posts under RLS, so a plain EXISTS subquery in the policy
-- would always be false and block every insert. Use a security definer helper.
create or replace function public.post_is_open(p_post uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.posts p where p.id = p_post and p.status = 'available');
$$;
revoke all on function public.post_is_open(uuid) from public;
grant execute on function public.post_is_open(uuid) to anon, authenticated;

create policy interests_anon_insert on public.post_interests
  for insert to anon
  with check (
    char_length(tutor_name) between 1 and 80
    and tutor_phone ~ '^(\+?88)?01[3-9][0-9]{8}$'
    and public.post_is_open(post_id)
  );
-- CHECK against the live data first: the phone regex must match what the site already
-- validates (assets/js/pages/posts.js strips spaces/dashes before testing). If the
-- browser sends the raw value with spaces, either normalise in the browser before
-- insert (code change, same payload keys) or relax the regex. Decide in the build session.

create policy interests_admin_all on public.post_interests
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Optional link to a profile once tutors can log in (nullable, no backfill).
alter table public.post_interests add column if not exists tutor_profile_id uuid references public.profiles(id);
alter table public.post_interests add column if not exists created_at timestamptz not null default now();

create policy interests_tutor_select_own on public.post_interests
  for select to authenticated using (tutor_profile_id = auth.uid());

-- ---------- Post code (FL-0150) ----------
alter table public.posts add column if not exists code text unique
  check (code ~ '^FL-[0-9]{4,}$');

-- ---------- Explicit-column public view (replaces select * semantics) ----------
-- Keep the SAME view name so assets/js/lib/supabase.js keeps working.
create or replace view public.posts_public as
  select p.id, p.code, p.subject, p.grade, p.curriculum, p.institution_name, p.budget,
         p.start_date, p.notes, p.image_url, p.status, p.created_at,
         -- extras if the base table has them (remove lines that don't exist):
         p.area, p.days_per_week, p.fee_tk, p.tutor_gender, p.mode,
         (select count(*) from public.post_interests i where i.post_id = p.id)::int as interest_count
  from public.posts p;
  -- Rows are NOT filtered, so the board shows exactly what it shows today.
  -- Optional, owner decision: add  where p.status in ('available','matched')  to hide 'unavailable'.
-- NOTE: matched_with is intentionally NOT exposed (listing-cards spec, security).
-- NOTE: CREATE OR REPLACE VIEW cannot drop or reorder existing columns; if the
--       live view has columns in a different order, use DROP VIEW + CREATE VIEW
--       inside one transaction, then re-grant.
grant select on public.posts_public to anon, authenticated;

alter table public.posts enable row level security;
create policy posts_admin_all on public.posts
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
-- anon reads only through the view (the view runs as its owner).

-- ---------- Admin RPCs with audit ----------
create or replace function public.admin_set_post_status(p_post uuid, p_status text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'admin only'; end if;
  if p_status not in ('available','matched','unavailable') then raise exception 'bad status'; end if;
  update public.posts set status = p_status where id = p_post;
  perform public.log_admin_action('post.status', 'posts', p_post::text, jsonb_build_object('status', p_status));
end $$;
revoke all on function public.admin_set_post_status(uuid, text) from public;
grant execute on function public.admin_set_post_status(uuid, text) to authenticated;

-- admin_publish_post(jsonb) is specified in the build session once the base-table
-- columns are known; it must insert, assign the next code, and log 'post.publish'.

-- ---------- Step B (later, after Edge Function submit-interest is live and tested) ----------
-- drop policy interests_anon_insert on public.post_interests;
-- The Edge Function inserts with the service role after Turnstile + rate-limit checks.
