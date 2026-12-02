-- =============================================================================
-- 0002_audit_log.sql
-- Purpose:     Append-only log of every admin action (ADR-0008, threat T15).
-- Depends on:  0001_profiles_roles.sql
-- Status:      *** NOT APPLIED *** (written 2026-12-02)
-- Phase:       3
-- RLS summary: admins select; nobody inserts/updates/deletes through the API.
--              Rows are written only by log_admin_action() (security definer).
-- Mock mirror: localStorage mock store key "audit" (append-only array)
-- Rollback:
--   drop function if exists public.log_admin_action(text, text, text, jsonb);
--   drop table if exists public.audit_log;
-- =============================================================================

create table public.audit_log (
  id           bigint generated always as identity primary key,
  actor_id     uuid references public.profiles(id),
  action       text not null check (char_length(action) <= 60),   -- e.g. 'post.publish', 'rating.hide'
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
    raise exception 'admin only';
  end if;
  insert into public.audit_log (actor_id, action, target_table, target_id, details)
  values (auth.uid(), p_action, p_table, p_target, coalesce(p_details, '{}'::jsonb));
end $$;

revoke all on function public.log_admin_action(text, text, text, jsonb) from public;
grant execute on function public.log_admin_action(text, text, text, jsonb) to authenticated;

create index audit_log_created_at_idx on public.audit_log (created_at desc);
