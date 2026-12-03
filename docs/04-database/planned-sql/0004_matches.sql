-- =============================================================================
-- 0004_matches.sql
-- Purpose:     Record confirmed tuition matches: source of truth for ratings (ADR-0003).
-- Depends on:  supabase/migrations/20261203000100..000500 (were 0001-0003) (public.posts assumed)
-- Status:      *** NOT APPLIED *** (written 2026-12-02)
-- Phase:       4
-- RLS summary: guardian and tutor of a match select it; admin all (writes via RPC + audit).
-- Mock mirror: assets/data/mock-ratings.json → "matches"
-- Rollback:
--   drop function if exists public.admin_confirm_match(uuid, uuid, uuid, date);
--   drop function if exists public.admin_end_match(uuid, date);
--   drop table if exists public.matches;
-- =============================================================================

create table public.matches (
  id                   uuid primary key default gen_random_uuid(),
  post_id              uuid not null references public.posts(id),
  guardian_profile_id  uuid references public.profiles(id),   -- null if the guardian has no account yet
  tutor_profile_id     uuid references public.profiles(id),
  status               text not null default 'confirmed'
                         check (status in ('proposed','confirmed','ended','cancelled')),
  started_on           date,
  ended_on             date,
  confirmed_by         uuid references public.profiles(id),
  created_at           timestamptz not null default now(),
  check (ended_on is null or started_on is null or ended_on >= started_on)
);
alter table public.matches enable row level security;

create index matches_guardian_idx on public.matches (guardian_profile_id);
create index matches_tutor_idx on public.matches (tutor_profile_id);

create policy matches_party_select on public.matches
  for select to authenticated
  using (guardian_profile_id = auth.uid() or tutor_profile_id = auth.uid() or public.is_admin());

create policy matches_admin_all on public.matches
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create or replace function public.admin_confirm_match(p_post uuid, p_guardian uuid, p_tutor uuid, p_started date)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  if not public.is_admin() then raise exception 'admin only'; end if;
  insert into public.matches (post_id, guardian_profile_id, tutor_profile_id, status, started_on, confirmed_by)
  values (p_post, p_guardian, p_tutor, 'confirmed', p_started, auth.uid())
  returning id into v_id;
  update public.posts set status = 'matched' where id = p_post;
  perform public.log_admin_action('match.confirm', 'matches', v_id::text,
    jsonb_build_object('post', p_post, 'started_on', p_started));
  return v_id;
end $$;

create or replace function public.admin_end_match(p_match uuid, p_ended date)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'admin only'; end if;
  update public.matches set status = 'ended', ended_on = p_ended where id = p_match;
  perform public.log_admin_action('match.end', 'matches', p_match::text, jsonb_build_object('ended_on', p_ended));
end $$;

revoke all on function public.admin_confirm_match(uuid, uuid, uuid, date) from public;
revoke all on function public.admin_end_match(uuid, date) from public;
grant execute on function public.admin_confirm_match(uuid, uuid, uuid, date) to authenticated;
grant execute on function public.admin_end_match(uuid, date) to authenticated;
