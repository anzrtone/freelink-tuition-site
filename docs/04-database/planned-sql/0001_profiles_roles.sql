-- =============================================================================
-- 0001_profiles_roles.sql
-- Purpose:     One profile per auth user, many roles per profile (ADR-0009).
-- Depends on:  Supabase Auth enabled.
-- Status:      *** NOT APPLIED *** (written 2026-12-02; Supabase access does not exist yet)
-- Phase:       3
-- RLS summary:
--   profiles       : user selects/updates own row (not role/flag columns); admin all.
--   profile_roles  : user selects own; user may self-add guardian|tutor|candidate;
--                    admin|employer|studio_client granted by admin only.
--   tutor_details  : user own; admin all. Public fields exposed only via a view later.
-- Mock mirror: assets/data/mock-people.json + localStorage key freelink-mock-auth
-- Rollback (run in this order):
--   drop trigger if exists on_auth_user_created on auth.users;
--   drop function if exists public.handle_new_user();
--   drop trigger if exists tutor_details_protect on public.tutor_details;
--   drop function if exists public.protect_tutor_checked();
--   drop table if exists public.tutor_details;
--   drop table if exists public.profile_roles;
--   drop function if exists public.has_role(text);
--   drop function if exists public.is_admin();
--   drop table if exists public.profiles;
--   drop type if exists public.app_role;
-- =============================================================================

create type public.app_role as enum ('guardian','tutor','admin','studio_client','employer','candidate');

create table public.profiles (
  id                 uuid primary key references auth.users(id) on delete cascade,
  display_name       text not null check (char_length(display_name) between 1 and 80),
  phone              text check (phone ~ '^(\+?88)?01[3-9][0-9]{8}$'),
  email              text,
  area               text check (char_length(area) <= 80),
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

-- Helper functions. security definer so policies can call them without recursion.
create or replace function public.has_role(r text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profile_roles
                 where profile_id = auth.uid() and role::text = r);
$$;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select public.has_role('admin');
$$;

revoke all on function public.has_role(text) from public;
revoke all on function public.is_admin() from public;
grant execute on function public.has_role(text) to authenticated;
grant execute on function public.is_admin() to authenticated;

create table public.tutor_details (
  profile_id        uuid primary key references public.profiles(id) on delete cascade,
  university        text check (char_length(university) <= 120),
  subjects          text[] not null default '{}',
  areas             text[] not null default '{}',
  public_profile    boolean not null default false,   -- opt-in (OQ P-4)
  checked_at        timestamptz,                      -- set by admin after ID verification (0008)
  checked_by        uuid references public.profiles(id),
  updated_at        timestamptz not null default now()
);
alter table public.tutor_details enable row level security;

-- ---------- policies: profiles ----------
create policy profiles_select_own on public.profiles
  for select to authenticated using (id = auth.uid() or public.is_admin());

create policy profiles_update_own on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

create policy profiles_admin_all on public.profiles
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---------- policies: profile_roles ----------
create policy roles_select_own on public.profile_roles
  for select to authenticated using (profile_id = auth.uid() or public.is_admin());

create policy roles_self_add_basic on public.profile_roles
  for insert to authenticated
  with check (profile_id = auth.uid() and role in ('guardian','tutor','candidate') and granted_by is null);

create policy roles_self_remove_basic on public.profile_roles
  for delete to authenticated
  using (profile_id = auth.uid() and role in ('guardian','tutor','candidate'));

create policy roles_admin_all on public.profile_roles
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---------- policies: tutor_details ----------
create policy tutor_details_own on public.tutor_details
  for all to authenticated
  using (profile_id = auth.uid() or public.is_admin())
  with check (profile_id = auth.uid() or public.is_admin());

-- A WITH CHECK cannot compare old and new values, so a trigger stops users
-- giving themselves "checked" status. Only admins may set checked_at/checked_by.
create or replace function public.protect_tutor_checked()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then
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

-- Create a profile row when a user signs up.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name, email)
  values (new.id, coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1), 'User'), new.email);
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users for each row execute function public.handle_new_user();

-- The first admin is granted by the owner in the SQL editor (never from the API):
--   insert into public.profile_roles (profile_id, role) values ('<owner uuid>', 'admin');
