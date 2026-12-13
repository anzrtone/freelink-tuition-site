-- =============================================================================
-- apply-step2.sql  ·  CHANGES LIVE  ·  Supabase → SQL Editor (role: postgres)
-- Step 2 of the apply order (SECURITY-CHECK-2026-12-08.md): migration 0300.
-- What visitors notice:
--   · "I'm interested" is checked: real name, a Bangladeshi mobile number, an open post;
--     spam brake (one per phone per post, 15 per phone per day, 200 per post).
--     Live's old "accept anything" rule is removed.
--   · The board view gains columns (code, area, fee, days, gender, mode) and hides
--     pending and deleted posts. Visitors stay read-only on it.
-- Existing posts and interests are kept as they are.
-- All-or-nothing: if any line fails, the whole step is undone automatically.
-- Before running: export posts, post_interests and registrations as CSV again.
-- Generated from the migration file on 2026-12-08; tested on the live copy (PGlite).
-- =============================================================================
begin;

-- =============================================================================
-- 20261203000300_posts_interests_registrations.sql
-- Purpose:     Lock down the three live tables and extend them for accounts, without
--              renaming anything or changing today's insert payload
--              {post_id, tutor_name, tutor_phone}.
--                posts           + pending status (approval queue), owner, soft delete,
--                                  FL code, the board's extra columns, matched_with (internal)
--                posts_public    explicit safe columns; hides pending and deleted posts;
--                                  interest_count counted live
--                post_interests  anon insert only (today's path), logged-in tutors insert
--                                  their own row, tutors read their own history
--                registrations   reads closed to the public; linked to a profile by email
-- Depends on:  20261203000100, 20261203000200, and the live tables (baseline).
-- Status:      *** NOT APPLIED *** (written 2026-12-03 from the owner's schema export)
-- Replaces:    docs/04-database/planned-sql/0003_posts_hardening.sql (removed)
--
-- Live state is known (snapshot 2026-12-08, docs/04-database/live-snapshot/): RLS on for all
-- three tables; posts has no policies; post_interests has "Anyone can express interest"
-- (anon insert, check true), which this file DROPS: permissive policies are OR'ed, so
-- leaving it would cancel every check below. registrations keeps its two live policies
-- (signed-in users insert/read rows with their own email). A trigger keeps
-- posts.interest_count; it stays. No FL codes were ever used: post_code_seq starts at 1.
-- The Apps Script does not write posts or registrations with the anon key.
--
-- Original pre-access notes (kept for the record): save today's state and read it:
--   select tablename, policyname, cmd, roles, qual, with_check from pg_policies
--     where schemaname = 'public';
--   select relname, relrowsecurity from pg_class
--     where relname in ('posts','post_interests','registrations');
--   select pg_get_viewdef('public.posts_public', true);
--   select tgname, tgrelid::regclass, pg_get_triggerdef(oid) from pg_trigger
--     where not tgisinternal and tgrelid::regclass::text like 'public.%';
-- Then check three things this file assumes:
--   1. Who writes `registrations` and `posts` today. If the Apps Script uses the ANON key
--      for either, uncomment the matching insert policy below or its writes will stop.
--      (The service_role key and the dashboard bypass RLS and are unaffected.)
--   2. Whether a trigger maintains posts.interest_count. The new view counts interests
--      itself, so a trigger can stay or go; nothing reads the column directly any more.
--   3. The last FL number already used on Instagram cards: set post_code_seq to it.
--
-- RLS summary:
--   posts           anon: none (reads only via posts_public). Owner (guardian) selects own.
--                   Admin all. Writes by guardians/admins only through RPCs (next files).
--   posts_public    anon + authenticated select: safe columns, status <> 'pending', not deleted.
--   post_interests  anon insert (checked); authenticated insert own; tutor selects own; admin all.
--   registrations   admin select; owner selects own (linked by email); no public reads.
--
-- Rollback (in this order):
--   drop view if exists public.posts_public;
--   create view public.posts_public as select id, created_at, status, subject, curriculum, grade, institution_name, budget, start_date, notes, interest_count from public.posts order by created_at desc;
--   revoke all on public.posts_public from anon, authenticated;
--   grant select on public.posts_public to anon, authenticated;
--   drop policy if exists posts_owner_select on public.posts;
--   drop policy if exists posts_admin_select on public.posts;
--   drop policy if exists interests_anon_insert on public.post_interests;
--   drop policy if exists interests_user_insert on public.post_interests;
--   drop policy if exists interests_tutor_select_own on public.post_interests;
--   drop policy if exists interests_admin_select on public.post_interests;
--   drop trigger if exists post_interests_limits on public.post_interests;
--   drop function if exists public.check_interest_limits();
--   create policy "Anyone can express interest" on public.post_interests for insert to anon with check (true);
--   drop policy if exists registrations_admin_select on public.registrations;
--   drop policy if exists registrations_select_own on public.registrations;
--   drop trigger if exists link_registrations_on_profile on public.profiles;
--   drop function if exists public.link_registrations();
--   drop function if exists public.post_is_open(uuid);
--   alter table public.posts drop constraint if exists posts_status_check;
--   update public.posts set status = 'unavailable' where status = 'pending';
--   alter table public.posts add constraint posts_status_check
--     check (status in ('available','matched','unavailable'));
--   alter table public.posts drop column if exists owner_profile_id, drop column if exists code,
--     drop column if exists area, drop column if exists fee_tk, drop column if exists days_per_week,
--     drop column if exists tutor_gender, drop column if exists mode, drop column if exists matched_with,
--     drop column if exists approved_at, drop column if exists approved_by,
--     drop column if exists deleted_at, drop column if exists deleted_reason, drop column if exists updated_at;
--   drop sequence if exists public.post_code_seq;
--   alter table public.post_interests drop column if exists tutor_profile_id;
--   alter table public.registrations drop column if exists profile_id;
-- =============================================================================

-- ---------- posts: new columns (all nullable or defaulted, so existing rows are untouched) ----------
alter table public.posts
  add column if not exists owner_profile_id uuid references public.profiles(id) on delete set null,
  add column if not exists code            text unique check (code ~ '^FL-[0-9]{4,}$'),
  add column if not exists area            text check (char_length(area) <= 80),
  add column if not exists fee_tk          integer check (fee_tk between 0 and 1000000),
  add column if not exists days_per_week   smallint check (days_per_week between 1 and 7),
  add column if not exists tutor_gender    text check (tutor_gender in ('Any','Male','Female')),
  add column if not exists mode            text check (char_length(mode) <= 40),
  add column if not exists matched_with    text check (char_length(matched_with) <= 80), -- internal, never public
  add column if not exists approved_at     timestamptz,
  add column if not exists approved_by     uuid references public.profiles(id) on delete set null,
  add column if not exists deleted_at      timestamptz,
  add column if not exists deleted_reason  text check (char_length(deleted_reason) <= 200),
  add column if not exists updated_at      timestamptz not null default now();

create index if not exists posts_created_at_idx on public.posts (created_at desc);
create index if not exists posts_owner_idx on public.posts (owner_profile_id) where owner_profile_id is not null;
create index if not exists posts_pending_idx on public.posts (created_at) where status = 'pending';

-- FL codes for new and approved posts. Set the start to the next unused number first:
--   select setval('public.post_code_seq', <last FL number used>);
create sequence if not exists public.post_code_seq start 1;

-- ---------- posts: allow 'pending' (the approval queue) ----------
-- The live check constraint was created inline, so its name is probably posts_status_check.
-- Drop whichever check constraint mentions status, then add the new one.
do $$
declare c record;
begin
  for c in select conname from pg_constraint
           where conrelid = 'public.posts'::regclass and contype = 'c'
             and pg_get_constraintdef(oid) ilike '%status%'
  loop
    execute format('alter table public.posts drop constraint %I', c.conname);
  end loop;
end $$;
alter table public.posts add constraint posts_status_check
  check (status in ('pending','available','matched','unavailable'));

-- ---------- posts: RLS ----------
alter table public.posts enable row level security;

create policy posts_owner_select on public.posts
  for select to authenticated using (owner_profile_id = auth.uid());

-- Admins READ the table directly; every admin change goes through the audited RPCs
-- (0500). No admin write policy, so nobody can change posts without an audit row.
create policy posts_admin_select on public.posts
  for select to authenticated using (public.is_admin());

-- Only if step 1 above shows the Apps Script inserts posts with the anon key:
-- create policy posts_anon_insert_pending on public.posts for insert to anon
--   with check (status = 'pending' and owner_profile_id is null);

-- ---------- posts_public: explicit columns, hides pending + deleted ----------
-- DROP + CREATE because the column list changes (CREATE OR REPLACE cannot reorder).
-- The view runs as its owner on purpose (security_invoker off), so anon can read these
-- columns without any access to the posts table. guardian_*, owner, matched_with and
-- admin columns are deliberately left out.
drop view if exists public.posts_public;
create view public.posts_public as
  select p.id, p.code, p.subject, p.grade, p.curriculum, p.institution_name, p.budget,
         p.start_date, p.notes, p.image_url, p.status, p.created_at,
         p.area, p.days_per_week, p.fee_tk, p.tutor_gender, p.mode,
         (select count(*) from public.post_interests i where i.post_id = p.id)::int as interest_count
  from public.posts p
  where p.status <> 'pending' and p.deleted_at is null
  order by p.created_at desc;   -- the live site (origin/main) asks without sorting and relies on this
grant select on public.posts_public to anon, authenticated;
-- Supabase's default privileges give anon and authenticated ALL on a new view, and a
-- one-table view owned by postgres can be written through without RLS. Read only, always
-- (security check 2026-12-08, hotfix 0050).
revoke insert, update, delete, truncate, references, trigger
  on public.posts_public from anon, authenticated;

-- ---------- post_interests ----------
alter table public.post_interests
  add column if not exists tutor_profile_id uuid references public.profiles(id) on delete set null;
create index if not exists post_interests_post_idx on public.post_interests (post_id);
create unique index if not exists post_interests_one_per_tutor
  on public.post_interests (post_id, tutor_profile_id) where tutor_profile_id is not null;

alter table public.post_interests enable row level security;

-- anon cannot read posts under RLS, so the policy uses a security definer helper.
create or replace function public.post_is_open(p_post uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.posts p
                 where p.id = p_post and p.status = 'available' and p.deleted_at is null);
$$;
revoke all on function public.post_is_open(uuid) from public, anon, authenticated;
grant execute on function public.post_is_open(uuid) to anon, authenticated;

-- Live's old "Anyone can express interest" (check true) must go: permissive policies are
-- OR'ed, so with it in place none of the checks below would apply.
drop policy if exists "Anyone can express interest" on public.post_interests;

-- Today's path (browser, anon key). The site sends the phone as typed, so the check
-- allows spaces and dashes (the browser already validates 11 digits).
create policy interests_anon_insert on public.post_interests
  for insert to anon
  with check (
    char_length(tutor_name) between 1 and 80
    and regexp_replace(tutor_phone, '[\s-]', '', 'g') ~ '^(\+?88)?01[3-9][0-9]{8}$'
    and tutor_profile_id is null
    and public.post_is_open(post_id)
  );

-- Logged-in users run as `authenticated`, which the anon policy does not cover.
create policy interests_user_insert on public.post_interests
  for insert to authenticated
  with check (
    char_length(tutor_name) between 1 and 80
    and regexp_replace(tutor_phone, '[\s-]', '', 'g') ~ '^(\+?88)?01[3-9][0-9]{8}$'
    and (tutor_profile_id is null or tutor_profile_id = auth.uid())
    and public.is_active_user()
    and public.post_is_open(post_id)
  );

create policy interests_tutor_select_own on public.post_interests
  for select to authenticated using (tutor_profile_id = auth.uid());

create policy interests_admin_select on public.post_interests
  for select to authenticated using (public.is_admin());

-- Spam brake on "I'm interested" (anon or signed in). Counts need every row, which the
-- inserting user cannot see, so this is a security definer trigger. Phones are compared
-- by their last 11 digits, so "+88 01812-345678" and "01812345678" are the same number.
--   one interest per phone per post · 15 per phone per 24 hours · 200 per post
create or replace function public.check_interest_limits()
returns trigger language plpgsql security definer set search_path = public as $$
declare ph text := right(regexp_replace(coalesce(new.tutor_phone, ''), '[^0-9]', '', 'g'), 11);
begin
  if exists (select 1 from public.post_interests i where i.post_id = new.post_id
             and right(regexp_replace(coalesce(i.tutor_phone, ''), '[^0-9]', '', 'g'), 11) = ph) then
    raise exception 'this phone number is already interested in this tuition' using errcode = '23505';
  end if;
  if (select count(*) from public.post_interests i where i.created_at > now() - interval '24 hours'
      and right(regexp_replace(coalesce(i.tutor_phone, ''), '[^0-9]', '', 'g'), 11) = ph) >= 15 then
    raise exception 'too many interests from this phone today, try again tomorrow' using errcode = '54000';
  end if;
  if (select count(*) from public.post_interests i where i.post_id = new.post_id) >= 200 then
    raise exception 'this tuition has enough interested tutors' using errcode = '54000';
  end if;
  return new;
end $$;
revoke all on function public.check_interest_limits() from public, anon, authenticated;
create trigger post_interests_limits before insert on public.post_interests
  for each row execute function public.check_interest_limits();

grant insert on public.post_interests to anon, authenticated;
grant select on public.post_interests to authenticated;

-- ---------- registrations (sign-up forms; written by the Apps Script today) ----------
alter table public.registrations
  add column if not exists profile_id uuid references public.profiles(id) on delete set null;

alter table public.registrations enable row level security;

create policy registrations_admin_select on public.registrations
  for select to authenticated using (public.is_admin());

create policy registrations_select_own on public.registrations
  for select to authenticated using (profile_id = auth.uid());

-- Only if step 1 above shows the Apps Script inserts registrations with the anon key:
-- create policy registrations_anon_insert on public.registrations for insert to anon
--   with check (role in ('guardian','tutor') and char_length(user_email) <= 200
--               and char_length(coalesce(name,'')) <= 80 and profile_id is null);

-- When someone finishes onboarding, link their earlier form registrations by email.
create or replace function public.link_registrations()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.onboarded_at is not null and old.onboarded_at is null and new.email is not null then
    update public.registrations set profile_id = new.id
     where profile_id is null and lower(user_email) = lower(new.email);
  end if;
  return new;
end $$;
create trigger link_registrations_on_profile after update of onboarded_at on public.profiles
  for each row execute function public.link_registrations();


commit;

-- ---------- check (read only) ----------
-- expect: old_rule_gone true, board_posts 2, board_has_code true, visitors_read_only true,
--         spam_brake_on true, interests_kept = what you had (about 18), posts_kept 2
select
  not exists (select 1 from pg_policies where tablename = 'post_interests'
              and policyname = 'Anyone can express interest')                   as old_rule_gone,
  (select count(*) from public.posts_public)                                     as board_posts,
  exists (select 1 from information_schema.columns
          where table_name = 'posts_public' and column_name = 'code')            as board_has_code,
  has_table_privilege('anon', 'public.posts_public', 'SELECT')
    and not has_table_privilege('anon', 'public.posts_public', 'UPDATE')
    and not has_table_privilege('anon', 'public.posts_public', 'INSERT')
    and not has_table_privilege('anon', 'public.posts_public', 'DELETE')         as visitors_read_only,
  exists (select 1 from pg_trigger where tgname = 'post_interests_limits')       as spam_brake_on,
  (select count(*) from public.post_interests)                                   as interests_kept,
  (select count(*) from public.posts)                                            as posts_kept;
