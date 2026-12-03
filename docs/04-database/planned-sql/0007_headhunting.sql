-- =============================================================================
-- 0007_headhunting.sql
-- Purpose:     FreeLink Headhunting: employers, jobs, candidates, applications,
--              placements, and private CV storage (freelink-headhunting SPEC).
-- Depends on:  supabase/migrations/20261203000100 + 000200 (were 0001, 0002)
-- Status:      *** NOT APPLIED *** (written 2026-12-02). BLOCKED on OQ L-4 (licensing).
-- Phase:       6
-- RLS summary:
--   hh_employers, hh_jobs        : admin all; anon sees only is_public jobs via view.
--   hh_candidates, skills        : candidate own; admin all.
--   hh_applications, events      : candidate selects own; admin all.
--   hh_placements                : admin only.
--   storage.objects bucket 'cvs' : private; candidate uploads/reads own folder; admin reads.
-- Mock mirror: assets/data/mock-headhunting.json
-- Rollback:
--   drop view if exists public.hh_public_jobs;
--   drop table if exists public.hh_placements, public.hh_application_events,
--     public.hh_applications, public.hh_candidate_skills, public.hh_candidates,
--     public.hh_jobs, public.hh_employer_contacts, public.hh_employers cascade;
--   delete from storage.buckets where id = 'cvs';   -- only after emptying it
--   drop policy ... on storage.objects (the four cvs_* policies below);
-- =============================================================================

create table public.hh_employers (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (char_length(name) <= 160),
  kind        text check (kind in ('school','company','tech','ngo','other')),
  city        text,
  created_at  timestamptz not null default now()
);

create table public.hh_employer_contacts (
  id           uuid primary key default gen_random_uuid(),
  employer_id  uuid not null references public.hh_employers(id) on delete cascade,
  profile_id   uuid references public.profiles(id),          -- if the contact gets a login (6b)
  name         text not null, phone text, email text,
  created_at   timestamptz not null default now()
);

create table public.hh_jobs (
  id                uuid primary key default gen_random_uuid(),
  employer_id       uuid not null references public.hh_employers(id),
  title             text not null check (char_length(title) <= 120),
  category          text not null check (category in ('teaching','software','other')),
  seniority         text,
  location          text,
  work_mode         text check (work_mode in ('onsite','hybrid','remote')),
  salary_min        int check (salary_min >= 0),
  salary_max        int check (salary_max >= salary_min),
  salary_public     boolean not null default false,
  description       text,
  requirements      text,
  status            text not null default 'draft'
                      check (status in ('draft','open','shortlisting','interviewing','offer','filled','on_hold','cancelled')),
  is_public         boolean not null default false,
  fee_model         text check (fee_model in ('success','retainer_success','fixed')),
  fee_value         numeric,          -- amount in BDT or percent, per fee_model
  guarantee_days    int default 60,
  opened_at         timestamptz,
  filled_at         timestamptz,
  created_at        timestamptz not null default now()
);

create table public.hh_candidates (
  profile_id           uuid primary key references public.profiles(id) on delete cascade,
  headline             text check (char_length(headline) <= 120),
  years_experience     numeric(4,1),
  desired_roles        text[] not null default '{}',
  expected_salary_min  int, expected_salary_max int,
  location             text,
  notice_period_days   int,
  cv_path              text,                -- storage path in bucket 'cvs'
  links                jsonb not null default '{}'::jsonb,
  consent_store_at     timestamptz not null,   -- (a) store CV up to 12 months
  consent_contact_at   timestamptz not null,   -- (b) contact about roles
  last_active_at       timestamptz not null default now(),
  created_at           timestamptz not null default now()
);

create table public.hh_candidate_skills (
  profile_id  uuid not null references public.hh_candidates(profile_id) on delete cascade,
  skill       text not null check (char_length(skill) <= 40),
  primary key (profile_id, skill)
);

create table public.hh_applications (
  id                   uuid primary key default gen_random_uuid(),
  job_id               uuid not null references public.hh_jobs(id),
  candidate_profile_id uuid not null references public.hh_candidates(profile_id),
  stage                text not null default 'sourced' check (stage in (
                         'sourced','contacted','screening','assessment','shortlisted',
                         'shared_with_employer','interview','offer','placed',
                         'guarantee_passed','withdrawn','rejected')),
  share_consent_at     timestamptz,    -- candidate agreed to share with THIS employer
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),
  unique (job_id, candidate_profile_id),
  check (stage not in ('shared_with_employer','interview','offer','placed','guarantee_passed') or share_consent_at is not null)
);

create table public.hh_application_events (
  id              bigint generated always as identity primary key,
  application_id  uuid not null references public.hh_applications(id) on delete cascade,
  from_stage      text, to_stage text not null,
  note            text check (char_length(note) <= 1000),
  actor_id        uuid references public.profiles(id),
  at              timestamptz not null default now()
);

create table public.hh_placements (
  application_id     uuid primary key references public.hh_applications(id),
  start_date         date not null,
  fee_amount         numeric not null,
  invoice_status     text not null default 'draft' check (invoice_status in ('draft','sent','paid','void')),
  guarantee_ends_on  date not null
);

alter table public.hh_employers          enable row level security;
alter table public.hh_employer_contacts  enable row level security;
alter table public.hh_jobs               enable row level security;
alter table public.hh_candidates         enable row level security;
alter table public.hh_candidate_skills   enable row level security;
alter table public.hh_applications       enable row level security;
alter table public.hh_application_events enable row level security;
alter table public.hh_placements         enable row level security;

-- Admin everywhere
create policy hh_emp_admin   on public.hh_employers          for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy hh_ec_admin    on public.hh_employer_contacts  for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy hh_jobs_admin  on public.hh_jobs               for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy hh_cand_admin  on public.hh_candidates         for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy hh_sk_admin    on public.hh_candidate_skills   for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy hh_app_admin   on public.hh_applications       for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy hh_ev_admin    on public.hh_application_events for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy hh_pl_admin    on public.hh_placements         for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Candidates: own rows
create policy hh_cand_own on public.hh_candidates for all to authenticated
  using (profile_id = auth.uid()) with check (profile_id = auth.uid());
create policy hh_sk_own on public.hh_candidate_skills for all to authenticated
  using (profile_id = auth.uid()) with check (profile_id = auth.uid());
create policy hh_app_own_select on public.hh_applications for select to authenticated
  using (candidate_profile_id = auth.uid());
-- Candidate gives per-employer share consent through an RPC (build session), not a raw update.

-- Public jobs (no employer name unless the build session decides otherwise)
create view public.hh_public_jobs as
  select id, title, category, seniority, location, work_mode,
         case when salary_public then salary_min end as salary_min,
         case when salary_public then salary_max end as salary_max,
         description, requirements, opened_at
  from public.hh_jobs where is_public and status = 'open';
grant select on public.hh_public_jobs to anon, authenticated;

-- Stage-change audit trigger
create or replace function public.hh_log_stage()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.stage is distinct from old.stage then
    insert into public.hh_application_events (application_id, from_stage, to_stage, actor_id)
    values (new.id, old.stage, new.stage, auth.uid());
    insert into public.audit_log (actor_id, action, target_table, target_id, details)
    values (auth.uid(), 'hh.stage', 'hh_applications', new.id::text,
            jsonb_build_object('from', old.stage, 'to', new.stage));
    new.updated_at := now();
  end if;
  return new;
end $$;
create trigger hh_applications_stage before update on public.hh_applications
  for each row execute function public.hh_log_stage();

-- ---------- Private CV bucket ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('cvs', 'cvs', false, 2097152, array['application/pdf']);

create policy cvs_candidate_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'cvs' and (storage.foldername(name))[1] = auth.uid()::text);
create policy cvs_candidate_select on storage.objects for select to authenticated
  using (bucket_id = 'cvs' and (storage.foldername(name))[1] = auth.uid()::text);
create policy cvs_candidate_delete on storage.objects for delete to authenticated
  using (bucket_id = 'cvs' and (storage.foldername(name))[1] = auth.uid()::text);
create policy cvs_admin_select on storage.objects for select to authenticated
  using (bucket_id = 'cvs' and public.is_admin());
-- Admins hand out CVs only as signed URLs (createSignedUrl, expiresIn 300 s). Employers never get bucket access.
