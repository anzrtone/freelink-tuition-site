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
-- Status:      APPLIED 2026-12-08 by the owner (apply-step3.sql, 0400 + 0500 together). Check: 17 functions, visitors cannot call admin functions.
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
