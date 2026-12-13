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
