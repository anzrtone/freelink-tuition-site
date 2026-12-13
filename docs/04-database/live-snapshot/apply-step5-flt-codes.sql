-- =============================================================================
-- apply-step5-flt-codes.sql  ·  LIVE project (aqxxhskxspopyoqudniw)  ·  SQL Editor, role postgres
-- Tuition IDs in the Instagram format (FLT-054, FLT-055, ...) on every board post.
-- Same as migration 20261213000600_flt_post_codes.sql, tested (140 database tests) and
-- already running on staging since 2026-12-13.
-- What changes on live:
--   * the 2 posts on the board get FLT-054 and FLT-055 (oldest first); new posts carry on
--   * IDs are given automatically, also to posts added in the dashboard's table editor
-- What does not change: the old website (it does not read IDs), interests, accounts.
-- BEFORE RUNNING: if Instagram has used a number after FLT-053 since 13 Dec, change 53 in
-- the line "perform setval('public.post_code_seq', greatest(53," to that number.
-- All-or-nothing: if any line fails, nothing is kept.
-- Expected result at the end: board_posts_without_id 0, next_id FLT-056 (or later).
-- =============================================================================
begin;

-- =============================================================================
-- 0600 · Tuition IDs in the FLT-### format, on every post (owner 2026-12-13)
-- The Instagram flyers say "Tuition ID: FLT-052". The board, admin and captions now use the
-- same IDs, and every post that is on the board (anything but 'pending') has one.
--   * codes look like FLT-052 (three digits at least, more once past 999)
--   * old FL-0007 style codes, if any, become FLT-007 (same number)
--   * a trigger gives a post its ID as soon as it is not pending, whatever path made it
--     (admin RPCs, the Supabase dashboard's table editor, an old script), so no post is left
--     without one; a check makes that a rule
--   * posts already on the board without an ID get one now, oldest first
--   * numbering continues after FLT-053, the last ID used on Instagram (owner 2026-12-13), so
--     the next post is FLT-054. If Instagram moves on before this is applied, raise 53 below.
-- Rollback (in this order):
--   drop trigger if exists posts_assign_code on public.posts;
--   drop function if exists public.assign_post_code();
--   alter table public.posts drop constraint if exists posts_code_required;
--   alter table public.posts drop constraint if exists posts_code_check;
--   update public.posts set code = 'FL-' || lpad(substring(code from 5), 4, '0') where code like 'FLT-%';
--   alter table public.posts add constraint posts_code_check check (code ~ '^FL-[0-9]{4,}$');
-- (Then re-run the next_post_code() definition from 0500 to hand out FL-0001 style codes again.
--  Codes handed out by the backfill stay, in the old format.)
-- =============================================================================

alter table public.posts drop constraint if exists posts_code_check;

update public.posts
   set code = 'FLT-' || lpad(ltrim(substring(code from 4), '0'), 3, '0')
 where code ~ '^FL-[0-9]+$';

alter table public.posts add constraint posts_code_check check (code ~ '^FLT-[0-9]{3,}$');

create or replace function public.next_post_code()
returns text language sql volatile security definer set search_path = public as $$
  select 'FLT-' || lpad(nextval('public.post_code_seq')::text, 3, '0');
$$;
revoke all on function public.next_post_code() from public, anon, authenticated;

-- Continue after the last Instagram ID (53), and never hand out a number that is already taken
-- (e.g. an ID typed in by hand).
do $$
declare m bigint;
begin
  select max(substring(code from 5)::bigint) into m from public.posts where code ~ '^FLT-[0-9]+$';
  perform setval('public.post_code_seq', greatest(53, coalesce(m, 0),
    (select case when is_called then last_value else last_value - 1 end from public.post_code_seq)));
end $$;

create or replace function public.assign_post_code()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status <> 'pending' and new.code is null then
    new.code := public.next_post_code();
  end if;
  return new;
end $$;
revoke all on function public.assign_post_code() from public, anon, authenticated;

drop trigger if exists posts_assign_code on public.posts;
create trigger posts_assign_code before insert or update of status, code on public.posts
  for each row execute function public.assign_post_code();

-- Backfill, oldest first (the trigger fills the code on this update).
do $$
declare r record;
begin
  for r in select id from public.posts where code is null and status <> 'pending' order by created_at, id loop
    update public.posts set code = public.next_post_code() where id = r.id;
  end loop;
end $$;

alter table public.posts add constraint posts_code_required check (status = 'pending' or code is not null);

commit;

-- ---------- check (read only) ----------
select
  (select count(*) from public.posts where status <> 'pending' and code is null) as board_posts_without_id,
  (select string_agg(code, ', ' order by created_at) from public.posts where deleted_at is null and status <> 'pending') as board_ids,
  'FLT-' || lpad(((select last_value from public.post_code_seq) + 1)::text, 3, '0') as next_id;
