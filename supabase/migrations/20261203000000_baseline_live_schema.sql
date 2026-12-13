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
