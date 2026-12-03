-- =============================================================================
-- 20261203000000_baseline_live_schema.sql
-- Purpose:     The tables that ALREADY EXIST in the live project (aqxxhskxspopyoqudniw),
--              copied from the owner's schema export on 2026-12-03, so a LOCAL Supabase
--              (`supabase start`) starts from the same place as live.
-- Status:      *** NOT APPLIED ANYWHERE. DO NOT RUN ON LIVE. ***
--              On live these objects already exist. When the project is linked, mark this
--              file as applied instead of running it:
--                supabase migration repair --status applied 20261203000000
--              Better still, replace this file with the real dump on day 1 of access:
--                supabase db dump --schema public -f supabase/migrations/20261203000000_baseline_live_schema.sql
-- Unknown until access (OQ S-2): the real posts_public view definition, existing RLS
-- policies, triggers (e.g. who maintains posts.interest_count), and who writes
-- `registrations` (probably the Apps Script). The view below is a best guess from the
-- columns the site reads (assets/js/lib/supabase.js).
-- =============================================================================

create table if not exists public.registrations (
  id          uuid not null default gen_random_uuid() primary key,
  created_at  timestamptz default now(),
  role        text not null check (role = any (array['guardian'::text, 'tutor'::text])),
  user_email  text not null,
  name        text,
  phone       text,
  details     jsonb
);

create table if not exists public.posts (
  id                uuid not null default gen_random_uuid() primary key,
  created_at        timestamptz default now(),
  status            text not null default 'available'::text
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
  post_id      uuid references public.posts(id),
  tutor_name   text,
  tutor_phone  text,
  created_at   timestamptz default now()
);

-- Best guess of today's public view: the board's columns, never the guardian_* columns.
create or replace view public.posts_public as
  select id, subject, grade, curriculum, institution_name, budget, start_date, notes,
         image_url, status, interest_count, created_at
  from public.posts;
grant select on public.posts_public to anon, authenticated;

-- Today's behaviour: the browser inserts interests with the anon key.
grant insert on public.post_interests to anon;
