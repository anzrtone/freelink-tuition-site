-- =============================================================================
-- apply-step1.sql  ·  CHANGES LIVE  ·  Supabase → SQL Editor (role: postgres)
-- Step 1 of the apply order (SECURITY-CHECK-2026-12-08.md): migrations 0100 + 0200.
-- Adds new things only: accounts (profiles, roles, tutor details), the sign-up trigger on
-- auth.users, and the audit log. Nothing visitors use today changes.
-- All-or-nothing: if any line fails, the whole step is undone automatically.
-- Before running: export posts, post_interests and registrations as CSV (Table Editor).
-- Generated from the migration files on 2026-12-08; tested on the live copy (PGlite).
-- =============================================================================
begin;

-- =============================================================================
-- 20261203000100_profiles_roles.sql
-- Purpose:     Accounts. One profile per auth user, many roles per profile (ADR-0009),
--              plus what the onboarding asks (accounts SPEC): who you are (guardian,
--              tutor, student, business), student level, and short per-type answers.
-- Depends on:  Supabase Auth (email OTP + Google, ADR-0002).
-- Status:      *** NOT APPLIED *** (written 2026-12-03; Supabase not connected yet)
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

-- =============================================================================
-- 20261203000200_audit_log.sql
-- Purpose:     Append-only log of every admin action (ADR-0008, threat T15).
-- Depends on:  20261203000100_profiles_roles.sql
-- Status:      *** NOT APPLIED *** (written 2026-12-03)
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


commit;

-- ---------- check (read only): expect true, true, true, true, and profiles_rows = existing_logins ----------
select
  to_regclass('public.profiles') is not null                     as profiles_made,
  to_regclass('public.audit_log') is not null                    as audit_log_made,
  exists (select 1 from pg_trigger where tgname = 'on_auth_user_created') as signup_trigger_made,
  (select bool_and(relrowsecurity) from pg_class
    where oid in ('public.profiles'::regclass, 'public.profile_roles'::regclass,
                  'public.tutor_details'::regclass, 'public.audit_log'::regclass)) as rls_on_all_new,
  (select count(*) from auth.users)                              as existing_logins,
  (select count(*) from public.profiles)                         as profiles_rows,
  (select count(*) from public.audit_log)                        as audit_rows;
