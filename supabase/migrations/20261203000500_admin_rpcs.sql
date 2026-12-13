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
-- Status:      APPLIED 2026-12-08 by the owner (apply-step3.sql, 0400 + 0500 together). Check: 17 functions, visitors cannot call admin functions.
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
