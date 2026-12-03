-- =============================================================================
-- 0008_id_verification.sql
-- Purpose:     Record that a person's ID was checked after a confirmed match,
--              without keeping the ID number (ADR-0010). Optional private bucket
--              for scans, auto-deleted after 30 days.
-- Depends on:  supabase/migrations/20261203000100 + 000200 (were 0001, 0002) (and 0004 for linking to a match)
-- Status:      *** NOT APPLIED *** (written 2026-12-02)
-- Phase:       4
-- Data class:  S2 for any object in bucket 'id-docs'. The table itself holds no ID numbers.
-- RLS summary: person selects own verification status; admin all. Bucket: person
--              uploads into own folder (write-only for them); admin reads; nobody else.
-- Mock mirror: mock store key "idVerifications" (status rows only; no files)
-- Rollback:
--   drop function if exists public.admin_mark_verified(uuid, uuid, text);
--   drop table if exists public.id_verifications;
--   (empty bucket) delete from storage.buckets where id = 'id-docs';
--   drop policy id_docs_owner_insert, id_docs_admin_select, id_docs_admin_delete on storage.objects;
-- =============================================================================

create table public.id_verifications (
  id            uuid primary key default gen_random_uuid(),
  profile_id    uuid not null references public.profiles(id) on delete cascade,
  match_id      uuid references public.matches(id),
  method        text not null check (method in ('video_call','photo_viewed','upload')),
  verified_by   uuid not null references public.profiles(id),
  verified_at   timestamptz not null default now(),
  object_path   text,                 -- only if method = 'upload'
  delete_after  date                  -- verified_at + 30 days when object_path is set
);
alter table public.id_verifications enable row level security;

create policy idv_own_select on public.id_verifications
  for select to authenticated using (profile_id = auth.uid() or public.is_admin());
create policy idv_admin_all on public.id_verifications
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create or replace function public.admin_mark_verified(p_profile uuid, p_match uuid, p_method text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'admin only'; end if;
  insert into public.id_verifications (profile_id, match_id, method, verified_by)
  values (p_profile, p_match, p_method, auth.uid());
  update public.tutor_details set checked_at = now(), checked_by = auth.uid() where profile_id = p_profile;
  perform public.log_admin_action('id.verify', 'id_verifications', p_profile::text, jsonb_build_object('method', p_method));
end $$;
revoke all on function public.admin_mark_verified(uuid, uuid, text) from public;
grant execute on function public.admin_mark_verified(uuid, uuid, text) to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('id-docs', 'id-docs', false, 3145728, array['image/jpeg','image/png','application/pdf']);

create policy id_docs_owner_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'id-docs' and (storage.foldername(name))[1] = auth.uid()::text);
-- No select policy for the owner: uploads are write-only for the person.
create policy id_docs_admin_select on storage.objects for select to authenticated
  using (bucket_id = 'id-docs' and public.is_admin());
create policy id_docs_admin_delete on storage.objects for delete to authenticated
  using (bucket_id = 'id-docs' and public.is_admin());

-- Daily cleanup (Edge Function on a schedule, because storage objects should be
-- deleted through the Storage API, not by deleting rows in storage.objects):
--   select object_path from public.id_verifications where delete_after <= current_date and object_path is not null;
--   → storage.from('id-docs').remove([...]) → set object_path = null.
