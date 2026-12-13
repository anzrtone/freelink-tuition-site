-- =============================================================================
-- 02-anon-check.sql  ·  READ-ONLY  ·  run in Supabase → SQL Editor
-- Answers: what can anyone with the website's public key read today?
-- Each block pretends to be a website visitor (role anon), counts rows, then undoes
-- the pretend (rollback). It never shows anyone's name or phone, only counts.
--
-- Run the three blocks ONE AT A TIME (select a block, then Run selected).
-- "permission denied" is a GOOD answer: it means visitors can't read that table.
-- A number above 0 for post_interests or registrations means a live leak.
-- =============================================================================

-- 1. Tutors' interest messages (name + phone). Should be: permission denied, or 0.
begin;
set local role anon;
select 'post_interests' as table_name, count(*) as rows_a_visitor_can_read from public.post_interests;
rollback;

-- 2. Sign-up form registrations. Should be: permission denied, or 0.
begin;
set local role anon;
select 'registrations' as table_name, count(*) as rows_a_visitor_can_read from public.registrations;
rollback;

-- 3. The posts table itself (has guardian names and phones). Should be: permission denied, or 0.
--    (The board reads posts_public instead; 01-snapshot.sql shows which columns that view has.)
begin;
set local role anon;
select 'posts' as table_name, count(*) as rows_a_visitor_can_read from public.posts;
rollback;
