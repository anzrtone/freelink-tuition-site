-- =============================================================================
-- apply-step4-first-admin.sql  ·  CHANGES LIVE  ·  Supabase → SQL Editor (role: postgres)
-- Makes ONE existing login an admin, and writes that into the audit log.
-- Admin can only ever be granted here (the SQL editor) or by another admin in the dashboard.
--
-- 1. The person must already have a login. If they don't: Authentication → Users →
--    "Add user" → "Send invitation" (or "Create new user") with their email. The sign-up
--    trigger gives them a profile straight away.
-- 2. Replace the email on the marked line IN THE EDITOR ONLY. Don't save a real email
--    back into this file (it is committed to the repo).
-- 3. Run all of it. Expect one row: that email, status active, roles include admin.
-- Undo: delete from public.profile_roles where role = 'admin' and profile_id =
--         (select id from public.profiles where lower(email) = lower('<the email>'));
-- =============================================================================
do $$
declare
  v_email text := 'replace-with-owner-email@example.com';   -- <<< the email of the first admin
  v_id    uuid;
begin
  if v_email like 'replace-with%' then
    raise exception 'put the admin''s email on the marked line first';
  end if;
  select id into v_id from public.profiles where lower(email) = lower(trim(v_email));
  if v_id is null then
    raise exception 'no login with the email % yet: add the user under Authentication → Users first, or check the spelling', v_email;
  end if;
  if exists (select 1 from public.profiles where id = v_id and status <> 'active') then
    raise exception 'that account is suspended';
  end if;

  insert into public.profile_roles (profile_id, role) values (v_id, 'admin') on conflict do nothing;
  if found then   -- only log a real change (running this twice adds nothing)
    -- log_admin_action() refuses here (the SQL editor has no signed-in admin), so write the row directly.
    insert into public.audit_log (actor_id, action, target_table, target_id, details)
    values (null, 'role.grant', 'profile_roles', v_id::text,
            '{"role": "admin", "via": "SQL editor: first admin"}'::jsonb);
  end if;
end $$;

select p.email, p.status, array_agg(r.role::text order by r.role) as roles
from public.profiles p join public.profile_roles r on r.profile_id = p.id
where p.id in (select profile_id from public.profile_roles where role = 'admin')
group by p.email, p.status;
