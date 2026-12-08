-- Explicit table privileges. Newer Supabase projects don't grant the API roles access to new tables
-- automatically, so 0001 alone left the signed-in app unable to read its own attempts.
-- Row Level Security (from 0001) still limits every row to its owner. Safe to re-run.

grant usage on schema public to anon, authenticated, service_role;

-- Signed-in user: read own profile/attempts/answers, update a few profile fields, delete own attempts (reset).
grant select on public.profile to authenticated;
grant update (display_name, jamb_date, dark_mode, updated_at) on public.profile to authenticated;
grant select, delete on public.attempts to authenticated;
grant select on public.attempt_answers to authenticated;

-- The browser must never read questions (answers live there): no grant for anon/authenticated.
revoke all on public.questions from anon, authenticated;

-- Server-side key (start/submit routes, review answer key): full access, bypasses RLS.
grant all on public.questions, public.profile, public.attempts, public.attempt_answers to service_role;
grant usage, select on all sequences in schema public to service_role;
