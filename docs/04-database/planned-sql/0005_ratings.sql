-- =============================================================================
-- 0005_ratings.sql
-- Purpose:     Two-way ratings on confirmed matches; double-blind reveal; moderation.
-- Depends on:  0004_matches.sql
-- Status:      *** NOT APPLIED *** (written 2026-12-02)
-- Phase:       4
-- RLS summary:
--   ratings        : rater inserts own when can_rate(); rater selects own given;
--                    ratee selects g2t ratings about them only after revealed_at;
--                    t2g never visible to the guardian; admin all.
--   rating_reports : party to the rating inserts; reporter selects own; admin all.
--   tutor_rating_summary, public_tutor_reviews : public views (anon select).
-- Mock mirror: assets/data/mock-ratings.json → "ratings", "rating_reports";
--              JS mirror of can_rate() in assets/js/lib/ratings.js; shared fixtures
--              tests/fixtures/rating-eligibility.json
-- Rollback:
--   drop view if exists public.public_tutor_reviews;
--   drop view if exists public.tutor_rating_summary;
--   drop trigger if exists ratings_reveal on public.ratings;
--   drop function if exists public.ratings_reveal_pair();
--   drop function if exists public.reveal_expired_ratings();
--   drop table if exists public.rating_reports;
--   drop table if exists public.ratings;
--   drop function if exists public.can_rate(uuid, text);
-- =============================================================================

create table public.ratings (
  id                uuid primary key default gen_random_uuid(),
  match_id          uuid not null references public.matches(id) on delete cascade,
  rater_profile_id  uuid not null references public.profiles(id),
  ratee_profile_id  uuid not null references public.profiles(id),
  direction         text not null check (direction in ('g2t','t2g')),
  rating_window     text not null check (rating_window in ('first','final')),
  stars             smallint not null check (stars between 1 and 5),
  q1                boolean not null,
  q2                boolean not null,
  q3                boolean not null,
  body              text check (char_length(body) <= 500),
  body_status       text not null default 'none' check (body_status in ('none','pending','approved','hidden')),
  hidden            boolean not null default false,
  hidden_reason     text,
  revealed_at       timestamptz,
  created_at        timestamptz not null default now(),
  unique (match_id, direction, rating_window)
);
alter table public.ratings enable row level security;

-- Which window is open for this user on this match? Returns 'first', 'final' or null.
create or replace function public.can_rate(p_match uuid, p_direction text)
returns text language plpgsql stable security definer set search_path = public as $$
declare m public.matches%rowtype; d int;
begin
  select * into m from public.matches where id = p_match;
  if not found or m.status not in ('confirmed','ended') or m.started_on is null then return null; end if;
  if p_direction = 'g2t' and m.guardian_profile_id is distinct from auth.uid() then return null; end if;
  if p_direction = 't2g' and m.tutor_profile_id   is distinct from auth.uid() then return null; end if;
  if m.status = 'ended' and m.ended_on is not null and current_date between m.ended_on and m.ended_on + 30 then
    return 'final';
  end if;
  d := current_date - m.started_on;
  if d between 21 and 90 then return 'first'; end if;
  return null;
end $$;
revoke all on function public.can_rate(uuid, text) from public;
grant execute on function public.can_rate(uuid, text) to authenticated;

create policy ratings_insert_eligible on public.ratings
  for insert to authenticated
  with check (
    rater_profile_id = auth.uid()
    and rating_window = public.can_rate(match_id, direction)
    and revealed_at is null and hidden = false
    and body_status in ('none','pending')
  );

create policy ratings_select_given on public.ratings
  for select to authenticated using (rater_profile_id = auth.uid());

create policy ratings_select_received_g2t on public.ratings
  for select to authenticated
  using (ratee_profile_id = auth.uid() and direction = 'g2t' and revealed_at is not null and hidden = false);

create policy ratings_admin_all on public.ratings
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Reveal both ratings of a pair when the second one arrives.
create or replace function public.ratings_reveal_pair()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from public.ratings r
             where r.match_id = new.match_id and r.rating_window = new.rating_window
               and r.direction <> new.direction) then
    update public.ratings set revealed_at = now()
      where match_id = new.match_id and rating_window = new.rating_window and revealed_at is null;
  end if;
  return null;
end $$;
create trigger ratings_reveal after insert on public.ratings
  for each row execute function public.ratings_reveal_pair();

-- Daily job (pg_cron, if available; else an Edge Function on a schedule):
create or replace function public.reveal_expired_ratings()
returns void language sql security definer set search_path = public as $$
  update public.ratings r set revealed_at = now()
  from public.matches m
  where r.match_id = m.id and r.revealed_at is null and (
        (r.rating_window = 'first' and current_date > m.started_on + 90)
     or (r.rating_window = 'final' and m.ended_on is not null and current_date > m.ended_on + 30));
$$;
-- select cron.schedule('reveal-ratings', '0 20 * * *', 'select public.reveal_expired_ratings()');  -- 02:00 BST

create table public.rating_reports (
  id                   uuid primary key default gen_random_uuid(),
  rating_id            uuid not null references public.ratings(id) on delete cascade,
  reporter_profile_id  uuid not null references public.profiles(id),
  reason               text not null check (reason in ('false','abusive','personal_info','other')),
  details              text check (char_length(details) <= 1000),
  status               text not null default 'open' check (status in ('open','upheld','dismissed')),
  resolved_by          uuid references public.profiles(id),
  resolved_at          timestamptz,
  created_at           timestamptz not null default now()
);
alter table public.rating_reports enable row level security;

create policy reports_insert_party on public.rating_reports
  for insert to authenticated
  with check (reporter_profile_id = auth.uid() and exists (
    select 1 from public.ratings r where r.id = rating_id
      and (r.rater_profile_id = auth.uid() or r.ratee_profile_id = auth.uid())));
create policy reports_select_own on public.rating_reports
  for select to authenticated using (reporter_profile_id = auth.uid() or public.is_admin());
create policy reports_admin_all on public.rating_reports
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Public views: only revealed, not hidden, guardian→tutor; average only when n >= 3.
create view public.tutor_rating_summary as
  select ratee_profile_id as tutor_profile_id,
         count(*)::int as n_published,
         round(avg(stars)::numeric, 1) as avg_stars,
         count(*) filter (where q3)::int as n_would_hire_again
  from public.ratings
  where direction = 'g2t' and revealed_at is not null and hidden = false
  group by ratee_profile_id
  having count(*) >= 3;

create view public.public_tutor_reviews as
  select r.ratee_profile_id as tutor_profile_id, r.stars, r.body, r.created_at,
         split_part(p.display_name, ' ', 1) as rater_first_name, p.area as rater_area
  from public.ratings r join public.profiles p on p.id = r.rater_profile_id
  where r.direction = 'g2t' and r.revealed_at is not null and r.hidden = false
    and r.body_status = 'approved';

grant select on public.tutor_rating_summary, public.public_tutor_reviews to anon, authenticated;
