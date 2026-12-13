-- =============================================================================
-- staging-setup.sql  ·  for a NEW, EMPTY Supabase project only (the staging copy)
-- Builds the same structure as the live FreeLink project (aqxxhskxspopyoqudniw) as of
-- 2026-12-09: the live baseline, then every migration applied on live (0050-0500) plus 0600 (FLT tuition IDs, not on live yet), then
-- the 2 public board posts (picture-only, no personal data; their pictures load from the
-- live project's public storage). No tutors, interests, sign-ups or logins are copied.
-- NEVER run this on the live project: it would fail at the first table (already there).
-- All-or-nothing: if any line fails, nothing is kept.
-- After it: run apply-step4-first-admin.sql (log in or invite yourself first), then the
-- sign-in settings in docs/05-runbooks/accounts-go-live.md part A.
-- Generated from supabase/migrations/ on 2026-12-09; tested on an empty stand-in (PGlite) and
-- compared with a fresh live snapshot (2026-12-09): same tables, columns, rules, functions, triggers, grants.
-- =============================================================================
begin;

-- Guard: stop at once if this is not an empty project.
do $$ begin
  if to_regclass('public.posts') is not null then
    raise exception 'public.posts already exists: this looks like the live project (or staging was already set up). Nothing was changed.';
  end if;
end $$;

-- >>>>>>>>>> 20261203000000_baseline_live_schema.sql
-- =============================================================================
-- 20261203000000_baseline_live_schema.sql
-- Purpose:     What the live project (aqxxhskxspopyoqudniw) looked like on 2026-12-08,
--              BEFORE the hotfix (0050), rebuilt exactly from the owner's read-only
--              snapshot (docs/04-database/live-snapshot/01-snapshot.sql and
--              SECURITY-CHECK-2026-12-08.md): columns, the real posts_public view, RLS,
--              policies, the interest_count trigger and Supabase's default grants.
--              Tests start here so every later migration is tried against the real thing.
-- Status:      *** NOT APPLIED ANYWHERE. DO NOT RUN ON LIVE. *** These objects already
--              exist on live. If the project is ever linked to the Supabase CLI, mark it
--              applied instead:  supabase migration repair --status applied 20261203000000
-- Not copied:  storage bucket post-images (public read, no upload policies).
-- =============================================================================

create table if not exists public.registrations (
  id          uuid not null default gen_random_uuid() primary key,
  created_at  timestamptz default now(),
  role        text not null constraint registrations_role_check
                check (role = any (array['guardian'::text, 'tutor'::text])),
  user_email  text not null,
  name        text,
  phone       text,
  details     jsonb
);

create table if not exists public.posts (
  id                uuid not null default gen_random_uuid() primary key,
  created_at        timestamptz default now(),
  status            text not null default 'available'::text constraint posts_status_check
                    check (status = any (array['available'::text, 'matched'::text, 'unavailable'::text])),
  guardian_name     text,
  guardian_phone    text,
  guardian_address  text,
  subject           text,
  curriculum        text,
  grade             text,
  institution_name  text,
  budget            text,
  start_date        text,
  notes             text,
  interest_count    integer not null default 0,
  image_url         text
);

create table if not exists public.post_interests (
  id           uuid not null default gen_random_uuid() primary key,
  post_id      uuid references public.posts(id) on delete cascade,
  tutor_name   text,
  tutor_phone  text,
  created_at   timestamptz default now()
);

-- RLS is on for all three tables on live.
alter table public.registrations enable row level security;
alter table public.posts enable row level security;
alter table public.post_interests enable row level security;

-- Live policies, exactly as the snapshot shows them. posts has none.
create policy "Anyone can express interest" on public.post_interests
  for insert to anon with check (true);
create policy "Users can insert their own registration" on public.registrations
  for insert to authenticated with check ((auth.jwt() ->> 'email') = user_email);
create policy "Users can view their own registration" on public.registrations
  for select to authenticated using ((auth.jwt() ->> 'email') = user_email);

-- Live keeps posts.interest_count with this trigger.
create or replace function public.increment_post_interest()
returns trigger language plpgsql security definer as $$
begin
  update posts set interest_count = interest_count + 1 where id = new.post_id;
  return new;
end;
$$;
create trigger on_post_interest_insert after insert on public.post_interests
  for each row execute function public.increment_post_interest();

-- The live view (owned by postgres, no security_invoker). Supabase's default privileges
-- give anon and authenticated ALL on it, which is the hole 0050 closes.
create or replace view public.posts_public as
  select id, created_at, status, subject, curriculum, grade, institution_name, budget,
         start_date, notes, interest_count
  from public.posts
  order by created_at desc;

-- Live differs from Supabase's default grants in one place: visitors (anon) cannot INSERT
-- into posts (live snapshot 2026-12-09: anon has SELECT only on posts). Recorded here so a
-- fresh copy (staging-setup.sql) matches live exactly.
revoke insert on public.posts from anon;


-- >>>>>>>>>> 20261203000050_hotfix_close_view_writes.sql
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


-- >>>>>>>>>> 20261203000100_profiles_roles.sql
-- =============================================================================
-- 20261203000100_profiles_roles.sql
-- Purpose:     Accounts. One profile per auth user, many roles per profile (ADR-0009),
--              plus what the onboarding asks (accounts SPEC): who you are (guardian,
--              tutor, student, business), student level, and short per-type answers.
-- Depends on:  Supabase Auth (email OTP + Google, ADR-0002).
-- Status:      APPLIED 2026-12-08 by the owner (apply-step1.sql, with 0200). Check: tables, trigger and RLS made; 4 existing logins got profiles.
-- Replaces:    docs/04-database/planned-sql/0001_profiles_roles.sql (removed)
-- RLS summary:
--   profiles       user reads own row, updates it while active (status/email/age protected by
--                  trigger); admin reads all. Admin changes only through audited RPCs (0500).
--   profile_roles  user reads own; while active may self-add/remove guardian|tutor|student|
--                  candidate; admin reads all; admin|studio_client|employer only via admin_set_role.
--   tutor_details  user reads own, writes own while active; admin reads all. "checked" is set
--                  only through admin_set_tutor_checked (0500).
--   No admin write policies anywhere: every admin change leaves an audit_log row.
-- Security review 2026-12-08: admin "for all" policies removed (they skipped the audit log);
--   suspended users can no longer edit their profile, tutor details or roles.
-- Mock mirror: assets/data/mock-people.json + localStorage key freelink-mock-auth
-- Rollback (in this order):
--   drop trigger if exists on_auth_user_created on auth.users;
--   drop function if exists public.handle_new_user();
--   drop trigger if exists tutor_details_protect on public.tutor_details;
--   drop function if exists public.protect_tutor_checked();
--   drop trigger if exists profiles_protect on public.profiles;
--   drop function if exists public.protect_profile_fields();
--   drop table if exists public.tutor_details;
--   drop table if exists public.profile_roles;
--   drop table if exists public.profiles;          -- before is_admin(): its policies use it
--   drop function if exists public.is_active_user();
--   drop function if exists public.is_admin();
--   drop function if exists public.has_role(text);
--   drop type if exists public.app_role;
-- =============================================================================

create type public.app_role as enum
  ('guardian', 'tutor', 'student', 'admin', 'studio_client', 'employer', 'candidate');

create table public.profiles (
  id                 uuid primary key references auth.users(id) on delete cascade,
  display_name       text not null check (char_length(display_name) between 1 and 80),
  email              text,
  phone              text check (phone ~ '^(\+?88)?01[3-9][0-9]{8}$'),
  area               text check (char_length(area) <= 80),
  -- Onboarding: which pitch this person gets. Business is an audience, not a role:
  -- studio_client / employer roles are granted by an admin once there is a deal.
  primary_audience   text check (primary_audience in ('guardian','tutor','student','business')),
  student_level      text check (student_level in ('school','university')),  -- students are school pupils looking for a tutor ('school'); university students sign up as tutors
  -- Age gate (owner 2026-12-05): accounts are 13+. Bangladesh's Personal Data Protection
  -- Ordinance 2025 treats under-18s as children who need a parent's or guardian's consent,
  -- so 13-17 must also tick that a parent/guardian agrees. Guardian and business are 18+.
  age_band           text check (age_band in ('13-17','18+')),
  guardian_consent_at timestamptz,
  constraint profiles_minor_consent check (age_band is distinct from '13-17' or guardian_consent_at is not null),
  -- Short answers from the onboarding step 2 (e.g. {"class":"Class 9"} or
  -- {"org_name":"Sunrise Coaching","needs":["studio"]}). Never S1/S2 data.
  onboarding         jsonb not null default '{}'::jsonb
                     check (pg_column_size(onboarding) <= 4000),
  onboarded_at       timestamptz,
  status             text not null default 'active' check (status in ('active','suspended')),
  terms_version      text,
  terms_accepted_at  timestamptz,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);
alter table public.profiles enable row level security;

create table public.profile_roles (
  profile_id  uuid not null references public.profiles(id) on delete cascade,
  role        public.app_role not null,
  granted_by  uuid references public.profiles(id),
  granted_at  timestamptz not null default now(),
  primary key (profile_id, role)
);
alter table public.profile_roles enable row level security;

-- ---------- helpers (security definer so policies can call them without recursion) ----------
create or replace function public.has_role(r text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profile_roles
                 where profile_id = auth.uid() and role::text = r);
$$;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select public.has_role('admin')
     and exists (select 1 from public.profiles where id = auth.uid() and status = 'active');
$$;

create or replace function public.is_active_user()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and status = 'active');
$$;

revoke all on function public.has_role(text) from public, anon, authenticated;
revoke all on function public.is_admin() from public, anon, authenticated;
revoke all on function public.is_active_user() from public, anon, authenticated;
grant execute on function public.has_role(text) to authenticated;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.is_active_user() to authenticated;

create table public.tutor_details (
  profile_id        uuid primary key references public.profiles(id) on delete cascade,
  university        text check (char_length(university) <= 120),
  subjects          text[] not null default '{}' check (cardinality(subjects) <= 20),
  areas             text[] not null default '{}' check (cardinality(areas) <= 10),
  curricula         text[] not null default '{}' check (cardinality(curricula) <= 6),
  available         boolean not null default true,
  public_profile    boolean not null default false,   -- opt-in (OQ P-4)
  checked_at        timestamptz,                      -- set by an admin after ID verification
  checked_by        uuid references public.profiles(id),
  updated_at        timestamptz not null default now()
);
alter table public.tutor_details enable row level security;

-- ---------- policies: profiles ----------
create policy profiles_select_own on public.profiles
  for select to authenticated using (id = auth.uid() or public.is_admin());

create policy profiles_update_own on public.profiles
  for update to authenticated using (id = auth.uid() and public.is_active_user())
  with check (id = auth.uid());

-- A WITH CHECK cannot compare old and new values, so a trigger stops users changing
-- their own status, email or created_at. Admin changes go through admin RPCs.
-- auth.uid() is null only outside the website (SQL editor, service key, migrations):
-- those are trusted, and blocking them would stop the owner fixing a row by hand.
create or replace function public.protect_profile_fields()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    new.status     := old.status;
    new.email      := old.email;
    new.created_at := old.created_at;
    -- The age answer is set once (by complete_onboarding); after that only an admin can change it.
    if old.age_band is not null then
      new.age_band            := old.age_band;
      new.guardian_consent_at := old.guardian_consent_at;
    end if;
  end if;
  new.updated_at := now();
  return new;
end $$;
create trigger profiles_protect before update on public.profiles
  for each row execute function public.protect_profile_fields();

-- ---------- policies: profile_roles ----------
create policy roles_select_own on public.profile_roles
  for select to authenticated using (profile_id = auth.uid() or public.is_admin());

create policy roles_self_add_basic on public.profile_roles
  for insert to authenticated
  with check (profile_id = auth.uid() and granted_by is null and public.is_active_user()
              and role in ('guardian','tutor','student','candidate'));

create policy roles_self_remove_basic on public.profile_roles
  for delete to authenticated
  using (profile_id = auth.uid() and public.is_active_user()
         and role in ('guardian','tutor','student','candidate'));

-- ---------- policies: tutor_details ----------
create policy tutor_details_select on public.tutor_details
  for select to authenticated using (profile_id = auth.uid() or public.is_admin());
create policy tutor_details_insert_own on public.tutor_details
  for insert to authenticated with check (profile_id = auth.uid() and public.is_active_user());
create policy tutor_details_update_own on public.tutor_details
  for update to authenticated using (profile_id = auth.uid() and public.is_active_user())
  with check (profile_id = auth.uid());
create policy tutor_details_delete_own on public.tutor_details
  for delete to authenticated using (profile_id = auth.uid() and public.is_active_user());

create or replace function public.protect_tutor_checked()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_admin() then   -- see protect_profile_fields
    if tg_op = 'INSERT' then
      new.checked_at := null; new.checked_by := null;
    else
      new.checked_at := old.checked_at; new.checked_by := old.checked_by;
    end if;
  end if;
  new.updated_at := now();
  return new;
end $$;
create trigger tutor_details_protect before insert or update on public.tutor_details
  for each row execute function public.protect_tutor_checked();

-- ---------- new auth user -> profile row ----------
-- Google sign-in fills raw_user_meta_data.full_name; email OTP has no name yet
-- (the onboarding asks for it), so fall back to the part of the email before @.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name, email)
  values (
    new.id,
    left(coalesce(nullif(new.raw_user_meta_data->>'full_name', ''),
                  nullif(split_part(new.email, '@', 1), ''), 'User'), 80),
    new.email
  );
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users for each row execute function public.handle_new_user();

-- People who already have a login on live (before this trigger existed) get a profile too.
-- Safe to run again: existing profiles are left alone.
insert into public.profiles (id, display_name, email)
select u.id,
       left(coalesce(nullif(u.raw_user_meta_data->>'full_name', ''),
                     nullif(split_part(u.email, '@', 1), ''), 'User'), 80),
       u.email
from auth.users u
on conflict (id) do nothing;

-- The first admin is granted by the owner in the SQL editor (never from the API):
--   insert into public.profile_roles (profile_id, role)
--   select id, 'admin' from public.profiles where email = '<owner email>';


-- >>>>>>>>>> 20261203000200_audit_log.sql
-- =============================================================================
-- 20261203000200_audit_log.sql
-- Purpose:     Append-only log of every admin action (ADR-0008, threat T15).
-- Depends on:  20261203000100_profiles_roles.sql
-- Status:      APPLIED 2026-12-08 by the owner (apply-step1.sql, with 0100). Check: table and RLS made, 0 rows.
-- Replaces:    docs/04-database/planned-sql/0002_audit_log.sql (removed)
-- RLS summary: admins select; nobody inserts/updates/deletes through the API.
--              Rows are written only by log_admin_action() (security definer),
--              which the admin RPCs call.
-- Mock mirror: mock store key "audit" (append-only array)
-- Rollback:
--   drop function if exists public.log_admin_action(text, text, text, jsonb);
--   drop table if exists public.audit_log;
-- =============================================================================

create table public.audit_log (
  id           bigint generated always as identity primary key,
  actor_id     uuid references public.profiles(id) on delete set null,
  action       text not null check (char_length(action) <= 60),   -- e.g. 'post.approve', 'user.suspend'
  target_table text not null check (char_length(target_table) <= 60),
  target_id    text,
  details      jsonb not null default '{}'::jsonb,                -- never store S2 data here
  created_at   timestamptz not null default now()
);
alter table public.audit_log enable row level security;

create policy audit_admin_select on public.audit_log
  for select to authenticated using (public.is_admin());
-- No insert/update/delete policies: direct writes are denied for everyone.

create or replace function public.log_admin_action(p_action text, p_table text, p_target text, p_details jsonb default '{}'::jsonb)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then
    raise exception 'admin only' using errcode = '42501';
  end if;
  insert into public.audit_log (actor_id, action, target_table, target_id, details)
  values (auth.uid(), p_action, p_table, p_target, coalesce(p_details, '{}'::jsonb));
end $$;

revoke all on function public.log_admin_action(text, text, text, jsonb) from public, anon, authenticated;
-- Not granted to anon or authenticated (Supabase grants new functions to both by default,
-- so they are revoked by name above): only other security definer functions call it.

create index audit_log_created_at_idx on public.audit_log (created_at desc);


-- >>>>>>>>>> 20261203000300_posts_interests_registrations.sql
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
-- Status:      APPLIED 2026-12-08 by the owner (apply-step2.sql). Check: old rule gone, board 2 posts, visitors read-only, spam brake on, 31 interests and 2 posts kept. Checked from outside: board newest first, live counts 19 + 12.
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


-- >>>>>>>>>> 20261203000400_account_rpcs.sql
-- =============================================================================
-- 20261203000400_account_rpcs.sql
-- Purpose:     What a signed-in (non-admin) user can do, as functions so the rules live
--              in the database, not the browser (accounts SPEC):
--                complete_onboarding(jsonb)    first-login answers + self-service roles
--                submit_post_request(jsonb)    guardian request -> 'pending' post (approval queue)
--                my_posts()                    guardian request tracking (status + interest count)
--                close_my_post(uuid)           guardian closes their own request
--                my_interests()                tutor application history
-- Depends on:  20261203000100 .. 000300
-- Status:      APPLIED 2026-12-08 by the owner (apply-step3.sql, 0400 + 0500 together). Check: 17 functions, visitors cannot call admin functions.
-- Mock mirror: assets/js/lib/accounts-mock.js (same names, same rules)
-- Rollback:
--   drop function if exists public.complete_onboarding(jsonb);
--   drop function if exists public.submit_post_request(jsonb);
--   drop function if exists public.my_posts();
--   drop function if exists public.close_my_post(uuid);
--   drop function if exists public.my_interests();
-- =============================================================================

-- ---------- onboarding ----------
-- p: { display_name, phone, area, primary_audience, age_band ('13-17'|'18+'),
--      guardian_consent (true, needed for 13-17), onboarding?: {...},
--      tutor?: { university, subjects[], areas[], curricula[] }, terms_version }
-- Students are school pupils looking for a tutor; university students pick Tutor.
create or replace function public.complete_onboarding(p jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  aud text := p->>'primary_audience';
  role_to_add public.app_role;
  saved_age text;
  age text;
begin
  if uid is null then raise exception 'sign in first' using errcode = '42501'; end if;
  if not public.is_active_user() then raise exception 'account suspended' using errcode = '42501'; end if;
  if aud not in ('guardian','tutor','student','business') then raise exception 'pick who you are'; end if;
  -- The age answer is given once. Running onboarding again cannot change it (security review
  -- 2026-12-08: a 13-17 account could claim 18+ here and become a guardian account).
  select age_band into saved_age from public.profiles where id = uid;
  age := coalesce(saved_age, p->>'age_band');
  if coalesce(age, '') not in ('13-17','18+') then
    raise exception 'FreeLink accounts are for people aged 13 or older';
  end if;
  if saved_age is null and age = '13-17' and coalesce((p->>'guardian_consent')::boolean, false) is not true then
    raise exception 'under 18: a parent or guardian needs to agree first';
  end if;
  if aud in ('guardian','business') and age <> '18+' then
    raise exception 'guardian and business accounts are for adults (18+)';
  end if;

  update public.profiles set
    display_name      = left(coalesce(nullif(trim(p->>'display_name'), ''), display_name), 80),
    phone             = nullif(regexp_replace(coalesce(p->>'phone',''), '[\s-]', '', 'g'), ''),
    area              = left(nullif(trim(p->>'area'), ''), 80),
    primary_audience  = aud,
    student_level     = case when aud = 'student' then 'school' else null end,
    age_band          = age,
    guardian_consent_at = case when age = '13-17' then coalesce(guardian_consent_at, now()) else null end,
    onboarding        = coalesce(p->'onboarding', '{}'::jsonb),
    onboarded_at      = coalesce(onboarded_at, now()),
    terms_version     = p->>'terms_version',
    terms_accepted_at = now()
  where id = uid;

  -- Business is a pitch, not a role; studio_client / employer are granted by an admin.
  role_to_add := case aud when 'guardian' then 'guardian'::public.app_role
                          when 'tutor'    then 'tutor'::public.app_role
                          when 'student'  then 'student'::public.app_role
                          else null end;
  if role_to_add is not null then
    insert into public.profile_roles (profile_id, role) values (uid, role_to_add)
    on conflict do nothing;
  end if;

  if aud = 'tutor' and p ? 'tutor' then
    insert into public.tutor_details (profile_id, university, subjects, areas, curricula)
    values (
      uid,
      left(p->'tutor'->>'university', 120),
      coalesce(array(select left(jsonb_array_elements_text(p->'tutor'->'subjects'), 60) limit 20), '{}'),
      coalesce(array(select left(jsonb_array_elements_text(p->'tutor'->'areas'), 60) limit 10), '{}'),
      coalesce(array(select left(jsonb_array_elements_text(p->'tutor'->'curricula'), 60) limit 6), '{}')
    )
    on conflict (profile_id) do update set
      university = excluded.university, subjects = excluded.subjects,
      areas = excluded.areas, curricula = excluded.curricula;
  end if;
end $$;

-- ---------- guardian: request a tutor (lands in the admin approval queue) ----------
-- p: { subject, grade, curriculum, institution_name, budget, start_date, notes, area,
--      days_per_week, tutor_gender, mode }
-- Name and phone come from the profile. No home address is collected (ADR-0010).
create or replace function public.submit_post_request(p jsonb)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  prof public.profiles;
  new_id uuid;
begin
  if uid is null then raise exception 'sign in first' using errcode = '42501'; end if;
  select * into prof from public.profiles where id = uid;
  if prof.status <> 'active' then raise exception 'account suspended' using errcode = '42501'; end if;
  if prof.phone is null then raise exception 'add a phone number to your account first'; end if;
  if char_length(coalesce(trim(p->>'subject'), '')) = 0 then raise exception 'subject is required'; end if;
  -- Spam brake: at most 5 requests waiting for approval per account.
  if (select count(*) from public.posts where owner_profile_id = uid and status = 'pending') >= 5 then
    raise exception 'you already have 5 requests waiting for approval';
  end if;

  insert into public.posts (status, owner_profile_id, guardian_name, guardian_phone,
                            subject, grade, curriculum, institution_name, budget, start_date,
                            notes, area, days_per_week, tutor_gender, mode)
  values ('pending', uid, prof.display_name, prof.phone,
          left(p->>'subject', 120), left(p->>'grade', 40), left(p->>'curriculum', 60),
          left(p->>'institution_name', 120), left(p->>'budget', 60), left(p->>'start_date', 60),
          left(p->>'notes', 600), left(coalesce(p->>'area', prof.area), 80),
          nullif(p->>'days_per_week', '')::smallint, nullif(p->>'tutor_gender', ''),
          left(nullif(p->>'mode', ''), 40))
  returning id into new_id;

  insert into public.profile_roles (profile_id, role) values (uid, 'guardian') on conflict do nothing;
  return new_id;
end $$;

-- ---------- guardian: my requests ----------
create or replace function public.my_posts()
returns table (id uuid, code text, subject text, grade text, curriculum text, area text,
               budget text, status text, created_at timestamptz, approved_at timestamptz,
               interest_count int)
language sql stable security definer set search_path = public as $$
  select p.id, p.code, p.subject, p.grade, p.curriculum, p.area, p.budget, p.status,
         p.created_at, p.approved_at,
         (select count(*) from public.post_interests i where i.post_id = p.id)::int
  from public.posts p
  where p.owner_profile_id = auth.uid() and p.deleted_at is null
  order by p.created_at desc;
$$;

create or replace function public.close_my_post(p_post uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_active_user() then raise exception 'account suspended' using errcode = '42501'; end if;
  update public.posts set status = 'unavailable', updated_at = now()
   where id = p_post and owner_profile_id = auth.uid()
     and status in ('pending','available') and deleted_at is null;
  if not found then raise exception 'not your open request'; end if;
end $$;

-- ---------- tutor: my applications ----------
create or replace function public.my_interests()
returns table (interest_id uuid, created_at timestamptz, post_id uuid, code text,
               subject text, grade text, area text, budget text, status text)
language sql stable security definer set search_path = public as $$
  select i.id, i.created_at, p.id, p.code, p.subject, p.grade, p.area, p.budget,
         case when p.deleted_at is not null then 'unavailable' else p.status end
  from public.post_interests i
  join public.posts p on p.id = i.post_id
  where i.tutor_profile_id = auth.uid()
  order by i.created_at desc;
$$;

revoke all on function public.complete_onboarding(jsonb) from public, anon, authenticated;
revoke all on function public.submit_post_request(jsonb) from public, anon, authenticated;
revoke all on function public.my_posts() from public, anon, authenticated;
revoke all on function public.close_my_post(uuid) from public, anon, authenticated;
revoke all on function public.my_interests() from public, anon, authenticated;
grant execute on function public.complete_onboarding(jsonb) to authenticated;
grant execute on function public.submit_post_request(jsonb) to authenticated;
grant execute on function public.my_posts() to authenticated;
grant execute on function public.close_my_post(uuid) to authenticated;
grant execute on function public.my_interests() to authenticated;


-- >>>>>>>>>> 20261203000500_admin_rpcs.sql
-- =============================================================================
-- 20261203000500_admin_rpcs.sql
-- Purpose:     Every admin write, as a function that checks is_admin() and writes
--              audit_log (ADR-0008). Admin READS use the tables directly (RLS lets
--              admins select posts, post_interests, profiles, profile_roles,
--              registrations, audit_log).
--                admin_create_post(jsonb)              publish a post (gets the next FL code)
--                admin_update_post(uuid, jsonb)        edit allowed fields
--                admin_approve_post(uuid)              pending -> available (+ FL code)
--                admin_set_post_status(uuid,text,text) available / matched / unavailable
--                admin_delete_post(uuid, text)         soft delete with a reason
--                admin_restore_post(uuid)
--                admin_close_stale_posts(int)          close open posts older than N days
--                admin_set_role(uuid, text, boolean)   grant / revoke a role
--                admin_set_user_status(uuid, text)     active / suspended
--                admin_stats()                         numbers for the dashboard tiles
-- Depends on:  20261203000100 .. 000400
-- Status:      APPLIED 2026-12-08 by the owner (apply-step3.sql, 0400 + 0500 together). Check: 17 functions, visitors cannot call admin functions.
-- Mock mirror: assets/js/lib/accounts-mock.js (same names, same rules, audit in mock store)
-- Rollback:
--   drop function if exists public.admin_create_post(jsonb), public.admin_update_post(uuid, jsonb),
--     public.admin_approve_post(uuid), public.admin_set_post_status(uuid, text, text),
--     public.admin_delete_post(uuid, text), public.admin_restore_post(uuid),
--     public.admin_close_stale_posts(int), public.admin_set_role(uuid, text, boolean),
--     public.admin_set_user_status(uuid, text), public.admin_set_tutor_checked(uuid, boolean),
--     public.admin_stats(), public.require_admin(),
--     public.next_post_code();
-- =============================================================================

create or replace function public.require_admin()
returns void language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'admin only' using errcode = '42501'; end if;
end $$;

create or replace function public.next_post_code()
returns text language sql volatile security definer set search_path = public as $$
  select 'FL-' || lpad(nextval('public.post_code_seq')::text, 4, '0');
$$;
revoke all on function public.require_admin() from public, anon, authenticated;
revoke all on function public.next_post_code() from public, anon, authenticated;

-- Fields an admin may set on a post. Anything else in the JSON is ignored.
-- guardian_address is not editable here on purpose (ADR-0010: not collected).
create or replace function public.admin_create_post(p jsonb)
returns uuid language plpgsql security definer set search_path = public as $$
declare new_id uuid; new_code text;
begin
  perform public.require_admin();
  if char_length(coalesce(trim(p->>'subject'), '')) = 0 then raise exception 'subject is required'; end if;
  new_code := coalesce(nullif(p->>'code', ''), public.next_post_code());
  insert into public.posts (status, code, subject, grade, curriculum, institution_name, budget,
                            start_date, notes, image_url, area, fee_tk, days_per_week,
                            tutor_gender, mode, guardian_name, guardian_phone,
                            approved_at, approved_by)
  values ('available', new_code, left(p->>'subject', 120), left(p->>'grade', 40),
          left(p->>'curriculum', 60), left(p->>'institution_name', 120), left(p->>'budget', 60),
          left(p->>'start_date', 60), left(p->>'notes', 600), left(p->>'image_url', 300),
          left(p->>'area', 80), nullif(p->>'fee_tk', '')::int, nullif(p->>'days_per_week', '')::smallint,
          nullif(p->>'tutor_gender', ''), left(nullif(p->>'mode', ''), 40),
          left(p->>'guardian_name', 80), left(p->>'guardian_phone', 20),
          now(), auth.uid())
  returning id into new_id;
  perform public.log_admin_action('post.create', 'posts', new_id::text, jsonb_build_object('code', new_code));
  return new_id;
end $$;

create or replace function public.admin_update_post(p_post uuid, p jsonb)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform public.require_admin();
  update public.posts set
    subject          = case when p ? 'subject'          then left(p->>'subject', 120)          else subject end,
    grade            = case when p ? 'grade'            then left(p->>'grade', 40)             else grade end,
    curriculum       = case when p ? 'curriculum'       then left(p->>'curriculum', 60)        else curriculum end,
    institution_name = case when p ? 'institution_name' then left(p->>'institution_name', 120) else institution_name end,
    budget           = case when p ? 'budget'           then left(p->>'budget', 60)            else budget end,
    start_date       = case when p ? 'start_date'       then left(p->>'start_date', 60)        else start_date end,
    notes            = case when p ? 'notes'            then left(p->>'notes', 600)            else notes end,
    image_url        = case when p ? 'image_url'        then left(p->>'image_url', 300)        else image_url end,
    area             = case when p ? 'area'             then left(p->>'area', 80)              else area end,
    fee_tk           = case when p ? 'fee_tk'           then nullif(p->>'fee_tk', '')::int     else fee_tk end,
    days_per_week    = case when p ? 'days_per_week'    then nullif(p->>'days_per_week', '')::smallint else days_per_week end,
    tutor_gender     = case when p ? 'tutor_gender'     then nullif(p->>'tutor_gender', '')    else tutor_gender end,
    mode             = case when p ? 'mode'             then left(nullif(p->>'mode', ''), 40)  else mode end,
    updated_at       = now()
  where id = p_post;
  if not found then raise exception 'post not found'; end if;
  perform public.log_admin_action('post.update', 'posts', p_post::text,
    jsonb_build_object('fields', (select coalesce(jsonb_agg(k), '[]'::jsonb) from jsonb_object_keys(p) k)));
end $$;

create or replace function public.admin_approve_post(p_post uuid)
returns text language plpgsql security definer set search_path = public as $$
declare c text;
begin
  perform public.require_admin();
  update public.posts set
    status = 'available', approved_at = now(), approved_by = auth.uid(), updated_at = now(),
    code = coalesce(code, public.next_post_code())
  where id = p_post and status = 'pending' and deleted_at is null
  returning code into c;
  if not found then raise exception 'not a pending post'; end if;
  perform public.log_admin_action('post.approve', 'posts', p_post::text, jsonb_build_object('code', c));
  return c;
end $$;

create or replace function public.admin_set_post_status(p_post uuid, p_status text, p_matched_with text default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform public.require_admin();
  if p_status not in ('available','matched','unavailable') then raise exception 'bad status'; end if;
  update public.posts set
    status = p_status,
    matched_with = case when p_status = 'matched' then left(p_matched_with, 80) else null end,
    approved_at = coalesce(approved_at, now()), approved_by = coalesce(approved_by, auth.uid()),
    code = case when code is null and p_status = 'available' then public.next_post_code() else code end,
    updated_at = now()
  where id = p_post and deleted_at is null;
  if not found then raise exception 'post not found'; end if;
  perform public.log_admin_action('post.status', 'posts', p_post::text, jsonb_build_object('status', p_status));
end $$;

create or replace function public.admin_delete_post(p_post uuid, p_reason text)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform public.require_admin();
  if char_length(coalesce(trim(p_reason), '')) < 3 then raise exception 'give a reason'; end if;
  update public.posts set deleted_at = now(), deleted_reason = left(p_reason, 200), updated_at = now()
   where id = p_post and deleted_at is null;
  if not found then raise exception 'post not found'; end if;
  perform public.log_admin_action('post.delete', 'posts', p_post::text, jsonb_build_object('reason', left(p_reason, 200)));
end $$;

create or replace function public.admin_restore_post(p_post uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform public.require_admin();
  update public.posts set deleted_at = null, deleted_reason = null, updated_at = now()
   where id = p_post and deleted_at is not null;
  if not found then raise exception 'post not found'; end if;
  perform public.log_admin_action('post.restore', 'posts', p_post::text, '{}'::jsonb);
end $$;

create or replace function public.admin_close_stale_posts(p_days int)
returns int language plpgsql security definer set search_path = public as $$
declare n int;
begin
  perform public.require_admin();
  if p_days < 7 then raise exception 'at least 7 days'; end if;
  update public.posts set status = 'unavailable', updated_at = now()
   where status = 'available' and deleted_at is null
     and created_at < now() - make_interval(days => p_days);
  get diagnostics n = row_count;
  perform public.log_admin_action('post.close_stale', 'posts', null, jsonb_build_object('days', p_days, 'closed', n));
  return n;
end $$;

-- ---------- users ----------
create or replace function public.admin_set_role(p_profile uuid, p_role text, p_grant boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform public.require_admin();
  if p_role not in ('guardian','tutor','student','admin','studio_client','employer','candidate') then
    raise exception 'unknown role';
  end if;
  if p_grant then
    insert into public.profile_roles (profile_id, role, granted_by)
    values (p_profile, p_role::public.app_role, auth.uid()) on conflict do nothing;
  else
    if p_role = 'admin' and p_profile = auth.uid() then raise exception 'you cannot remove your own admin role'; end if;
    -- Count only admins who can still act (a suspended admin is not an admin, see is_admin()).
    if p_role = 'admin' and not exists (
         select 1 from public.profile_roles r join public.profiles pr on pr.id = r.profile_id
          where r.role = 'admin' and pr.status = 'active' and r.profile_id <> p_profile) then
      raise exception 'there must be at least one admin';
    end if;
    delete from public.profile_roles where profile_id = p_profile and role = p_role::public.app_role;
  end if;
  perform public.log_admin_action(case when p_grant then 'role.grant' else 'role.revoke' end,
    'profile_roles', p_profile::text, jsonb_build_object('role', p_role));
end $$;

create or replace function public.admin_set_user_status(p_profile uuid, p_status text)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform public.require_admin();
  if p_status not in ('active','suspended') then raise exception 'bad status'; end if;
  if p_profile = auth.uid() then raise exception 'you cannot suspend yourself'; end if;
  update public.profiles set status = p_status where id = p_profile;
  if not found then raise exception 'user not found'; end if;
  perform public.log_admin_action('user.' || p_status, 'profiles', p_profile::text, '{}'::jsonb);
end $$;

-- ---------- tutor ID check (security review 2026-12-08) ----------
-- Admins no longer write tutor_details directly (that skipped the audit log).
create or replace function public.admin_set_tutor_checked(p_profile uuid, p_checked boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform public.require_admin();
  update public.tutor_details set
    checked_at = case when p_checked then now() else null end,
    checked_by = case when p_checked then auth.uid() else null end
  where profile_id = p_profile;
  if not found then raise exception 'no tutor details for this user'; end if;
  perform public.log_admin_action(case when p_checked then 'tutor.check' else 'tutor.uncheck' end,
    'tutor_details', p_profile::text, '{}'::jsonb);
end $$;

-- ---------- dashboard numbers ----------
create or replace function public.admin_stats()
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare r jsonb;
begin
  perform public.require_admin();
  select jsonb_build_object(
    'pending',          (select count(*) from posts where status = 'pending' and deleted_at is null),
    'open',             (select count(*) from posts where status = 'available' and deleted_at is null),
    'matched_30d',      (select count(*) from posts where status = 'matched' and updated_at > now() - interval '30 days'),
    'new_posts_7d',     (select count(*) from posts where created_at > now() - interval '7 days' and deleted_at is null),
    'interests_7d',     (select count(*) from post_interests where created_at > now() - interval '7 days'),
    'stale_open_30d',   (select count(*) from posts where status = 'available' and deleted_at is null
                                                     and created_at < now() - interval '30 days'),
    'users',            (select count(*) from profiles),
    'users_7d',         (select count(*) from profiles where created_at > now() - interval '7 days'),
    'by_audience',      (select coalesce(jsonb_object_agg(a, n), '{}'::jsonb) from
                           (select coalesce(primary_audience, 'not_onboarded') a, count(*) n
                              from profiles group by 1) s),
    'fill_rate_90d',    (select round(100.0 * count(*) filter (where status = 'matched') / nullif(count(*), 0))
                           from posts where status <> 'pending' and deleted_at is null
                            and created_at > now() - interval '90 days')
  ) into r;
  return r;
end $$;

do $$
declare f text;
begin
  foreach f in array array[
    'admin_create_post(jsonb)', 'admin_update_post(uuid, jsonb)', 'admin_approve_post(uuid)',
    'admin_set_post_status(uuid, text, text)', 'admin_delete_post(uuid, text)',
    'admin_restore_post(uuid)', 'admin_close_stale_posts(int)',
    'admin_set_role(uuid, text, boolean)', 'admin_set_user_status(uuid, text)',
    'admin_set_tutor_checked(uuid, boolean)', 'admin_stats()']
  loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;


-- >>>>>>>>>> 20261213000600_flt_post_codes.sql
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


-- >>>>>>>>>> board posts copied from live (public columns only)
insert into public.posts (id, created_at, status, image_url) values
  ('e8fe46a7-1330-44d2-bab9-67c3632fc745', '2026-07-23T23:04:13.109771+00:00', 'available',
   'https://aqxxhskxspopyoqudniw.supabase.co/storage/v1/object/public/post-images/704732466_122154877610970239_8161431784954689092_n.jpg'),
  ('76ef46fb-7114-41a9-8a24-7c62f268e293', '2026-07-23T23:00:59.140854+00:00', 'available',
   'https://aqxxhskxspopyoqudniw.supabase.co/storage/v1/object/public/post-images/704732466_122154877610970239_8161431784954689092_n.jpg');

-- The same public picture bucket as live (no upload policies: only the dashboard adds files).
insert into storage.buckets (id, name, public) values ('post-images', 'post-images', true)
  on conflict (id) do nothing;

commit;

-- ---------- check (read only): expect 2, 0, true, true, 18 ----------
select
  (select count(*) from public.posts_public)                                       as board_posts,
  (select count(*) from public.post_interests)                                     as interests,
  not has_table_privilege('anon', 'public.posts_public', 'UPDATE')                 as visitors_read_only,
  exists (select 1 from pg_trigger where tgname = 'post_interests_limits')         as spam_brake_on,
  (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname like any (array['admin\_%','complete_onboarding','submit_post_request','my\_%','close_my_post','require_admin','next_post_code'])) as functions;
