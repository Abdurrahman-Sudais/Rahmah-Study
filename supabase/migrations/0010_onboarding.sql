-- One-time welcome screen (photo, name, exam date). Run once in the Supabase SQL editor.
-- Everyone starts as not onboarded, so current students also see the welcome screen once.
alter table public.profile add column if not exists onboarded boolean not null default false;
