-- =============================================================================
-- 0700 · Tutor registry; no board, no public accounts (owner 2026-12-13, ADR-0016)
-- STAGING ONLY (freelink-staging). Never run this on the old live project
-- (aqxxhskxspopyoqudniw): the old site on freelinktuition.com still reads its posts.
--
-- Removes, with their rows (owner: "delete outright", staging only):
--   * the board: posts, post_interests, posts_public, FLT codes and every post function
--   * public accounts: registrations, tutor_details, onboarding and "my ..." functions,
--     the self-service role policies
-- Keeps: profiles, profile_roles, audit_log, is_admin() and the admin role tools, so the
-- team can still log in to the admin dashboard.
-- Adds: public.tutors, written only through register_tutor(p jsonb) (visitors get no table
-- rights at all), read and updated only by admins (audited).
--
-- No rollback: the removed tables are gone with their rows. To go back, rebuild staging
-- from docs/04-database/live-snapshot/staging-setup.sql in a new project.
-- =============================================================================

-- ---------- the board ----------
drop view if exists public.posts_public;
drop table if exists public.post_interests cascade;
drop table if exists public.posts cascade;
drop sequence if exists public.post_code_seq;
drop function if exists public.increment_post_interest();
drop function if exists public.check_interest_limits();
drop function if exists public.post_is_open(uuid);
drop function if exists public.assign_post_code();
drop function if exists public.next_post_code();
drop function if exists public.admin_create_post(jsonb);
drop function if exists public.admin_update_post(uuid, jsonb);
drop function if exists public.admin_approve_post(uuid);
drop function if exists public.admin_set_post_status(uuid, text, text);
drop function if exists public.admin_delete_post(uuid, text);
drop function if exists public.admin_restore_post(uuid);
drop function if exists public.admin_close_stale_posts(int);

-- ---------- public accounts ----------
drop trigger if exists link_registrations_on_profile on public.profiles;
drop function if exists public.link_registrations();
drop table if exists public.registrations cascade;
drop table if exists public.tutor_details cascade;
drop function if exists public.protect_tutor_checked();
drop function if exists public.admin_set_tutor_checked(uuid, boolean);
drop function if exists public.complete_onboarding(jsonb);
drop function if exists public.submit_post_request(jsonb);
drop function if exists public.my_posts();
drop function if exists public.my_interests();
drop function if exists public.close_my_post(uuid);
drop policy if exists roles_self_add_basic on public.profile_roles;
drop policy if exists roles_self_remove_basic on public.profile_roles;

-- ---------- tutors ----------
create table public.tutors (
  id                uuid primary key default gen_random_uuid(),
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  name              text not null check (char_length(name) between 1 and 80),
  phone             text not null unique check (phone ~ '^01[3-9][0-9]{8}$'),   -- stored as 01XXXXXXXXX
  gender            text check (gender in ('Male','Female')),
  area              text check (char_length(area) <= 80),
  curriculum        text check (char_length(curriculum) <= 60),
  subjects          text check (char_length(subjects) <= 300),
  school            text check (char_length(school) <= 120),
  college           text check (char_length(college) <= 120),
  university        text check (char_length(university) <= 120),
  ssc_grades        text check (char_length(ssc_grades) <= 60),
  hsc_grades        text check (char_length(hsc_grades) <= 60),
  cgpa              text check (char_length(cgpa) <= 20),
  notes             text check (char_length(notes) <= 600),        -- what the tutor wrote
  status            text not null default 'new' check (status in ('new','called','checked','inactive')),
  admin_notes       text check (char_length(admin_notes) <= 2000),  -- team only
  times_registered  integer not null default 1,
  later             jsonb not null default '[]'::jsonb               -- later sign-ups with the same phone (newest 5)
                    check (jsonb_typeof(later) = 'array' and pg_column_size(later) <= 8000),
  source            text not null default 'website' check (char_length(source) <= 40)
);
create index tutors_created_at_idx on public.tutors (created_at desc);
create index tutors_status_idx on public.tutors (status);

alter table public.tutors enable row level security;
revoke all on public.tutors from anon, authenticated;
grant select on public.tutors to authenticated;
create policy tutors_admin_select on public.tutors
  for select to authenticated using (public.is_admin());

-- Registration. One record per phone: a later sign-up with the same phone does not overwrite
-- the record (anyone could type someone else's number); it is kept in "later" for the team.
create or replace function public.register_tutor(p jsonb)
returns text language plpgsql security definer set search_path = public as $$
declare
  ph text := right(regexp_replace(coalesce(p->>'phone', ''), '[^0-9]', '', 'g'), 11);
  nm text := left(trim(coalesce(p->>'name', '')), 80);
  g  text := nullif(p->>'gender', '');
  t  public.tutors;
  f  jsonb;
begin
  if char_length(nm) = 0 then raise exception 'name is required' using errcode = '22023'; end if;
  if ph !~ '^01[3-9][0-9]{8}$' then raise exception 'phone number is not valid' using errcode = '22023'; end if;
  if g is not null and g not in ('Male','Female') then g := null; end if;
  -- Flood brake for the whole site (a real day is far below this).
  if (select count(*) from public.tutors where created_at > now() - interval '1 hour') >= 300 then
    raise exception 'too many sign-ups right now, try again later' using errcode = '54000';
  end if;
  f := jsonb_build_object(
    'name', nm, 'gender', g,
    'area', left(nullif(trim(p->>'area'), ''), 80),
    'curriculum', left(nullif(trim(p->>'curriculum'), ''), 60),
    'subjects', left(nullif(trim(p->>'subjects'), ''), 300),
    'school', left(nullif(trim(p->>'school'), ''), 120),
    'college', left(nullif(trim(p->>'college'), ''), 120),
    'university', left(nullif(trim(p->>'university'), ''), 120),
    'ssc_grades', left(nullif(trim(p->>'ssc_grades'), ''), 60),
    'hsc_grades', left(nullif(trim(p->>'hsc_grades'), ''), 60),
    'cgpa', left(nullif(trim(p->>'cgpa'), ''), 20),
    'notes', left(nullif(trim(p->>'notes'), ''), 600));

  select * into t from public.tutors where phone = ph for update;
  if not found then
    insert into public.tutors (name, phone, gender, area, curriculum, subjects, school, college,
                               university, ssc_grades, hsc_grades, cgpa, notes)
    values (nm, ph, g, f->>'area', f->>'curriculum', f->>'subjects', f->>'school', f->>'college',
            f->>'university', f->>'ssc_grades', f->>'hsc_grades', f->>'cgpa', f->>'notes');
    return 'new';
  end if;
  -- Same phone again: a double click within 10 minutes changes nothing.
  if t.updated_at > now() - interval '10 minutes' then return 'already'; end if;
  update public.tutors set
    times_registered = times_registered + 1,
    later = (select coalesce(jsonb_agg(x), '[]'::jsonb) from (
               select x from jsonb_array_elements(
                 jsonb_build_array(f || jsonb_build_object('at', now())) || later) with ordinality a(x, n)
               order by n limit 5) s),
    updated_at = now()
  where id = t.id;
  return 'again';
end $$;
revoke all on function public.register_tutor(jsonb) from public, anon, authenticated;
grant execute on function public.register_tutor(jsonb) to anon, authenticated;

create or replace function public.admin_update_tutor(p_id uuid, p jsonb)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform public.require_admin();
  if p ? 'status' and (p->>'status') not in ('new','called','checked','inactive') then
    raise exception 'bad status';
  end if;
  update public.tutors set
    status      = case when p ? 'status' then p->>'status' else status end,
    admin_notes = case when p ? 'admin_notes' then left(nullif(p->>'admin_notes', ''), 2000) else admin_notes end,
    updated_at  = now()
  where id = p_id;
  if not found then raise exception 'tutor not found'; end if;
  perform public.log_admin_action('tutor.update', 'tutors', p_id::text,
    jsonb_build_object('fields', (select coalesce(jsonb_agg(k), '[]'::jsonb) from jsonb_object_keys(p) k),
                       'status', p->>'status'));
end $$;

create or replace function public.admin_delete_tutor(p_id uuid, p_reason text)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform public.require_admin();
  if char_length(coalesce(trim(p_reason), '')) < 3 then raise exception 'give a reason'; end if;
  delete from public.tutors where id = p_id;
  if not found then raise exception 'tutor not found'; end if;
  perform public.log_admin_action('tutor.delete', 'tutors', p_id::text, jsonb_build_object('reason', left(p_reason, 200)));
end $$;

drop function if exists public.admin_stats();
create function public.admin_stats()
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare r jsonb;
begin
  perform public.require_admin();
  select jsonb_build_object(
    'tutors',     (select count(*) from tutors),
    'new_7d',     (select count(*) from tutors where created_at > now() - interval '7 days'),
    'new_30d',    (select count(*) from tutors where created_at > now() - interval '30 days'),
    'by_status',  (select coalesce(jsonb_object_agg(status, n), '{}'::jsonb) from
                    (select status, count(*) n from tutors group by 1) s),
    'admins',     (select count(*) from profile_roles r join profiles p on p.id = r.profile_id
                    where r.role = 'admin' and p.status = 'active')
  ) into r;
  return r;
end $$;

do $$
declare f text;
begin
  foreach f in array array['admin_update_tutor(uuid, jsonb)', 'admin_delete_tutor(uuid, text)', 'admin_stats()'] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
