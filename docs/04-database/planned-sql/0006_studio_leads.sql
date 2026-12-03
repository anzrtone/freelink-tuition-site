-- =============================================================================
-- 0006_studio_leads.sql
-- Purpose:     FreeLink Studio quote requests (freelink-studio SPEC).
-- Depends on:  supabase/migrations/20261203000100 + 000200 (were 0001, 0002)
-- Status:      *** NOT APPLIED *** (written 2026-12-02)
-- Phase:       5 (until then leads go Worker → Apps Script form=studio)
-- RLS summary: anon/authenticated: no direct access. Inserts only via Edge Function
--              submit-studio-lead (service role, after Turnstile). Admin select/update.
-- Mock mirror: localStorage mock store key "studioLeads"
-- Rollback:
--   drop table if exists public.studio_leads;
-- =============================================================================

create table public.studio_leads (
  id              uuid primary key default gen_random_uuid(),
  name            text not null check (char_length(name) between 1 and 80),
  organisation    text not null check (char_length(organisation) between 1 and 120),
  phone           text not null check (phone ~ '^(\+?88)?01[3-9][0-9]{8}$'),
  email           text check (char_length(email) <= 120),
  services        text[] not null default '{}',
  budget_range    text check (char_length(budget_range) <= 40),
  wanted_by       text check (char_length(wanted_by) <= 40),
  message         text check (char_length(message) <= 500),
  status          text not null default 'new' check (status in ('new','contacted','quoted','won','lost')),
  next_action_on  date,
  notes           text check (char_length(notes) <= 2000),
  source          text default 'studio_page',
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
alter table public.studio_leads enable row level security;

create policy studio_leads_admin_select on public.studio_leads
  for select to authenticated using (public.is_admin());
create policy studio_leads_admin_update on public.studio_leads
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
-- No insert policy: only the service role (Edge Function) inserts.
-- Build session: admin status changes go through an RPC that calls log_admin_action().
