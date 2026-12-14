-- =============================================================================
-- 0800 · Gender is required when a tutor registers (owner 2026-12-14)
-- STAGING ONLY for now (freelink-staging), like 0700. Never run on the old live project
-- (aqxxhskxspopyoqudniw) until the live launch plan says so.
--
-- Changes register_tutor() only: a sign-up without gender (Male or Female) is refused with
-- "gender is required". The tutors.gender column stays nullable, so older rows and the team's
-- own edits are not affected. The form (join/tutor) asks for it too.
-- Rollback: re-run the register_tutor() block from 20261213000700_tutor_registry.sql.
-- =============================================================================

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
  if g is null or g not in ('Male','Female') then raise exception 'gender is required' using errcode = '22023'; end if;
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
