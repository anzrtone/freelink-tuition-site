-- =============================================================================
-- apply-step3.sql  ·  CHANGES LIVE  ·  Supabase → SQL Editor (role: postgres)
-- Step 3 of the apply order (SECURITY-CHECK-2026-12-08.md): migrations 0400 + 0500.
-- Adds functions only: onboarding, a guardian's requests, a tutor's interests, and the
-- audited admin functions (approve, edit, close, delete, roles, suspend, tutor ID check,
-- dashboard numbers). Nothing visitors use today changes; accounts stay off on the site.
-- All-or-nothing: if any line fails, the whole step is undone automatically.
-- Generated from the migration files on 2026-12-08; tested on the live copy (PGlite).
-- =============================================================================
begin;

-- =============================================================================
-- 20261203000400_account_rpcs.sql
-- Purpose:     What a signed-in (non-admin) user can do, as functions so the rules live
--              in the database, not the browser (accounts SPEC):
--                complete_onboarding(jsonb)    first-login answers + self-service roles
--                submit_post_request(jsonb)    guardian request -> 'pending' post (approval queue)
--                my_posts()                    guardian request tracking (status + interest count)
--                close_my_post(uuid)           guardian closes their own request
--                my_interests()                tutor application history
-- Depends on:  20261203000100 .. 000300
-- Status:      *** NOT APPLIED *** (written 2026-12-03)
-- Mock mirror: assets/js/lib/accounts-mock.js (same names, same rules)
-- Rollback:
--   drop function if exists public.complete_onboarding(jsonb);
--   drop function if exists public.submit_post_request(jsonb);
--   drop function if exists public.my_posts();
--   drop function if exists public.close_my_post(uuid);
--   drop function if exists public.my_interests();
-- =============================================================================

-- ---------- onboarding ----------
-- p: { display_name, phone, area, primary_audience, age_band ('13-17'|'18+'),
--      guardian_consent (true, needed for 13-17), onboarding?: {...},
--      tutor?: { university, subjects[], areas[], curricula[] }, terms_version }
-- Students are school pupils looking for a tutor; university students pick Tutor.
create or replace function public.complete_onboarding(p jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  aud text := p->>'primary_audience';
  role_to_add public.app_role;
  saved_age text;
  age text;
begin
  if uid is null then raise exception 'sign in first' using errcode = '42501'; end if;
  if not public.is_active_user() then raise exception 'account suspended' using errcode = '42501'; end if;
  if aud not in ('guardian','tutor','student','business') then raise exception 'pick who you are'; end if;
  -- The age answer is given once. Running onboarding again cannot change it (security review
  -- 2026-12-08: a 13-17 account could claim 18+ here and become a guardian account).
  select age_band into saved_age from public.profiles where id = uid;
  age := coalesce(saved_age, p->>'age_band');
  if coalesce(age, '') not in ('13-17','18+') then
    raise exception 'FreeLink accounts are for people aged 13 or older';
  end if;
  if saved_age is null and age = '13-17' and coalesce((p->>'guardian_consent')::boolean, false) is not true then
    raise exception 'under 18: a parent or guardian needs to agree first';
  end if;
  if aud in ('guardian','business') and age <> '18+' then
    raise exception 'guardian and business accounts are for adults (18+)';
  end if;

  update public.profiles set
    display_name      = left(coalesce(nullif(trim(p->>'display_name'), ''), display_name), 80),
    phone             = nullif(regexp_replace(coalesce(p->>'phone',''), '[\s-]', '', 'g'), ''),
    area              = left(nullif(trim(p->>'area'), ''), 80),
    primary_audience  = aud,
    student_level     = case when aud = 'student' then 'school' else null end,
    age_band          = age,
    guardian_consent_at = case when age = '13-17' then coalesce(guardian_consent_at, now()) else null end,
    onboarding        = coalesce(p->'onboarding', '{}'::jsonb),
    onboarded_at      = coalesce(onboarded_at, now()),
    terms_version     = p->>'terms_version',
    terms_accepted_at = now()
  where id = uid;

  -- Business is a pitch, not a role; studio_client / employer are granted by an admin.
  role_to_add := case aud when 'guardian' then 'guardian'::public.app_role
                          when 'tutor'    then 'tutor'::public.app_role
                          when 'student'  then 'student'::public.app_role
                          else null end;
  if role_to_add is not null then
    insert into public.profile_roles (profile_id, role) values (uid, role_to_add)
    on conflict do nothing;
  end if;

  if aud = 'tutor' and p ? 'tutor' then
    insert into public.tutor_details (profile_id, university, subjects, areas, curricula)
    values (
      uid,
      left(p->'tutor'->>'university', 120),
      coalesce(array(select left(jsonb_array_elements_text(p->'tutor'->'subjects'), 60) limit 20), '{}'),
      coalesce(array(select left(jsonb_array_elements_text(p->'tutor'->'areas'), 60) limit 10), '{}'),
      coalesce(array(select left(jsonb_array_elements_text(p->'tutor'->'curricula'), 60) limit 6), '{}')
    )
    on conflict (profile_id) do update set
      university = excluded.university, subjects = excluded.subjects,
      areas = excluded.areas, curricula = excluded.curricula;
  end if;
end $$;

-- ---------- guardian: request a tutor (lands in the admin approval queue) ----------
-- p: { subject, grade, curriculum, institution_name, budget, start_date, notes, area,
--      days_per_week, tutor_gender, mode }
-- Name and phone come from the profile. No home address is collected (ADR-0010).
create or replace function public.submit_post_request(p jsonb)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  prof public.profiles;
  new_id uuid;
begin
  if uid is null then raise exception 'sign in first' using errcode = '42501'; end if;
  select * into prof from public.profiles where id = uid;
  if prof.status <> 'active' then raise exception 'account suspended' using errcode = '42501'; end if;
  if prof.phone is null then raise exception 'add a phone number to your account first'; end if;
  if char_length(coalesce(trim(p->>'subject'), '')) = 0 then raise exception 'subject is required'; end if;
  -- Spam brake: at most 5 requests waiting for approval per account.
  if (select count(*) from public.posts where owner_profile_id = uid and status = 'pending') >= 5 then
    raise exception 'you already have 5 requests waiting for approval';
  end if;

  insert into public.posts (status, owner_profile_id, guardian_name, guardian_phone,
                            subject, grade, curriculum, institution_name, budget, start_date,
                            notes, area, days_per_week, tutor_gender, mode)
  values ('pending', uid, prof.display_name, prof.phone,
          left(p->>'subject', 120), left(p->>'grade', 40), left(p->>'curriculum', 60),
          left(p->>'institution_name', 120), left(p->>'budget', 60), left(p->>'start_date', 60),
          left(p->>'notes', 600), left(coalesce(p->>'area', prof.area), 80),
          nullif(p->>'days_per_week', '')::smallint, nullif(p->>'tutor_gender', ''),
          left(nullif(p->>'mode', ''), 40))
  returning id into new_id;

  insert into public.profile_roles (profile_id, role) values (uid, 'guardian') on conflict do nothing;
  return new_id;
end $$;

-- ---------- guardian: my requests ----------
create or replace function public.my_posts()
returns table (id uuid, code text, subject text, grade text, curriculum text, area text,
               budget text, status text, created_at timestamptz, approved_at timestamptz,
               interest_count int)
language sql stable security definer set search_path = public as $$
  select p.id, p.code, p.subject, p.grade, p.curriculum, p.area, p.budget, p.status,
         p.created_at, p.approved_at,
         (select count(*) from public.post_interests i where i.post_id = p.id)::int
  from public.posts p
  where p.owner_profile_id = auth.uid() and p.deleted_at is null
  order by p.created_at desc;
$$;

create or replace function public.close_my_post(p_post uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_active_user() then raise exception 'account suspended' using errcode = '42501'; end if;
  update public.posts set status = 'unavailable', updated_at = now()
   where id = p_post and owner_profile_id = auth.uid()
     and status in ('pending','available') and deleted_at is null;
  if not found then raise exception 'not your open request'; end if;
end $$;

-- ---------- tutor: my applications ----------
create or replace function public.my_interests()
returns table (interest_id uuid, created_at timestamptz, post_id uuid, code text,
               subject text, grade text, area text, budget text, status text)
language sql stable security definer set search_path = public as $$
  select i.id, i.created_at, p.id, p.code, p.subject, p.grade, p.area, p.budget,
         case when p.deleted_at is not null then 'unavailable' else p.status end
  from public.post_interests i
  join public.posts p on p.id = i.post_id
  where i.tutor_profile_id = auth.uid()
  order by i.created_at desc;
$$;

revoke all on function public.complete_onboarding(jsonb) from public, anon, authenticated;
revoke all on function public.submit_post_request(jsonb) from public, anon, authenticated;
revoke all on function public.my_posts() from public, anon, authenticated;
revoke all on function public.close_my_post(uuid) from public, anon, authenticated;
revoke all on function public.my_interests() from public, anon, authenticated;
grant execute on function public.complete_onboarding(jsonb) to authenticated;
grant execute on function public.submit_post_request(jsonb) to authenticated;
grant execute on function public.my_posts() to authenticated;
grant execute on function public.close_my_post(uuid) to authenticated;
grant execute on function public.my_interests() to authenticated;

-- =============================================================================
-- 20261203000500_admin_rpcs.sql
-- Purpose:     Every admin write, as a function that checks is_admin() and writes
--              audit_log (ADR-0008). Admin READS use the tables directly (RLS lets
--              admins select posts, post_interests, profiles, profile_roles,
--              registrations, audit_log).
--                admin_create_post(jsonb)              publish a post (gets the next FL code)
--                admin_update_post(uuid, jsonb)        edit allowed fields
--                admin_approve_post(uuid)              pending -> available (+ FL code)
--                admin_set_post_status(uuid,text,text) available / matched / unavailable
--                admin_delete_post(uuid, text)         soft delete with a reason
--                admin_restore_post(uuid)
--                admin_close_stale_posts(int)          close open posts older than N days
--                admin_set_role(uuid, text, boolean)   grant / revoke a role
--                admin_set_user_status(uuid, text)     active / suspended
--                admin_stats()                         numbers for the dashboard tiles
-- Depends on:  20261203000100 .. 000400
-- Status:      *** NOT APPLIED *** (written 2026-12-03)
-- Mock mirror: assets/js/lib/accounts-mock.js (same names, same rules, audit in mock store)
-- Rollback:
--   drop function if exists public.admin_create_post(jsonb), public.admin_update_post(uuid, jsonb),
--     public.admin_approve_post(uuid), public.admin_set_post_status(uuid, text, text),
--     public.admin_delete_post(uuid, text), public.admin_restore_post(uuid),
--     public.admin_close_stale_posts(int), public.admin_set_role(uuid, text, boolean),
--     public.admin_set_user_status(uuid, text), public.admin_set_tutor_checked(uuid, boolean),
--     public.admin_stats(), public.require_admin(),
--     public.next_post_code();
-- =============================================================================

create or replace function public.require_admin()
returns void language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'admin only' using errcode = '42501'; end if;
end $$;

create or replace function public.next_post_code()
returns text language sql volatile security definer set search_path = public as $$
  select 'FL-' || lpad(nextval('public.post_code_seq')::text, 4, '0');
$$;
revoke all on function public.require_admin() from public, anon, authenticated;
revoke all on function public.next_post_code() from public, anon, authenticated;

-- Fields an admin may set on a post. Anything else in the JSON is ignored.
-- guardian_address is not editable here on purpose (ADR-0010: not collected).
create or replace function public.admin_create_post(p jsonb)
returns uuid language plpgsql security definer set search_path = public as $$
declare new_id uuid; new_code text;
begin
  perform public.require_admin();
  if char_length(coalesce(trim(p->>'subject'), '')) = 0 then raise exception 'subject is required'; end if;
  new_code := coalesce(nullif(p->>'code', ''), public.next_post_code());
  insert into public.posts (status, code, subject, grade, curriculum, institution_name, budget,
                            start_date, notes, image_url, area, fee_tk, days_per_week,
                            tutor_gender, mode, guardian_name, guardian_phone,
                            approved_at, approved_by)
  values ('available', new_code, left(p->>'subject', 120), left(p->>'grade', 40),
          left(p->>'curriculum', 60), left(p->>'institution_name', 120), left(p->>'budget', 60),
          left(p->>'start_date', 60), left(p->>'notes', 600), left(p->>'image_url', 300),
          left(p->>'area', 80), nullif(p->>'fee_tk', '')::int, nullif(p->>'days_per_week', '')::smallint,
          nullif(p->>'tutor_gender', ''), left(nullif(p->>'mode', ''), 40),
          left(p->>'guardian_name', 80), left(p->>'guardian_phone', 20),
          now(), auth.uid())
  returning id into new_id;
  perform public.log_admin_action('post.create', 'posts', new_id::text, jsonb_build_object('code', new_code));
  return new_id;
end $$;

create or replace function public.admin_update_post(p_post uuid, p jsonb)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform public.require_admin();
  update public.posts set
    subject          = case when p ? 'subject'          then left(p->>'subject', 120)          else subject end,
    grade            = case when p ? 'grade'            then left(p->>'grade', 40)             else grade end,
    curriculum       = case when p ? 'curriculum'       then left(p->>'curriculum', 60)        else curriculum end,
    institution_name = case when p ? 'institution_name' then left(p->>'institution_name', 120) else institution_name end,
    budget           = case when p ? 'budget'           then left(p->>'budget', 60)            else budget end,
    start_date       = case when p ? 'start_date'       then left(p->>'start_date', 60)        else start_date end,
    notes            = case when p ? 'notes'            then left(p->>'notes', 600)            else notes end,
    image_url        = case when p ? 'image_url'        then left(p->>'image_url', 300)        else image_url end,
    area             = case when p ? 'area'             then left(p->>'area', 80)              else area end,
    fee_tk           = case when p ? 'fee_tk'           then nullif(p->>'fee_tk', '')::int     else fee_tk end,
    days_per_week    = case when p ? 'days_per_week'    then nullif(p->>'days_per_week', '')::smallint else days_per_week end,
    tutor_gender     = case when p ? 'tutor_gender'     then nullif(p->>'tutor_gender', '')    else tutor_gender end,
    mode             = case when p ? 'mode'             then left(nullif(p->>'mode', ''), 40)  else mode end,
    updated_at       = now()
  where id = p_post;
  if not found then raise exception 'post not found'; end if;
  perform public.log_admin_action('post.update', 'posts', p_post::text,
    jsonb_build_object('fields', (select coalesce(jsonb_agg(k), '[]'::jsonb) from jsonb_object_keys(p) k)));
end $$;

create or replace function public.admin_approve_post(p_post uuid)
returns text language plpgsql security definer set search_path = public as $$
declare c text;
begin
  perform public.require_admin();
  update public.posts set
    status = 'available', approved_at = now(), approved_by = auth.uid(), updated_at = now(),
    code = coalesce(code, public.next_post_code())
  where id = p_post and status = 'pending' and deleted_at is null
  returning code into c;
  if not found then raise exception 'not a pending post'; end if;
  perform public.log_admin_action('post.approve', 'posts', p_post::text, jsonb_build_object('code', c));
  return c;
end $$;

create or replace function public.admin_set_post_status(p_post uuid, p_status text, p_matched_with text default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform public.require_admin();
  if p_status not in ('available','matched','unavailable') then raise exception 'bad status'; end if;
  update public.posts set
    status = p_status,
    matched_with = case when p_status = 'matched' then left(p_matched_with, 80) else null end,
    approved_at = coalesce(approved_at, now()), approved_by = coalesce(approved_by, auth.uid()),
    code = case when code is null and p_status = 'available' then public.next_post_code() else code end,
    updated_at = now()
  where id = p_post and deleted_at is null;
  if not found then raise exception 'post not found'; end if;
  perform public.log_admin_action('post.status', 'posts', p_post::text, jsonb_build_object('status', p_status));
end $$;

create or replace function public.admin_delete_post(p_post uuid, p_reason text)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform public.require_admin();
  if char_length(coalesce(trim(p_reason), '')) < 3 then raise exception 'give a reason'; end if;
  update public.posts set deleted_at = now(), deleted_reason = left(p_reason, 200), updated_at = now()
   where id = p_post and deleted_at is null;
  if not found then raise exception 'post not found'; end if;
  perform public.log_admin_action('post.delete', 'posts', p_post::text, jsonb_build_object('reason', left(p_reason, 200)));
end $$;

create or replace function public.admin_restore_post(p_post uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform public.require_admin();
  update public.posts set deleted_at = null, deleted_reason = null, updated_at = now()
   where id = p_post and deleted_at is not null;
  if not found then raise exception 'post not found'; end if;
  perform public.log_admin_action('post.restore', 'posts', p_post::text, '{}'::jsonb);
end $$;

create or replace function public.admin_close_stale_posts(p_days int)
returns int language plpgsql security definer set search_path = public as $$
declare n int;
begin
  perform public.require_admin();
  if p_days < 7 then raise exception 'at least 7 days'; end if;
  update public.posts set status = 'unavailable', updated_at = now()
   where status = 'available' and deleted_at is null
     and created_at < now() - make_interval(days => p_days);
  get diagnostics n = row_count;
  perform public.log_admin_action('post.close_stale', 'posts', null, jsonb_build_object('days', p_days, 'closed', n));
  return n;
end $$;

-- ---------- users ----------
create or replace function public.admin_set_role(p_profile uuid, p_role text, p_grant boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform public.require_admin();
  if p_role not in ('guardian','tutor','student','admin','studio_client','employer','candidate') then
    raise exception 'unknown role';
  end if;
  if p_grant then
    insert into public.profile_roles (profile_id, role, granted_by)
    values (p_profile, p_role::public.app_role, auth.uid()) on conflict do nothing;
  else
    if p_role = 'admin' and p_profile = auth.uid() then raise exception 'you cannot remove your own admin role'; end if;
    -- Count only admins who can still act (a suspended admin is not an admin, see is_admin()).
    if p_role = 'admin' and not exists (
         select 1 from public.profile_roles r join public.profiles pr on pr.id = r.profile_id
          where r.role = 'admin' and pr.status = 'active' and r.profile_id <> p_profile) then
      raise exception 'there must be at least one admin';
    end if;
    delete from public.profile_roles where profile_id = p_profile and role = p_role::public.app_role;
  end if;
  perform public.log_admin_action(case when p_grant then 'role.grant' else 'role.revoke' end,
    'profile_roles', p_profile::text, jsonb_build_object('role', p_role));
end $$;

create or replace function public.admin_set_user_status(p_profile uuid, p_status text)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform public.require_admin();
  if p_status not in ('active','suspended') then raise exception 'bad status'; end if;
  if p_profile = auth.uid() then raise exception 'you cannot suspend yourself'; end if;
  update public.profiles set status = p_status where id = p_profile;
  if not found then raise exception 'user not found'; end if;
  perform public.log_admin_action('user.' || p_status, 'profiles', p_profile::text, '{}'::jsonb);
end $$;

-- ---------- tutor ID check (security review 2026-12-08) ----------
-- Admins no longer write tutor_details directly (that skipped the audit log).
create or replace function public.admin_set_tutor_checked(p_profile uuid, p_checked boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform public.require_admin();
  update public.tutor_details set
    checked_at = case when p_checked then now() else null end,
    checked_by = case when p_checked then auth.uid() else null end
  where profile_id = p_profile;
  if not found then raise exception 'no tutor details for this user'; end if;
  perform public.log_admin_action(case when p_checked then 'tutor.check' else 'tutor.uncheck' end,
    'tutor_details', p_profile::text, '{}'::jsonb);
end $$;

-- ---------- dashboard numbers ----------
create or replace function public.admin_stats()
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare r jsonb;
begin
  perform public.require_admin();
  select jsonb_build_object(
    'pending',          (select count(*) from posts where status = 'pending' and deleted_at is null),
    'open',             (select count(*) from posts where status = 'available' and deleted_at is null),
    'matched_30d',      (select count(*) from posts where status = 'matched' and updated_at > now() - interval '30 days'),
    'new_posts_7d',     (select count(*) from posts where created_at > now() - interval '7 days' and deleted_at is null),
    'interests_7d',     (select count(*) from post_interests where created_at > now() - interval '7 days'),
    'stale_open_30d',   (select count(*) from posts where status = 'available' and deleted_at is null
                                                     and created_at < now() - interval '30 days'),
    'users',            (select count(*) from profiles),
    'users_7d',         (select count(*) from profiles where created_at > now() - interval '7 days'),
    'by_audience',      (select coalesce(jsonb_object_agg(a, n), '{}'::jsonb) from
                           (select coalesce(primary_audience, 'not_onboarded') a, count(*) n
                              from profiles group by 1) s),
    'fill_rate_90d',    (select round(100.0 * count(*) filter (where status = 'matched') / nullif(count(*), 0))
                           from posts where status <> 'pending' and deleted_at is null
                            and created_at > now() - interval '90 days')
  ) into r;
  return r;
end $$;

do $$
declare f text;
begin
  foreach f in array array[
    'admin_create_post(jsonb)', 'admin_update_post(uuid, jsonb)', 'admin_approve_post(uuid)',
    'admin_set_post_status(uuid, text, text)', 'admin_delete_post(uuid, text)',
    'admin_restore_post(uuid)', 'admin_close_stale_posts(int)',
    'admin_set_role(uuid, text, boolean)', 'admin_set_user_status(uuid, text)',
    'admin_set_tutor_checked(uuid, boolean)', 'admin_stats()']
  loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;


commit;

-- ---------- check (read only): expect 17, true, true, false ----------
select
  (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname in (
      'complete_onboarding','submit_post_request','my_posts','close_my_post','my_interests',
      'require_admin','next_post_code','admin_create_post','admin_update_post','admin_approve_post',
      'admin_set_post_status','admin_delete_post','admin_restore_post','admin_close_stale_posts',
      'admin_set_role','admin_set_user_status','admin_set_tutor_checked'))       as functions_made,
  has_function_privilege('authenticated', 'public.admin_stats()', 'execute')     as signed_in_can_call_admin_stats_but_it_checks_admin,
  has_function_privilege('authenticated', 'public.complete_onboarding(jsonb)', 'execute') as onboarding_callable,
  has_function_privilege('anon', 'public.admin_set_role(uuid, text, boolean)', 'execute') as visitors_can_call_admin;
